import type { AgentTool } from "../toolRegistry";
import type { CommerceAdapter } from "@/infrastructues/supabase/adapter";

import type { ProductSearchParams } from "@/server/agent/search/productSearchCriteria";
import { z } from "zod";

export function createSearchProductsTool(params: {
  commerce: Pick<CommerceAdapter, "searchProducts">;
}): AgentTool {
  return {
    name: "search_products",
    description: "Search product catalog using query and structured filters.",
    inputSchema: z.object({
      query: z.string().optional(),
      category: z.string().optional(),
      priceMin: z.number().optional(),
      priceMax: z.number().optional(),
      brand: z.string().optional(),
      excludedBrands: z.array(z.string()).optional(),
      ramMinGb: z.number().optional(),
      storageMinGb: z.number().optional(),
      dedicatedGpuRequired: z.boolean().optional(),
      gpuVramMinGb: z.number().optional(),
      weightMaxKg: z.number().optional(),
      refreshRateMin: z.number().optional(),
    }),
    riskLevel: "read",
    allowedRoles: ["customer", "agent", "admin"],
    requiresApproval: false,
    execute: (input) => {
      return params.commerce.searchProducts(input as ProductSearchParams);
    },
  };
}
