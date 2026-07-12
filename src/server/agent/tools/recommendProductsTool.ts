import type { AgentTool } from "../toolRegistry";
import type { CommerceAdapter } from "@/infrastructues/supabase/adapter";
import {
  rankProducts,
  type RecommendationContext,
} from "@/server/recommendation/reranker";

export function createRecommendProductsTool(params: {
  commerce: Pick<CommerceAdapter, "searchProducts">;
}): AgentTool {
  return {
    name: "recommend_products",
    description: "Rank products with transparent reason codes.",
    execute: async (input) => {
      const args = input as RecommendationContext & { query?: string };
      const preferredBrand = args.preferredBrands?.[0];
      const searchParams = {
        query: args.query,
        category: args.category,
        brand: preferredBrand,
        excludedBrands: args.rejectedBrands,
        priceMax: args.priceMax,
        priceMin: args.priceMin,
      };
      let products = await params.commerce.searchProducts(searchParams);

      if (
        products.length === 0 &&
        args.query &&
        (args.category || preferredBrand || args.priceMax !== undefined)
      ) {
        products = await params.commerce.searchProducts({
          ...searchParams,
          query: undefined,
        });
      }

      return rankProducts(products, args);
    },
  };
}
