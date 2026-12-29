// Run with Node 22: node --experimental-strip-types --test tests/checkout-line-product-names.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { resolveCheckoutProductName } from "../src/checkout/lib/getCheckoutLineProductNames.ts";

test("prefers the catalog translation over the name on the checkout line", () => {
	assert.equal(resolveCheckoutProductName("Thyme Cashew", "كاجو زعتر"), "كاجو زعتر");
});

test("keeps the line's own name when there is no translation", () => {
	assert.equal(resolveCheckoutProductName("Bay Leaves", undefined), "Bay Leaves");
	assert.equal(resolveCheckoutProductName("Bay Leaves", null), "Bay Leaves");
	assert.equal(resolveCheckoutProductName("Bay Leaves", ""), "Bay Leaves");
	assert.equal(resolveCheckoutProductName("Bay Leaves", "   "), "Bay Leaves");
});

test("ignores a translation that only repeats the line's name", () => {
	assert.equal(resolveCheckoutProductName("Pistachios", " Pistachios "), "Pistachios");
});

test("trims the translation and tolerates a missing line name", () => {
	assert.equal(resolveCheckoutProductName("Thyme Cashew", "  كاجو زعتر  "), "كاجو زعتر");
	assert.equal(resolveCheckoutProductName(null, "كاجو زعتر"), "كاجو زعتر");
	assert.equal(resolveCheckoutProductName(undefined, undefined), "");
});
