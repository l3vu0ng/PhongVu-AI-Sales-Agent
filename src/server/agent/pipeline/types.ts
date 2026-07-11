import type { AgentAction, Evidence, Product } from "@/core/types";
import type { RankedProduct } from "@/server/recommendation/reranker";
import type { ProductSearchCriteria } from "@/server/agent/search/productSearchCriteria";

export type Intent =
  | { type: "greeting"; message: string }
  | {
      type: "product_discovery";
      query: string;
      priceMax?: number;
      category?: string;
      preferredBrands?: string[];
      rejectedBrands?: string[];
      useCase?: string;
      needsBudgetAndUseCase?: boolean;
      searchCriteria?: ProductSearchCriteria;
    }
  | {
      type: "visual_product_discovery";
      attachmentId: string;
      query?: string;
      priceMax?: number;
      category?: string;
      preferredBrands?: string[];
      rejectedBrands?: string[];
      useCase?: string;
      searchCriteria?: ProductSearchCriteria;
    }
  | {
      type: "comparison";
      query: string;
      productIds?: string[];
      priceMax?: number;
      category?: string;
      preferredBrands?: string[];
      rejectedBrands?: string[];
      useCase?: string;
      searchCriteria?: ProductSearchCriteria;
    }
  | {
      type: "cart_action";
      action: "add_to_cart";
      productId: string;
      quantity: number;
    }
  | { type: "knowledge_search"; query: string }
  | { type: "handoff"; reason: string; query: string };

export type ActionResult = {
  products?: Product[];
  rankedProducts?: RankedProduct[];
  evidence?: Evidence[];
  clarification?: {
    question: string;
    options?: string[];
  };
  pendingAction?: {
    action: AgentAction;
    risk: "low" | "medium" | "high";
    explanation: string;
  };
  handoffReason?: string;
  handoffSummary?: string;
  visualOutcome?: "matched" | "category_fallback";
};
