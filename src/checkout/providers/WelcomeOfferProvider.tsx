"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * The configured welcome-voucher code, handed to the checkout sub-app from the
 * server page so the promo-code field can refuse it for guests and for a
 * checkout email that is not the account's email.
 */
const WelcomeOfferCodeContext = createContext<string | null>(null);

export const WelcomeOfferProvider = ({
	code,
	children,
}: {
	code: string | null;
	children: ReactNode;
}) => <WelcomeOfferCodeContext.Provider value={code}>{children}</WelcomeOfferCodeContext.Provider>;

export const useWelcomeOfferCode = () => useContext(WelcomeOfferCodeContext);

/** Case-insensitive match of a typed code against the configured welcome code. */
export const matchesWelcomeOfferCode = (
	code: string | null | undefined,
	welcomeCode: string | null,
): boolean => {
	if (!code || !welcomeCode) return false;
	return code.trim().toUpperCase() === welcomeCode.trim().toUpperCase();
};

/**
 * Whether the welcome voucher may sit on this checkout: the customer must be
 * signed in, and the checkout email must be their account email — Saleor
 * records the redemption against the checkout email, so a different address
 * would let the same account redeem twice.
 */
export const isWelcomeVoucherAllowed = (checkout?: {
	email?: string | null;
	user?: { id: string; email?: string | null } | null;
} | null): boolean => {
	if (!checkout?.user?.id) return false;
	const accountEmail = checkout.user.email?.trim().toLowerCase() ?? "";
	const checkoutEmail = checkout.email?.trim().toLowerCase() ?? "";
	if (!accountEmail || !checkoutEmail) return true;
	return accountEmail === checkoutEmail;
};
