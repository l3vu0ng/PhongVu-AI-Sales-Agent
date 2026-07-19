import type { AgentPayloadType } from "@/core/types";
import type { SalesPhase } from "@/server/agent/pipeline/turnDirector";
import type { ToolName } from "@/server/agent/toolRegistry";

export type AgentScenarioTurn = {
  message: string;
  expected: {
    phase: SalesPhase;
    payloadType: AgentPayloadType;
    mustCallTools?: ToolName[];
    mustFailTools?: ToolName[];
    mustNotCallTools?: ToolName[];
    pendingKind?: "collect_budget_use_case" | "confirm_cart_action";
    focusedRecommendationIndex?: number;
    preferences?: {
      category?: string;
      budgetMax?: number;
      useCase?: string;
    };
    plannerSuccess?: boolean;
  };
};

export type AgentConversationScenario = {
  id: string;
  plannerMode: "off" | "enabled";
  plannerPlan?: Array<{ tool: ToolName; args: unknown }>;
  turns: AgentScenarioTurn[];
};

export const agentConversationScenarios: AgentConversationScenario[] = [
  {
    id: "qualify-before-recommending",
    plannerMode: "off",
    turns: [
      {
        message: "Tôi muốn mua laptop",
        expected: {
          phase: "qualification",
          payloadType: "clarification",
          mustNotCallTools: ["recommend_products"],
          pendingKind: "collect_budget_use_case",
          preferences: { category: "Laptop" },
        },
      },
      {
        message: "Ngân sách 25 triệu",
        expected: {
          phase: "qualification",
          payloadType: "clarification",
          mustNotCallTools: ["recommend_products"],
          pendingKind: "collect_budget_use_case",
          preferences: { category: "Laptop", budgetMax: 25_000_000 },
        },
      },
      {
        message: "Dùng để học AI và code",
        expected: {
          phase: "recommendation",
          payloadType: "product_cards",
          mustCallTools: ["recommend_products"],
          preferences: {
            category: "Laptop",
            budgetMax: 25_000_000,
            useCase: "study",
          },
        },
      },
    ],
  },
  {
    id: "focus-product-before-cart-conversion",
    plannerMode: "off",
    turns: [
      {
        message: "Tư vấn laptop học AI dưới 25 triệu",
        expected: {
          phase: "recommendation",
          payloadType: "product_cards",
          mustCallTools: ["recommend_products"],
        },
      },
      {
        message: "Xem chi tiết sản phẩm thứ hai",
        expected: {
          phase: "consideration",
          payloadType: "product_cards",
          mustCallTools: ["get_product_details"],
          focusedRecommendationIndex: 1,
        },
      },
      {
        message: "Thêm cái này vào giỏ",
        expected: {
          phase: "conversion",
          payloadType: "action_confirmation",
          mustCallTools: ["get_product_details"],
          pendingKind: "confirm_cart_action",
          focusedRecommendationIndex: 1,
        },
      },
    ],
  },
  {
    id: "planner-cannot-skip-qualification",
    plannerMode: "enabled",
    plannerPlan: [
      {
        tool: "recommend_products",
        args: { query: "Tôi muốn mua laptop" },
      },
    ],
    turns: [
      {
        message: "Tôi muốn mua laptop",
        expected: {
          phase: "qualification",
          payloadType: "clarification",
          mustNotCallTools: ["recommend_products"],
          pendingKind: "collect_budget_use_case",
          plannerSuccess: false,
        },
      },
    ],
  },
  {
    id: "planner-preserves-workflow-state",
    plannerMode: "enabled",
    plannerPlan: [
      {
        tool: "recommend_products",
        args: { query: "Tư vấn laptop học AI dưới 25 triệu" },
      },
    ],
    turns: [
      {
        message: "Tư vấn laptop học AI dưới 25 triệu",
        expected: {
          phase: "recommendation",
          payloadType: "product_cards",
          mustCallTools: ["recommend_products"],
          plannerSuccess: true,
          preferences: {
            category: "Laptop",
            budgetMax: 25_000_000,
            useCase: "study",
          },
        },
      },
      {
        message: "Xem chi tiết sản phẩm thứ hai",
        expected: {
          phase: "consideration",
          payloadType: "product_cards",
          mustCallTools: ["get_product_details"],
          mustNotCallTools: ["recommend_products"],
          focusedRecommendationIndex: 1,
          plannerSuccess: false,
        },
      },
      {
        message: "Thêm cái này vào giỏ",
        expected: {
          phase: "conversion",
          payloadType: "action_confirmation",
          mustCallTools: ["get_product_details"],
          mustNotCallTools: ["recommend_products"],
          focusedRecommendationIndex: 1,
          pendingKind: "confirm_cart_action",
          plannerSuccess: false,
        },
      },
    ],
  },
  {
    id: "invalid-planner-arguments-fall-back-with-trace",
    plannerMode: "enabled",
    plannerPlan: [
      {
        tool: "recommend_products",
        args: {
          query: "Tư vấn laptop học AI dưới 25 triệu",
          priceMax: "25 triệu",
        },
      },
    ],
    turns: [
      {
        message: "Tư vấn laptop học AI dưới 25 triệu",
        expected: {
          phase: "recommendation",
          payloadType: "product_cards",
          mustCallTools: ["recommend_products"],
          mustFailTools: ["recommend_products"],
          plannerSuccess: false,
        },
      },
    ],
  },
  {
    id: "policy-question-does-not-search-for-a-product",
    plannerMode: "off",
    turns: [
      {
        message: "Chính sách bảo hành laptop thế nào?",
        expected: {
          phase: "consideration",
          payloadType: "message",
          mustCallTools: ["rag_knowledge_search"],
          mustNotCallTools: ["recommend_products"],
        },
      },
    ],
  },
  {
    id: "out-of-scope-does-not-touch-commerce",
    plannerMode: "off",
    turns: [
      {
        message: "Kể tôi một chuyện cười",
        expected: {
          phase: "recovery",
          payloadType: "clarification",
          mustNotCallTools: ["recommend_products", "rag_knowledge_search"],
        },
      },
    ],
  },
  {
    id: "customer-requested-human-handoff",
    plannerMode: "off",
    turns: [
      {
        message: "Tôi muốn gặp nhân viên tư vấn",
        expected: {
          phase: "recovery",
          payloadType: "handoff",
          mustCallTools: ["handoff_to_human"],
          mustNotCallTools: ["recommend_products"],
        },
      },
    ],
  },
];
