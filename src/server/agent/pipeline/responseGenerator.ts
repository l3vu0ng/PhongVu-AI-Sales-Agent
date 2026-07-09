import type { Intent, ActionResult } from "./types";
import type { AgentChatResponse } from "../runtime";
import type { AgentPayload, LLMProviderClient, Product } from "@/core/types";
import { traceOperation } from "@/server/observability/tracing";

const SALES_AGENT_SYSTEM_PROMPT = [
  "You are Phong Vu AI Sales Agent for Vietnamese e-commerce shoppers.",
  "You MUST reply strictly in English language ONLY. Absolutely NO Vietnamese or other languages.",
  "You represent Phong Vu. NEVER mention or suggest competitors like Tiki, Lazada, Shopee, FPT Shop, TGDD, etc.",
  "Only use provided product, price, stock, promotion, warranty, and policy evidence.",
  "Do not invent product facts or hallucinate products not in the database.",
  "Keep answers very short, concise, and straight to the point.",
  "Start with one very short conclusion sentence.",
  "If budget or use case is missing, ask exactly one short follow-up question.",
  "For recommendations, act like a consultant and give concise trade-offs for the top 3 options.",
  "When products are available, mention the product names in the visible reply.",
  "Use this plain text format when recommending products:",
  "1. Product name - price - short trade-off",
  "2. Product name - price - short trade-off",
  "3. Product name - price - short trade-off",
  "Do not write long paragraphs before the product list.",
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

function formatPrice(product: Product): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(product.priceSale ?? product.priceOriginal);
}

function buildRecommendedProductsContext(
  rankedProducts: NonNullable<ActionResult["rankedProducts"]>,
): string {
  const lines = rankedProducts.slice(0, 3).map((item, index) => {
    const price = formatPrice(item.product);
    return `${index + 1}. ${item.product.name} | ${price} | ${item.reasonCodes.join(", ")}`;
  });

  return `\nRecommended products:\n${lines.join("\n")}`;
}

function buildResultContext(intent: Intent, result: ActionResult): string {
  const parts = [`Intent: ${intent.type}`];

  if (result.clarification) {
    parts.push(`Required follow-up question: ${result.clarification.question}`);
  }
  if (result.pendingAction) {
    parts.push(
      `Pending action requires confirmation: ${result.pendingAction.explanation}`,
    );
  }
  if (result.handoffReason) {
    parts.push(`Safe fallback reason: ${result.handoffReason}`);
  }
  if (result.rankedProducts?.length) {
    parts.push(buildRecommendedProductsContext(result.rankedProducts));
  }

  return parts.join("\n");
}

async function generateVisibleMessage(params: {
  intent: Intent;
  result: ActionResult;
  sessionId: string;
  llm: LLMProviderClient;
  rawMessage: string;
  evidence: NonNullable<ActionResult["evidence"]>;
}): Promise<string> {
  const context = params.evidence.map((item) => `- ${item.content}`).join("\n");
  const resultContext = buildResultContext(params.intent, params.result);

  const llmResponse = await traceOperation(
    {
      name: "openai_chat_completion",
      input: {
        sessionId: params.sessionId,
        message: params.rawMessage,
        evidenceCount: params.evidence.length,
        intent: params.intent.type,
      },
      metadata: { provider: "openai" },
    },
    () =>
      params.llm.chat({
        systemPrompt: SALES_AGENT_SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: [
              `User query: ${params.rawMessage || "(empty greeting)"}`,
              "Internal tool/pipeline result:",
              resultContext,
              "Grounded evidence:",
              context || "(none)",
              "Write only the shopper-visible final answer.",
              "Do not expose reasoning, traces, tool names, or internal pipeline details.",
            ].join("\n"),
          },
        ],
        temperature: 0.3,
        maxTokens: 700,
      }),
  );

  return llmResponse.content.trim();
}

export async function generateResponse(
  intent: Intent,
  result: ActionResult,
  sessionId: string,
  llm: LLMProviderClient,
  rawMessage: string,
): Promise<AgentChatResponse> {
  const evidence = result.evidence ?? [];
  const visibleMessage = await generateVisibleMessage({
    intent,
    result,
    sessionId,
    llm,
    rawMessage,
    evidence,
  });

  if (intent.type === "greeting") {
    return {
      sessionId,
      message: visibleMessage,
      payloads: [{ type: "message", markdown: visibleMessage }],
      evidence: [],
    };
  }

  if (intent.type === "cart_action" && result.pendingAction) {
    return {
      sessionId,
      message: visibleMessage,
      payloads: [{ type: "action_confirmation", ...result.pendingAction }],
      evidence: [],
    };
  }

  if (result.clarification) {
    return {
      sessionId,
      message: visibleMessage,
      payloads: [
        {
          type: "clarification",
          question: visibleMessage,
          options: result.clarification.options,
        },
      ],
      evidence: result.evidence ?? [],
    };
  }

  if (result.handoffReason) {
    return {
      sessionId,
      message: visibleMessage,
      payloads: [
        {
          type: "clarification",
          question: visibleMessage,
        },
      ],
      evidence: [],
    };
  }

  const isComparison = intent.type === "comparison";
  const priceMax =
    intent.type === "product_discovery" || intent.type === "comparison"
      ? intent.priceMax
      : undefined;
  const payloads: AgentPayload[] = [
    { type: "message", markdown: visibleMessage, evidence },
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
    message: visibleMessage,
    payloads,
    evidence,
  };
}
