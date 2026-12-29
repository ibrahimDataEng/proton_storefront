/**
 * Categories temporarily hidden from the storefront's category navigation.
 *
 * Saleor has no per-category visibility flag, so the storefront filters these
 * slugs out of the category tree it renders: the desktop mega menu, the mobile
 * drawer, the category index page, and the chips/sidebar on the product list.
 *
 * Nothing is deleted. The categories and their products stay in Saleor, and a
 * category page stays reachable by its direct URL. Remove a slug here to bring
 * the category back once it has products.
 */
export const HIDDEN_CATEGORY_SLUGS: readonly string[] = [
	// Empty roots, hidden with all their children.
	"coffee",
	"food-stuffs",
	// Empty subcategories.
	"freeze-dried",
	"chips",
	"dates",
	"dried-berries",
	"melon-seeds",
	"sage",
	"rosemary",
	"green-thyme",
];

type CategoryNode = {
	slug: string;
	children?: { edges: Array<{ node: CategoryNode }> } | null;
};

function isHidden(slug: string) {
	return HIDDEN_CATEGORY_SLUGS.includes(slug);
}

/**
 * Drops hidden categories from the root list, and hidden subcategories from the
 * children of the categories that stay. A root whose children are all hidden is
 * kept: its own card links to the category page.
 */
export function filterHiddenCategories<T extends CategoryNode>(nodes: T[]): T[] {
	return nodes
		.filter((node) => !isHidden(node.slug))
		.map((node) => {
			const edges = node.children?.edges;
			if (!edges || edges.length === 0) {
				return node;
			}

			const visibleEdges = edges.filter((edge) => !isHidden(edge.node.slug));
			if (visibleEdges.length === edges.length) {
				return node;
			}

			return { ...node, children: { ...node.children, edges: visibleEdges } } as T;
		});
}
