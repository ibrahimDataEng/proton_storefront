import compact from "lodash-es/compact";
import { type CheckoutLineFragment, type OrderLineFragment } from "@/checkout/graphql";
import { formatCatalogWeight } from "@/lib/uae-shipping";
import { type MightNotExist } from "@/checkout/lib/globalTypes";

export const isCheckoutLine = (
	line: CheckoutLineFragment | OrderLineFragment,
): line is CheckoutLineFragment => line.__typename === "CheckoutLine";

export const getThumbnailFromLine = (line: CheckoutLineFragment) =>
	line.variant.media?.find(({ type }) => type === "IMAGE") ||
	line.variant.product.media?.find(({ type }) => type === "IMAGE");

export const getSummaryLineProps = (line: OrderLineFragment | CheckoutLineFragment) =>
	isCheckoutLine(line)
		? {
				variantName: line.variant.translation?.name || line.variant.name,
				productName: line.variant.product.translation?.name?.trim() || line.variant.product.name,
				productImage: getThumbnailFromLine(line),
			}
		: {
				variantName: line.variantName,
				productName: line.productName,
				productImage: line.thumbnail,
			};

export const useSummaryLineLineAttributesText = (
	line: CheckoutLineFragment | OrderLineFragment,
	locale: string,
	variantName?: string | null,
): string => {
	const parsedValues =
		line.variant?.attributes?.reduce<Array<MightNotExist<string>>>(
			(result, { values }) => [
				...result,
				...values.map(({ name, dateTime, translation }) => {
					if (translation?.name) {
						return translation.name;
					}

					if (dateTime) {
						return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(dateTime));
					}

					return name;
				}),
			],
			[],
		) || [];

	const values = compact(parsedValues);
	const labels = values.map((value) => formatCatalogWeight(value, locale) ?? value);
	const variantWeight = variantName && formatCatalogWeight(variantName, locale);
	if (variantWeight && !values.some((value) => formatCatalogWeight(value, locale)))
		labels.push(variantWeight);
	return [...new Set(labels)].join(locale === "ar" ? "، " : ", ");
};
