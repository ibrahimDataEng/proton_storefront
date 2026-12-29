"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { clsx } from "clsx";
import { useCartDrawer } from "./cartDrawerStore";
import { updateLineQuantity, deleteLineFromCheckout } from "@/app/[locale]/[channel]/(main)/cart/actions";
import { formatMoney } from "@/lib/utils";
import { LinkWithChannel } from "@/ui/atoms/LinkWithChannel";

export interface CartDrawerLineData {
	id: string;
	name: string;
	variantName: string | null;
	href: string;
	thumbnailUrl: string | null;
	thumbnailAlt: string | null;
	quantity: number;
	unitPrice: { amount: number; currency: string } | null;
	totalPrice: { amount: number; currency: string };
}

interface CartDrawerLineProps {
	line: CartDrawerLineData;
	checkoutId: string | null;
}

export function CartDrawerLine({ line, checkoutId }: CartDrawerLineProps) {
	const t = useTranslations("cart");
	const close = useCartDrawer((state) => state.close);
	const [optimisticQuantity, setOptimisticQuantity] = useState<number | null>(null);
	const [isUpdating, setIsUpdating] = useState(false);
	const [isRemoving, setIsRemoving] = useState(false);

	const quantity = optimisticQuantity ?? line.quantity;

	// Drop the optimistic value once the server-rendered quantity catches up
	// (the cart server actions revalidate the layout, so fresh props arrive here).
	useEffect(() => {
		if (optimisticQuantity !== null && optimisticQuantity === line.quantity) {
			setOptimisticQuantity(null);
		}
	}, [line.quantity, optimisticQuantity]);

	const changeQuantity = async (delta: number) => {
		if (!checkoutId || isUpdating || isRemoving) return;
		const next = Math.max(1, Math.min(99, quantity + delta));
		if (next === quantity) return;
		setOptimisticQuantity(next);
		setIsUpdating(true);
		try {
			const result = await updateLineQuantity({ lineId: line.id, checkoutId, quantity: next });
			// Revert on a failed update; on success the refreshed line.quantity takes over.
			if (!result.ok) setOptimisticQuantity(null);
		} catch {
			setOptimisticQuantity(null);
		} finally {
			setIsUpdating(false);
		}
	};

	const removeLine = async () => {
		if (!checkoutId || isRemoving) return;
		setIsRemoving(true);
		try {
			await deleteLineFromCheckout({ lineId: line.id, checkoutId });
		} catch {
			// Network failure / Saleor down — put the row back so the shopper can retry.
			setIsRemoving(false);
		}
	};

	return (
		<li
			className={clsx(
				"flex gap-3 px-4 py-3 transition-opacity",
				(isRemoving || isUpdating) && "opacity-60",
			)}
			data-testid="CartDrawerLine"
		>
			<div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-surface-sunken">
				{line.thumbnailUrl ? (
					<Image
						src={line.thumbnailUrl}
						alt={line.thumbnailAlt ?? ""}
						width={128}
						height={128}
						className="h-full w-full object-contain"
					/>
				) : null}
			</div>

			<div className="flex min-w-0 flex-1 flex-col gap-1.5">
				<div className="flex items-start justify-between gap-2">
					<div className="min-w-0">
						<LinkWithChannel
							href={line.href}
							onClick={close}
							className="line-clamp-2 text-sm font-medium text-content-primary transition-colors hover:text-brand-primary"
						>
							{line.name}
						</LinkWithChannel>
						{line.variantName ? (
							<p className="mt-0.5 text-xs text-content-secondary">{line.variantName}</p>
						) : null}
						{line.unitPrice ? (
							<p className="mt-0.5 text-xs text-content-secondary">
								{formatMoney(line.unitPrice.amount, line.unitPrice.currency)}
							</p>
						) : null}
					</div>
					<p className="whitespace-nowrap text-sm font-semibold text-content-primary">
						{formatMoney(line.totalPrice.amount, line.totalPrice.currency)}
					</p>
				</div>

				<div className="flex items-center justify-between">
					<div className="inline-flex items-center rounded-full bg-surface-sunken">
						<button
							type="button"
							aria-label={t("decrease")}
							disabled={quantity <= 1 || isUpdating || isRemoving}
							onClick={() => void changeQuantity(-1)}
							className="flex h-8 w-8 items-center justify-center rounded-s-full text-content-primary transition-colors hover:bg-brand-primary/10 disabled:cursor-not-allowed disabled:text-content-secondary"
						>
							−
						</button>
						<span className="min-w-[2rem] text-center text-sm font-medium text-content-primary">
							{quantity}
						</span>
						<button
							type="button"
							aria-label={t("increase")}
							disabled={quantity >= 99 || isUpdating || isRemoving}
							onClick={() => void changeQuantity(1)}
							className="flex h-8 w-8 items-center justify-center rounded-e-full text-content-primary transition-colors hover:bg-brand-primary/10 disabled:cursor-not-allowed disabled:text-content-secondary"
						>
							+
						</button>
					</div>

					<button
						type="button"
						aria-label={t("remove")}
						disabled={isRemoving}
						onClick={() => void removeLine()}
						className="flex h-8 w-8 items-center justify-center rounded-full text-content-secondary transition-colors hover:bg-surface-sunken hover:text-status-danger disabled:cursor-not-allowed disabled:opacity-50"
					>
						<Trash2 className="h-4 w-4" aria-hidden="true" />
					</button>
				</div>
			</div>
		</li>
	);
}
