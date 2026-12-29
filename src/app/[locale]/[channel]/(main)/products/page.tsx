import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import {
	MenuGetBySlugDocument,
	ProductListPaginatedWithOriginDocument,
} from "@/gql/graphql";
import { executeGraphQL } from "@/lib/graphql";
import { getSaleorLanguage } from "@/lib/saleor-language";
import { CategorySidebarWrapper } from "@/ui/components/CategorySidebarWrapper";
import { Breadcrumb } from "@/ui/components/products/Breadcrumb";
import { ProductListing } from "@/ui/components/products/ProductListing";
import { ProductsPerPage } from "@/app/[locale]/config";
import {
	buildPaginationParams,
	buildProductFilter,
	getSortConfig,
	parseProductListParams,
	type ProductListSearchParams,
} from "@/lib/product-list-params";

export const metadata = {
	title: "Products · Tawasi Plus",
	description: "All products in the storefront",
};

export default async function Page(props: {
	params: Promise<{ channel: string; locale: string }>;
	searchParams: Promise<ProductListSearchParams>;
}) {
	const [searchParams, params] = await Promise.all([props.searchParams, props.params]);
	const { channel, locale } = params;
	const language = getSaleorLanguage(locale);

	// Fetch nav categories (for filter bar + category ID lookup)
	const menuData = await executeGraphQL(MenuGetBySlugDocument, {
		variables: { slug: "navbar", channel, language },
		revalidate: 60,
	});
	const categories = (menuData.menu?.items ?? [])
		.filter(
			(item): item is typeof item & { category: NonNullable<typeof item.category> } =>
				item.category !== null && item.category !== undefined,
		)
		.map((item) => ({
			id: item.category.id,
			slug: item.category.slug,
			name: item.category.translation?.name ?? item.category.name,
		}));

	const { cursor, sortParam, minPrice, maxPrice, inStock, countries } = parseProductListParams(searchParams);
	const sortConfig = getSortConfig(sortParam);
	const categoryId = searchParams.category
		? categories.find((c) => c.slug === searchParams.category)?.id
		: undefined;
	const filter = buildProductFilter({ categoryId, minPrice, maxPrice, inStock, countries });

	const { products } = await executeGraphQL(ProductListPaginatedWithOriginDocument, {
		variables: {
			first: ProductsPerPage,
			after: cursor,
			channel,
			language,
			sortBy: sortConfig.field,
			sortDirection: sortConfig.direction,
			filter,
		},
		revalidate: 1,
	});

	if (!products) {
		notFound();
	}

	// Client-side sort for BIGGEST_SAVING (Saleor has no native support)
	let productNodes = products.edges.map((e) => e.node);
	if (sortParam === "BIGGEST_SAVING") {
		productNodes = [...productNodes].sort((a, b) => {
			const aDiscount = a.pricing?.discount?.gross?.amount ?? 0;
			const bDiscount = b.pricing?.discount?.gross?.amount ?? 0;
			return bDiscount - aDiscount;
		});
	}

	const paginationParams = buildPaginationParams({
		endCursor: products.pageInfo.endCursor,
		searchParams,
	});

	const t = await getTranslations("products");
	const activeCategory = typeof searchParams.category === "string" ? searchParams.category : undefined;

	return (
		<div className="mx-auto flex max-w-7xl">
			<CategorySidebarWrapper locale={locale} activeSlug={activeCategory} />
			<section className="min-w-0 flex-1 px-4 py-6 pb-16 md:p-8">
				<Breadcrumb categorySlug={activeCategory ?? null} locale={locale} channel={channel} />
				<h1 className="mb-6 text-2xl font-semibold text-content-primary">{t("title")}</h1>
				<ProductListing
					products={productNodes}
					totalCount={products.totalCount ?? productNodes.length}
					hasNextPage={products.pageInfo.hasNextPage}
					paginationParams={paginationParams}
					basePathname={`/products`}
					resetHref={`/products`}
					categories={categories}
					activeCountries={countries}
					activeCategory={activeCategory}
					locale={locale}
				/>
			</section>
		</div>
	);
}
