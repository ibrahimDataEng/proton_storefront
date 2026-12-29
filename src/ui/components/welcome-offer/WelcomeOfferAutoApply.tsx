"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
	applyWelcomeOffer,
	removeWelcomeOffer,
} from "@/app/[locale]/[channel]/(main)/cart/welcomeOfferActions";
import { WELCOME_OFFER_ARMED_KEY } from "@/ui/components/welcome-offer/WelcomeOfferModal";

type Note = "ineligible" | "inactive" | "rejected" | "accountRequired";

/**
 * Keeps the cart's welcome voucher honest:
 *
 * - eligible customer (signed in, no orders) who has seen the popup → the code
 *   is applied once, automatically, instead of asking them to paste it;
 * - guest, or an account that already ordered → any welcome voucher sitting on
 *   the checkout is removed, because the discount is accounts-only.
 *
 * The server re-checks eligibility before either call, so the client flag is
 * intent, not authority.
 */
export function WelcomeOfferAutoApply({
	code,
	channel,
	locale,
	hasLines,
	hasVoucher,
	welcomeVoucherApplied,
	mode,
}: {
	code: string;
	channel: string;
	locale: string;
	hasLines: boolean;
	hasVoucher: boolean;
	welcomeVoucherApplied: boolean;
	mode: "claim" | "invite";
}) {
	const t = useTranslations("welcomeOffer");
	const [note, setNote] = useState<Note | null>(null);
	const startedRef = useRef(false);

	useEffect(() => {
		if (startedRef.current) return;

		if (mode === "invite") {
			if (!welcomeVoucherApplied) return;
			startedRef.current = true;
			void (async () => {
				try {
					const result = await removeWelcomeOffer({ channel, locale });
					if (result.removed) setNote("accountRequired");
				} catch {
					setNote("rejected");
				}
			})();
			return;
		}

		if (!hasLines || hasVoucher) return;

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
					setNote(
						result.reason === "ineligible"
							? "ineligible"
							: result.reason === "inactive"
								? "inactive"
								: "rejected",
					);
				}
			} catch {
				setNote("rejected");
			}
		})();
	}, [channel, code, hasLines, hasVoucher, locale, mode, welcomeVoucherApplied]);

	if (!note) return null;

	return (
		<p
			role="status"
			className="mb-4 rounded-xl border border-line-subtle bg-surface-sunken px-4 py-3 text-sm text-content-secondary"
		>
			{note === "accountRequired"
				? t("noteAccountRequired")
				: note === "ineligible"
					? t("noteIneligible")
					: note === "inactive"
						? t("noteInactive")
						: t("noteRejected")}
		</p>
	);
}
