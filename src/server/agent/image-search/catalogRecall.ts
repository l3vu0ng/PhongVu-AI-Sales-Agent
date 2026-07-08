import type { Product } from "@/core/types";
import type { VisualRankedProduct, ExtractedProductSignals } from "./types";

type SearchProducts = (params: {
  query?: string;
  category?: string;
  priceMax?: number;
}) => Promise<Product[]>;

function buildSearchableText(product: Product): string {
  return [
    product.name,
    product.brand,
    product.category,
    product.description,
    JSON.stringify(product.specs ?? {}),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function dedupeProducts(products: Product[]): Product[] {
  return Array.from(
    new Map(
      products
        .filter((product): product is Product => Boolean(product?.id))
        .map((product) => [product.id, product]),
    ).values(),
  );
}

export function buildRecallQueries(params: {
  query?: string;
  signals: ExtractedProductSignals;
}): string[] {
  const queries = [
    params.signals.modelCode,
    params.query?.trim(),
    [params.signals.brand, params.signals.category].filter(Boolean).join(" "),
    params.signals.tokens.slice(0, 4).join(" "),
  ];

  return Array.from(
    new Set(
      queries
        .map((query) => query?.trim())
        .filter((query): query is string => Boolean(query)),
    ),
  );
}

export function scoreVisualMatches(params: {
  products: Product[];
  signals: ExtractedProductSignals;
  priceMax?: number;
}): VisualRankedProduct[] {
  const { products, signals, priceMax } = params;

  return products
    .map((product) => {
      const searchableText = buildSearchableText(product);
      const mismatchReasons: string[] = [];
      const reasonCodes: string[] = [];
      let score = product.confidence * 5;

      if (signals.modelCode) {
        if (searchableText.includes(signals.modelCode.toLowerCase())) {
          reasonCodes.push("model_match");
          score += 20;
        } else {
          mismatchReasons.push("model_mismatch");
        }
      }

      if (signals.brand) {
        if (product.brand.toLowerCase() === signals.brand.toLowerCase()) {
          reasonCodes.push("brand_match");
          score += 6;
        } else {
          mismatchReasons.push("brand_mismatch");
        }
      }

      if (signals.category) {
        if (product.category.toLowerCase() === signals.category.toLowerCase()) {
          reasonCodes.push("category_match");
          score += 4;
        } else {
          mismatchReasons.push("category_mismatch");
        }
      }

      const matchedTokens = signals.tokens.filter((token) =>
        searchableText.includes(token.toLowerCase()),
      );
      if (matchedTokens.length > 0) {
        reasonCodes.push("token_overlap");
        score += matchedTokens.length * 2.5;
      }

      const salePrice = product.priceSale ?? product.priceOriginal;
      if (priceMax === undefined || salePrice <= priceMax) {
        reasonCodes.push("budget_fit");
        score += 2;
      } else {
        mismatchReasons.push("over_budget");
      }

      if (product.stockStatus === "in_stock") {
        reasonCodes.push("in_stock");
        score += 2;
      }

      return {
        product,
        reasonCodes,
        mismatchReasons,
        score,
        confidence:
          score >= 24 || reasonCodes.includes("model_match")
            ? "high"
            : "medium",
      } satisfies VisualRankedProduct;
    })
    .sort((left, right) => right.score - left.score);
}

export async function recallCatalogMatches(params: {
  searchProducts: SearchProducts;
  query?: string;
  priceMax?: number;
  signals: ExtractedProductSignals;
}): Promise<VisualRankedProduct[]> {
  const recallQueries = buildRecallQueries({
    query: params.query,
    signals: params.signals,
  });

  const resultSets = await Promise.all(
    recallQueries.map((query) =>
      params.searchProducts({
        query,
        category: params.signals.category,
        priceMax: params.priceMax,
      }),
    ),
  );

  const dedupedProducts = dedupeProducts(resultSets.flat());
  return scoreVisualMatches({
    products: dedupedProducts,
    signals: params.signals,
    priceMax: params.priceMax,
  });
}
