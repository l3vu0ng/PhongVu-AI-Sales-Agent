import type { ProductSearchCriteria } from "./searchCriteria";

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
      type: "recommendation_followup";
      query: string;
      action: "show_more_details";
      selectedIndex?: number;
    }
  | {
      type: "product_action";
      query: string;
      action:
        | "open_all_products"
        | "open_product_detail"
        | "compare_products"
        | "check_stock"
        | "check_price"
        | "check_promotions";
      selectedIndex?: number;
    }
  | {
      type: "cart_action";
      action: "add_to_cart" | "remove_from_cart";
      productId?: string;
      selectedIndex?: number;
      quantity: number;
    }
  | { type: "checkout_boundary"; query: string }
  | { type: "knowledge_search"; query: string }
  | { type: "handoff"; reason: string; query: string };
