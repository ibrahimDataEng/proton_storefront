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
			slug: "dried-fruits",
			name: "Dried Fruits",
			children: {
				edges: [
					{ node: { slug: "raisins", name: "Raisins" } },
					{ node: { slug: "dates", name: "Dates" } },
					{ node: { slug: "dried-berries", name: "Dried Berries" } },
				],
			},
		},
		{
			slug: "seeds",
			name: "Seeds",
			children: {
				edges: [
					{ node: { slug: "sesame", name: "Sesame" } },
					{ node: { slug: "melon-seeds", name: "Melon Seeds" } },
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
					{ node: { slug: "chips", name: "Chips" } },
				],
			},
		},
		{
			slug: "food-stuffs",
			name: "Foodstuffs",
			children: { edges: [{ node: { slug: "ghee", name: "Ghee" } }] },
		},
		{
			slug: "herbs",
			name: "Herbs",
			children: {
				edges: [
					{ node: { slug: "sage", name: "Sage" } },
					{ node: { slug: "rosemary", name: "Rosemary" } },
					{ node: { slug: "green-thyme", name: "Green Thyme" } },
				],
			},
		},
		{ slug: "spices", name: "Spices" },
	];
}

const slugs = (nodes) => nodes.map((node) => node.slug);
const childSlugs = (node) => (node.children?.edges ?? []).map((edge) => edge.node.slug);

test("the hidden list is exactly the categories with no products", () => {
	assert.deepEqual([...HIDDEN_CATEGORY_SLUGS].sort(), [
		"chips",
		"coffee",
		"dates",
		"dried-berries",
		"food-stuffs",
		"freeze-dried",
		"green-thyme",
		"melon-seeds",
		"rosemary",
		"sage",
	]);
});

test("drops the hidden root categories with all their children", () => {
	const roots = filterHiddenCategories(catalog());

	assert.deepEqual(slugs(roots), ["nuts", "dried-fruits", "seeds", "snacks", "herbs", "spices"]);
	assert.equal(
		roots.some((node) => childSlugs(node).includes("ghee")),
		false,
		"children of a hidden root go with it",
	);
});

test("drops hidden subcategories and keeps their siblings", () => {
	const roots = filterHiddenCategories(catalog());
	const bySlug = (slug) => roots.find((node) => node.slug === slug);

	assert.deepEqual(childSlugs(bySlug("dried-fruits")), ["raisins"]);
	assert.deepEqual(childSlugs(bySlug("seeds")), ["sesame"]);
	assert.deepEqual(childSlugs(bySlug("snacks")), ["mixed-snacks"]);
});

test("keeps a root whose children are all hidden", () => {
	const herbs = filterHiddenCategories(catalog()).find((node) => node.slug === "herbs");

	assert.ok(herbs, "the root stays so its own card can link to the category page");
	assert.deepEqual(childSlugs(herbs), []);
});

test("leaves visible categories untouched", () => {
	const input = catalog();
	const roots = filterHiddenCategories(input);

	assert.equal(roots[0], input[0], "a category with nothing hidden keeps its identity");
	assert.equal(roots[5], input[7], "a category without children keeps its identity");
});

test("keeps the original tree intact", () => {
	const input = catalog();
	filterHiddenCategories(input);

	assert.deepEqual(slugs(input), [
		"nuts",
		"coffee",
		"dried-fruits",
		"seeds",
		"snacks",
		"food-stuffs",
		"herbs",
		"spices",
	]);
	assert.deepEqual(childSlugs(input[3]), ["sesame", "melon-seeds"]);
});

test("handles an empty or childless tree", () => {
	assert.deepEqual(filterHiddenCategories([]), []);
	assert.deepEqual(slugs(filterHiddenCategories([{ slug: "coffee" }, { slug: "spices", children: { edges: [] } }])), [
		"spices",
	]);
});
