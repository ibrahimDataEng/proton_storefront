import { notFound } from "next/navigation";
import { type ResolvingMetadata, type Metadata } from "next";
import {
	LanguageCodeEnum,
	CategoryBySlugDocument,
	ProductListPaginatedWithOriginDocument,
} from "@/gql/graphql";
import { executeGraphQL } from "@/lib/graphql";
import { Container } from "@/ui/components/Container";
import { CategorySidebarWrapper } from "@/ui/components/CategorySidebarWrapper";
import { Breadcrumb } from "@/ui/components/products/Breadcrumb";
import { CategoryBanner } from "@/ui/components/categories/CategoryBanner";
import { ProductListing } from "@/ui/components/products/ProductListing";
import { ProductsPerPage } from "@/app/[locale]/config";
import {
	buildPaginationParams,
	buildProductFilter,
	getSortConfig,
	parseProductListParams,
	type ProductListSearchParams,
} from "@/lib/product-list-params";

export const generateMetadata = async (
	props: { params: Promise<{ slug: string; channel: string; locale: string }> },
	parent: ResolvingMetadata,
): Promise<Metadata> => {
	const params = await props.params;
	const locale = params.locale;
	const language = locale === "ar" ? LanguageCodeEnum.Ar : LanguageCodeEnum.EnUs;
	const { category } = await executeGraphQL(CategoryBySlugDocument, {
		variables: { slug: params.slug, language },
		revalidate: 1,
	});
	if (!category) {
		return { title: "Category · Tawasi Plus", description: "" };
	}
	const localizedCategory = locale === "ar" && category?.translation ? category.translation : category;

	return {
		title: `${localizedCategory?.name || "Categroy"} | ${
			localizedCategory?.seoTitle || (await parent).title?.absolute
		}`,
		description:
			localizedCategory?.seoDescription ||
			localizedCategory?.description ||
			localizedCategory?.seoTitle ||
			localizedCategory?.name,
	};
};

export default async function Page(props: {
	params: Promise<{ slug: string; channel: string; locale: string }>;
	searchParams: Promise<ProductListSearchParams>;
}) {
	const [searchParams, params] = await Promise.all([props.searchParams, props.params]);
	const locale = params.locale;
	const language = locale === "ar" ? LanguageCodeEnum.Ar : LanguageCodeEnum.EnUs;
	const { category } = await executeGraphQL(CategoryBySlugDocument, {
		variables: { slug: params.slug, language },
		revalidate: 1,
	});

	if (!category) {
		notFound();
	}

	const localizedCategory = locale === "ar" && category?.translation ? category.translation : category;
	const name = localizedCategory?.name || category.name;

	// The category page lists the same way the all-products page does: the
	// category pins the filter, and sort, price, stock and origin ride on the URL.
	const { cursor, sortParam, minPrice, maxPrice, inStock, countries } = parseProductListParams(searchParams);
	const sortConfig = getSortConfig(sortParam);
	const filter = buildProductFilter({
		categoryId: category.id,
		minPrice,
		maxPrice,
		inStock,
		countries,
	});

	const { products } = await executeGraphQL(ProductListPaginatedWithOriginDocument, {
		variables: {
			first: ProductsPerPage,
			after: cursor,
			channel: params.channel,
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

	let productNodes = products.edges.map((e) => e.node);
	// Saleor has no native "biggest saving" ordering, so it is sorted here.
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
		categorySlug: params.slug,
	});

	return (
		<div className="mx-auto flex max-w-7xl">
			<CategorySidebarWrapper locale={locale} activeSlug={params.slug} />
			<div className="min-w-0 flex-1">
				<Container className="pb-16 pt-8">
					<CategoryBanner slug={params.slug} />
					<Breadcrumb
						categorySlug={params.slug}
						locale={locale}
						channel={params.channel}
						mode="categories"
					/>
					<h1 className="pb-6 text-xl font-semibold text-content-primary">{name}</h1>
					<ProductListing
						products={productNodes}
						totalCount={products.totalCount ?? productNodes.length}
						hasNextPage={products.pageInfo.hasNextPage}
						paginationParams={paginationParams}
						basePathname={`/categories/${params.slug}`}
						resetHref={`/categories/${params.slug}`}
						categories={[]}
						activeCountries={countries}
						activeCategory={params.slug}
						locale={locale}
					/>
				</Container>
			</div>
		</div>
	);
}
