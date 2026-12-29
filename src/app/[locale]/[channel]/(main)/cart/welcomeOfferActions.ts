"use server";

import { applyPromoCode, removePromoCode } from "./actions";
import * as Checkout from "@/lib/checkout";
import { getConfiguredWelcomeOfferCode, getWelcomeOffer, isWelcomeOfferCode } from "@/lib/welcomeOffer";
import { getWelcomeOfferEligibility } from "@/lib/welcomeOfferEligibility";

export type WelcomeOfferApplyResult =
	| { ok: true; code: string; discount: { amount: number; currency: string } | null }
	| { ok: false; reason: "inactive" | "ineligible" | "no-checkout" | "rejected"; errorKey?: string };

/**
 * Applies the welcome voucher to the visitor's current checkout.
 *
 * Called from the cart's auto-apply component when an eligible (signed-in, no
 * orders) customer has seen the popup. Eligibility is re-checked here rather
 * than trusted from the client, and Saleor re-validates the voucher on top.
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

export type WelcomeOfferRemoveResult = { ok: boolean; removed: boolean };

/**
 * Removes the welcome voucher from the checkout when it no longer belongs there
 * — the visitor is a guest (the discount is accounts-only), or their account
 * already has orders. Belt and braces for a voucher applied before sign-out or
 * before the account rule existed.
 */
export async function removeWelcomeOffer({
	channel,
	locale,
}: {
	channel: string;
	locale: string;
}): Promise<WelcomeOfferRemoveResult> {
	const configured = getConfiguredWelcomeOfferCode();
	if (!configured) {
		return { ok: true, removed: false };
	}

	const checkoutId = await Checkout.getIdFromCookies(channel);
	if (!checkoutId) {
		return { ok: true, removed: false };
	}

	const checkout = await Checkout.find(checkoutId, locale);
	if (!checkout || !isWelcomeOfferCode(checkout.voucherCode)) {
		return { ok: true, removed: false };
	}

	const eligibility = await getWelcomeOfferEligibility();
	if (eligibility.eligible) {
		return { ok: true, removed: false };
	}

	const result = await removePromoCode(checkoutId, checkout.voucherCode ?? configured);
	return { ok: result.ok, removed: result.ok };
}
