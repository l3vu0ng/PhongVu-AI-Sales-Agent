import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  AgentSalesContext,
  ConversationMessage,
  LLMProviderClient,
  Product,
} from "@/core/types";
import { createAgentRuntime } from "@/server/agent/runtime";
import {
  agentConversationScenarios,
  type AgentConversationScenario,
} from "@/tests/fixtures/agent-evals/scenarios";

const products: Product[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    sku: "PV-LAP-001",
    name: "Laptop AI Pro 14",
    brand: "ASUS",
    category: "Laptop",
    priceOriginal: 24_990_000,
    priceSale: 23_990_000,
    installmentAvailable: true,
    specs: { ram: "32GB", storage: "1TB SSD", gpu: "RTX 4050" },
    description: "Laptop học AI và lập trình.",
    imageUrls: [],
    warrantyMonths: 24,
    stockStatus: "in_stock",
    sourceUrl: "https://phongvu.vn/p/pv-lap-001",
    dataVersion: "scenario-v1",
    lastSeenAt: new Date("2026-07-18T00:00:00.000Z"),
    confidence: 0.98,
    createdAt: new Date("2026-07-18T00:00:00.000Z"),
    updatedAt: new Date("2026-07-18T00:00:00.000Z"),
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    sku: "PV-LAP-002",
    name: "Laptop Balance 15",
    brand: "Lenovo",
    category: "Laptop",
    priceOriginal: 21_990_000,
    priceSale: 19_990_000,
    installmentAvailable: true,
    specs: { ram: "16GB", storage: "512GB SSD", gpu: "RTX 3050" },
    description: "Laptop cân bằng cho học tập và AI nhẹ.",
    imageUrls: [],
    warrantyMonths: 24,
    stockStatus: "in_stock",
    sourceUrl: "https://phongvu.vn/p/pv-lap-002",
    dataVersion: "scenario-v1",
    lastSeenAt: new Date("2026-07-18T00:00:00.000Z"),
    confidence: 0.96,
    createdAt: new Date("2026-07-18T00:00:00.000Z"),
    updatedAt: new Date("2026-07-18T00:00:00.000Z"),
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    sku: "PV-LAP-003",
    name: "Laptop Student 14",
    brand: "Acer",
    category: "Laptop",
    priceOriginal: 17_990_000,
    priceSale: 16_990_000,
    installmentAvailable: false,
    specs: { ram: "16GB", storage: "512GB SSD" },
    description: "Laptop học tập và lập trình phổ thông.",
    imageUrls: [],
    warrantyMonths: 12,
    stockStatus: "in_stock",
    sourceUrl: "https://phongvu.vn/p/pv-lap-003",
    dataVersion: "scenario-v1",
    lastSeenAt: new Date("2026-07-18T00:00:00.000Z"),
    confidence: 0.93,
    createdAt: new Date("2026-07-18T00:00:00.000Z"),
    updatedAt: new Date("2026-07-18T00:00:00.000Z"),
  },
];

function mergeContext(
  current: AgentSalesContext,
  patch: AgentSalesContext,
): AgentSalesContext {
  return {
    ...current,
    ...patch,
    preferences: {
      ...(current.preferences ?? {}),
      ...(patch.preferences ?? {}),
    },
    pending: "pending" in patch ? patch.pending : current.pending,
    lastRecommendation:
      "lastRecommendation" in patch
        ? patch.lastRecommendation
        : current.lastRecommendation,
    failureCount:
      "failureCount" in patch ? patch.failureCount : current.failureCount,
  };
}

function createScenarioCommerce() {
  const state: {
    context: AgentSalesContext;
    messages: ConversationMessage[];
  } = { context: {}, messages: [] };

  const commerce = {
    searchProducts: vi.fn().mockResolvedValue(products),
    getProductById: vi
      .fn()
      .mockImplementation(async (productId: string) =>
        products.find((product) => product.id === productId),
      ),
    checkProductPrice: vi.fn().mockResolvedValue(null),
    checkProductStock: vi.fn().mockResolvedValue({
      stockStatus: "in_stock",
      lastUpdated: new Date("2026-07-18T00:00:00.000Z"),
    }),
    getActivePromotions: vi.fn().mockResolvedValue([]),
    addToCart: vi.fn(),
    removeFromCart: vi.fn(),
    recordEvent: vi.fn().mockResolvedValue(undefined),
    getConversationAttachment: vi.fn().mockResolvedValue(null),
    markConversationAttachmentStatus: vi.fn().mockResolvedValue(undefined),
    getOrCreateConversation: vi.fn().mockImplementation(async (sessionId) => ({
      id: "scenario-conversation",
      sessionId,
      messages: state.messages,
      agentContext: state.context,
      createdAt: new Date("2026-07-18T00:00:00.000Z"),
      updatedAt: new Date("2026-07-18T00:00:00.000Z"),
    })),
    updateConversationContext: vi
      .fn()
      .mockImplementation(async (_sessionId, patch: AgentSalesContext) => {
        state.context = mergeContext(state.context, patch);
        return state.context;
      }),
    addMessage: vi.fn().mockImplementation(async ({ message }) => {
      state.messages.push({
        id: crypto.randomUUID(),
        timestamp: new Date(),
        ...message,
      });
      return state.messages.at(-1);
    }),
  };

  return { commerce, state };
}

