"use server";

import * as Checkout from "@/lib/checkout";
import { getWelcomeOffer } from "@/lib/welcomeOffer";
import { getWelcomeOfferEligibility } from "@/lib/welcomeOfferEligibility";
import { applyPromoCode } from "./actions";

export type WelcomeOfferApplyResult =
	| { ok: true; code: string; discount: { amount: number; currency: string } | null }
	| { ok: false; reason: "inactive" | "ineligible" | "no-checkout" | "rejected"; errorKey?: string };

/**
 * Applies the welcome voucher to the visitor's current checkout.
 *
 * Called from the cart's auto-apply component when the visitor armed the offer
 * by seeing the popup, so the code is already in place by the time they reach
 * the cart. Eligibility is re-checked here (server side) rather than trusted
 * from the client, and Saleor re-validates the voucher itself on top of that.
 */
export async function applyWelcomeOffer({
	channel,
	locale,
}: {
	channel: string;
	locale: string;
}): Promise<WelcomeOfferApplyResult> {
	const offer = getWelcomeOffer();
	if (!offer) {
		return { ok: false, reason: "inactive" };
	}

	const eligibility = await getWelcomeOfferEligibility();
	if (!eligibility.eligible) {
		return { ok: false, reason: "ineligible" };
	}

	let checkoutId = await Checkout.getIdFromCookies(channel);
	if (!checkoutId) {
		const created = await Checkout.findOrCreate({ channel, locale });
		if (!created?.id) {
			return { ok: false, reason: "no-checkout" };
		}
		await Checkout.saveIdToCookie(channel, created.id);
		checkoutId = created.id;
	}

	const result = await applyPromoCode(checkoutId, offer.code);
	if (!result.ok) {
		return { ok: false, reason: "rejected", errorKey: result.error };
	}

	return { ok: true, code: result.voucherCode ?? offer.code, discount: result.discount ?? null };
}
