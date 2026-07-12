import { commerceAdapter } from "@/infrastructues/supabase/adapter";
import { searchDemoProducts } from "@/infrastructues/demoCatalog";
import type { Product } from "@/core/types";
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

function shouldUseDemoExactMatches(params: {
  products: Product[];
  demoProducts: Product[];
  hasFilters: boolean;
}): boolean {
  if (!params.demoProducts.length) return false;
  if (!params.hasFilters) return params.products.length === 0;
  return params.products.length === 0 || params.products.length < 5;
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
    const hasFilters = hasProductFilters(searchParams);
    const demoExactProducts = searchDemoProducts({
      ...searchInput,
      stock,
    });
    const sourceProducts = shouldUseDemoExactMatches({
      products,
      demoProducts: demoExactProducts,
      hasFilters,
    })
      ? demoExactProducts
      : products;
    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");
    let page = 1;
    let limit = 40;

    if (pageParam) {
      const parsedPage = parseInt(pageParam, 10);
      if (Number.isInteger(parsedPage) && parsedPage > 0) {
        page = parsedPage;
      }
    }

    if (limitParam) {
      const parsedLimit = parseInt(limitParam, 10);
      if (Number.isInteger(parsedLimit) && parsedLimit > 0) {
        limit = parsedLimit;
      }
    }

    const filtered = stock
      ? sourceProducts.filter((product) => product.stockStatus === stock)
      : sourceProducts;
    const sorted = sortProducts(filtered, searchParams.get("sort"));
    const total = sorted.length;
    const totalPages = Math.ceil(total / limit);
    const paginatedProducts = sorted.slice((page - 1) * limit, page * limit);

    const shouldSuggest = sorted.length === 0 && hasFilters;
    const suggestedProducts = shouldSuggest
      ? sortProducts(
          await commerceAdapter.searchProducts(),
          searchParams.get("sort"),
        )
      : [];
    const categories = getCategories(
      sorted.length ? sorted : suggestedProducts,
    );

    return Response.json({
      products: paginatedProducts,
      categories,
      suggestedProducts,
      hasExactMatches: sorted.length > 0 || !shouldSuggest,
      pagination: {
        total,
        page,
        limit,
        totalPages,
      },
    });
  } catch (error) {
    console.error("Product API failed:", error);
    if (isSupabaseConfigurationError(error)) {
      return supabaseConfigurationResponse();
    }
    return Response.json({ error: "failed to load products" }, { status: 500 });
  }
}
