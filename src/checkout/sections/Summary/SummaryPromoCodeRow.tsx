import React, { useEffect } from "react";
import { SummaryMoneyRow, type SummaryMoneyRowProps } from "./SummaryMoneyRow";
import { IconButton } from "@/checkout/components/IconButton";
import { RemoveIcon } from "@/checkout/ui-kit/icons";
import { useCheckoutRemovePromoCodeMutation } from "@/checkout/graphql";
import { useCheckout } from "@/checkout/hooks/useCheckout";
import { getCheckoutLanguageCode, useCheckoutMessages } from "@/checkout/lib/checkoutMessages";
import { isOrderConfirmationPage } from "@/checkout/lib/utils/url";
import {
	isWelcomeVoucherAllowed,
	matchesWelcomeOfferCode,
	useWelcomeOfferCode,
} from "@/checkout/providers/WelcomeOfferProvider";

interface SummaryPromoCodeRowProps extends SummaryMoneyRowProps {
	promoCode?: string;
	promoCodeId?: string;
	editable: boolean;
}

export const SummaryPromoCodeRow: React.FC<SummaryPromoCodeRowProps> = ({
	promoCode,
	promoCodeId,
	editable,
	...rest
}) => {
	const { checkout } = useCheckout({ pause: isOrderConfirmationPage() });
	const { locale, summary } = useCheckoutMessages();
	const [, checkoutRemovePromoCode] = useCheckoutRemovePromoCodeMutation();
	const welcomeCode = useWelcomeOfferCode();

	// The welcome voucher is accounts-only, tied to the account email. If it is
	// sitting on a checkout that no longer qualifies (guest, or a different
	// checkout email), take it off instead of letting the order carry it.
	useEffect(() => {
		if (!promoCode || !checkout || !matchesWelcomeOfferCode(promoCode, welcomeCode)) {
			return;
		}
		if (isWelcomeVoucherAllowed(checkout)) {
			return;
		}
		void checkoutRemovePromoCode({
			languageCode: getCheckoutLanguageCode(locale),
			checkoutId: checkout.id,
			promoCode,
		});
	}, [checkout, promoCode, welcomeCode, checkoutRemovePromoCode, locale]);

	const onDelete = () => {
		const variables = promoCode ? { promoCode: promoCode } : { promoCodeId: promoCodeId as string };

		void checkoutRemovePromoCode({
			languageCode: getCheckoutLanguageCode(locale),
			checkoutId: checkout.id,
			...variables,
		});
	};

	return (
		<SummaryMoneyRow {...rest}>
			{editable && (
				<div>
					<IconButton
						onClick={onDelete}
						ariaLabel={summary.removePromoCode}
						icon={<RemoveIcon aria-hidden />}
					/>
				</div>
			)}
		</SummaryMoneyRow>
	);
};
