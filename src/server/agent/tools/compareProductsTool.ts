import type { AgentTool } from "../toolRegistry";
import type { CommerceToolsPort } from "../application/ports/commerceTools";
import type { Product } from "@/core/types";

import { z } from "zod";

export function createCompareProductsTool(params: {
  commerce: Pick<CommerceToolsPort, "getProductById" | "searchProducts">;
}): AgentTool {
  return {
    name: "compare_products",
    description: "Fetch up to four products for comparison.",
    inputSchema: z.object({
      productIds: z.array(z.string()).optional(),
      query: z.string().optional(),
      priceMax: z.number().optional(),
    }),
    riskLevel: "read",
    allowedRoles: ["customer", "agent", "admin"],
    requiresApproval: false,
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
