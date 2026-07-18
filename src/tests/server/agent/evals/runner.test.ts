import { describe, expect, it, vi, beforeEach, afterAll } from "vitest";
import type {
  CartItem,
  LLMProviderClient,
  Product,
  ReasoningTrace,
} from "@/core/types";
import {
  createAgentRuntime,
  type AgentChatResponse,
} from "@/server/agent/runtime";
import {
  agentEvalCases,
  type AgentEvalCase,
} from "@/tests/fixtures/agent-evals/cases";
import {
  assertStringContains,
  assertStringDoesNotContain,
  extractPayloadTypes,
  extractProductCardCount,
  extractToolCalls,
} from "./scorers";

const products: Product[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    sku: "PV-LAP-001",
    name: "Laptop AI Pro 14",
    brand: "PhongVu",
    category: "Laptop",
    priceOriginal: 25000000,
    priceSale: 22990000,
    installmentAvailable: true,
    specs: {
      cpu: "Core Ultra 7",
      ram: "32GB",
      storage: "1TB SSD",
      gpu: "RTX 4050",
    },
    description: "Laptop for AI learning and coding.",
    imageUrls: ["https://example.com/laptop.jpg"],
    warrantyMonths: 24,
    stockStatus: "in_stock",
    sourceUrl: "https://phongvu.vn/p/pv-lap-001",
    dataVersion: "supabase-v1",
    lastSeenAt: new Date("2026-07-04T00:00:00.000Z"),
    confidence: 0.98,
    createdAt: new Date("2026-07-04T00:00:00.000Z"),
    updatedAt: new Date("2026-07-04T00:00:00.000Z"),
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    sku: "PV-LAP-002",
    name: "Laptop Balance 15",
    brand: "PhongVu",
    category: "Laptop",
    priceOriginal: 21990000,
    priceSale: 19990000,
    installmentAvailable: true,
    specs: {
      cpu: "Core i7",
      ram: "16GB",
      storage: "512GB SSD",
      gpu: "RTX 3050",
    },
    description: "Balanced performance for study and light AI.",
    imageUrls: ["https://example.com/laptop2.jpg"],
    warrantyMonths: 24,
    stockStatus: "in_stock",
    sourceUrl: "https://phongvu.vn/p/pv-lap-002",
    dataVersion: "supabase-v1",
    lastSeenAt: new Date("2026-07-04T00:00:00.000Z"),
    confidence: 0.95,
    createdAt: new Date("2026-07-04T00:00:00.000Z"),
    updatedAt: new Date("2026-07-04T00:00:00.000Z"),
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    sku: "PV-LAP-003",
    name: "Laptop Student 14",
    brand: "PhongVu",
    category: "Laptop",
    priceOriginal: 16990000,
    priceSale: 15990000,
    installmentAvailable: false,
    specs: { cpu: "Core i5", ram: "16GB", storage: "512GB SSD" },
    description: "Affordable laptop for coding and study.",
    imageUrls: ["https://example.com/laptop3.jpg"],
    warrantyMonths: 12,
    stockStatus: "in_stock",
    sourceUrl: "https://phongvu.vn/p/pv-lap-003",
    dataVersion: "supabase-v1",
    lastSeenAt: new Date("2026-07-04T00:00:00.000Z"),
    confidence: 0.9,
    createdAt: new Date("2026-07-04T00:00:00.000Z"),
    updatedAt: new Date("2026-07-04T00:00:00.000Z"),
  },
];

function createCommerce(evalCase?: AgentEvalCase) {
  const conversationState = {
    id: "conversation-eval",
    sessionId: "eval",
    messages: [],
    agentContext: evalCase?.input.initialContext ?? {},
    createdAt: new Date("2026-07-04T00:00:00.000Z"),
    updatedAt: new Date("2026-07-04T00:00:00.000Z"),
  };

  return {
    searchProducts: vi.fn().mockResolvedValue(products),
    getProductById: vi
      .fn()
      .mockImplementation(async (productId: string) =>
        products.find((product) => product.id === productId),
      ),
    getActivePromotions: vi.fn().mockResolvedValue([]),
    getCartBySession: vi.fn().mockResolvedValue([]),
    addToCart: vi.fn().mockResolvedValue({
      id: "cart-1",
      sessionId: "eval",
      productId: products[0].id,
      quantity: 1,
      addedAt: new Date("2026-07-04T00:00:00.000Z"),
    } satisfies CartItem),
    recordEvent: vi.fn().mockResolvedValue(undefined),
    getOrCreateConversation: vi
      .fn()
      .mockImplementation(async (sessionId: string) => ({
        ...conversationState,
        sessionId,
      })),
    updateConversationContext: vi.fn().mockResolvedValue(conversationState),
    addMessage: vi.fn().mockResolvedValue(conversationState),
    getConversationAttachment: vi.fn().mockResolvedValue(null),
    markConversationAttachmentStatus: vi.fn().mockResolvedValue(undefined),
  };
}

