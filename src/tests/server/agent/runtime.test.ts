import { describe, expect, it, vi } from "vitest";
import type {
  AgentSalesContext,
  CartItem,
  LLMProviderClient,
  LLMMessage,
  Product,
} from "@/core/types";
import { createAgentRuntime } from "@/server/agent/runtime";

vi.mock("@/server/agent/image-search/visualSignalExtraction", () => ({
  extractVisualSignals: vi.fn().mockResolvedValue({
    category: "Laptop",
    categoryConfidence: "high",
    brand: "Asus",
    brandConfidence: "high",
    modelCode: "fa507nv",
    visibleText: [],
    tokens: ["asus", "tuf", "laptop", "fa507nv"],
    uncertaintyReasons: [],
  }),
}));

const product: Product = {
  id: "11111111-1111-4111-8111-111111111111",
  sku: "PV-LAP-001",
  name: "Laptop AI Pro 14",
  brand: "PhongVu",
  category: "Laptop",
  priceOriginal: 25000000,
  priceSale: 22990000,
  installmentAvailable: true,
  specs: { cpu: "Core Ultra 7", ram: "32GB", storage: "1TB SSD" },
  description: "Laptop cho AI, lap trinh va do hoa nhe.",
  imageUrls: ["https://example.com/laptop.jpg"],
  warrantyMonths: 24,
  stockStatus: "in_stock",
  sourceUrl: "https://phongvu.vn/p/pv-lap-001",
  dataVersion: "supabase-v1",
  lastSeenAt: new Date("2026-07-04T00:00:00.000Z"),
  confidence: 0.98,
  createdAt: new Date("2026-07-04T00:00:00.000Z"),
  updatedAt: new Date("2026-07-04T00:00:00.000Z"),
};

const monitorProduct: Product = {
  id: "33333333-3333-4333-8333-333333333333",
  sku: "PV-MON-024",
  name: "ASUS EyeCare 24 Monitor",
  brand: "ASUS",
  category: "Monitor",
  priceOriginal: 2990000,
  priceSale: 2790000,
  installmentAvailable: false,
  specs: { size: "24 inch", refreshRate: "75Hz" },
  description: "24 inch monitor for office work and study.",
  imageUrls: ["https://example.com/monitor.jpg"],
  warrantyMonths: 36,
  stockStatus: "in_stock",
  sourceUrl: "https://phongvu.vn/p/pv-mon-024",
  dataVersion: "supabase-v1",
  lastSeenAt: new Date("2026-07-04T00:00:00.000Z"),
  confidence: 0.97,
  createdAt: new Date("2026-07-04T00:00:00.000Z"),
  updatedAt: new Date("2026-07-04T00:00:00.000Z"),
};

