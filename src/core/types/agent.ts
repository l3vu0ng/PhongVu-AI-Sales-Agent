import type { Product } from "./domain";

export type AgentPayloadType =
  | "message"
  | "product_cards"
  | "product_actions"
  | "comparison"
  | "clarification"
  | "action_confirmation"
  | "action_success"
  | "handoff";

export interface Evidence {
  source: string;
  sourceUrl?: string;
  dataVersion?: string;
  lastUpdated?: Date;
  confidence?: number;
  content: string;
}

export type ReasoningStageName =
  | "input"
  | "intent_classification"
  | "context_retrieval"
  | "tool_selection"
  | "planning"
  | "tool_execution"
  | "verification"
  | "response_generation";

export type ReasoningTraceStage = {
  name: ReasoningStageName;
  startedAt: string;
  endedAt?: string;
  metadata?: Record<string, unknown>;
};

export type ReasoningTraceToolCall = {
  callId?: string;
  name: string;
  startedAt: string;
  endedAt?: string;
  ok?: boolean;
  error?: string;
};

export type ReasoningTrace = {
  stages: ReasoningTraceStage[];
  toolCalls: ReasoningTraceToolCall[];
};

export interface ProductCard {
  product: Product;
  reasonCodes: string[];
}

export type MessageAttachmentStatus =
  "uploaded" | "analyzing" | "matched" | "no_match" | "failed";

export type MessageAttachment = {
  id: string;
  type: "image";
  contentType: string;
  previewUrl?: string;
  width?: number;
  height?: number;
  status?: MessageAttachmentStatus;
};

export interface ComparisonProduct {
  product: Product;
  pros: string[];
  cons: string[];
}

export type AgentActionType =
  "add_to_cart" | "remove_from_cart" | "compare" | "open_product";
export interface AgentAction {
  type: AgentActionType;
  actionId?: string;
  productId?: string;
  productSnapshot?: Product;
  productIds?: string[];
  quantity?: number;
}

export type ProductActionKind =
  | "open_all_products"
  | "open_product_detail"
  | "compare_products"
  | "check_stock"
  | "check_price"
  | "check_promotions"
  | "add_to_cart";

export type AgentPayload =
  | {
      type: "message";
      markdown: string;
      evidence?: Evidence[];
    }
  | {
      type: "product_cards";
      products: ProductCard[];
    }
  | {
      type: "product_actions";
      question: string;
      products: Array<{
        index: number;
        productId: string;
        label: string;
      }>;
      actions: ProductActionKind[];
    }
  | {
      type: "comparison";
      products: ComparisonProduct[];
    }
  | {
      type: "clarification";
      question: string;
      options?: string[];
    }
  | {
      type: "action_confirmation";
      action: AgentAction;
      risk: "low" | "medium" | "high";
      explanation: string;
    }
  | {
      type: "action_success";
      product_id?: string;
    }
  | {
      type: "handoff";
      reason: string;
      summary: string;
    };

export interface ToolParam {
  name: string;
  type: "string" | "number" | "boolean" | "array" | "object";
  required: boolean;
  description: string;
}

export interface ToolDefinition<
  TInput = Record<string, unknown>,
  TOutput = unknown,
> {
  name: string;
  description: string;
  params: ToolParam[];
  execute: (input: TInput) => Promise<TOutput>;
}

export interface SessionPreferences {
  budgetMin?: number;
  budgetMax?: number;
  category?: string;
  useCase?: string;
  preferredBrands?: string[];
  rejectedBrands?: string[];
  location?: string;
  urgency?: "low" | "medium" | "high";
}

export interface CollectBudgetUseCasePendingState {
  kind: "collect_budget_use_case" | "clarify_product_match";
  askedAt: string;
  missingFields: Array<
    "budgetMax" | "useCase" | "category" | "preferredBrands"
  >;
  sourceIntent?: "product_discovery" | "visual_product_discovery";
}

export interface ConfirmCartActionPendingState {
  kind: "confirm_cart_action";
  actionId: string;
  action: AgentAction;
  expectedPrice: number;
  expectedStockStatus: string;
  dataVersion: string;
  askedAt: string;
  expiresAt: string;
  status: "pending" | "processing" | "consumed" | "failed";
}

export type AgentSalesPendingState =
  CollectBudgetUseCasePendingState | ConfirmCartActionPendingState;

export interface AgentSalesContext {
  preferences?: SessionPreferences & {
    language?: "en";
  };
  pending?: AgentSalesPendingState;
  lastRecommendation?: {
    productIds: string[];
    focusedProductId?: string;
  };
  failureCount?: number;
}

export interface AgentSession {
  id: string;
  preferences: SessionPreferences;
  lastInteractionAt: Date;
  createdAt: Date;
}

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  payload?: AgentPayload;
  payloads?: AgentPayload[];
  attachments?: MessageAttachment[];
}

export interface Conversation {
  id: string;
  sessionId: string;
  userId?: string;
  messages: ConversationMessage[];
  agentContext?: AgentSalesContext;
  summary?: string;
  resolutionType?: "resolved" | "handoff" | "abandoned";
  inquiryCategory?: string;
  createdAt: Date;
  updatedAt: Date;
}
