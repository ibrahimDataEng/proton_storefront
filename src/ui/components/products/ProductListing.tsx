import { getTranslations } from "next-intl/server";
import { type ProductListItemFragment } from "@/gql/graphql";
import { ProductList } from "@/ui/components/ProductList";
import { Pagination } from "@/ui/components/Pagination";
import { CategoryChipsWrapper } from "@/ui/components/CategoryChipsWrapper";
import { LinkWithChannel } from "@/ui/atoms/LinkWithChannel";
import { FilterBar, type FilterCategory } from "@/ui/components/products/FilterBar";

interface ProductListingProps {
	products: readonly ProductListItemFragment[];
	totalCount: number;
	hasNextPage: boolean;
	paginationParams: URLSearchParams;
	/** Listing route the pagination links point at, e.g. "/products". */
	basePathname: string;
	/** Where the "clear filters" action on the empty state goes. */
	resetHref: string;
	/** Categories offered in the filter bar's category dropdown. */
	categories: FilterCategory[];
	activeCountries: string[];
	/** Category the current page is pinned to, if any. */
	activeCategory?: string;
	locale: string;
}

/**
 * The product grid with its filters and category chips, shared by the all-products
 * page and the category pages so a filtered listing looks and behaves the same in
 * both places.
 */
export async function ProductListing({
	products,
	totalCount,
	hasNextPage,
	paginationParams,
	basePathname,
	resetHref,
	categories,
	activeCountries,
	activeCategory,
	locale,
}: ProductListingProps) {
	const t = await getTranslations("products");

	return (
		<>
			<FilterBar
				totalCount={totalCount}
				categories={categories}
				activeCountries={activeCountries}
			/>
			<CategoryChipsWrapper locale={locale} activeSlug={activeCategory ?? null} />
			{products.length === 0 ? (
				<div className="flex flex-col items-center gap-4 py-16 text-center">
					<p className="text-content-secondary">{t("noResults")}</p>
					<LinkWithChannel
						href={resetHref}
						className="inline-flex items-center rounded-lg border border-line-subtle px-4 py-2 text-sm text-content-secondary transition-colors hover:border-brand-primary hover:text-brand-primary"
					>
						{t("clearAndReset")}
					</LinkWithChannel>
				</div>
			) : (
				<>
					<ProductList products={products} />
					<Pagination
						pageInfo={{
							hasNextPage,
							basePathname,
							urlSearchParams: paginationParams,
						}}
					/>
				</>
			)}
		</>
	);
}
