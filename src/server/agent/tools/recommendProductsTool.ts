import type { AgentTool } from "../toolRegistry";
import type { CommerceToolsPort } from "../application/ports/commerceTools";
import {
  rankProducts,
  type RecommendationContext,
} from "@/server/recommendation/reranker";

import { z } from "zod";

const productSearchCriteriaSchema = z.object({
  rawQuery: z.string(),
  normalizedQuery: z.string(),
  category: z.string().optional(),
  useCases: z.array(z.string()),
  intentStrength: z.enum(["primary", "normal", "occasional"]).optional(),
  priceMin: z.number().optional(),
  priceMax: z.number().optional(),
  preferredBrands: z.array(z.string()),
  rejectedBrands: z.array(z.string()),
  ramMinGb: z.number().optional(),
  ramPreferredGb: z.number().optional(),
  storageMinGb: z.number().optional(),
  dedicatedGpuRequired: z.boolean().optional(),
  dedicatedGpuPreferred: z.boolean().optional(),
  gpuVramMinGb: z.number().optional(),
  displaySizeMin: z.number().optional(),
  displaySizeMax: z.number().optional(),
  refreshRateMin: z.number().optional(),
  resolutionMin: z.enum(["fhd", "qhd", "4k"]).optional(),
  oledPreferred: z.boolean().optional(),
  colorAccuratePreferred: z.boolean().optional(),
  weightMaxKg: z.number().optional(),
  portabilityPreferred: z.boolean().optional(),
  batteryPreferred: z.boolean().optional(),
  quietPreferred: z.boolean().optional(),
  numericKeypadPreferred: z.boolean().optional(),
  excludedFeatures: z.array(z.string()),
  softKeywords: z.array(z.string()),
  matchedRuleIds: z.array(z.string()),
});

export function createRecommendProductsTool(params: {
  commerce: Pick<CommerceToolsPort, "searchProducts">;
}): AgentTool {
  return {
    name: "recommend_products",
    description: "Rank products with transparent reason codes.",
    inputSchema: z.object({
      query: z.string().optional(),
      priceMax: z.number().optional(),
      priceMin: z.number().optional(),
      category: z.string().optional(),
      preferredBrands: z.array(z.string()).optional(),
      rejectedBrands: z.array(z.string()).optional(),
      useCase: z.string().optional(),
      criteria: productSearchCriteriaSchema.optional(),
    }),
    riskLevel: "read",
    allowedRoles: ["customer", "agent", "admin"],
    requiresApproval: false,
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
