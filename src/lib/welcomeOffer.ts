/**
 * Welcome-offer configuration — "20% off your first order" for new customers.
 *
 * The offer is driven entirely by env vars, so it ships dark until the voucher
 * exists in Saleor and the deployment env is set, and the end date can be
 * changed (plus a container restart) without rebuilding the image:
 *
 *   WELCOME_OFFER_ENABLED=true
 *   WELCOME_OFFER_CODE=WELCOME20          # the voucher code created in the dashboard
 *   WELCOME_OFFER_PERCENT=20              # what the popup advertises (default 20)
 *   WELCOME_OFFER_ENDS_AT=2027-01-15T20:59:59Z   # optional; drives the countdown
 *
 * These are deliberately NOT `NEXT_PUBLIC_`: a server component reads them at
 * request time and hands the values to the popup as props.
 */
export type WelcomeOffer = {
	code: string;
	percent: number;
	/** ISO timestamp for the countdown, or null when the offer has no end date. */
	endsAt: string | null;
};

const DEFAULT_PERCENT = 20;

function parsePercent(raw: string | undefined): number {
	const parsed = Number.parseInt((raw ?? "").trim(), 10);
	if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 90) {
		return DEFAULT_PERCENT;
	}
	return parsed;
}

/**
 * The configured offer, or null when it is switched off, unconfigured, misconfigured
 * or already over. Callers render nothing for null — a broken config must never
 * advertise a discount that checkout would reject.
 */
export function getWelcomeOffer(now: Date = new Date()): WelcomeOffer | null {
	if ((process.env.WELCOME_OFFER_ENABLED ?? "").trim().toLowerCase() !== "true") {
		return null;
	}

	const code = (process.env.WELCOME_OFFER_CODE ?? "").trim();
	if (!code) {
		return null;
	}

	const endsAtRaw = (process.env.WELCOME_OFFER_ENDS_AT ?? "").trim();
	let endsAt: string | null = null;
	if (endsAtRaw) {
		const parsed = new Date(endsAtRaw);
		// An unparseable date must not silently turn into an open-ended offer.
		if (Number.isNaN(parsed.getTime())) {
			return null;
		}
		if (parsed.getTime() <= now.getTime()) {
			return null;
		}
		endsAt = parsed.toISOString();
	}

	return { code, percent: parsePercent(process.env.WELCOME_OFFER_PERCENT), endsAt };
}

/**
 * The configured code regardless of whether the offer is currently active —
 * used to recognise the welcome voucher on a checkout that already carries it
 * (e.g. after the end date passed, or after the offer was switched off).
 */
export function getConfiguredWelcomeOfferCode(): string | null {
	const code = (process.env.WELCOME_OFFER_CODE ?? "").trim();
	return code ? code.toUpperCase() : null;
}

/** True when `code` is the configured welcome voucher code (case-insensitive). */
export function isWelcomeOfferCode(code: string | null | undefined): boolean {
	const configured = getConfiguredWelcomeOfferCode();
	return Boolean(configured && code && code.trim().toUpperCase() === configured);
}
