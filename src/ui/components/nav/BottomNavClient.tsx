"use client";

import { usePathname, useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Home, LayoutGrid, ShoppingBag, User, ShoppingCart } from "lucide-react";
import clsx from "clsx";
import { LinkWithChannel } from "@/ui/atoms/LinkWithChannel";
import { useAuth } from "@/ui/context/AuthContext";
import { useCartDrawer } from "@/ui/components/cart/cartDrawerStore";

type NavPage = "home" | "categories" | "products" | "account" | "cart";

function getActivePage(pathname: string, channel: string): NavPage {
	const stripped = pathname.replace(`/${channel}`, "");
	const parts = stripped.split("/").filter(Boolean);
	const page = parts[1] ?? "";

	if (page === "products") return "products";
	if (page === "account") return "account";
	if (page === "cart") return "cart";
	if (page === "categories") return "categories";
	return "home";
}

export function BottomNavClient({ cartLineCount = 0 }: { cartLineCount?: number }) {
	const t = useTranslations("bottomNav");
	const pathname = usePathname();
	const { channel } = useParams<{ channel: string }>();
	const { isLoggedIn, openAuthModal } = useAuth();
	const openCartDrawer = useCartDrawer((state) => state.open);

	const activePage = getActivePage(pathname, channel ?? "default-channel");

	const iconCls = (active: boolean) =>
		clsx("h-[22px] w-[22px] shrink-0", active ? "text-brand-primary" : "text-content-secondary");

	const labelCls = (active: boolean) =>
		clsx(
			"mt-0.5 text-[10px] leading-none",
			active ? "font-semibold text-brand-primary" : "text-content-secondary",
		);

	const itemCls = "flex flex-1 flex-col items-center justify-center gap-0.5 py-2";

	return (
		<nav
			className="fixed bottom-0 left-0 right-0 z-50 flex items-stretch border-t border-line-subtle bg-surface-base md:hidden"
			style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
			aria-label="Bottom navigation"
		>
			{/* Home */}
			<LinkWithChannel href="/" className={itemCls}>
				<Home className={iconCls(activePage === "home")} />
				<span className={labelCls(activePage === "home")}>{t("home")}</span>
			</LinkWithChannel>

			{/* Categories → /categories page */}
			<LinkWithChannel href="/categories" className={itemCls}>
				<LayoutGrid className={iconCls(activePage === "categories")} />
				<span className={labelCls(activePage === "categories")}>{t("categories")}</span>
			</LinkWithChannel>

			{/* Shop */}
			<LinkWithChannel href="/products" className={itemCls}>
				<ShoppingBag className={iconCls(activePage === "products")} />
				<span className={labelCls(activePage === "products")}>{t("shop")}</span>
			</LinkWithChannel>

			{/* Account — accent reflects isLoggedIn (matches UserMenu's brand-primary
			    logged-in treatment), not route-active state, so it's visible from any
			    tab once logged in. The logged-out branch below is untouched, so a stale
			    "account" route can never render accented while actually logged out. */}
			{isLoggedIn ? (
				<LinkWithChannel href="/account" className={itemCls}>
					<User className={iconCls(true)} />
					<span className={labelCls(true)}>{t("account")}</span>
				</LinkWithChannel>
			) : (
				<button type="button" onClick={() => openAuthModal("login")} className={itemCls}>
					<User className={iconCls(false)} />
					<span className={labelCls(false)}>{t("account")}</span>
				</button>
			)}

			{/* Cart — badge count fetched server-side in (main)/layout.tsx (same
			    checkout read CartNavItem uses) and passed down as a prop, so it
			    updates via the existing revalidatePath("/", "layout") call already
			    triggered by every cart-mutating server action. */}
			<LinkWithChannel
				href="/cart"
				className={itemCls}
				aria-haspopup="dialog"
				onClick={(event) => {
					if (activePage === "cart") return;
					if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
					event.preventDefault();
					openCartDrawer();
				}}
			>
				<span className="relative">
					<ShoppingCart className={iconCls(activePage === "cart")} />
					{cartLineCount > 0 && (
						<span
							className={clsx(
								"absolute -top-1 flex h-4 items-center justify-center rounded-full bg-brand-primary px-0.5 text-[10px] font-semibold leading-none text-content-inverse",
								cartLineCount > 9 ? "-end-2 min-w-[1rem]" : "-end-1 w-4",
							)}
						>
							{cartLineCount}
							<span className="sr-only"> item{cartLineCount > 1 ? "s" : ""} in cart</span>
						</span>
					)}
				</span>
				<span className={labelCls(activePage === "cart")}>{t("cart")}</span>
			</LinkWithChannel>
		</nav>
	);
}
