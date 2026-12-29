import * as Checkout from "@/lib/checkout";
import { CartNavButton } from "@/ui/components/cart/CartNavButton";

export const CartNavItem = async ({ channel, locale }: { channel: string; locale: string }) => {
	const checkoutId = await Checkout.getIdFromCookies(channel);
	const checkout = checkoutId ? await Checkout.find(checkoutId, locale) : null;

	const lineCount = checkout ? checkout.lines.reduce((result, line) => result + line.quantity, 0) : 0;

	return <CartNavButton lineCount={lineCount} />;
};
