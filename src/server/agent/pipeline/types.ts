import type { AgentAction, Evidence, Product } from "@/core/types";
import type { RankedProduct } from "@/server/recommendation/reranker";
export type { Intent } from "../domain/intent";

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
  productAction?: {
    question: string;
    actions: Array<
      | "open_all_products"
      | "open_product_detail"
      | "compare_products"
      | "check_stock"
      | "check_price"
      | "check_promotions"
      | "add_to_cart"
    >;
  };
  sessionPreferences?: {
    category?: string;
    budgetMax?: number;
    useCase?: string;
    preferredBrands?: string[];
    rejectedBrands?: string[];
  };
};
