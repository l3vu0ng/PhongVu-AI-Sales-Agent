import type { AgentTool } from "../toolRegistry";
import type { CommerceAdapter } from "@/infrastructues/supabase/adapter";

export function createSearchProductsTool(params: {
  commerce: Pick<CommerceAdapter, "searchProducts">;
}): AgentTool {
  return {
    name: "search_products",
    description: "Search product catalog using query and structured filters.",
    execute: (input) => {
      const args = input as {
        query?: string;
        category?: string;
        priceMin?: number;
        priceMax?: number;
        brand?: string;
        excludedBrands?: string[];
        ramMinGb?: number;
        storageMinGb?: number;
        dedicatedGpuRequired?: boolean;
        gpuVramMinGb?: number;
        weightMaxKg?: number;
        refreshRateMin?: number;
      };
      return params.commerce.searchProducts(args);
    },
  };
}
