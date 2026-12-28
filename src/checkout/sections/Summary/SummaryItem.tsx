import { type ReactNode } from "react";
import { useSummaryLineLineAttributesText, getSummaryLineProps } from "./utils";
import { type CheckoutLineFragment, type OrderLineFragment } from "@/checkout/graphql";
import { useCheckoutMessages } from "@/checkout/lib/checkoutMessages";
import { PhotoIcon } from "@/checkout/ui-kit/icons";

export type SummaryLine = CheckoutLineFragment | OrderLineFragment;

interface SummaryItemProps {
	line: SummaryLine;
	children: ReactNode;
}

export const SummaryItem = ({ line, children }: SummaryItemProps) => {
	const { productName, productImage, variantName } = getSummaryLineProps(line);
	const { locale } = useCheckoutMessages();
	const attributesText = useSummaryLineLineAttributesText(line, locale, variantName);

	return (
		<li key={line.id} className="flex border-b py-4 last:border-none" data-testid="SummaryItem">
			<div className="aspect-square h-16 w-16 flex-shrink-0 overflow-hidden rounded border bg-[#FAF7F2] md:h-24 md:w-24 md:bg-white">
				{productImage ? (
					<img
						src={productImage.url}
						alt={productImage.alt ?? ""}
						className="h-full w-full object-contain object-center"
					/>
				) : (
					<PhotoIcon />
				)}
			</div>
			<div className="relative flex min-w-0 flex-1 flex-col justify-between ps-4">
				<div className="flex justify-between justify-items-start gap-4">
					<div className="flex flex-col gap-y-1">
						<p className="break-words font-bold" dir="auto">
							{productName}
						</p>
						{attributesText && (
							<p className="text-xs text-content-secondary" dir="auto">
								{attributesText}
							</p>
						)}
					</div>
					{children}
				</div>
			</div>
		</li>
	);
};
