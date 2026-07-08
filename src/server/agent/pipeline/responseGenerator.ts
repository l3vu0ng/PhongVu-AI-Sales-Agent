import type { Intent, ActionResult } from "./types";
import type { AgentChatResponse } from "../runtime";
import type { AgentPayload, LLMProviderClient, Product } from "@/core/types";
import { traceOperation } from "@/server/observability/tracing";

const GREETING_RESPONSE =
  "Hi, tell me your budget or main use and I will suggest the best fit.";

const SALES_AGENT_SYSTEM_PROMPT = [
  "You are Phong Vu AI Sales Agent for Vietnamese e-commerce shoppers.",
  "You MUST reply strictly in English language ONLY. Absolutely NO Vietnamese or other languages.",
  "You represent Phong Vu. NEVER mention or suggest competitors like Tiki, Lazada, Shopee, FPT Shop, TGDD, etc.",
  "Only use provided product, price, stock, promotion, warranty, and policy evidence.",
  "Do not invent product facts or hallucinate products not in the database.",
  "Keep answers very short, concise, and straight to the point.",
  "If budget or use case is missing, ask exactly one short follow-up question.",
  "For recommendations, act like a consultant and give concise trade-offs for the top 3 options.",
  "Never mention internal uncertainty, human handoff, or lack of confidence to the shopper during normal product discovery.",
  "Cart actions require explicit confirmation before mutation.",
].join("\n");

function buildReasonCodes(product: Product, priceMax?: number): string[] {
  const salePrice = product.priceSale ?? product.priceOriginal;
  const reasons: string[] = [];

  if (priceMax === undefined || salePrice <= priceMax)
    reasons.push("budget_fit");
  if (product.stockStatus === "in_stock") reasons.push("in_stock");
  if (product.priceSale && product.priceSale < product.priceOriginal)
    reasons.push("promotion_match");
  if (product.confidence >= 0.8) reasons.push("high_data_confidence");

  return reasons.length ? reasons : ["catalog_match"];
}

export async function generateResponse(
  intent: Intent,
  result: ActionResult,
  sessionId: string,
  llm: LLMProviderClient,
  rawMessage: string,
): Promise<AgentChatResponse> {
  if (intent.type === "greeting") {
    return {
      sessionId,
      message: GREETING_RESPONSE,
      payloads: [{ type: "message", markdown: GREETING_RESPONSE }],
      evidence: [],
    };
  }

  if (intent.type === "cart_action" && result.pendingAction) {
    return {
      sessionId,
      message: "Please confirm before I add this item to your cart.",
      payloads: [{ type: "action_confirmation", ...result.pendingAction }],
      evidence: [],
    };
  }

  if (result.clarification) {
    return {
      sessionId,
      message: result.clarification.question,
      payloads: [
        {
          type: "clarification",
          question: result.clarification.question,
          options: result.clarification.options,
        },
      ],
      evidence: result.evidence ?? [],
    };
  }

  if (result.handoffReason) {
    return {
      sessionId,
      message: "Please share your budget or main use so I can narrow it down.",
      payloads: [
        {
          type: "clarification",
          question:
            "Please share your budget or main use so I can narrow it down.",
        },
      ],
      evidence: [],
    };
  }

  const isComparison = intent.type === "comparison";
  const evidence = result.evidence ?? [];
  const context = evidence.map((item) => `- ${item.content}`).join("\n");

  const llmResponse = await traceOperation(
    {
      name: "kimi_chat_completion",
      input: { sessionId, message: rawMessage, evidenceCount: evidence.length },
      metadata: { provider: "kimi" },
    },
    () =>
      llm.chat({
        model: "moonshot-v1-8k",
        systemPrompt: SALES_AGENT_SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: `User query: ${rawMessage}\nGrounded evidence:\n${context}`,
          },
        ],
        temperature: 0.3,
        maxTokens: 700,
      }),
  );

  const priceMax =
    intent.type === "product_discovery" || intent.type === "comparison"
      ? intent.priceMax
      : undefined;
  const payloads: AgentPayload[] = [
    { type: "message", markdown: llmResponse.content, evidence },
  ];

  if (isComparison && result.products) {
    payloads.push({
      type: "comparison",
      products: result.products.map((product) => ({
        product,
        pros: buildReasonCodes(product, priceMax),
        cons: product.stockStatus === "out_of_stock" ? ["out_of_stock"] : [],
      })),
    });
  } else if (result.rankedProducts && result.rankedProducts.length > 0) {
    payloads.push({
      type: "product_cards",
      products: result.rankedProducts.map((item) => ({
        product: item.product,
        reasonCodes: item.reasonCodes.length
          ? item.reasonCodes
          : buildReasonCodes(item.product, priceMax),
      })),
    });
  }

  return {
    sessionId,
    message: llmResponse.content,
    payloads,
    evidence,
  };
}
