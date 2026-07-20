import type { AgentPayloadType, AgentSalesContext } from "@/core/types";
import type { ToolName } from "@/server/agent/toolRegistry";

export type AgentEvalCase = {
  id: string;
  input: {
    sessionId: string;
    message: string;
    attachmentId?: string;
    initialContext?: AgentSalesContext;
  };
  expected: {
    mustCallTools?: ToolName[];
    mustNotCallTools?: ToolName[];
    mustIncludePayloadTypes?: AgentPayloadType[];
    mustNotIncludePayloadTypes?: AgentPayloadType[];
    recommendationCount?: number;
    mustMention?: string[];
    mustNotMention?: string[];
    extractedCriteria?: {
      category?: string;
      priceMax?: number;
      useCases?: string[];
      preferredBrands?: string[];
      rejectedBrands?: string[];
    };
  };
};

export const agentEvalCases: AgentEvalCase[] = [
  {
    id: "laptop-ai-under-25m",
    input: {
      sessionId: "eval-session-1",
      message: "Tôi cần laptop học AI dưới 25 triệu",
    },
    expected: {
      mustCallTools: ["recommend_products"],
      mustIncludePayloadTypes: ["product_cards"],
      recommendationCount: 3,
      extractedCriteria: {
        category: "Laptop",
        priceMax: 25_000_000,
        useCases: ["study"],
      },
      mustNotMention: ["I do not have reliable", "handoff", "Tiki", "Shopee"],
    },
  },
  {
    id: "laptop-ai-local-under-30m",
    input: {
      sessionId: "eval-session-4",
      message:
        "Toi can laptop duoi 30 trieu de hoc AI, train model local, nhe cang tot",
    },
    expected: {
      mustCallTools: ["recommend_products"],
      mustIncludePayloadTypes: ["product_cards"],
      recommendationCount: 3,
      extractedCriteria: {
        category: "Laptop",
        priceMax: 30_000_000,
        useCases: ["ai_local", "study", "portable"],
      },
      mustNotMention: ["I do not have reliable", "handoff", "Tiki", "Shopee"],
    },
  },
  {
    id: "reject-macbook-prefer-asus-web-dev",
    input: {
      sessionId: "eval-session-5",
      message:
        "Khong lay MacBook, uu tien ASUS, dung de code web duoi 25 trieu",
    },
    expected: {
      mustCallTools: ["recommend_products"],
      mustIncludePayloadTypes: ["product_cards"],
      extractedCriteria: {
        category: "Laptop",
        priceMax: 25_000_000,
        useCases: ["web_development"],
        preferredBrands: ["ASUS"],
        rejectedBrands: ["Apple"],
      },
      mustNotMention: ["I do not have reliable", "handoff", "Tiki", "Shopee"],
    },
  },
  {
    id: "broad-laptop-clarify",
    input: {
      sessionId: "eval-session-2",
      message: "I want to buy a new laptop",
    },
    expected: {
      mustNotCallTools: ["recommend_products"],
      mustIncludePayloadTypes: ["clarification"],
      mustMention: ["budget"],
      mustNotMention: ["I do not have reliable", "handoff"],
    },
  },
  {
    id: "cart-action-confirmation",
    input: {
      sessionId: "eval-session-3",
      message:
        "Them san pham 11111111-1111-4111-8111-111111111111 vao gio hang",
    },
    expected: {
      mustIncludePayloadTypes: ["action_confirmation"],
      mustNotMention: ["I do not have reliable", "handoff"],
    },
  },
  {
    id: "web-evidence-browse",
    input: {
      sessionId: "eval-session-6",
      message:
        "tim review chi tiet laptop PV-LAP-001 tren mang xem co nong khong",
    },
    expected: {
      mustCallTools: ["browse_and_extract"],
      mustNotMention: ["I do not have reliable", "handoff"],
    },
  },
  {
    id: "followup-second-product-details",
    input: {
      sessionId: "eval-session-8",
      message: "Cho tôi xem thêm chi tiết sản phẩm thứ hai",
      initialContext: {
        lastRecommendation: {
          productIds: [
            "11111111-1111-4111-8111-111111111111",
            "22222222-2222-4222-8222-222222222222",
            "33333333-3333-4333-8333-333333333333",
          ],
        },
      },
    },
    expected: {
      mustCallTools: ["get_product_details"],
      mustIncludePayloadTypes: ["product_cards"],
      recommendationCount: 1,
      mustMention: ["Laptop Balance 15"],
      mustNotMention: ["I do not have reliable", "handoff"],
    },
  },
  {
    id: "unsupported-filter-fallback",
    input: {
      sessionId: "eval-session-7",
      message:
        "laptop duoi 25 trieu co man hinh oled chong nhin trom va cong thunderbolt 5",
    },
    expected: {
      mustIncludePayloadTypes: ["clarification"],
      mustMention: ["OLED", "Thunderbolt 5"],
      mustNotMention: ["I do not have reliable", "handoff"],
    },
  },
];
