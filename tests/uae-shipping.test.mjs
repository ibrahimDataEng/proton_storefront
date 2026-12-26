// Run with Node 22: node --experimental-strip-types --test tests/uae-shipping.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import {
	formatCatalogWeight,
	getCheckoutShippingStatus,
	getUaeShippingProgress,
} from "../src/lib/uae-shipping.ts";

test("eligible starting at AED 100, with the remaining amount in fils", () => {
	assert.equal(getUaeShippingProgress(99.99).remaining, 0.01);
	assert.deepEqual(getUaeShippingProgress(100), { remaining: 0, progress: 100 });
	assert.deepEqual(getUaeShippingProgress(100.01), { remaining: 0, progress: 100 });
	assert.equal(getUaeShippingProgress(49.95 + 50.05).remaining, 0);
});

test("display a shipping price only once a saved street address has a selected applicable method", () => {
	const base = { isShippingRequired: true, shippingMethods: [{ id: "free" }] };
	assert.equal(getCheckoutShippingStatus(base), "address-required");
	assert.equal(
		getCheckoutShippingStatus({ ...base, shippingAddress: { city: "Dubai" } }),
		"address-required",
	);
	const addressed = { ...base, shippingAddress: { city: "Dubai", streetAddress1: "Test address" } };
	assert.equal(getCheckoutShippingStatus(addressed), "method-required");
	assert.equal(getCheckoutShippingStatus({ ...addressed, deliveryMethod: { id: "old" } }), "method-required");
	assert.equal(getCheckoutShippingStatus({ ...addressed, deliveryMethod: { id: "free" } }), "ready");
	const uaeAddress = { streetAddress1: "Test address", city: "", countryArea: "Dubai" };
	assert.equal(
		getCheckoutShippingStatus({ ...base, shippingAddress: uaeAddress, deliveryMethod: { id: "free" } }),
		"ready",
	);
	assert.equal(getCheckoutShippingStatus({ ...base, deliveryMethod: { id: "free" } }), "address-required");
	assert.equal(getCheckoutShippingStatus({ ...base, isShippingRequired: false }), "not-required");
	assert.equal(
		getCheckoutShippingStatus({ ...base, deliveryMethod: { id: "pickup", __typename: "Warehouse" } }),
		"ready",
	);
});

test("localize known catalog weights, without inferring a package size", () => {
	assert.equal(formatCatalogWeight("250g", "ar"), "250 غ");
	assert.equal(formatCatalogWeight("١٫٥ كغ", "en"), "1.5 kg");
	assert.equal(formatCatalogWeight("1.5 kilograms", "ar"), "1.5 كغ");
	assert.equal(formatCatalogWeight("Hard Roasted", "ar"), undefined);
	assert.equal(formatCatalogWeight("250", "ar"), undefined);
});