function createCommerce(overrides = {}) {
  const conversationState = {
    id: "conversation-1",
    sessionId: "session-1",
    messages: [],
    agentContext: {} as AgentSalesContext,
    createdAt: new Date("2026-07-04T00:00:00.000Z"),
    updatedAt: new Date("2026-07-04T00:00:00.000Z"),
  };

  return {
    searchProducts: vi.fn().mockResolvedValue([product]),
    getProductById: vi.fn().mockResolvedValue(product),
    getActivePromotions: vi.fn().mockResolvedValue([]),
    getCartBySession: vi.fn().mockResolvedValue([]),
    addToCart: vi.fn().mockResolvedValue({
      id: "22222222-2222-4222-8222-222222222222",
      sessionId: "session-1",
      productId: product.id,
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
    updateConversationContext: vi
      .fn()
      .mockImplementation(
        async (_sessionId: string, patch: AgentSalesContext) => {
          conversationState.agentContext = {
            ...conversationState.agentContext,
            ...patch,
            preferences: {
              ...(conversationState.agentContext.preferences ?? {}),
              ...(patch.preferences ?? {}),
            },
          };

          if ("pending" in patch) {
            conversationState.agentContext.pending = patch.pending;
          }
          if ("lastRecommendation" in patch) {
            conversationState.agentContext.lastRecommendation =
              patch.lastRecommendation;
          }
          if ("failureCount" in patch) {
            conversationState.agentContext.failureCount = patch.failureCount;
          }

          return {
            ...conversationState,
          };
        },
      ),
    addMessage: vi.fn().mockImplementation(async ({ message }) => ({
      ...conversationState,
      messages: [
        ...conversationState.messages,
        {
          id: crypto.randomUUID(),
          timestamp: new Date(),
          ...message,
        },
      ],
    })),
    getConversationAttachment: vi.fn().mockResolvedValue({
      id: "attachment-1",
      sessionId: "session-1",
      conversationId: "conversation-1",
      storageBucket: "conversation-attachments",
      storagePath: "session-1/conversation-1/attachment-1.jpg",
      originalFileName: "asus-fa507nv-photo.jpg",
      contentType: "image/jpeg",
      byteSize: 128,
      status: "uploaded",
      expiresAt: new Date("2026-07-08T00:00:00.000Z"),
      createdAt: new Date("2026-07-07T00:00:00.000Z"),
      updatedAt: new Date("2026-07-07T00:00:00.000Z"),
    }),
    markConversationAttachmentStatus: vi.fn().mockResolvedValue(undefined),
    getConversationContext: vi
      .fn()
      .mockImplementation(async () => conversationState.agentContext),
    ...overrides,
  };
}

function createLlm(): LLMProviderClient {
  return {
    chat: vi.fn().mockImplementation(async (params) => {
      const prompt = params.messages
        .map((message: LLMMessage) => message.content)
        .join("\n");
      const followUp = prompt.match(/Required follow-up question: (.+)/)?.[1];
      if (followUp) {
        return { content: followUp, model: "gpt-4o-mini" };
      }
      if (prompt.includes("Pending action requires confirmation")) {
        return {
          content: "Please confirm before I add this item to your cart.",
          model: "gpt-4o-mini",
        };
      }
      if (prompt.includes(monitorProduct.name)) {
        return {
          content: `Here is the best 24 inch monitor match.\n1. ${monitorProduct.name} - good value and in stock`,
          model: "gpt-4o-mini",
        };
      }
      if (prompt.includes(product.name)) {
        return {
          content: `Here are the best laptop matches.\n1. ${product.name} - strong fit and in stock`,
          model: "gpt-4o-mini",
        };
      }
      return {
        content: "Tell me your budget or main use and I will help.",
        model: "gpt-4o-mini",
      };
    }),
  };
}

describe("agent runtime", () => {
  it("uses the LLM for greetings without calling commerce tools", async () => {
    const commerce = createCommerce();
    const llm = createLlm();
    const runtime = createAgentRuntime({ commerce, llm });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "xin chao",
    });

    expect(response.message).toContain("budget");
    expect(response.payloads[0]).toMatchObject({ type: "message" });
    expect(llm.chat).toHaveBeenCalled();
    expect(commerce.searchProducts).not.toHaveBeenCalled();
  });

  it("searches products and returns grounded product cards for buying questions", async () => {
    const commerce = createCommerce();
    const llm = createLlm();
    const runtime = createAgentRuntime({ commerce, llm });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "Tu van laptop hoc AI duoi 25 trieu",
    });

    expect(commerce.searchProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "Laptop",
        brand: undefined,
        query: expect.stringContaining("hoc AI"),
      }),
    );
    expect(response.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
        products: [
          expect.objectContaining({
            product,
            reasonCodes: expect.arrayContaining(["budget_fit", "in_stock"]),
          }),
        ],
      }),
    );
    expect(response.evidence[0]).toMatchObject({
      source: "products",
      dataVersion: "supabase-v1",
    });
  });

  it("asks for clarification instead of exposing handoff for broad shopping intents", async () => {
    const commerce = createCommerce({
      searchProducts: vi.fn().mockResolvedValue([]),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "I want to buy a new laptop",
    });

    expect(response.payloads[0]).toMatchObject({ type: "clarification" });
    expect(response.message).toContain("budget");
  });

  it("persists session criteria and recommends products on the next turn", async () => {
    const commerce = createCommerce();
    const llm = createLlm();
    const runtime = createAgentRuntime({ commerce, llm });

    const firstTurn = await runtime.chat({
      conversationId: "session-1",
      message: "I want to buy a new laptop",
    });
    expect(firstTurn.payloads[0]).toMatchObject({ type: "clarification" });

    const secondTurn = await runtime.chat({
      conversationId: "session-1",
      message: "Budget 20 million, coding and study",
    });

    expect(secondTurn.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
      }),
    );
    expect(secondTurn.message).toContain(product.name);
    expect(secondTurn.message).toContain("1.");
    expect(commerce.updateConversationContext).toHaveBeenCalled();
    expect(commerce.searchProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "Laptop",
        query: expect.stringContaining("coding and study"),
      }),
    );
  });

  it("does not ask for budget again when a complete English request has budget and use case", async () => {
    const commerce = createCommerce();
    const llm = createLlm();
    const runtime = createAgentRuntime({ commerce, llm });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "I want a laptop under 20 million VND for coding and study.",
    });

    expect(response.payloads[0]).not.toMatchObject({ type: "clarification" });
    expect(response.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
      }),
    );
    expect(commerce.searchProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "Laptop",
        query: expect.stringContaining("coding and study"),
      }),
    );
  });

  it("does not ask for budget or main use again when a complete request has no catalog match", async () => {
    const commerce = createCommerce({
      searchProducts: vi.fn().mockResolvedValue([]),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "I want a laptop under 20 million VND for coding and study.",
    });

    expect(response.payloads[0]).toMatchObject({ type: "clarification" });
    expect(response.message).not.toContain("budget and main use");
    expect(response.message).toContain("brand");
  });

  it("asks monitor-specific follow-up instead of repeating a brand question on no-match", async () => {
    const commerce = createCommerce({
      searchProducts: vi.fn().mockResolvedValue([]),
      getOrCreateConversation: vi.fn().mockResolvedValue({
        id: "conversation-1",
        sessionId: "session-1",
        messages: [],
        agentContext: {
          preferences: {
            category: "Monitor",
            budgetMax: 3000000,
            language: "en",
          },
        },
        createdAt: new Date("2026-07-04T00:00:00.000Z"),
        updatedAt: new Date("2026-07-04T00:00:00.000Z"),
      }),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "under 3 million is oke",
    });

    expect(response.payloads[0]).toMatchObject({ type: "clarification" });
    expect(response.message).toContain("24 or 27 inch");
    expect(response.message).not.toContain("brand");
  });

  it("uses a short monitor size follow-up instead of asking the same question again", async () => {
    const commerce = createCommerce({
      searchProducts: vi.fn().mockImplementation(async (params) => {
        if (params?.category === "Monitor") return [monitorProduct];
        return [product];
      }),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const firstTurn = await runtime.chat({
      conversationId: "session-1",
      message: "I want to buy monitor",
    });
    expect(firstTurn.message).toContain("budget");

    const secondTurn = await runtime.chat({
      conversationId: "session-1",
      message: "under 3 million is oke",
    });
    expect(secondTurn.message).toContain("24 or 27 inch");

    const thirdTurn = await runtime.chat({
      conversationId: "session-1",
      message: "24",
    });

    expect(thirdTurn.payloads[0]).not.toMatchObject({ type: "clarification" });
    expect(thirdTurn.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
        products: [
          expect.objectContaining({
            product: monitorProduct,
          }),
        ],
      }),
    );
    expect(thirdTurn.message).not.toContain("24 or 27 inch");
  });

  it("does not let stale monitor context hijack a laptop comparison", async () => {
    const commerce = createCommerce({
      searchProducts: vi.fn().mockImplementation(async (params) => {
        if (params?.category === "Laptop") return [product];
        return [];
      }),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    await runtime.chat({
      conversationId: "session-1",
      message: "I want to buy monitor",
    });
    await runtime.chat({
      conversationId: "session-1",
      message: "under 3 million is oke",
    });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "Compare ASUS and Lenovo laptops under 25 million VND.",
    });

    expect(response.payloads[0]).not.toMatchObject({ type: "clarification" });
    expect(response.payloads).toContainEqual(
      expect.objectContaining({
        type: "comparison",
      }),
    );
    expect(commerce.searchProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "Laptop",
        brand: "ASUS",
      }),
    );
    expect(response.message).not.toContain("monitor");
  });

  it("handles image-led product discovery and returns grounded product cards", async () => {
    const commerce = createCommerce();
    const llm = createLlm();
    const runtime = createAgentRuntime({ commerce, llm });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "Find this ASUS TUF A15",
      attachmentId: "attachment-1",
    });

    expect(commerce.getConversationAttachment).toHaveBeenCalledWith(
      "attachment-1",
    );
    expect(response.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
      }),
    );
  });

  it("asks for confirmation before add-to-cart and does not mutate cart in chat", async () => {
    const commerce = createCommerce();
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: `Them san pham ${product.id} vao gio hang`,
    });

    expect(response.payloads[0]).toMatchObject({
      type: "action_confirmation",
      action: { type: "add_to_cart", productId: product.id, quantity: 1 },
    });
    expect(commerce.addToCart).not.toHaveBeenCalled();
  });

  // --- EDGE CASES ---

  it("falls back to secondary LLM if primary LLM fails", async () => {
    const commerce = createCommerce();
    const primaryLlm = {
      chat: vi
        .fn()
        .mockRejectedValue(new Error("Primary LLM timeout or 500 error")),
    };
    const fallbackLlm = {
      chat: vi.fn().mockResolvedValue({
        content: "Fallback response from OpenAI",
        model: "gpt-4o-mini",
      }),
    };
    const runtime = createAgentRuntime({
      commerce,
      llm: primaryLlm,
      fallbackLlm,
    });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "Tu van laptop hoc AI duoi 25 trieu",
    });

    expect(primaryLlm.chat).toHaveBeenCalled();
    expect(fallbackLlm.chat).toHaveBeenCalled();
    expect(response.message).toContain("Fallback response");
  });

  it("handles empty or whitespace-only input safely", async () => {
    const commerce = createCommerce();
    const llm = createLlm();
    const runtime = createAgentRuntime({ commerce, llm });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "   \n  ",
    });

    expect(llm.chat).toHaveBeenCalled();
    expect(response.payloads[0].type).toBe("message");
  });

  it("handles tool execution failures safely without crashing", async () => {
    const commerce = createCommerce({
      searchProducts: vi
        .fn()
        .mockRejectedValue(new Error("Supabase connection error")),
    });
    const llm = createLlm();
    const runtime = createAgentRuntime({ commerce, llm });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "Tim laptop sinh vien",
    });

    expect(response.payloads[0].type).toBe("clarification");
  });
});
