import { cache } from "react";
import { executeGraphQL } from "@/lib/graphql";
import { CustomerOrderCountDocument } from "@/gql/graphql";

/**
 * Whether this visitor may use the welcome offer.
 *
 * "First order only" cannot be expressed as a Saleor promotion rule on this
 * backend (the live schema's OrderPredicateInput has no customer / order-count
 * predicate), so the storefront does the part it can do honestly:
 *
 *   - signed in, no orders  → eligible
 *   - signed in, has orders → NOT eligible (popup hidden, code refused)
 *   - signed out (guest)    → eligible, because a guest checkout carries no order
 *     history we may read. Saleor still enforces "once per customer" per email
 *     for the voucher itself (applyOncePerCustomer), which is the only identity a
 *     guest has.
 *   - check failed          → not eligible (fail closed: never advertise a
 *     discount to a known returning customer because Saleor blipped)
 *
 * `cache()` keeps this to one Saleor query per request even though both the
 * layout (popup) and the cart page (auto-apply) ask for it.
 */
export type WelcomeOfferEligibility =
	| { eligible: true; reason: "guest" | "no-orders" }
	| { eligible: false; reason: "has-orders" | "unavailable" };

export const getWelcomeOfferEligibility = cache(async (): Promise<WelcomeOfferEligibility> => {
	try {
		const { me } = await executeGraphQL(CustomerOrderCountDocument, { cache: "no-cache" });
		if (!me) {
			return { eligible: true, reason: "guest" };
		}
		const orderCount = me.orders?.totalCount ?? 0;
		return orderCount > 0 ? { eligible: false, reason: "has-orders" } : { eligible: true, reason: "no-orders" };
	} catch {
		return { eligible: false, reason: "unavailable" };
	}
});
