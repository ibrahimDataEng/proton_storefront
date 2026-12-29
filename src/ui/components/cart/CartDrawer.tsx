"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { Loader2, ShoppingBag, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { CartDrawerLine, type CartDrawerLineData } from "./CartDrawerLine";
import { useCartDrawer } from "./cartDrawerStore";
import { formatMoney } from "@/lib/utils";
import { LinkWithChannel } from "@/ui/atoms/LinkWithChannel";

export interface CartDrawerProps {
	checkoutId: string | null;
	lines: CartDrawerLineData[];
	totalPrice: { amount: number; currency: string } | null;
}

/**
 * Side cart ("mini cart"). Opens when a product is added or when the bag is
 * pressed, shows the current lines and the total, and offers the two exits the
 * shopper needs: view the cart page, or keep shopping.
 *
 * Cart contents come from the server layout (same checkout read the header
 * badge uses), so every cart server action — add, quantity, remove — refreshes
 * this drawer through the existing revalidatePath("/", "layout") call.
 */
export function CartDrawer({ checkoutId, lines, totalPrice }: CartDrawerProps) {
	const { isOpen, close, reason } = useCartDrawer();
	const t = useTranslations("cartDrawer");
	const tCart = useTranslations("cart");
	const locale = useLocale();
	const isRtl = locale === "ar";
	const panelRef = useRef<HTMLDivElement>(null);
	const previouslyFocusedRef = useRef<HTMLElement | null>(null);

	const [pendingAdd, setPendingAdd] = useState(false);
	const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
	const subtotal = lines.reduce((sum, line) => sum + line.totalPrice.amount, 0);
	const currency = totalPrice?.currency ?? lines[0]?.totalPrice.currency ?? "AED";
	const discount = totalPrice ? Math.max(0, Number((subtotal - totalPrice.amount).toFixed(2))) : 0;

	// A fresh add opens the drawer from the server action's response, so the cart
	// props can be one render behind. Show "adding" instead of a false empty cart
	// until the refreshed lines arrive (with a hard stop so it can never stick).
	useEffect(() => {
		if (!isOpen) {
			setPendingAdd(false);
			return;
		}
		if (reason === "add" && lines.length === 0) {
			setPendingAdd(true);
			const timer = setTimeout(() => setPendingAdd(false), 6000);
			return () => clearTimeout(timer);
		}
		setPendingAdd(false);
	}, [isOpen, reason, lines.length]);

	// Body scroll lock + focus handling (same contract as AuthModal)
	useEffect(() => {
		if (!isOpen) return;
		previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		panelRef.current?.focus();
		return () => {
			document.body.style.overflow = previousOverflow;
			previouslyFocusedRef.current?.focus?.();
		};
	}, [isOpen]);

	// Escape closes, Tab is trapped inside the panel
	const handleKeyDown = useCallback(
		(event: React.KeyboardEvent) => {
			if (event.key === "Escape") {
				close();
				return;
			}
			if (event.key !== "Tab") return;

			const panel = panelRef.current;
			if (!panel) return;

			const focusable = Array.from(
				panel.querySelectorAll<HTMLElement>(
					'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
				),
			).filter((element) => !element.hasAttribute("disabled"));

			const first = focusable[0];
			const last = focusable[focusable.length - 1];

			if (event.shiftKey && document.activeElement === first) {
				event.preventDefault();
				last?.focus();
			} else if (!event.shiftKey && document.activeElement === last) {
				event.preventDefault();
				first?.focus();
			}
		},
		[close],
	);

	return (
		<AnimatePresence>
			{isOpen && (
				<>
					<m.div
						key="cart-drawer-backdrop"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.2 }}
						className="fixed inset-0 z-[69] bg-black/50 backdrop-blur-sm"
						onClick={close}
						aria-hidden="true"
					/>

					<m.div
						key="cart-drawer-panel"
						ref={panelRef}
						tabIndex={-1}
						role="dialog"
						aria-modal="true"
						aria-labelledby="cart-drawer-title"
						initial={{ x: isRtl ? "-100%" : "100%" }}
						animate={{ x: 0 }}
						exit={{ x: isRtl ? "-100%" : "100%" }}
						transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
						onKeyDown={handleKeyDown}
						className="fixed inset-y-0 end-0 z-[70] flex w-full max-w-[26rem] flex-col bg-surface-base shadow-elevated focus:outline-none"
						data-testid="CartDrawer"
					>
						{/* Header */}
						<div className="flex items-start justify-between gap-3 border-b border-line-subtle px-4 py-4">
							<div>
								<h2 id="cart-drawer-title" className="text-base font-semibold text-content-primary">
									{t("title")}
								</h2>
								{itemCount > 0 ? (
									<p className="mt-0.5 text-sm text-content-secondary">
										{t("itemsCount", { count: itemCount })}
									</p>
								) : null}
							</div>
							<button
								type="button"
								onClick={close}
								aria-label={t("close")}
								className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-content-secondary transition-colors hover:bg-surface-sunken hover:text-content-primary"
							>
								<X className="h-5 w-5" aria-hidden="true" />
							</button>
						</div>

						{/* Lines / pending add / empty state */}
						{lines.length === 0 ? (
							pendingAdd ? (
								<div className="flex flex-1 items-center justify-center gap-2 px-6 text-sm text-content-secondary">
									<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
									<span>{t("adding")}</span>
								</div>
							) : (
								<div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
									<ShoppingBag className="h-12 w-12 text-content-secondary" aria-hidden="true" />
									<p className="text-base font-semibold text-content-primary">{tCart("emptyTitle")}</p>
									<p className="text-sm text-content-secondary">{tCart("emptySubtitle")}</p>
								</div>
							)
						) : (
							<ul className="flex-1 divide-y divide-line-subtle overflow-y-auto overscroll-contain">
								{lines.map((line) => (
									<CartDrawerLine key={line.id} line={line} checkoutId={checkoutId} />
								))}
							</ul>
						)}

						{/* Totals + exits */}
						<div className="border-t border-line-subtle px-4 py-4">
							{lines.length > 0 && totalPrice ? (
								<div className="space-y-2 text-sm">
									<div className="flex items-center justify-between">
										<span className="text-content-secondary">{tCart("subtotal")}</span>
										<span className="font-medium text-content-primary">
											{formatMoney(subtotal, currency)}
										</span>
									</div>
									{discount > 0 ? (
										<div className="flex items-center justify-between">
											<span className="text-content-secondary">{tCart("discount")}</span>
											<span className="font-medium text-brand-primary">
												−{formatMoney(discount, currency)}
											</span>
										</div>
									) : null}
									<div className="flex items-center justify-between">
										<span className="font-semibold text-content-primary">{tCart("grandTotal")}</span>
										<span className="text-base font-bold text-brand-primary">
											{formatMoney(totalPrice.amount, totalPrice.currency)}
										</span>
									</div>
									<p className="text-end text-xs text-content-secondary">{tCart("taxIncluded")}</p>
								</div>
							) : null}

							<div className="mt-4 flex flex-col gap-2">
								{lines.length > 0 ? (
									<LinkWithChannel
										href="/cart"
										onClick={close}
										className="inline-flex h-11 items-center justify-center rounded-md bg-brand-primary px-5 text-base font-medium text-content-inverse transition-colors hover:bg-brand-primary/90"
										data-testid="CartDrawerViewCart"
									>
										{t("viewCart")}
									</LinkWithChannel>
								) : null}
								<button
									type="button"
									onClick={close}
									className="inline-flex h-11 items-center justify-center rounded-md border border-line-default bg-surface-raised px-5 text-base font-medium text-content-primary transition-colors hover:bg-surface-sunken"
									data-testid="CartDrawerContinue"
								>
									{t("continueShopping")}
								</button>
							</div>
						</div>
					</m.div>
				</>
			)}
		</AnimatePresence>
	);
}
