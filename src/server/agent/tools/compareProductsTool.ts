import type { AgentTool } from "../toolRegistry";
import type { CommerceAdapter } from "@/infrastructues/supabase/adapter";
import type { Product } from "@/core/types";

export function createCompareProductsTool(params: {
  commerce: Pick<CommerceAdapter, "getProductById" | "searchProducts">;
}): AgentTool {
  return {
    name: "compare_products",
    description: "Fetch up to four products for comparison.",
    execute: async (input) => {
      const args = input as {
        productIds?: string[];
        query?: string;
        priceMax?: number;
      };
      if (args.productIds?.length) {
        const products = await Promise.all(
          args.productIds
            .slice(0, 4)
            .map((id) => params.commerce.getProductById(id)),
        );
        return products.filter(Boolean) as Product[];
      }
      return (
        await params.commerce.searchProducts({
          query: args.query,
          priceMax: args.priceMax,
        })
      ).slice(0, 4);
    },
  };
}
