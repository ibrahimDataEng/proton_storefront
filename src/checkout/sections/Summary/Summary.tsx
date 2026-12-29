import { type FC, useEffect, useState } from "react";
import clsx from "clsx";
import { SummaryItem, type SummaryLine } from "./SummaryItem";
import { PromoCodeAdd } from "./PromoCodeAdd";
import { SummaryMoneyRow } from "./SummaryMoneyRow";
import { SummaryPromoCodeRow } from "./SummaryPromoCodeRow";
import { SummaryItemMoneyEditableSection } from "./SummaryItemMoneyEditableSection";
import { SummaryItemMoneyLockedSection } from "./SummaryItemMoneyLockedSection";
import { ChevronDownIcon } from "@/checkout/ui-kit/icons";
import { Divider, Money, Title } from "@/checkout/components";
import {
	type CheckoutLineFragment,
	type GiftCardFragment,
	type Money as MoneyType,
	type OrderLineFragment,
} from "@/checkout/graphql";
import { getCheckoutLanguageCode, useCheckoutMessages } from "@/checkout/lib/checkoutMessages";
import { getCheckoutLineProductNames } from "@/checkout/lib/getCheckoutLineProductNames";
import { getFormattedMoney } from "@/checkout/lib/utils/money";
import { SummaryItemMoneySection } from "@/checkout/sections/Summary/SummaryItemMoneySection";
import { type GrossMoney, type GrossMoneyWithTax } from "@/checkout/lib/globalTypes";
import { isCheckoutLine } from "./utils";

interface SummaryProps {
	editable?: boolean;
	// Needed to look up the Arabic catalog product names on the checkout steps;
	// order lines on the confirmation already arrive translated.
	checkoutId?: string;
	// Checkout on the Payment step: lines, discounts and totals stay visible but
	// nothing that changes the total is reachable (front_store-zxf).
	locked?: boolean;
	lines: SummaryLine[];
	totalPrice?: GrossMoneyWithTax;
	subtotalPrice?: GrossMoney;
	giftCards?: GiftCardFragment[];
	voucherCode?: string | null;
	discount?: MoneyType | null;
	shippingPrice: GrossMoney;
	shippingStatus?: "address-required" | "method-required" | "not-required" | "ready";
}

export const Summary: FC<SummaryProps> = ({
	editable = true,
	locked = false,
	lines,
	totalPrice,
	subtotalPrice,
	giftCards = [],
	voucherCode,
	shippingPrice,
	shippingStatus = "ready",
	discount,
	checkoutId,
}) => {
	const { summary, locale } = useCheckoutMessages();
	const canChangeTotal = editable && !locked;

	const [translatedProductNames, setTranslatedProductNames] = useState<Record<string, string>>({});
	const checkoutLineIds = lines
		.filter(isCheckoutLine)
		.map((line) => line.id)
		.join(",");

	useEffect(() => {
		// The checkout queries ask for the regional enum (AR_AE), which Saleor
		// resolves to the "ar-AE" locale — catalog translations live under "ar",
		// so the product translation comes back empty and the summary shows the
		// English catalog name while the cart shows the Arabic one. Prefer the
		// Arabic name where one exists; see getCheckoutLineProductNames.ts.
		if (locale !== "ar" || !checkoutId || !checkoutLineIds) {
			setTranslatedProductNames({});
			return;
		}

		let active = true;
		void getCheckoutLineProductNames(checkoutId, getCheckoutLanguageCode(locale)).then((names) => {
			if (active) {
				setTranslatedProductNames(names);
			}
		});

		return () => {
			active = false;
		};
	}, [checkoutId, locale, checkoutLineIds]);

	return (
		<div
			className={clsx(
				"flex h-fit w-full flex-col rounded-2xl border border-line-subtle bg-surface-raised p-5 shadow-raised sm:p-6",
				"lg:sticky lg:top-24",
			)}
		>
			<details open className="group">
				<summary className="-mb-2 flex cursor-pointer flex-row items-center pt-4">
					<Title>{summary.title}</Title>
					<ChevronDownIcon className="mb-2 group-open:rotate-180" />
				</summary>
				<ul className="py-2" data-testid="SummaryProductList">
					{lines.map((line) => (
						<SummaryItem line={line} key={line?.id} productNameOverride={translatedProductNames[line?.id]}>
							{!editable ? (
								<SummaryItemMoneySection line={line as OrderLineFragment} />
							) : locked ? (
								<SummaryItemMoneyLockedSection line={line as CheckoutLineFragment} />
							) : (
								<SummaryItemMoneyEditableSection line={line as CheckoutLineFragment} />
							)}
						</SummaryItem>
					))}
				</ul>
			</details>
			{canChangeTotal && (
				<>
					<PromoCodeAdd />
					<Divider />
				</>
			)}
			{editable && locked && (
				<>
					<p className="my-4 text-sm text-neutral-500" data-testid="summaryLockedHint">
						{summary.lockedHint}
					</p>
					<Divider />
				</>
			)}
			<div className="mt-4 flex max-w-full flex-col">
				<SummaryMoneyRow
					label={
						editable && voucherCode && discount?.amount ? summary.subtotalAfterDiscounts : summary.subtotal
					}
					money={subtotalPrice?.gross}
					ariaLabel={summary.subtotalPriceAria}
				/>
				{voucherCode && (
					<SummaryPromoCodeRow
						editable={canChangeTotal}
						promoCode={voucherCode}
						ariaLabel={summary.voucherAria}
						label={summary.voucherCode.replace("{code}", voucherCode)}
						money={discount}
						negative
					/>
				)}
				{giftCards.map(({ currentBalance, displayCode, id }) => (
					<SummaryPromoCodeRow
						key={id}
						editable={canChangeTotal}
						promoCodeId={id}
						ariaLabel={summary.giftCardAria}
						label={summary.giftCard.replace("{code}", displayCode)}
						money={currentBalance}
						negative
					/>
				))}
				{shippingStatus === "ready" && (
					<SummaryMoneyRow
						label={summary.shippingCost}
						ariaLabel={summary.shippingCostAria}
						money={shippingPrice?.gross}
					/>
				)}
				{(shippingStatus === "address-required" || shippingStatus === "method-required") && (
					<div className="mb-2 flex items-baseline justify-between gap-3">
						<p>{summary.shippingCost}</p>
						<p
							className="text-end text-sm text-content-secondary"
							aria-live="polite"
							data-testid="shippingPending"
						>
							{shippingStatus === "address-required"
								? summary.shippingAfterAddress
								: summary.shippingAfterMethod}
						</p>
					</div>
				)}
				<Divider className="my-4" />
				<div className="flex flex-row items-baseline justify-between gap-2 pb-4">
					<div className="flex flex-row flex-wrap items-baseline gap-x-2">
						<p className="font-bold">{summary.totalPrice}</p>
						<p className="text-sm text-content-secondary">
							{summary.includesTax.replace("{tax}", getFormattedMoney(totalPrice?.tax, false, locale))}
						</p>
					</div>
					<Money
						ariaLabel={summary.totalPriceAria}
						money={totalPrice?.gross}
						data-testid="totalOrderPrice"
						className="shrink-0"
					/>
				</div>
			</div>
		</div>
	);
};