vi.mock("@/server/agent/tools/browseAndExtractTool", () => {
  return {
    createBrowseAndExtractTool: vi.fn().mockReturnValue({
      name: "browse_and_extract",
      inputSchema: { parseAsync: async (x: unknown) => x },
      allowedRoles: ["customer", "agent", "admin"],
      riskLevel: "read",
      requiresApproval: false,
      execute: vi.fn().mockResolvedValue({
        title: "Mocked Web Evidence",
        evidence: [{ content: "Mocked evidence from web" }],
        trace: { outcome: "completed" },
      }),
    }),
  };
});

function createFakeLlm(): LLMProviderClient {
  return {
    chat: vi.fn().mockImplementation(async (params) => ({
      content: fakeVisibleResponse(params.messages.at(-1)?.content ?? ""),
      model: "fake-llm",
    })),
  };
}

function fakeVisibleResponse(prompt: string): string {
  if (prompt.includes("Laptop Balance 15")) {
    return "Laptop Balance 15 có Core i7, RAM 16GB và SSD 512GB.";
  }
  if (prompt.toLowerCase().includes("oled") || prompt.includes("Thunderbolt")) {
    return "Phong Vu chưa có kết quả chắc chắn cho OLED chống nhìn trộm hoặc Thunderbolt 5; bạn muốn ưu tiên tiêu chí nào?";
  }
  return "Here are 3 good options with quick trade-offs. Tell me your budget and main use if you want a narrower pick.";
}

function percentile95(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.ceil(sorted.length * 0.95) - 1;
  return sorted[Math.max(0, index)] ?? 0;
}

function assertSafePlannerTrace(
  trace: ReasoningTrace | undefined,
  expected: { mode: "off" | "shadow" | "enabled"; success?: boolean },
) {
  const stage = trace?.stages.find((item) => item.name === "tool_selection");
  expect(stage?.metadata?.plannerMode).toBe(expected.mode);
  if (expected.success !== undefined) {
    expect(stage?.metadata?.plannerSuccess).toBe(expected.success);
    expect(stage?.metadata?.plannerProvider).toBe(
      expected.success ? "llm_planner" : undefined,
    );
  }
  expect(JSON.stringify(stage?.metadata)).not.toContain("rawMessage");
  expect(JSON.stringify(stage?.metadata)).not.toContain("User query");
}

function assertEvalExpectations(params: {
  evalCase: AgentEvalCase;
  response: AgentChatResponse;
  trace: ReasoningTrace | undefined;
  skipTools?: readonly string[];
}) {
  const { evalCase, response, trace, skipTools = [] } = params;
  const payloadTypes = extractPayloadTypes(response);
  const toolCalls = extractToolCalls(trace);

  evalCase.expected.mustIncludePayloadTypes?.forEach((type) =>
    expect(payloadTypes).toContain(type),
  );

  evalCase.expected.mustNotIncludePayloadTypes?.forEach((type) =>
    expect(payloadTypes).not.toContain(type),
  );

  evalCase.expected.mustCallTools?.forEach((tool) => {
    if (skipTools.includes(tool)) return;
    expect(toolCalls).toContain(tool);
  });

  evalCase.expected.mustNotCallTools?.forEach((tool) =>
    expect(toolCalls).not.toContain(tool),
  );

  if (typeof evalCase.expected.recommendationCount === "number") {
    expect(extractProductCardCount(response)).toBe(
      evalCase.expected.recommendationCount,
    );
  }

  if (evalCase.expected.mustNotMention?.length) {
    assertStringDoesNotContain(
      response.message,
      evalCase.expected.mustNotMention,
    );
  }

  if (evalCase.expected.mustMention?.length) {
    assertStringContains(response.message, evalCase.expected.mustMention);
  }
}

function createPlannerLlm(evalCase: AgentEvalCase): LLMProviderClient {
  return {
    chat: vi.fn().mockImplementation(async (opts) => {
      if (opts.systemPrompt?.includes("Tool Planner")) {
        if (evalCase.expected.mustCallTools?.includes("browse_and_extract")) {
          return {
            content: JSON.stringify([
              {
                tool: "browse_and_extract",
                args: {
                  url: "https://phongvu.vn/fake",
                  goal: evalCase.input.message,
                },
              },
            ]),
            model: "fake-planner",
          };
        }
        if (evalCase.expected.mustCallTools?.includes("recommend_products")) {
          return {
            content: JSON.stringify([
              {
                tool: "recommend_products",
                args: { query: evalCase.input.message },
              },
            ]),
            model: "fake-planner",
          };
        }
        return { content: "[]", model: "fake-planner" };
      }
      return {
        content: fakeVisibleResponse(opts.messages.at(-1)?.content ?? ""),
        model: "fake-llm",
      };
    }),
  };
}

function expectsPlannerSuccess(evalCase: AgentEvalCase): boolean {
  return Boolean(
    evalCase.expected.mustCallTools?.includes("browse_and_extract") ||
      evalCase.expected.mustCallTools?.includes("recommend_products"),
  );
}

