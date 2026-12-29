import { cache } from "react";
import { executeGraphQL } from "@/lib/graphql";
import { getSignedInEmail } from "@/lib/auth/session";
import { CustomerOrderCountDocument } from "@/gql/graphql";

/**
 * Whether this visitor may see and use the welcome offer.
 *
 * The offer is for registered accounts only (owner decision, 2026-12-29):
 *
 *   - guest                     → NOT eligible; the popup invites them to create
 *     an account instead of handing out a code, and the cart/checkout refuse the
 *     code outright.
 *   - signed in, no orders      → eligible. A customer who already redeemed has
 *     at least one order, so they never see the popup or get the code again.
 *   - signed in, has orders     → NOT eligible.
 *   - check failed              → NOT eligible (fail closed).
 *
 * `cache()` keeps this to one Saleor query per request even though the layout
 * (popup) and the cart page (auto-apply/remove) both ask for it.
 */
export type WelcomeOfferEligibility =
	| { eligible: true; reason: "no-orders"; email: string }
	| { eligible: false; reason: "guest" | "has-orders" | "unavailable" };

export const getWelcomeOfferEligibility = cache(async (): Promise<WelcomeOfferEligibility> => {
	const email = await getSignedInEmail();
	if (email === null) {
		return { eligible: false, reason: "guest" };
	}

	try {
		const { me } = await executeGraphQL(CustomerOrderCountDocument, { cache: "no-cache" });
		if (!me) {
			// Cookie present but Saleor has no user for it (revoked session): treat
			// as a guest rather than as an eligible new customer.
			return { eligible: false, reason: "guest" };
		}
		const orderCount = me.orders?.totalCount ?? 0;
		if (orderCount > 0) {
			return { eligible: false, reason: "has-orders" };
		}
		return { eligible: true, reason: "no-orders", email };
	} catch {
		return { eligible: false, reason: "unavailable" };
	}
});
