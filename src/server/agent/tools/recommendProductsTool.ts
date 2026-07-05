import type { AgentTool } from "../toolRegistry";
import type { CommerceAdapter } from "@/lib/supabase/adapter";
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
      const products = await params.commerce.searchProducts({
        query: args.query,
        category: args.category,
        priceMax: args.priceMax,
      });
      return rankProducts(products, args);
    },
  };
}