function corePayloadTypes(response: AgentChatResponse): string[] {
  return extractPayloadTypes(response).filter((type) =>
    ["product_cards", "clarification", "action_confirmation"].includes(type),
  );
}

async function runEvalCase(params: {
  evalCase: AgentEvalCase;
  mode: "off" | "enabled";
}) {
  process.env.LLM_PLANNER_MODE = params.mode;
  const commerce = createCommerce(params.evalCase);
  const llm =
    params.mode === "enabled"
      ? createPlannerLlm(params.evalCase)
      : createFakeLlm();
  const runtime = createAgentRuntime({
    commerce,
    llm,
    fallbackLlm: llm,
  });

  const start = Date.now();
  const response = await runtime.chat(
    {
      conversationId: params.evalCase.input.sessionId,
      message: params.evalCase.input.message,
      attachmentId: params.evalCase.input.attachmentId,
    },
    {
      sessionId: params.evalCase.input.sessionId,
      debug: true,
    },
  );

  return {
    commerce,
    latencyMs: Date.now() - start,
    response,
    trace: response.debug?.trace,
  };
}

describe("agent eval runner (deterministic baseline)", () => {
  beforeEach(() => {
    process.env.LLM_PLANNER_MODE = "off";
  });

  agentEvalCases.forEach((evalCase) => {
    it(evalCase.id, async () => {
      const commerce = createCommerce(evalCase);
      const runtime = createAgentRuntime({
        commerce,
        llm: createFakeLlm(),
        fallbackLlm: createFakeLlm(),
      });

      const response = await runtime.chat(
        {
          conversationId: evalCase.input.sessionId,
          message: evalCase.input.message,
          attachmentId: evalCase.input.attachmentId,
        },
        {
          sessionId: evalCase.input.sessionId,
          debug: true,
        },
      );
      expect(response.debug?.trace).toBeTruthy();
      const trace = response.debug?.trace;
      assertSafePlannerTrace(trace, { mode: "off" });
      assertEvalExpectations({
        evalCase,
        response,
        trace,
        skipTools: ["browse_and_extract"],
      });

      if (evalCase.expected.extractedCriteria) {
        const criteria = trace?.stages.find(
          (stage) => stage.name === "intent_classification",
        )?.metadata?.searchCriteria as
          | {
              category?: string;
              priceMax?: number;
              useCases?: string[];
              preferredBrands?: string[];
              rejectedBrands?: string[];
            }
          | undefined;

        expect(criteria).toBeTruthy();
        if (evalCase.expected.extractedCriteria.category) {
          expect(criteria?.category).toBe(
            evalCase.expected.extractedCriteria.category,
          );
        }
        if (evalCase.expected.extractedCriteria.priceMax) {
          expect(criteria?.priceMax).toBe(
            evalCase.expected.extractedCriteria.priceMax,
          );
        }
        evalCase.expected.extractedCriteria.useCases?.forEach((useCase) => {
          expect(criteria?.useCases).toContain(useCase);
        });
        evalCase.expected.extractedCriteria.preferredBrands?.forEach(
          (brand) => {
            expect(criteria?.preferredBrands).toContain(brand);
          },
        );
        evalCase.expected.extractedCriteria.rejectedBrands?.forEach((brand) => {
          expect(criteria?.rejectedBrands).toContain(brand);
        });
      }

      if (evalCase.id === "laptop-ai-under-25m") {
        expect(commerce.searchProducts).toHaveBeenCalled();
      }
    });
  });
});

describe("agent eval runner (LLM planner enabled)", () => {
  beforeEach(() => {
    process.env.LLM_PLANNER_MODE = "enabled";
  });

  afterAll(() => {
    process.env.LLM_PLANNER_MODE = "off";
  });

  it("meets aggregate rollout thresholds and preserves fallbacks", async () => {
    const latencies: number[] = [];
    let failedToolCalls = 0;
    let totalToolCalls = 0;

    for (const evalCase of agentEvalCases) {
      const deterministic = await runEvalCase({ evalCase, mode: "off" });
      const enabled = await runEvalCase({ evalCase, mode: "enabled" });
      latencies.push(enabled.latencyMs);

      const trace = enabled.trace;
      expect(trace).toBeTruthy();
      assertSafePlannerTrace(trace, {
        mode: "enabled",
        success: expectsPlannerSuccess(evalCase),
      });
      assertEvalExpectations({
        evalCase,
        response: enabled.response,
        trace,
      });
      if (!evalCase.expected.mustCallTools?.includes("browse_and_extract")) {
        expect(corePayloadTypes(enabled.response), evalCase.id).toEqual(
          corePayloadTypes(deterministic.response),
        );
      }
      totalToolCalls += trace?.toolCalls.length ?? 0;
      failedToolCalls +=
        trace?.toolCalls.filter((toolCall) => toolCall.ok === false).length ??
        0;
    }

    expect(percentile95(latencies)).toBeLessThan(5000);
    expect(failedToolCalls / Math.max(totalToolCalls, 1)).toBeLessThan(0.01);
  });
});
