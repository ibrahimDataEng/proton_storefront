// Run with Node 22: node --experimental-strip-types --test tests/order-line-product-names.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { applyOrderLineProductNames } from "../src/checkout/lib/getOrderLineProductNames.ts";

const orderLines = [
	{ id: "line-1", productName: "Mixed Nuts 500g", quantity: 2 },
	{ id: "line-2", productName: "Bay Leaves 100g", quantity: 1 },
	{ id: "line-3", productName: "Pistachios 250g", quantity: 3 },
];

test("replaces the stored product name with its catalog translation", () => {
	const lines = applyOrderLineProductNames(orderLines, { "line-1": "مكسرات مشكلة ٥٠٠غ" });

	assert.equal(lines[0].productName, "مكسرات مشكلة ٥٠٠غ");
	assert.equal(lines[0].quantity, 2, "other line fields are preserved");
});

test("keeps the stored name for lines without a translation", () => {
	const lines = applyOrderLineProductNames(orderLines, { "line-1": "مكسرات مشكلة ٥٠٠غ" });

	assert.equal(lines[1].productName, "Bay Leaves 100g");
	assert.equal(lines[2].productName, "Pistachios 250g");
});

test("ignores empty, whitespace-only and identical names", () => {
	const lines = applyOrderLineProductNames(orderLines, {
		"line-1": "   ",
		"line-2": "",
		"line-3": "Pistachios 250g",
	});

	assert.equal(lines[0].productName, "Mixed Nuts 500g");
	assert.equal(lines[1].productName, "Bay Leaves 100g");
	assert.equal(lines[2], orderLines[2], "an unchanged line keeps its identity");
});

test("handles an empty translation map and an empty order", () => {
	assert.deepEqual(applyOrderLineProductNames(orderLines, {}), orderLines);
	assert.deepEqual(applyOrderLineProductNames([], { "line-1": "مكسرات مشكلة ٥٠٠غ" }), []);
});
