"use client";

import { ShoppingBagIcon } from "lucide-react";
import clsx from "clsx";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCartDrawer } from "./cartDrawerStore";
import { LinkWithChannel } from "@/ui/atoms/LinkWithChannel";

/**
 * Header bag. Pressing it opens the cart drawer; it stays a real link to
 * /cart so it still works without JavaScript, opens in a new tab, and does
 * nothing surprising when the shopper is already on the cart page.
 */
export function CartNavButton({ lineCount }: { lineCount: number }) {
	const t = useTranslations("cartDrawer");
	const open = useCartDrawer((state) => state.open);
	const pathname = usePathname();
	const onCartPage = /\/cart\/?$/.test(pathname ?? "");

	return (
		<LinkWithChannel
			href="/cart"
			data-testid="CartNavItem"
			aria-haspopup="dialog"
			className="relative flex items-center"
			onClick={(event) => {
				if (onCartPage) return;
				if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
				event.preventDefault();
				open();
			}}
		>
			<ShoppingBagIcon className="h-6 w-6 shrink-0" aria-hidden="true" />
			{lineCount > 0 ? (
				<div
					className={clsx(
						"absolute bottom-0 right-0 -mb-2 -mr-2 flex h-4 flex-col items-center justify-center rounded bg-content-primary text-xs font-medium text-content-inverse",
						lineCount > 9 ? "w-[3ch]" : "w-[2ch]",
					)}
				>
					{lineCount}
				</div>
			) : null}
			<span className="sr-only">{t("itemsInCart", { count: lineCount })}</span>
		</LinkWithChannel>
	);
}
