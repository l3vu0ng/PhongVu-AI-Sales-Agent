import { commerceAdapter } from "@/lib/supabase/adapter";
import type { Product } from "@/core/types";
import {
  isSupabaseConfigurationError,
  supabaseConfigurationResponse,
} from "@/app/api/_utils";

function parseNumberParam(
  searchParams: URLSearchParams,
  name: "priceMin" | "priceMax" | "page" | "limit",
): number | undefined | Response {
  const raw = searchParams.get(name);
  if (!raw) return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    return Response.json(
      { error: `${name} must be a valid number` },
      { status: 400 },
    );
  }
  return value;
}

function sortProducts(products: Product[], sort: string | null): Product[] {
  const next = [...products];
  if (sort === "price_asc") {
    return next.sort(
      (a, b) =>
        (a.priceSale ?? a.priceOriginal) - (b.priceSale ?? b.priceOriginal),
    );
  }
  if (sort === "price_desc") {
    return next.sort(
      (a, b) =>
        (b.priceSale ?? b.priceOriginal) - (a.priceSale ?? a.priceOriginal),
    );
  }
  return next;
}

function hasProductFilters(searchParams: URLSearchParams): boolean {
  return ["query", "category", "brand", "priceMin", "priceMax", "stock"].some(
    (name) => Boolean(searchParams.get(name)?.trim()),
  );
}

function getCategories(products: Product[]): string[] {
  return Array.from(new Set(products.map((product) => product.category)));
}

function getBrands(products: Product[]): string[] {
  return Array.from(
    new Set(products.map((product) => product.brand).filter(Boolean)),
  ).sort((left, right) => left.localeCompare(right, "vi"));
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const priceMin = parseNumberParam(searchParams, "priceMin");
  if (priceMin instanceof Response) return priceMin;
  const priceMax = parseNumberParam(searchParams, "priceMax");
  if (priceMax instanceof Response) return priceMax;

  const pageResult = parseNumberParam(searchParams, "page");
  if (pageResult instanceof Response) return pageResult;
  const limitResult = parseNumberParam(searchParams, "limit");
  if (limitResult instanceof Response) return limitResult;
  const page = pageResult;
  const limit = limitResult;
  const safePage = Math.max(1, page ?? 1);
  const safeLimit = Math.max(1, limit ?? 12);

  try {
    const searchInput = {
      query: searchParams.get("query")?.trim() || undefined,
      category: searchParams.get("category")?.trim() || undefined,
      brand: searchParams.get("brand")?.trim() || undefined,
      priceMin,
      priceMax,
    };
    const searchProductsPaginated =
      "searchProductsPaginated" in commerceAdapter &&
      typeof commerceAdapter.searchProductsPaginated === "function"
        ? commerceAdapter.searchProductsPaginated.bind(commerceAdapter)
        : undefined;

    const { products, total: dbTotal } = searchProductsPaginated
      ? await searchProductsPaginated({
          ...searchInput,
          page: safePage,
          limit: safeLimit,
        })
      : {
          products: await commerceAdapter.searchProducts(searchInput),
          total: undefined,
        };

    const stock = searchParams.get("stock");
    const hasFilters = hasProductFilters(searchParams);
    const filtered = stock
      ? products.filter((product) => product.stockStatus === stock)
      : products;

    const sorted = sortProducts(filtered, searchParams.get("sort"));
    const shouldSuggest = sorted.length === 0 && hasFilters;
    const suggestedProducts = shouldSuggest
      ? sortProducts(
          await commerceAdapter.searchProducts(),
          searchParams.get("sort"),
        )
      : [];

    const categoryFilter = searchParams.get("category")?.trim();
    const catalogFacetProducts = searchProductsPaginated
      ? (
          await searchProductsPaginated({
            page: 1,
            limit: 500,
          })
        ).products
      : await commerceAdapter.searchProducts();
    const brandFacetProducts = searchProductsPaginated
      ? (
          await searchProductsPaginated({
            category: categoryFilter || undefined,
            priceMin,
            priceMax,
            query: searchInput.query,
            page: 1,
            limit: 500,
          })
        ).products
      : products;
    const categories = getCategories(catalogFacetProducts);
    const brands = getBrands(brandFacetProducts);

    return Response.json({
      products: sorted,
      categories,
      brands,
      suggestedProducts,
      hasExactMatches: sorted.length > 0 || !shouldSuggest,
      total: dbTotal ?? sorted.length,
      page: safePage,
      limit: safeLimit,
    });
  } catch (error) {
    console.error("Product API failed:", error);
    if (isSupabaseConfigurationError(error)) {
      return supabaseConfigurationResponse();
    }
    return Response.json({ error: "failed to load products" }, { status: 500 });
  }
}
