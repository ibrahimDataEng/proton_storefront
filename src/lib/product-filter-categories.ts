import { CategoriesWithChildrenDocument } from "@/gql/graphql";
import { executeGraphQL } from "@/lib/graphql";
import { filterHiddenCategories } from "@/lib/category-visibility";
import { getSaleorLanguage } from "@/lib/saleor-language";

export type CategoryIndexEntry = {
	id: string;
	slug: string;
	name: string;
	/** Slug of the parent category, null for a main category. */
	parentSlug: string | null;
};

/**
 * Every visible category, main categories and their subcategories, as a flat
 * list. The product listing needs it to turn the `?category=<slug>` query param
 * into the category id Saleor filters on: the old source, Saleor's "navbar"
 * menu, returns zero items on the live channel, which silently dropped the
 * filter. Hidden categories are dropped the same way the navigation, the chips
 * and the sidebar drop them.
 */
export async function getCategoryIndex(locale: string): Promise<CategoryIndexEntry[]> {
	const language = getSaleorLanguage(locale);

	const data = await executeGraphQL(CategoriesWithChildrenDocument, {
		variables: { language },
		revalidate: 300,
	});

	const roots = filterHiddenCategories(data.categories?.edges.map((e) => e.node) ?? []);

	return roots.flatMap((root) => [
		{ id: root.id, slug: root.slug, name: root.translation?.name || root.name, parentSlug: null },
		...(root.children?.edges ?? []).map(({ node }) => ({
			id: node.id,
			slug: node.slug,
			name: node.translation?.name || node.name,
			parentSlug: root.slug,
		})),
	]);
}
