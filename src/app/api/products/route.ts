import { commerceAdapter } from "@/lib/supabase/adapter";
import type { Product } from "@/core/types";
import { demoProducts, searchDemoProducts } from "@/lib/demoCatalog";
import {
  isSupabaseConfigurationError,
  supabaseConfigurationResponse,
} from "@/app/api/_utils";

function parseNumberParam(
  searchParams: URLSearchParams,
  name: "priceMin" | "priceMax",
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

function shouldUseMarketCatalog(products: Product[]): boolean {
  return products.length < demoProducts.length;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const priceMin = parseNumberParam(searchParams, "priceMin");
  if (priceMin instanceof Response) return priceMin;
  const priceMax = parseNumberParam(searchParams, "priceMax");
  if (priceMax instanceof Response) return priceMax;

  try {
    const searchInput = {
      query: searchParams.get("query")?.trim() || undefined,
      category: searchParams.get("category")?.trim() || undefined,
      brand: searchParams.get("brand")?.trim() || undefined,
      priceMin,
      priceMax,
    };
    const products = await commerceAdapter.searchProducts({
      ...searchInput,
    });
    const stock = searchParams.get("stock");
    const sourceProducts = shouldUseMarketCatalog(products)
      ? searchDemoProducts({ ...searchInput, stock })
      : products;
    const filtered = stock
      ? sourceProducts.filter((product) => product.stockStatus === stock)
      : sourceProducts;
    const sorted = sortProducts(filtered, searchParams.get("sort"));
    const shouldSuggest =
      sorted.length === 0 && hasProductFilters(searchParams);
    const suggestedProducts = shouldSuggest
      ? sortProducts(
          await commerceAdapter.searchProducts(),
          searchParams.get("sort"),
        )
      : [];
    const fallbackSuggestions =
      shouldSuggest && suggestedProducts.length === 0
        ? searchDemoProducts()
        : suggestedProducts;
    const categories = getCategories(
      sorted.length ? sorted : fallbackSuggestions,
    );

    return Response.json({
      products: sorted,
      categories,
      suggestedProducts: fallbackSuggestions,
      hasExactMatches: sorted.length > 0 || !shouldSuggest,
    });
  } catch (error) {
    console.error("Product API failed:", error);
    if (isSupabaseConfigurationError(error)) {
      return supabaseConfigurationResponse();
    }
    return Response.json({ error: "failed to load products" }, { status: 500 });
  }
}
