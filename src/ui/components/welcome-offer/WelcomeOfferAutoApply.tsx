"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { applyWelcomeOffer } from "@/app/[locale]/[channel]/(main)/cart/welcomeOfferActions";
import { WELCOME_OFFER_ARMED_KEY } from "@/ui/components/welcome-offer/WelcomeOfferModal";

type Note = "ineligible" | "inactive" | "rejected";

/**
 * Applies the welcome voucher once the visitor who saw the popup reaches a cart
 * with items in it — so the discount is already in place instead of asking them
 * to paste a code. Runs at most once per mount, only when the cart has no
 * voucher yet, and the server re-checks eligibility before applying.
 */
export function WelcomeOfferAutoApply({
	code,
	channel,
	locale,
	hasLines,
	hasVoucher,
}: {
	code: string;
	channel: string;
	locale: string;
	hasLines: boolean;
	hasVoucher: boolean;
}) {
	const t = useTranslations("welcomeOffer");
	const [note, setNote] = useState<Note | null>(null);
	const startedRef = useRef(false);

	useEffect(() => {
		if (startedRef.current || !hasLines || hasVoucher) return;

		let armed: string | null = null;
		try {
			armed = window.localStorage.getItem(WELCOME_OFFER_ARMED_KEY);
		} catch {
			return;
		}
		if (armed !== code) return;

		startedRef.current = true;
		try {
			window.localStorage.removeItem(WELCOME_OFFER_ARMED_KEY);
		} catch {
			// Non-fatal: worst case it tries once more on the next cart visit.
		}

		void (async () => {
			try {
				const result = await applyWelcomeOffer({ channel, locale });
				if (!result.ok) {
					setNote(result.reason === "ineligible" ? "ineligible" : result.reason === "inactive" ? "inactive" : "rejected");
				}
			} catch {
				setNote("rejected");
			}
		})();
	}, [channel, code, hasLines, hasVoucher, locale]);

	if (!note) return null;

	return (
		<p
			role="status"
			className="mb-4 rounded-xl border border-line-subtle bg-surface-sunken px-4 py-3 text-sm text-content-secondary"
		>
			{note === "ineligible"
				? t("noteIneligible")
				: note === "inactive"
					? t("noteInactive")
					: t("noteRejected")}
		</p>
	);
}
