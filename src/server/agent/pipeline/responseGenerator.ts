import type { Intent, ActionResult } from "./types";
import type { AgentChatResponse } from "../runtime";
import type { AgentPayload, LLMProviderClient, Product } from "@/core/types";
import { traceOperation } from "@/server/observability/tracing";

const GREETING_RESPONSE =
  "Xin chao! Toi la tro ly ban hang AI cua Phong Vu. Ban can tim san pham nao hom nay?";

const SALES_AGENT_SYSTEM_PROMPT = [
  "You are Phong Vu AI Sales Agent for Vietnamese e-commerce shoppers.",
  "Only use provided product, price, stock, promotion, warranty, and policy evidence.",
  "Do not invent product facts. If evidence is missing, say data is unavailable and hand off.",
  "Recommend with concise trade-offs and reason codes.",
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
      message: "Minh can ban xac nhan truoc khi them san pham vao gio hang.",
      payloads: [{ type: "action_confirmation", ...result.pendingAction }],
      evidence: [],
    };
  }

  if (result.handoffReason) {
    return {
      sessionId,
      message:
        "Xin loi, hien khong co du lieu du tin cay de tra loi cau hoi nay. Toi se chuyen thong tin sang nhan vien ho tro.",
      payloads: [
        {
          type: "handoff",
          reason: result.handoffReason,
          summary: result.handoffSummary ?? "",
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
      name: "gemini_chat_completion",
      input: { sessionId, message: rawMessage, evidenceCount: evidence.length },
      metadata: { provider: "gemini" },
    },
    () =>
      llm.chat({
        model: isComparison ? "gemini-2.0-flash" : "gemini-2.0-flash-lite",
        systemPrompt: SALES_AGENT_SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: `User query: ${rawMessage}\nGrounded evidence:\n${context}`,
          },
        ],
        temperature: 0.2,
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
