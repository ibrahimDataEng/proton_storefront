import { type OrderLineFragment } from "@/checkout/graphql";
import { useCheckoutMessages } from "@/checkout/lib/checkoutMessages";
import { SummaryItemMoneyInfo } from "@/checkout/sections/Summary/SummaryItemMoneyInfo";

interface LineItemQuantitySelectorProps {
	line: OrderLineFragment;
}

// Post-order confirmation line. The quantity label comes from the shared
// checkout messages: this used to hard-code the English "Qty:", which leaked
// into the Arabic confirmation while Review & Pay (the editable and locked
// sections) already showed "الكمية".
export const SummaryItemMoneySection: React.FC<LineItemQuantitySelectorProps> = ({ line }) => {
	const { summary } = useCheckoutMessages();

	return (
		<div className="flex flex-col items-end">
			<p>
				{summary.quantity}: {line.quantity}
			</p>
			<SummaryItemMoneyInfo {...line} undiscountedUnitPrice={line.undiscountedUnitPrice.gross} />
		</div>
	);
};
