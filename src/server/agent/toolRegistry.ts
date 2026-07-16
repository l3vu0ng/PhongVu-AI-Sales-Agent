import type { CartItem, Evidence, Product, Promotion } from "@/core/types";
import type { CommerceAdapter } from "@/infrastructues/supabase/adapter";
import { createSearchProductsTool } from "./tools/searchProductsTool";
import { createRecommendProductsTool } from "./tools/recommendProductsTool";
import { createCompareProductsTool } from "./tools/compareProductsTool";
import {
  createAddToCartTool,
  createRemoveFromCartTool,
} from "./tools/cartTools";
import {
  createGetProductDetailsTool,
  createCheckPriceTool,
  createCheckStockTool,
  createGetPromotionsTool,
} from "./tools/productInfoTools";
import {
  createRecordEventTool,
  createHandoffToHumanTool,
  createRagKnowledgeSearchTool,
  type RagRetriever,
} from "./tools/systemTools";
import { createScrapeCompetitorPriceTool } from "./tools/zenrows";
import { createFindProductsFromImageTool } from "./tools/findProductsFromImageTool";
import { createBrowseAndExtractTool } from "./tools/browseAndExtractTool";

export type ToolName =
  | "search_products"
  | "get_product_details"
  | "compare_products"
  | "check_price"
  | "check_stock"
  | "get_promotions"
  | "recommend_products"
  | "add_to_cart"
  | "remove_from_cart"
  | "record_event"
  | "handoff_to_human"
  | "rag_knowledge_search"
  | "scrape_competitor_prices"
  | "find_products_from_image"
  | "browse_and_extract";

export type AgentTool<TInput = unknown, TOutput = unknown> = {
  name: ToolName;
  description: string;
  inputSchema: import("zod").ZodType<TInput>;
  riskLevel: import("./guardedToolExecutor").ToolRiskLevel;
  allowedRoles: readonly string[];
  requiresApproval: boolean;
  execute: (
    input: TInput,
    context: import("./guardedToolExecutor").ToolContext,
  ) => Promise<TOutput>;
  requiresConfirmation?: boolean; // Deprecated
};

export type AgentToolRegistry = Record<ToolName, AgentTool>;

type CommerceForTools = Pick<
  CommerceAdapter,
  | "searchProducts"
  | "getProductById"
  | "checkProductPrice"
  | "checkProductStock"
  | "getActivePromotions"
  | "addToCart"
  | "removeFromCart"
  | "recordEvent"
  | "getConversationAttachment"
  | "markConversationAttachmentStatus"
>;

export function createToolRegistry(params: {
  commerce: CommerceForTools;
  ragRetriever?: RagRetriever;
}): AgentToolRegistry {
  const { commerce, ragRetriever } = params;

  return {
    search_products: createSearchProductsTool({ commerce }),
    get_product_details: createGetProductDetailsTool(commerce),
    compare_products: createCompareProductsTool({ commerce }),
    check_price: createCheckPriceTool(commerce),
    check_stock: createCheckStockTool(commerce),
    get_promotions: createGetPromotionsTool(commerce),
    recommend_products: createRecommendProductsTool({ commerce }),
    add_to_cart: createAddToCartTool({ commerce }),
    remove_from_cart: createRemoveFromCartTool({ commerce }),
    record_event: createRecordEventTool(commerce),
    handoff_to_human: createHandoffToHumanTool(commerce),
    rag_knowledge_search: createRagKnowledgeSearchTool(ragRetriever),
    scrape_competitor_prices: createScrapeCompetitorPriceTool() as AgentTool,
    find_products_from_image: createFindProductsFromImageTool({ commerce }),
    browse_and_extract: createBrowseAndExtractTool() as AgentTool,
  };
}

export type { CartItem, Evidence, Product, Promotion };
