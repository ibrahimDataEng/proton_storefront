/**
 * Fetches translated catalog product names for an order's lines via a plain,
 * standalone request — deliberately NOT through src/checkout/graphql/, which is
 * off-limits: OrderLineFragment carries no product/variant id and its 26k-line
 * generated index.ts must not be hand-edited.
 *
 * Order confirmation renders `OrderLine.productName`, a snapshot Saleor stores
 * when the order is placed. An order placed from the English catalog therefore
 * keeps its English product name on the Arabic confirmation, even when the
 * product has an Arabic translation. This returns the catalog translation per
 * order line id; the caller keeps the stored name whenever a translation is
 * missing (or this request fails), so products without one are unchanged.
 *
 * `Product.translation` is a public catalog field, readable on a guest
 * order-confirmation view — same raw-fetch pattern as getOrderCreatedAt.ts,
 * which needs the same kind of extra field for the same off-limits fragment.
 */
export interface OrderLineWithProductName {
	id: string;
	productName?: string | null;
}

/**
 * Overrides each line's stored product name with its translated catalog name
 * when one exists. Pure and dependency-free, so it can be unit tested.
 */
export const applyOrderLineProductNames = <T extends OrderLineWithProductName>(
	lines: T[],
	names: Record<string, string>,
): T[] =>
	lines.map((line) => {
		const translated = names[line.id]?.trim();
		return translated && translated !== line.productName ? { ...line, productName: translated } : line;
	});

interface OrderLineProductNamesResponse {
	data?: {
		order?: {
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
 * Best-effort: returns an empty map on any failure, so the confirmation falls
 * back to the names already stored on the order rather than blocking on it.
 */
export async function getOrderLineProductNames(
	orderId: string,
	languageCode: string,
): Promise<Record<string, string>> {
	const apiUrl = process.env.NEXT_PUBLIC_SALEOR_API_URL;
	if (!apiUrl || !orderId) return {};

	// Saleor stores product translations under the base language code ("ar"),
	// while the checkout passes the regional enum ("AR_AE"). Asking for AR_AE
	// resolves to "ar-AE" and returns no translation at all, so use the base.
	const translationLanguageCode = languageCode.split("_")[0];

	try {
		const response = await fetch(apiUrl, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				query: `query OrderLineProductNames($id: ID!, $languageCode: LanguageCodeEnum!) {
	order(id: $id) {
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
				variables: { id: orderId, languageCode: translationLanguageCode },
			}),
		});
		if (!response.ok) return {};

		const body = (await response.json()) as OrderLineProductNamesResponse;
		const names: Record<string, string> = {};
		for (const line of body.data?.order?.lines ?? []) {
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