function createScenarioLlm(
  scenario: AgentConversationScenario,
): LLMProviderClient {
  return {
    chat: vi.fn().mockImplementation(async (params) => {
      if (params.systemPrompt?.includes("Tool Planner")) {
        return {
          content: JSON.stringify(scenario.plannerPlan ?? []),
          model: "scenario-planner",
        };
      }

      const prompt = params.messages.at(-1)?.content ?? "";
      const followUp = prompt.match(/Required follow-up question: (.+)/)?.[1];
      if (followUp) return { content: followUp, model: "scenario-llm" };
      if (prompt.includes("Pending action requires confirmation")) {
        return {
          content: "Xác nhận thêm Laptop Balance 15 vào giỏ hàng?",
          model: "scenario-llm",
        };
      }
      if (prompt.includes("Safe fallback reason")) {
        return {
          content: "Tôi chỉ hỗ trợ tư vấn sản phẩm và chính sách Phong Vũ.",
          model: "scenario-llm",
        };
      }
      if (prompt.includes("Warranty:")) {
        return {
          content: "Sản phẩm laptop trong dữ liệu hiện có bảo hành 24 tháng.",
          model: "scenario-llm",
        };
      }
      return {
        content: "Laptop AI Pro 14, Laptop Balance 15 và Laptop Student 14.",
        model: "scenario-llm",
      };
    }),
  };
}

afterEach(() => {
  process.env.LLM_PLANNER_MODE = "off";
});

describe("agent conversation scenario harness", () => {
  for (const scenario of agentConversationScenarios) {
    it(scenario.id, async () => {
      process.env.LLM_PLANNER_MODE = scenario.plannerMode;
      const { commerce, state } = createScenarioCommerce();
      const llm = createScenarioLlm(scenario);
      const runtime = createAgentRuntime({ commerce, llm, fallbackLlm: llm });

      for (const turn of scenario.turns) {
        const recommendationBeforeTurn = [
          ...(state.context.lastRecommendation?.productIds ?? []),
        ];
        const response = await runtime.chat(
          { conversationId: scenario.id, message: turn.message },
          { sessionId: scenario.id, debug: true },
        );
        const trace = response.debug?.trace;
        const intentStage = trace?.stages.find(
          (stage) => stage.name === "intent_classification",
        );
        const toolSelection = trace?.stages.find(
          (stage) => stage.name === "tool_selection",
        );
        const toolNames = trace?.toolCalls.map((call) => call.name) ?? [];

        expect(intentStage?.metadata?.salesPhase, turn.message).toBe(
          turn.expected.phase,
        );
        expect(
          response.payloads.some(
            (payload) => payload.type === turn.expected.payloadType,
          ),
          turn.message,
        ).toBe(true);
        for (const tool of turn.expected.mustCallTools ?? []) {
          expect(toolNames, turn.message).toContain(tool);
        }
        for (const tool of turn.expected.mustFailTools ?? []) {
          expect(
            trace?.toolCalls,
            `${turn.message}: expected failed ${tool} trace`,
          ).toContainEqual(
            expect.objectContaining({
              name: tool,
              ok: false,
              error: "INVALID_ARGUMENTS",
            }),
          );
        }
        for (const tool of turn.expected.mustNotCallTools ?? []) {
          expect(toolNames, turn.message).not.toContain(tool);
        }
        if (turn.expected.pendingKind) {
          expect(state.context.pending?.kind, turn.message).toBe(
            turn.expected.pendingKind,
          );
        } else if (turn.expected.payloadType === "product_cards") {
          expect(state.context.pending, turn.message).toBeUndefined();
        }
        if (turn.expected.focusedRecommendationIndex !== undefined) {
          const expectedProductId =
            recommendationBeforeTurn[turn.expected.focusedRecommendationIndex];
          expect(
            state.context.lastRecommendation?.focusedProductId,
            turn.message,
          ).toBe(expectedProductId);
          if (state.context.pending?.kind === "confirm_cart_action") {
            expect(state.context.pending.action.productId, turn.message).toBe(
              expectedProductId,
            );
          }
        }
        if (turn.expected.preferences) {
          expect(state.context.preferences, turn.message).toMatchObject(
            turn.expected.preferences,
          );
        }
        if (turn.expected.plannerSuccess !== undefined) {
          expect(toolSelection?.metadata?.plannerSuccess, turn.message).toBe(
            turn.expected.plannerSuccess,
          );
        }
      }
    });
  }

  it("records a failed tool call and degrades to a customer-safe clarification", async () => {
    process.env.LLM_PLANNER_MODE = "off";
    const { commerce } = createScenarioCommerce();
    commerce.searchProducts.mockRejectedValue(new Error("catalog unavailable"));
    const scenario = agentConversationScenarios[0];
    const llm = createScenarioLlm(scenario);
    const runtime = createAgentRuntime({ commerce, llm, fallbackLlm: llm });

    const response = await runtime.chat(
      {
        conversationId: "tool-failure",
        message: "Tư vấn laptop học AI dưới 25 triệu",
      },
      { sessionId: "tool-failure", debug: true },
    );

    expect(response.payloads[0]).toMatchObject({ type: "clarification" });
    expect(response.debug?.trace.toolCalls).toContainEqual(
      expect.objectContaining({
        name: "recommend_products",
        ok: false,
        error: "TOOL_FAILED",
      }),
    );
  });
});
