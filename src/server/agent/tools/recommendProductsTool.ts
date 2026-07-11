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
      const hasStructuredFilters = Boolean(args.category || preferredBrand);
      const products = await params.commerce.searchProducts({
        query: hasStructuredFilters ? undefined : args.query,
        category: args.category,
        brand: preferredBrand,
        priceMax: args.priceMax,
        priceMin: args.priceMin,
      });

      return rankProducts(products, args);
    },
  };
}
