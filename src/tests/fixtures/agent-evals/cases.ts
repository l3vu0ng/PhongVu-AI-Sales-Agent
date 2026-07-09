import type { AgentPayloadType } from "@/core/types";
import type { ToolName } from "@/server/agent/toolRegistry";

export type AgentEvalCase = {
  id: string;
  input: {
    sessionId: string;
    message: string;
    attachmentId?: string;
  };
  expected: {
    mustCallTools?: ToolName[];
    mustNotCallTools?: ToolName[];
    mustIncludePayloadTypes?: AgentPayloadType[];
    mustNotIncludePayloadTypes?: AgentPayloadType[];
    recommendationCount?: number;
    mustMention?: string[];
    mustNotMention?: string[];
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
];
