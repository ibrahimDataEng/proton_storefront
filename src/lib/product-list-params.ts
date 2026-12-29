import {
	OrderDirection,
	ProductOrderField,
	StockAvailability,
	type ProductFilterInput,
} from "@/gql/graphql";

export type SortParam = "DATE" | "PRICE_ASC" | "PRICE_DESC" | "BEST_SELLING" | "BIGGEST_SAVING";

export type ProductListSearchParams = {
	cursor?: string | string[];
	sortBy?: string;
	minPrice?: string;
	maxPrice?: string;
	inStock?: string;
	category?: string;
	country?: string;
};

export function getSortConfig(sortParam: string): {
	field: ProductOrderField;
	direction: OrderDirection;
} {
	switch (sortParam) {
		case "PRICE_ASC":
			return { field: ProductOrderField.MinimalPrice, direction: OrderDirection.Asc };
		case "PRICE_DESC":
			return { field: ProductOrderField.MinimalPrice, direction: OrderDirection.Desc };
		case "BEST_SELLING":
			return { field: ProductOrderField.Rating, direction: OrderDirection.Desc };
		case "BIGGEST_SAVING":
		case "DATE":
		default:
			return { field: ProductOrderField.LastModifiedAt, direction: OrderDirection.Desc };
	}
}

/** Reads the listing's own URL state (cursor, sort, price, stock, origin). */
export function parseProductListParams(searchParams: ProductListSearchParams) {
	const cursor = typeof searchParams.cursor === "string" ? searchParams.cursor : null;
	const sortParam = (searchParams.sortBy ?? "DATE") as SortParam;
	const minPrice = searchParams.minPrice ? Number(searchParams.minPrice) : undefined;
	const maxPrice = searchParams.maxPrice ? Number(searchParams.maxPrice) : undefined;
	const inStock = searchParams.inStock === "true";
	const countries =
		typeof searchParams.country === "string" ? searchParams.country.split(",").filter(Boolean) : [];

	return { cursor, sortParam, minPrice, maxPrice, inStock, countries };
}

/**
 * Builds the Saleor product filter. `categoryId` pins a category page to its own
 * category; a category page ignores the `category` query param so the URL and the
 * page can never disagree.
 */
export function buildProductFilter({
	categoryId,
	minPrice,
	maxPrice,
	inStock,
	countries,
}: {
	categoryId?: string;
	minPrice?: number;
	maxPrice?: number;
	inStock?: boolean;
	countries: string[];
}): ProductFilterInput | undefined {
	const filter: ProductFilterInput = {};
	if (minPrice !== undefined || maxPrice !== undefined) {
		filter.price = { gte: minPrice, lte: maxPrice };
	}
	if (inStock) {
		filter.stockAvailability = StockAvailability.InStock;
	}
	if (categoryId) {
		filter.categories = [categoryId];
	}
	if (countries.length > 0) {
		filter.attributes = [{ slug: "origin-of-country", values: countries }];
	}
	return Object.keys(filter).length > 0 ? filter : undefined;
}

/** Carries the active filters into the next-page link. */
export function buildPaginationParams({
	endCursor,
	searchParams,
	categorySlug,
}: {
	endCursor?: string | null;
	searchParams: ProductListSearchParams;
	categorySlug?: string;
}): URLSearchParams {
	const countries =
		typeof searchParams.country === "string" ? searchParams.country.split(",").filter(Boolean) : [];

	return new URLSearchParams({
		...(endCursor ? { cursor: endCursor } : {}),
		...(searchParams.sortBy ? { sortBy: searchParams.sortBy } : {}),
		...(searchParams.minPrice ? { minPrice: searchParams.minPrice } : {}),
		...(searchParams.maxPrice ? { maxPrice: searchParams.maxPrice } : {}),
		...(searchParams.inStock ? { inStock: searchParams.inStock } : {}),
		// A category page keeps its category in the path, not in the query string.
		...(!categorySlug && searchParams.category ? { category: searchParams.category } : {}),
		...(countries.length > 0 ? { country: countries.join(",") } : {}),
	});
}
