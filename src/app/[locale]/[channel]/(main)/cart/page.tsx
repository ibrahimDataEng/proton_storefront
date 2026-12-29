import { Suspense } from "react";
import { ShoppingBag } from "lucide-react";
import { getTranslations } from "next-intl/server";
import * as Checkout from "@/lib/checkout";
import { Container } from "@/ui/components/Container";
import { LinkWithChannel } from "@/ui/atoms/LinkWithChannel";
import { CartLineItem } from "@/ui/components/cart/CartLineItem";
import { OrderSummary } from "@/ui/components/cart/OrderSummary";
import { CartRecommendations, CartRecommendationsSkeleton } from "@/ui/components/cart/CartRecommendations";
import { SavedForLater } from "@/ui/components/cart/SavedForLater";
import { WelcomeOfferAutoApply } from "@/ui/components/welcome-offer/WelcomeOfferAutoApply";
import { EmptyState } from "@/ui/components/EmptyState";
import { getWelcomeOffer, isWelcomeOfferCode } from "@/lib/welcomeOffer";
import { getWelcomeOfferEligibility } from "@/lib/welcomeOfferEligibility";

export const metadata = {
	title: "Shopping Cart · Tawasi Plus",
};

export default async function Page(props: { params: Promise<{ channel: string; locale: string }> }) {
	const params = await props.params;
	const { channel, locale } = params;
	const t = await getTranslations("cart");

	const checkoutId = await Checkout.getIdFromCookies(channel);
	// Read-only: page.tsx renders as a Server Component and cannot write
	// cookies, so we use find() (not findOrCreate()) — mirrors CartNavItem.tsx
	const found = checkoutId ? await Checkout.find(checkoutId, locale) : null;
	// A checkout with an associated order was completed — treat as stale/empty
	const hasOrder = !!(found as unknown as { order?: { id: string } })?.order?.id;
	const checkout = hasOrder ? null : found;
	const resolvedCheckoutId = checkout?.id ?? checkoutId;

	if (!checkout || checkout.lines.length < 1) {
		return (
			<main className="min-h-[calc(100vh-4rem)] py-10">
				<Container>
					<EmptyState
						icon={<ShoppingBag size={64} aria-hidden="true" />}
						title={t("emptyTitle")}
						subtitle={t("emptySubtitle")}
						action={
							<LinkWithChannel
								href="/"
								className="mt-2 inline-flex h-12 items-center justify-center rounded-md bg-brand-primary px-6 text-base font-medium text-content-inverse transition-colors hover:bg-brand-primary/90"
							>
								{t("exploreProducts")}
							</LinkWithChannel>
						}
					/>

					<SavedForLater channel={channel} locale={locale} />

					<Suspense fallback={<CartRecommendationsSkeleton />}>
						<CartRecommendations
							channel={channel}
							locale={locale}
							categorySlugs={[]}
							excludeProductIds={[]}
						/>
					</Suspense>
				</Container>
			</main>
		);
	}

	const categorySlugs = [
		...new Set(
			checkout.lines
				.map((line) => line.variant.product.category?.slug)
				.filter((slug): slug is string => Boolean(slug)),
		),
	];

	const cartProductIds = checkout.lines.map((line) => line.variant.product.id);

	// The popup arms the offer in localStorage; this applies it to the cart the
	// first time the visitor lands here with items and no voucher yet.
	const welcomeOffer = getWelcomeOffer();
	const welcomeOfferEligibility = welcomeOffer ? await getWelcomeOfferEligibility() : null;
	const welcomeOfferMode =
		welcomeOfferEligibility?.eligible === true
			? ("claim" as const)
			: welcomeOfferEligibility?.reason === "guest"
				? ("invite" as const)
				: null;

	return (
		<main className="min-h-[calc(100vh-4rem)] py-10">
			<Container>
				<h1 className="mb-8 text-2xl font-semibold text-content-primary">{t("title")}</h1>

				{welcomeOffer && welcomeOfferMode && (
					<WelcomeOfferAutoApply
						code={welcomeOffer.code}
						channel={channel}
						locale={locale}
						hasLines={checkout.lines.length > 0}
						hasVoucher={Boolean(checkout.voucherCode)}
						welcomeVoucherApplied={isWelcomeOfferCode(checkout.voucherCode)}
						mode={welcomeOfferMode}
					/>
				)}

				<div className="grid gap-8 lg:grid-cols-12">
					{/* Cart lines */}
					<div className="lg:col-span-8">
						<div className="space-y-4" data-testid="CartProductList">
							{checkout.lines.map((line) => (
								<CartLineItem key={line.id} line={line} checkoutId={resolvedCheckoutId} />
							))}
						</div>
					</div>

					{/* Order summary */}
					<div className="lg:col-span-4">
						<OrderSummary
							channel={channel}
							lines={checkout.lines}
							totalPrice={checkout.totalPrice.gross}
							checkoutId={resolvedCheckoutId}
							appliedVoucherCode={checkout.voucherCode}
							discount={checkout.discount}
						/>
					</div>
				</div>

				<SavedForLater channel={channel} locale={locale} />

				<Suspense fallback={<CartRecommendationsSkeleton />}>
					<CartRecommendations
						channel={channel}
						locale={locale}
						categorySlugs={categorySlugs}
						excludeProductIds={cartProductIds}
					/>
				</Suspense>
			</Container>
		</main>
	);
}
