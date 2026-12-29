import { type ReactNode } from "react";
import { Footer } from "@/ui/components/Footer";
import { Header } from "@/ui/components/Header";
import { HeaderWrapper } from "@/ui/components/HeaderWrapper";
import { TopBar } from "@/ui/components/nav/TopBar";
import { BottomNavClient } from "@/ui/components/nav/BottomNavClient";
import { CartDrawer } from "@/ui/components/cart/CartDrawer";
import { WelcomeOfferModal } from "@/ui/components/welcome-offer/WelcomeOfferModal";
import { getHrefForVariant } from "@/lib/utils";
import { getWelcomeOffer } from "@/lib/welcomeOffer";
import { getWelcomeOfferEligibility } from "@/lib/welcomeOfferEligibility";
import * as Checkout from "@/lib/checkout";

export const metadata = {
	title: "Tawasi Plus",
	description:
		"Tawasi Plus Store is a leading online retailer offering a wide range of products like nuts, dried fruits, coffee, spices and more at competitive prices. Shop with confidence and enjoy fast shipping and excellent customer service.",
};

export default async function RootLayout(props: {
	children: ReactNode;
	params: Promise<{ locale: string; channel: string }>;
}) {
	const { locale, channel } = await props.params;

	const checkoutId = await Checkout.getIdFromCookies(channel);
	const found = checkoutId ? await Checkout.find(checkoutId, locale) : null;
	// A checkout with an associated order was completed — treat it as empty,
	// exactly like the cart page does.
	const hasOrder = !!(found as unknown as { order?: { id: string } })?.order?.id;
	const checkout = hasOrder ? null : found;

	const cartLineCount = checkout ? checkout.lines.reduce((result, line) => result + line.quantity, 0) : 0;

	// Welcome offer (20% off a new customer's first order). Dark unless the
	// deployment env configures it; never shown to a signed-in customer who has
	// already ordered.
	const welcomeOffer = getWelcomeOffer();
	const welcomeOfferEligibility = welcomeOffer ? await getWelcomeOfferEligibility() : null;
	// Guests are invited to open an account; only a signed-in customer with no
	// orders is handed the code.
	const welcomeOfferMode =
		welcomeOfferEligibility?.eligible === true
			? ("claim" as const)
			: welcomeOfferEligibility?.reason === "guest"
				? ("invite" as const)
				: null;

	// Same checkout read feeds the cart drawer, so it never costs an extra query.
	const drawerLines = (checkout?.lines ?? []).map((line) => {
		const product = line.variant.product;
		const unitPrice = line.variant.pricing?.price?.gross ?? null;
		return {
			id: line.id,
			name: product.translation?.name || product.name,
			variantName:
				line.variant.name && line.variant.name !== line.variant.id ? line.variant.name : null,
			href: getHrefForVariant({ productSlug: product.slug, variantId: line.variant.id }),
			thumbnailUrl: product.thumbnail?.url ?? null,
			thumbnailAlt: product.thumbnail?.alt ?? null,
			quantity: line.quantity,
			unitPrice: unitPrice ? { amount: unitPrice.amount, currency: unitPrice.currency } : null,
			totalPrice: {
				amount: line.totalPrice.gross.amount,
				currency: line.totalPrice.gross.currency,
			},
		};
	});

	return (
		<>
			<TopBar />
			<HeaderWrapper>
				<Header channel={channel} locale={locale} />
			</HeaderWrapper>
			{/* pt accounts for header (64px) + topbar (0 or 36px via CSS variable) */}
			{/* pb-16 md:pb-0 accounts for mobile bottom nav bar (64px) */}
			<div
				className="flex min-h-[calc(100dvh-64px)] flex-col pb-16 md:pb-0"
				style={{ paddingTop: "calc(64px + var(--topbar-height, 0px))" }}
			>
				<main className="flex-1">{props.children}</main>
				<Footer channel={channel} locale={locale} />
			</div>

			{/* Mobile bottom navigation bar */}
			<BottomNavClient cartLineCount={cartLineCount} />

			{/* Side cart — opened by the bag (header / bottom bar) or after an add */}
			{welcomeOffer && welcomeOfferMode && (
				<WelcomeOfferModal
					code={welcomeOffer.code}
					percent={welcomeOffer.percent}
					endsAt={welcomeOffer.endsAt}
					mode={welcomeOfferMode}
				/>
			)}

			<CartDrawer
				checkoutId={checkout?.id ?? null}
				lines={drawerLines}
				totalPrice={
					checkout
						? {
								amount: checkout.totalPrice.gross.amount,
								currency: checkout.totalPrice.gross.currency,
							}
						: null
				}
			/>
		</>
	);
}
