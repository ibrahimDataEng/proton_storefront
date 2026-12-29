import { cookies } from "next/headers";
import { COOKIE_ACCESS_TOKEN } from "./cookies";
import { decodeJwtPayload, isExpired } from "./jwt";

/**
 * The signed-in customer's email, or null when the visitor is a guest (no
 * access-token cookie, or an expired one). Server-side only.
 *
 * Used by the welcome offer: the discount is for registered accounts, and
 * Saleor records the redemption against the checkout email, so the account
 * email is what has to match.
 */
export async function getSignedInEmail(): Promise<string | null> {
	const token = (await cookies()).get(COOKIE_ACCESS_TOKEN)?.value;
	if (!token || isExpired(token)) {
		return null;
	}
	try {
		const email = decodeJwtPayload(token).email;
		return typeof email === "string" ? email : "";
	} catch {
		return null;
	}
}
