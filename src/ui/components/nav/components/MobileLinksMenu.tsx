"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, m } from "framer-motion";
import {
	Briefcase,
	ChevronLeft,
	ChevronRight,
	Info,
	MenuIcon,
	MessageCircle,
	Store,
	Truck,
} from "lucide-react";
import { LinkWithChannel } from "@/ui/atoms/LinkWithChannel";
import { useClickOutside } from "@/ui/hooks/useClickOutside";

const LINKS = [
	{ href: "/pages/wholesale", labelKey: "wholesale", icon: Store },
	{ href: "/pages/become-supplier", labelKey: "supplier", icon: Truck },
	{ href: "/pages/careers", labelKey: "careers", icon: Briefcase },
	{ href: "/pages/contact-us", labelKey: "contact", icon: MessageCircle },
	{ href: "/pages/about", labelKey: "about", icon: Info },
] as const;

/** Mobile-only popup listing the 4 static pages not reachable from BottomNavClient. */
export function MobileLinksMenu() {
	const locale = useLocale();
	const t = useTranslations("nav");
	const isRtl = locale === "ar";

	const [open, setOpen] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);
	useClickOutside(containerRef as React.RefObject<HTMLDivElement>, () => setOpen(false), open);

	const Chevron = isRtl ? ChevronLeft : ChevronRight;

	useEffect(() => {
		if (!open) return;

		function onKeyDown(e: KeyboardEvent) {
			if (e.key === "Escape") setOpen(false);
		}

		document.addEventListener("keydown", onKeyDown);
		return () => document.removeEventListener("keydown", onKeyDown);
	}, [open]);

	return (
		<div ref={containerRef} className="relative md:hidden">
			<button
				type="button"
				onClick={() => setOpen((o) => !o)}
				aria-label={t("openMenu")}
				aria-haspopup="true"
				aria-expanded={open}
				className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line-default bg-surface-sunken text-content-secondary transition-colors hover:border-brand-primary hover:text-brand-primary"
			>
				<MenuIcon className="h-4 w-4 shrink-0" aria-hidden />
			</button>

			<AnimatePresence>
				{open && (
					<m.div
						initial={{ opacity: 0, y: -6, scale: 0.98 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: -6, scale: 0.98 }}
						transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
						style={{ transformOrigin: isRtl ? "top left" : "top right" }}
						className="absolute end-0 top-full z-40 mt-2 w-64 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-line-subtle bg-surface-base shadow-elevated"
						role="menu"
						aria-label={t("openMenu")}
					>
						<div className="flex items-center gap-2 px-4 pb-1.5 pt-3.5">
							<span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-accent" />
							<p
								className={`text-[11px] font-semibold text-content-secondary ${
									isRtl ? "" : "uppercase tracking-[0.14em]"
								}`}
							>
								{t("pagesMenu")}
							</p>
						</div>
						<ul className="pb-2">
							{LINKS.map((link, index) => {
								const Icon = link.icon;
								return (
									<li key={link.href} className={index > 0 ? "border-t border-line-subtle/70" : undefined}>
										<LinkWithChannel
											href={link.href}
											role="menuitem"
											onClick={() => setOpen(false)}
											className="group flex items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-surface-raised focus-visible:bg-surface-raised focus-visible:outline-none"
										>
											<span
												aria-hidden
												className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary transition-colors group-hover:bg-brand-primary group-hover:text-content-inverse group-focus-visible:bg-brand-primary group-focus-visible:text-content-inverse"
											>
												<Icon className="h-4 w-4" />
											</span>
											<span className="flex-1 text-[15px] font-medium text-content-primary transition-colors group-hover:text-brand-primary">
												{t(link.labelKey)}
											</span>
											<Chevron
												aria-hidden
												className={`h-4 w-4 shrink-0 text-content-secondary/50 transition-transform ${
													isRtl ? "group-hover:-translate-x-0.5" : "group-hover:translate-x-0.5"
												}`}
											/>
										</LinkWithChannel>
									</li>
								);
							})}
						</ul>
					</m.div>
				)}
			</AnimatePresence>
		</div>
	);
}
