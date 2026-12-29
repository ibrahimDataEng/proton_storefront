/**
 * Fetches the translated catalog product name for each checkout line via a
 * plain, standalone request — deliberately NOT through src/checkout/graphql/,
 * whose generated index.ts must not be hand-edited (same reason as
 * getOrderLineProductNames.ts on the order confirmation).
 *
 * The checkout queries pass the regional language enum ("AR_AE"), which Saleor
 * resolves to the "ar-AE" locale. Catalog translations are stored under the
 * base language ("ar"), so `translation(languageCode: AR_AE)` comes back empty
 * and the summary falls back to the English catalog name — while the cart,
 * which asks for "AR", shows the Arabic one. This returns the base-language
 * product name per checkout line id; the summary keeps the name it already has
 * whenever a translation is missing (or this request fails), so products
 * without one are unchanged.
 */
export interface CheckoutLineProductNamesResponse {
	data?: {
		checkout?: {
			lines?: Array<{
				id?: string | null;
				variant?: {
					product?: { translation?: { name?: string | null } | null } | null;
				} | null;
			}> | null;
		} | null;
	};
}

/**
 * Prefers the catalog translation over the name the summary already resolved,
 * and keeps that name when the translation is missing, empty or identical.
 * Pure and dependency-free, so it can be unit tested.
 */
export const resolveCheckoutProductName = (
	currentName: string | null | undefined,
	translatedName: string | null | undefined,
): string => {
	const current = currentName ?? "";
	const translated = translatedName?.trim();
	if (!translated || translated === current.trim()) return current;

	return translated;
};

/**
 * Best-effort: returns an empty map on any failure, so the summary keeps the
 * names it already has rather than blocking on this request.
 */
export async function getCheckoutLineProductNames(
	checkoutId: string,
	languageCode: string,
): Promise<Record<string, string>> {
	const apiUrl = process.env.NEXT_PUBLIC_SALEOR_API_URL;
	if (!apiUrl || !checkoutId) return {};

	// Saleor stores product translations under the base language code ("ar"),
	// while the checkout passes the regional enum ("AR_AE"). Asking for AR_AE
	// resolves to "ar-AE" and returns no translation at all, so use the base.
	const translationLanguageCode = languageCode.split("_")[0];

	try {
		const response = await fetch(apiUrl, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				query: `query CheckoutLineProductNames($id: ID!, $languageCode: LanguageCodeEnum!) {
	checkout(id: $id) {
		lines {
			id
			variant {
				product {
					translation(languageCode: $languageCode) {
						name
					}
				}
			}
		}
	}
}`,
				variables: { id: checkoutId, languageCode: translationLanguageCode },
			}),
		});
		if (!response.ok) return {};

		const body = (await response.json()) as CheckoutLineProductNamesResponse;
		const names: Record<string, string> = {};
		for (const line of body.data?.checkout?.lines ?? []) {
			const name = line?.variant?.product?.translation?.name?.trim();
			if (line?.id && name) {
				names[line.id] = name;
			}
		}
		return names;
	} catch {
		return {};
	}
}
