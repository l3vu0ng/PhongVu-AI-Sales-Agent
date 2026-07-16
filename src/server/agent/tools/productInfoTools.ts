import type { AgentTool } from "../toolRegistry";
import type { CommerceAdapter } from "@/infrastructues/supabase/adapter";
import { z } from "zod";

export function createGetProductDetailsTool(
  commerce: Pick<CommerceAdapter, "getProductById">,
): AgentTool {
  return {
    name: "get_product_details",
    description: "Fetch full product details by product id.",
    inputSchema: z.object({ productId: z.string() }),
    riskLevel: "read",
    allowedRoles: ["customer", "agent", "admin"],
    requiresApproval: false,
    execute: (input) =>
      commerce.getProductById((input as { productId: string }).productId),
  };
}

export function createCheckPriceTool(
  commerce: Pick<CommerceAdapter, "checkProductPrice">,
): AgentTool {
  return {
    name: "check_price",
    description: "Check current price and sale price from commerce data.",
    inputSchema: z.object({ productId: z.string() }),
    riskLevel: "read",
    allowedRoles: ["customer", "agent", "admin"],
    requiresApproval: false,
    execute: (input) =>
      commerce.checkProductPrice((input as { productId: string }).productId),
  };
}

export function createCheckStockTool(
  commerce: Pick<CommerceAdapter, "checkProductStock">,
): AgentTool {
  return {
    name: "check_stock",
    description: "Check current stock status from commerce data.",
    inputSchema: z.object({ productId: z.string() }),
    riskLevel: "read",
    allowedRoles: ["customer", "agent", "admin"],
    requiresApproval: false,
    execute: (input) =>
      commerce.checkProductStock((input as { productId: string }).productId),
  };
}

export function createGetPromotionsTool(
  commerce: Pick<CommerceAdapter, "getActivePromotions">,
): AgentTool {
  return {
    name: "get_promotions",
    description: "Get active promotions by product or category.",
    inputSchema: z.object({
      productId: z.string().optional(),
      category: z.string().optional(),
    }),
    riskLevel: "read",
    allowedRoles: ["customer", "agent", "admin"],
    requiresApproval: false,
    execute: (input) =>
      commerce.getActivePromotions(
        input as { productId?: string; category?: string },
      ),
  };
}
