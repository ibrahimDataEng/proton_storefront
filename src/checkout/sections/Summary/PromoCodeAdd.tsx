import clsx from "clsx";
import React, { type FC, useState } from "react";
import { Button } from "@/checkout/components/Button";
import { TextInput } from "@/checkout/components/TextInput";
import { FormProvider } from "@/checkout/hooks/useForm/FormProvider";
import { useForm, type FormHelpers } from "@/checkout/hooks/useForm";
import { useFormSubmit } from "@/checkout/hooks/useFormSubmit";
import { useCheckout } from "@/checkout/hooks/useCheckout";
import { useCheckoutAddPromoCodeMutation } from "@/checkout/graphql";
import { useCheckoutMessages } from "@/checkout/lib/checkoutMessages";
import { type Classes } from "@/checkout/lib/globalTypes";
import {
	isWelcomeVoucherAllowed,
	matchesWelcomeOfferCode,
	useWelcomeOfferCode,
} from "@/checkout/providers/WelcomeOfferProvider";

interface PromoCodeFormData {
	promoCode: string;
}

export const PromoCodeAdd: FC<Classes> = ({ className }) => {
	const { summary } = useCheckoutMessages();
	const [, checkoutAddPromoCode] = useCheckoutAddPromoCodeMutation();
	const welcomeCode = useWelcomeOfferCode();
	const { checkout } = useCheckout();
	const [welcomeError, setWelcomeError] = useState<"account" | "email" | null>(null);

	const onSubmit = useFormSubmit<PromoCodeFormData, typeof checkoutAddPromoCode>({
		scope: "checkoutAddPromoCode",
		onSubmit: checkoutAddPromoCode,
		parse: ({ promoCode, languageCode, checkoutId }) => ({
			promoCode,
			checkoutId,
			languageCode,
		}),
		onSuccess: ({ formHelpers: { resetForm } }) => resetForm(),
	});

	/**
	 * The welcome offer is for registered accounts, and Saleor records its
	 * redemption against the checkout email — so a guest, or an account using a
	 * different checkout email, is refused here before the code reaches Saleor.
	 */
	const guardedSubmit = (values: PromoCodeFormData, helpers: FormHelpers<PromoCodeFormData>) => {
		if (matchesWelcomeOfferCode(values.promoCode, welcomeCode)) {
			if (!checkout?.user?.id) {
				setWelcomeError("account");
				return Promise.resolve({}) as ReturnType<typeof onSubmit>;
			}
			if (!isWelcomeVoucherAllowed(checkout)) {
				setWelcomeError("email");
				return Promise.resolve({}) as ReturnType<typeof onSubmit>;
			}
		}
		setWelcomeError(null);
		return onSubmit(values, helpers);
	};

	const form = useForm<PromoCodeFormData>({
		onSubmit: guardedSubmit,
		initialValues: { promoCode: "" },
	});
	const {
		values: { promoCode },
	} = form;

	const showApplyButton = promoCode.length > 0;

	return (
		<FormProvider form={form}>
			<div className={clsx("relative my-4", className)}>
				<TextInput required={false} name="promoCode" label={summary.addDiscountCode} />
				{showApplyButton && (
					<Button
						className="absolute bottom-2.5 right-3"
						variant="tertiary"
						ariaLabel={summary.apply}
						label={summary.apply}
						type="submit"
					/>
				)}
				{welcomeError && (
					<p className="mt-2 text-sm text-red-600">
						{welcomeError === "account"
							? summary.welcomeOfferAccountOnly
							: summary.welcomeOfferEmailMismatch}
					</p>
				)}
			</div>
		</FormProvider>
	);
};
