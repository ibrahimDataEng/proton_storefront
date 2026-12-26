// Display policy only. Saleor remains the source of truth for what is charged.
export const UAE_SHIPPING = {
	channel: "uae-channel",
	policyPath: "/pages/delivery-policy",
	freeFrom: 100,
	standardFee: 20,
	minBusinessDays: 2,
	maxBusinessDays: 5,
} as const;

export function getUaeShippingProgress(amount: number) {
	const thresholdInFils = UAE_SHIPPING.freeFrom * 100;
	const subtotalInFils = Math.max(0, Math.round(amount * 100));
	return {
		remaining: Math.max(0, thresholdInFils - subtotalInFils) / 100,
		progress: Math.min((subtotalInFils / thresholdInFils) * 100, 100),
	};
}

// A zero from Saleor is meaningful only after selecting an applicable delivery method.
export function getCheckoutShippingStatus(checkout: {
	isShippingRequired: boolean;
	shippingAddress?: { streetAddress1?: string | null } | null;
	deliveryMethod?: { id: string; __typename?: string } | null;
	shippingMethods?: Array<{ id: string }> | null;
}) {
	const { isShippingRequired, shippingAddress, deliveryMethod, shippingMethods } = checkout;
	if (!isShippingRequired) return "not-required";
	if (deliveryMethod?.__typename === "Warehouse") return "ready";
	// Saleor can store the emirate in countryArea and leave city blank.
	// The server-provided eligible methods confirm delivery availability.
	if (!shippingAddress?.streetAddress1?.trim()) return "address-required";
	return deliveryMethod && shippingMethods?.some(({ id }) => id === deliveryMethod.id)
		? "ready"
		: "method-required";
}

// Only convert recognizable weight labels from the catalog. Never guess a weight
// from a number alone or substitute the warehouse's shipping weight.
export function formatCatalogWeight(value: string, locale: string): string | undefined {
	const match =
		/^([0-9٠-٩۰-۹]+(?:[.,٫][0-9٠-٩۰-۹]+)?)\s*(kg|kilo(?:gram)?s?|g|gr(?:am)?s?|كغ\.?|كجم\.?|كغم|كيلو(?:\s?غرام)?|غ|غرام|جرام|جم)$/iu.exec(
			value.trim(),
		);
	if (!match) return undefined;
	const [, digits, unit] = match;
	const isKg = /^(?:k|ك)/i.test(unit);
	const amount = Number(
		digits
			.replace(/[٠-٩۰-۹]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹".indexOf(digit) % 10))
			.replace(/[٫,]/g, "."),
	);
	if (!Number.isFinite(amount) || amount <= 0) return undefined;
	const formatted = new Intl.NumberFormat(locale === "ar" ? "ar-AE" : "en-AE", {
		maximumFractionDigits: 6,
	}).format(amount);
	return `${formatted} ${locale === "ar" ? (isKg ? "كغ" : "غ") : isKg ? "kg" : "g"}`;
}
