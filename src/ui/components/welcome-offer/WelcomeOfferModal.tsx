"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, m } from "framer-motion";
import { Check, Copy, Sparkles, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { LinkWithChannel } from "@/ui/atoms/LinkWithChannel";

/** localStorage keys shared with the cart's auto-apply component. */
export const WELCOME_OFFER_ARMED_KEY = "tawasi:welcome-offer-armed";
const DISMISSED_KEY = "tawasi:welcome-offer-dismissed";

/** A beat after first paint, so the popup does not fight the hero for attention. */
const SHOW_DELAY_MS = 1400;

/**
 * Never interrupt a visitor who is already in the middle of buying, or reading
 * an account/legal page. The offer is announced on browsing pages only.
 */
const SUPPRESSED_PATH_SEGMENTS = [
	"/cart",
	"/checkout",
	"/account",
	"/login",
	"/register",
	"/reset-password",
	"/confirm-account",
	"/pages",
	"/track-order",
];

type Countdown = { days: number; hours: number; minutes: number; seconds: number };

function getCountdown(endsAt: string | null): Countdown | null {
	if (!endsAt) return null;
	const target = new Date(endsAt).getTime();
	if (Number.isNaN(target)) return null;
	const totalSeconds = Math.max(0, Math.floor((target - Date.now()) / 1000));
	return {
		days: Math.floor(totalSeconds / 86400),
		hours: Math.floor((totalSeconds % 86400) / 3600),
		minutes: Math.floor((totalSeconds % 3600) / 60),
		seconds: totalSeconds % 60,
	};
}

function pad(value: number): string {
	return String(value).padStart(2, "0");
}

function TimeChip({ value, label }: { value: number; label: string }) {
	return (
		<div className="min-w-[52px] rounded-xl bg-surface-sunken px-2 py-2 text-center">
			<p className="font-mono text-lg font-semibold leading-none text-content-primary">{pad(value)}</p>
			<p className="mt-1 text-[10px] leading-none text-content-secondary">{label}</p>
		</div>
	);
}

export function WelcomeOfferModal({
	code,
	percent,
	endsAt,
	mode,
}: {
	code: string;
	percent: number;
	endsAt: string | null;
	/** "claim": signed in with no orders, the code is theirs. "invite": a guest, invited to open an account. */
	mode: "claim" | "invite";
}) {
	const t = useTranslations("welcomeOffer");
	const isInvite = mode === "invite";
	const pathname = usePathname();
	const [isOpen, setIsOpen] = useState(false);
	const [copied, setCopied] = useState(false);
	const [countdown, setCountdown] = useState<Countdown | null>(() => getCountdown(endsAt));
	const panelRef = useRef<HTMLDivElement>(null);
	const previouslyFocusedRef = useRef<HTMLElement | null>(null);
	const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	// Dismissal is remembered per offer configuration, so a changed code or end
	// date re-announces itself instead of being hidden by an old dismissal.
	const offerKey = `${code}:${endsAt ?? "open"}`;

	const dismiss = useCallback(() => {
		setIsOpen(false);
		try {
			window.localStorage.setItem(`${DISMISSED_KEY}:${mode}`, offerKey);
		} catch {
			// Private mode / storage disabled: the popup simply shows again next visit.
		}
	}, [mode, offerKey]);

	const suppressed = SUPPRESSED_PATH_SEGMENTS.some((segment) => pathname?.includes(segment) ?? false);

	useEffect(() => {
		if (suppressed) return;
		let dismissed = false;
		try {
			dismissed = window.localStorage.getItem(`${DISMISSED_KEY}:${mode}`) === offerKey;
		} catch {
			dismissed = false;
		}
		if (dismissed) return;

		const timer = setTimeout(() => {
			setIsOpen(true);
			// Seeing the offer is the intent to use it: arm the cart so the code
			// applies itself there (see WelcomeOfferAutoApply).
			if (isInvite) return;
			try {
				window.localStorage.setItem(WELCOME_OFFER_ARMED_KEY, code);
			} catch {
				// Non-fatal — the code is on screen and can be typed at checkout.
			}
		}, SHOW_DELAY_MS);
		return () => clearTimeout(timer);
	}, [code, isInvite, mode, offerKey, suppressed]);

	// Live countdown; closes the popup the moment the offer runs out.
	useEffect(() => {
		if (!isOpen || !endsAt) return;
		const tick = () => {
			const next = getCountdown(endsAt);
			setCountdown(next);
			if (next && next.days + next.hours + next.minutes + next.seconds === 0) {
				setIsOpen(false);
			}
		};
		tick();
		const id = setInterval(tick, 1000);
		return () => clearInterval(id);
	}, [endsAt, isOpen]);

	// Body scroll lock + focus handling (same contract as AuthModal / CartDrawer)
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

	useEffect(() => {
		return () => {
			if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
		};
	}, []);

	const handleCopy = useCallback(async () => {
		try {
			await navigator.clipboard.writeText(code);
			setCopied(true);
			if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
			copyTimerRef.current = setTimeout(() => setCopied(false), 2500);
		} catch {
			// Clipboard blocked (insecure context or permission). The code is on
			// screen and selectable — better than claiming it was copied.
			setCopied(false);
		}
	}, [code]);

	return (
		<AnimatePresence>
			{isOpen && (
				<m.div
					className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6"
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					transition={{ duration: 0.2 }}
				>
					<div
						className="absolute inset-0 bg-black/60 backdrop-blur-sm"
						aria-hidden="true"
						onClick={dismiss}
					/>

					<m.div
						ref={panelRef}
						tabIndex={-1}
						role="dialog"
						aria-modal="true"
						aria-labelledby="welcome-offer-title"
						onKeyDown={(event) => {
							if (event.key === "Escape") dismiss();
						}}
						initial={{ opacity: 0, y: 24, scale: 0.98 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 24, scale: 0.98 }}
						transition={{ type: "spring", stiffness: 320, damping: 30 }}
						className="font-welcome-offer relative z-10 max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-surface-raised shadow-elevated focus:outline-none sm:max-w-3xl sm:rounded-3xl"
					>
						<button
							type="button"
							onClick={dismiss}
							aria-label={t("close")}
							className="absolute end-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur transition-colors hover:bg-black/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:bg-surface-sunken sm:text-content-secondary sm:hover:bg-line-subtle"
						>
							<X className="h-4 w-4" aria-hidden="true" />
						</button>

						<div className="grid sm:grid-cols-[0.85fr_1.15fr]">
							{/* Brand photo side */}
							<div className="relative h-32 sm:h-auto sm:min-h-[400px]">
								<Image
									src="/our-story-nuts-photo.jpg"
									alt=""
									fill
									sizes="(max-width: 640px) 100vw, 340px"
									className="object-cover"
								/>
								<div
									className="absolute inset-0 bg-gradient-to-t from-brand-primary/90 via-brand-primary/30 to-transparent"
									aria-hidden="true"
								/>
								<div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
									<p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-content-footer/85">
										Tawasi Plus
									</p>
									<p className="mt-1 text-sm text-content-footer/90">{t("brandLine")}</p>
								</div>
							</div>

							{/* Offer side */}
							<div className="p-5 sm:p-8">
								<span className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary/10 px-3 py-1 text-[11px] font-semibold text-brand-primary">
									<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
									{t("badge")}
								</span>

								<h2 id="welcome-offer-title" className="mt-3 text-content-primary">
									<span className="block text-[34px] font-semibold leading-[1.1] tracking-tight sm:text-[42px]">
										{t("title", { percent })}
									</span>
									<span className="mt-1 block text-base font-medium text-content-secondary sm:text-lg">
										{t("titleSub")}
									</span>
								</h2>
								<p className="mt-2 text-sm leading-relaxed text-content-secondary">
									{isInvite ? t("inviteDescription", { percent }) : t("description")}
								</p>

								{countdown && (
									<div className="mt-5">
										<p className="text-[11px] font-medium uppercase tracking-wide text-content-secondary">
											{t("endsIn")}
										</p>
										<div className="mt-2 flex items-center gap-2" role="timer" aria-live="off">
											<TimeChip value={countdown.days} label={t("unitDays")} />
											<TimeChip value={countdown.hours} label={t("unitHours")} />
											<TimeChip value={countdown.minutes} label={t("unitMinutes")} />
											<TimeChip value={countdown.seconds} label={t("unitSeconds")} />
										</div>
									</div>
								)}

								{!isInvite && (
								<div className="mt-5">
									<p className="text-[11px] font-medium uppercase tracking-wide text-content-secondary">
										{t("codeLabel")}
									</p>
									<div className="mt-2 flex items-center justify-between gap-2 rounded-xl border-2 border-dashed border-brand-primary/40 bg-surface-sunken px-3 py-2.5">
										<span
											dir="ltr"
											className="font-welcome-code select-all font-mono text-lg font-semibold tracking-[0.18em] text-content-primary sm:text-xl"
										>
											{code}
										</span>
										<button
											type="button"
											onClick={handleCopy}
											className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-surface-raised px-3 py-1.5 text-xs font-medium text-brand-primary ring-1 ring-brand-primary/25 transition-colors hover:bg-brand-primary hover:text-content-inverse focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
										>
											{copied ? (
												<Check className="h-3.5 w-3.5" aria-hidden="true" />
											) : (
												<Copy className="h-3.5 w-3.5" aria-hidden="true" />
											)}
											{copied ? t("copied") : t("copy")}
										</button>
									</div>
								</div>
								)}

								<LinkWithChannel
									href={isInvite ? "/register" : "/products"}
									onClick={dismiss}
									className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl bg-brand-primary text-base font-medium text-content-inverse transition-colors hover:bg-brand-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised"
								>
									{isInvite ? t("inviteCta") : t("cta")}
								</LinkWithChannel>

								<button
									type="button"
									onClick={dismiss}
									className="mt-2 w-full text-center text-sm text-content-secondary underline-offset-4 transition-colors hover:text-content-primary hover:underline"
								>
									{t("dismiss")}
								</button>

								<p className="mt-4 text-[11px] leading-relaxed text-content-secondary/90">
									{isInvite ? t("inviteFinePrint") : t("finePrint")}
								</p>
							</div>
						</div>
					</m.div>
				</m.div>
			)}
		</AnimatePresence>
	);
}
