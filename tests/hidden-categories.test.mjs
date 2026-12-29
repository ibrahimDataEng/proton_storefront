// Run with Node 22: node --experimental-strip-types --test tests/hidden-categories.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { filterHiddenCategories, HIDDEN_CATEGORY_SLUGS } from "../src/lib/category-visibility.ts";

function catalog() {
	return [
		{
			slug: "nuts",
			name: "Nuts",
			children: {
				edges: [{ node: { slug: "almonds", name: "Almonds" } }, { node: { slug: "cashews", name: "Cashews" } }],
			},
		},
		{
			slug: "coffee",
			name: "Coffee",
			children: {
				edges: [
					{ node: { slug: "arabic-coffee", name: "Arabic Coffee" } },
					{ node: { slug: "coffee-beans", name: "Coffee Beans" } },
				],
			},
		},
		{
			slug: "snacks",
			name: "Snacks",
			children: {
				edges: [
					{ node: { slug: "freeze-dried", name: "Freeze-Dried" } },
					{ node: { slug: "mixed-snacks", name: "Corns" } },
				],
			},
		},
		{
			slug: "food-stuffs",
			name: "Foodstuffs",
			children: { edges: [{ node: { slug: "ghee", name: "Ghee" } }] },
		},
		{ slug: "spices", name: "Spices" },
	];
}

const slugs = (nodes) => nodes.map((node) => node.slug);
const childSlugs = (node) => (node.children?.edges ?? []).map((edge) => edge.node.slug);

test("the hidden list is exactly the three approved categories", () => {
	assert.deepEqual([...HIDDEN_CATEGORY_SLUGS].sort(), ["coffee", "food-stuffs", "freeze-dried"]);
});

test("drops the hidden root categories with all their children", () => {
	const roots = filterHiddenCategories(catalog());

	assert.deepEqual(slugs(roots), ["nuts", "snacks", "spices"]);
	assert.equal(
		roots.some((node) => childSlugs(node).includes("ghee")),
		false,
		"children of a hidden root go with it",
	);
});

test("drops a hidden subcategory and keeps its siblings", () => {
	const snacks = filterHiddenCategories(catalog()).find((node) => node.slug === "snacks");

	assert.deepEqual(childSlugs(snacks), ["mixed-snacks"]);
});

test("leaves visible categories untouched", () => {
	const input = catalog();
	const roots = filterHiddenCategories(input);

	assert.equal(roots[0], input[0], "a category with nothing hidden keeps its identity");
	assert.equal(roots[2], input[4], "a category without children keeps its identity");
});

test("keeps the original tree intact", () => {
	const input = catalog();
	filterHiddenCategories(input);

	assert.deepEqual(slugs(input), ["nuts", "coffee", "snacks", "food-stuffs", "spices"]);
	assert.deepEqual(childSlugs(input[2]), ["freeze-dried", "mixed-snacks"]);
});

test("handles an empty or childless tree", () => {
	assert.deepEqual(filterHiddenCategories([]), []);
	assert.deepEqual(slugs(filterHiddenCategories([{ slug: "coffee" }, { slug: "herbs", children: { edges: [] } }])), [
		"herbs",
	]);
});
