import { describe, expect, it, vi } from "vitest";
import type {
  AgentSalesContext,
  CartItem,
  ConversationMessage,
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

const secondLaptopProduct: Product = {
  ...product,
  id: "66666666-6666-4666-8666-666666666666",
  sku: "PV-LAP-002",
  name: "Laptop Acer Aspire Lite 15",
  priceOriginal: 17_490_000,
  priceSale: 16_490_000,
  description: "Laptop học tập và văn phòng màn hình 15 inch.",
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

const gamingMonitorProduct: Product = {
  id: "44444444-4444-4444-8444-444444444444",
  sku: "PV-MON-144",
  name: "AOC Gaming 27 Monitor 144Hz",
  brand: "AOC",
  category: "Monitor",
  priceOriginal: 5_990_000,
  priceSale: 5_490_000,
  installmentAvailable: false,
  specs: { size: "27 inch", refreshRate: "144Hz", resolution: "FHD" },
  description: "27 inch 144Hz monitor for light gaming.",
  imageUrls: ["https://example.com/gaming-monitor.jpg"],
  warrantyMonths: 36,
  stockStatus: "in_stock",
  sourceUrl: "https://phongvu.vn/p/pv-mon-144",
  dataVersion: "supabase-v1",
  lastSeenAt: new Date("2026-07-04T00:00:00.000Z"),
  confidence: 0.97,
  createdAt: new Date("2026-07-04T00:00:00.000Z"),
  updatedAt: new Date("2026-07-04T00:00:00.000Z"),
};

const thirdLaptopProduct: Product = {
  ...product,
  id: "88888888-8888-4888-8888-888888888888",
  sku: "PV-LAP-003",
  name: "Laptop Lenovo IdeaPad 14",
  priceOriginal: 18_990_000,
  priceSale: 17_990_000,
  description: "Laptop hoc tap va van phong nhe.",
};

function createCommerce(overrides = {}) {
  const conversationState = {
    id: "conversation-1",
    sessionId: "session-1",
    messages: [] as ConversationMessage[],
    agentContext: {} as AgentSalesContext,
    createdAt: new Date("2026-07-04T00:00:00.000Z"),
    updatedAt: new Date("2026-07-04T00:00:00.000Z"),
  };

  return {
    searchProducts: vi.fn().mockResolvedValue([product]),
    getProductById: vi.fn().mockResolvedValue(product),
    getActivePromotions: vi.fn().mockResolvedValue([]),
    checkProductStock: vi.fn().mockResolvedValue({
      stockStatus: product.stockStatus,
      lastUpdated: product.lastSeenAt,
    }),
    checkProductPrice: vi.fn().mockResolvedValue({
      originalPrice: product.priceOriginal,
      salePrice: product.priceSale,
      lastUpdated: product.lastSeenAt,
    }),
    getCartBySession: vi.fn().mockResolvedValue([]),
    addToCart: vi.fn().mockResolvedValue({
      id: "22222222-2222-4222-8222-222222222222",
      sessionId: "session-1",
      productId: product.id,
      quantity: 1,
      addedAt: new Date("2026-07-04T00:00:00.000Z"),
    } satisfies CartItem),
    removeFromCart: vi.fn().mockResolvedValue({
      productId: product.id,
      removed: true,
    }),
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
    addMessage: vi.fn().mockImplementation(async ({ message }) => {
      conversationState.messages = [
        ...conversationState.messages,
        {
          id: crypto.randomUUID(),
          timestamp: new Date(),
          ...message,
        },
      ];

      return {
        ...conversationState,
      };
    }),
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

  it("adds management orchestration evidence when an orchestrator handles the turn", async () => {
    const commerce = createCommerce();
    const llm = createLlm();
    const managementOrchestrator = {
      run: vi.fn().mockResolvedValue({
        provider: "tinyfish" as const,
        goal: "Extract products from https://example.com/listing",
        evidence: [
          {
            source: "tinyfish",
            sourceUrl: "https://example.com/listing",
            dataVersion: "tinyfish-url-automation",
            lastUpdated: new Date("2026-07-13T00:00:00.000Z"),
            confidence: 0.7,
            content: "TinyFish extracted products: TinyFish Product - 1000000",
          },
        ],
      }),
    };
    const runtime = createAgentRuntime({
      commerce,
      llm,
      managementOrchestrator,
    });

    const response = await runtime.chat(
      {
        conversationId: "session-1",
        message: "Extract products from https://example.com/listing",
      },
      { debug: true },
    );

    expect(managementOrchestrator.run).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: "session-1",
        rawMessage: "Extract products from https://example.com/listing",
      }),
    );
    expect(response.evidence).toContainEqual(
      expect.objectContaining({
        source: "tinyfish",
        sourceUrl: "https://example.com/listing",
      }),
    );
    expect(response.debug?.trace.stages).toContainEqual(
      expect.objectContaining({
        name: "planning",
        metadata: expect.objectContaining({
          provider: "tinyfish",
          evidenceCount: 1,
        }),
      }),
    );
  });

  it("returns structured product actions for the active three recommendations", async () => {
    const commerce = createCommerce({
      searchProducts: vi
        .fn()
        .mockResolvedValue([product, secondLaptopProduct, thirdLaptopProduct]),
    });
    const llm = createLlm();
    const runtime = createAgentRuntime({ commerce, llm });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "Tu van laptop hoc tap va van phong duoi 20 trieu",
    });

    expect(response.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
        products: expect.arrayContaining([
          expect.objectContaining({ product }),
          expect.objectContaining({ product: secondLaptopProduct }),
          expect.objectContaining({ product: thirdLaptopProduct }),
        ]),
      }),
    );
    const productCards = response.payloads.find(
      (payload) => payload.type === "product_cards",
    );
    expect(
      productCards?.type === "product_cards" && productCards.products,
    ).toHaveLength(3);
    const displayedProducts =
      productCards?.type === "product_cards"
        ? productCards.products.map((item) => item.product)
        : [];

    expect(response.payloads).toContainEqual({
      type: "product_actions",
      question: "Do you want to open all the products?",
      products: displayedProducts.map((item, index) => ({
        index: index + 1,
        productId: item.id,
        label: item.name,
      })),
      actions: [
        "open_all_products",
        "open_product_detail",
        "compare_products",
        "check_stock",
        "check_price",
        "check_promotions",
        "add_to_cart",
      ],
    });
  });

  it("resolves open all products against the active recommendation set", async () => {
    const commerce = createCommerce({
      searchProducts: vi
        .fn()
        .mockResolvedValue([product, secondLaptopProduct, thirdLaptopProduct]),
      getProductById: vi.fn().mockImplementation(async (productId: string) => {
        if (productId === product.id) return product;
        if (productId === secondLaptopProduct.id) return secondLaptopProduct;
        if (productId === thirdLaptopProduct.id) return thirdLaptopProduct;
        return null;
      }),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const firstTurn = await runtime.chat({
      conversationId: "session-1",
      message: "Tu van laptop hoc tap va van phong duoi 20 trieu",
    });
    const productCards = firstTurn.payloads.find(
      (payload) => payload.type === "product_cards",
    );
    const displayedProducts =
      productCards?.type === "product_cards"
        ? productCards.products.map((item) => item.product)
        : [];

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "open all products",
    });

    expect(response.payloads).toContainEqual({
      type: "product_actions",
      question: "Opening all recommended products.",
      products: displayedProducts.map((item, index) => ({
        index: index + 1,
        productId: item.id,
        label: item.name,
      })),
      actions: ["open_all_products"],
    });
    expect(commerce.addToCart).not.toHaveBeenCalled();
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

  it("falls back from over-specific recall query to structured laptop filters", async () => {
    const commerce = createCommerce({
      searchProducts: vi.fn().mockImplementation(async (params) => {
        if (params?.query) return [];
        if (params?.category === "Laptop") return [product];
        return [];
      }),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const response = await runtime.chat({
      conversationId: "session-1",
      message:
        "Tôi cần laptop dưới 30 triệu để học AI, train model local, nhẹ càng tốt.",
    });

    expect(response.payloads[0]).not.toMatchObject({ type: "clarification" });
    expect(response.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
      }),
    );
    expect(commerce.searchProducts).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        query: expect.stringContaining("train model local"),
        category: "Laptop",
      }),
    );
    expect(commerce.searchProducts).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        query: undefined,
        category: "Laptop",
      }),
    );
  });

  it("treats short affirmative replies as follow-up on previous recommendations", async () => {
    const commerce = createCommerce();
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    await runtime.chat({
      conversationId: "session-1",
      message: "Tu van laptop hoc tap va van phong duoi 18 trieu",
    });
    const searchCallsAfterRecommendation =
      commerce.searchProducts.mock.calls.length;

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "co",
    });

    expect(commerce.searchProducts).toHaveBeenCalledTimes(
      searchCallsAfterRecommendation,
    );
    expect(commerce.getProductById).toHaveBeenCalledWith(product.id);
    expect(response.message).toContain(product.name);
    expect(response.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
        products: [
          expect.objectContaining({
            product,
            reasonCodes: expect.arrayContaining([
              "previous_recommendation",
              "detail_requested",
            ]),
          }),
        ],
      }),
    );
  });

  it("opens the selected product from the previous recommendation list", async () => {
    const commerce = createCommerce({
      searchProducts: vi.fn().mockResolvedValue([product, secondLaptopProduct]),
      getProductById: vi.fn().mockImplementation(async (productId: string) => {
        if (productId === secondLaptopProduct.id) return secondLaptopProduct;
        if (productId === product.id) return product;
        return null;
      }),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    await runtime.chat({
      conversationId: "session-1",
      message: "Toi can laptop hoc tap va van phong duoi 18 trieu",
    });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "san pham 2",
    });

    expect(commerce.getProductById).toHaveBeenCalledWith(
      secondLaptopProduct.id,
    );
    expect(response.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
        products: [
          expect.objectContaining({
            product: secondLaptopProduct,
          }),
        ],
      }),
    );
  });

  it("recovers previous recommendations from message payloads when context is missing", async () => {
    const commerce = createCommerce({
      getOrCreateConversation: vi.fn().mockResolvedValue({
        id: "conversation-1",
        sessionId: "session-1",
        messages: [
          {
            id: "message-1",
            role: "assistant",
            content: "Laptop suggestions",
            timestamp: new Date("2026-07-04T00:00:00.000Z"),
            payloads: [
              {
                type: "product_cards",
                products: [
                  { product, reasonCodes: ["budget_fit"] },
                  { product: secondLaptopProduct, reasonCodes: ["budget_fit"] },
                ],
              },
            ],
          },
        ],
        agentContext: {},
        createdAt: new Date("2026-07-04T00:00:00.000Z"),
        updatedAt: new Date("2026-07-04T00:00:00.000Z"),
      }),
      getProductById: vi.fn().mockImplementation(async (productId: string) => {
        if (productId === secondLaptopProduct.id) return secondLaptopProduct;
        if (productId === product.id) return product;
        return null;
      }),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "san pham 2",
    });

    expect(commerce.getProductById).toHaveBeenCalledWith(
      secondLaptopProduct.id,
    );
    expect(response.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
        products: [
          expect.objectContaining({
            product: secondLaptopProduct,
          }),
        ],
      }),
    );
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

  it("keeps monitor criteria when the shopper answers with budget only", async () => {
    const randomAccessory = {
      ...product,
      id: "55555555-5555-4555-8555-555555555555",
      name: "Apple AirTag 4 Pack",
      brand: "Apple",
      category: "Accessory",
      priceSale: 2_490_000,
    };
    const commerce = createCommerce({
      searchProducts: vi.fn().mockImplementation(async (params) => {
        if (params?.category === "Monitor") return [gamingMonitorProduct];
        return [randomAccessory];
      }),
      getProductById: vi.fn().mockResolvedValue(gamingMonitorProduct),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const firstTurn = await runtime.chat({
      conversationId: "session-1",
      message: "Gợi ý màn hình 27 inch, 144Hz, dùng chơi game nhẹ.",
    });
    expect(firstTurn.payloads[0]).toMatchObject({ type: "clarification" });

    const secondTurn = await runtime.chat({
      conversationId: "session-1",
      message: "dưới 20 triệu",
    });

    expect(commerce.searchProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "Monitor",
        priceMax: 20_000_000,
      }),
    );
    expect(secondTurn.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
        products: [
          expect.objectContaining({
            product: gamingMonitorProduct,
          }),
        ],
      }),
    );
    expect(secondTurn.message).not.toContain("AirTag");
  });

  it("recovers incomplete budget follow-up from prior user messages when context is missing", async () => {
    const randomAccessory = {
      ...product,
      id: "77777777-7777-4777-8777-777777777777",
      name: "Apple AirTag 4 Pack",
      brand: "Apple",
      category: "Accessory",
      priceSale: 2_490_000,
    };
    const commerce = createCommerce({
      getOrCreateConversation: vi.fn().mockResolvedValue({
        id: "conversation-1",
        sessionId: "session-1",
        messages: [
          {
            id: "message-1",
            role: "user",
            content: "Gợi ý màn hình 27 inch, 144Hz, dùng chơi game nhẹ.",
            timestamp: new Date("2026-07-04T00:00:00.000Z"),
          },
          {
            id: "message-2",
            role: "assistant",
            content:
              "Bạn có thể cho tôi biết ngân sách của bạn cho màn hình không?",
            timestamp: new Date("2026-07-04T00:00:01.000Z"),
          },
        ],
        agentContext: {},
        createdAt: new Date("2026-07-04T00:00:00.000Z"),
        updatedAt: new Date("2026-07-04T00:00:00.000Z"),
      }),
      searchProducts: vi.fn().mockImplementation(async (params) => {
        if (params?.category === "Monitor") return [gamingMonitorProduct];
        return [randomAccessory];
      }),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "dưới 20 triệu",
    });

    expect(commerce.searchProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "Monitor",
        priceMax: 20_000_000,
      }),
    );
    expect(response.payloads).toContainEqual(
      expect.objectContaining({
        type: "product_cards",
        products: [
          expect.objectContaining({
            product: gamingMonitorProduct,
          }),
        ],
      }),
    );
    expect(response.message).not.toContain("AirTag");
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

  it("asks for confirmation before adding product one from active recommendations", async () => {
    const commerce = createCommerce({
      searchProducts: vi
        .fn()
        .mockResolvedValue([product, secondLaptopProduct, thirdLaptopProduct]),
      getProductById: vi.fn().mockImplementation(async (productId: string) => {
        if (productId === product.id) return product;
        if (productId === secondLaptopProduct.id) return secondLaptopProduct;
        if (productId === thirdLaptopProduct.id) return thirdLaptopProduct;
        return null;
      }),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const firstTurn = await runtime.chat({
      conversationId: "session-1",
      message: "Tu van laptop hoc tap va van phong duoi 20 trieu",
    });
    const productCards = firstTurn.payloads.find(
      (payload) => payload.type === "product_cards",
    );
    const firstDisplayedProduct =
      productCards?.type === "product_cards"
        ? productCards.products[0].product
        : undefined;

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "add product one to cart",
    });

    expect(response.payloads[0]).toMatchObject({
      type: "action_confirmation",
      action: {
        type: "add_to_cart",
        productId: firstDisplayedProduct?.id,
        quantity: 1,
      },
    });
    expect(commerce.addToCart).not.toHaveBeenCalled();
  });

  it("asks for confirmation before removing a selected recommendation from cart", async () => {
    const commerce = createCommerce({
      searchProducts: vi.fn().mockResolvedValue([product, secondLaptopProduct]),
      getProductById: vi.fn().mockImplementation(async (productId: string) => {
        if (productId === secondLaptopProduct.id) return secondLaptopProduct;
        if (productId === product.id) return product;
        return null;
      }),
      removeFromCart: vi.fn().mockResolvedValue({
        productId: secondLaptopProduct.id,
        removed: true,
      }),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    await runtime.chat({
      conversationId: "session-1",
      message: "Tu van laptop hoc tap va van phong duoi 20 trieu",
    });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "Remove product 2 from cart",
    });

    expect(response.payloads[0]).toMatchObject({
      type: "action_confirmation",
      action: {
        type: "remove_from_cart",
        productId: secondLaptopProduct.id,
      },
    });
    expect(commerce.removeFromCart).not.toHaveBeenCalled();
  });

  it("checks stock for a selected active recommendation", async () => {
    const commerce = createCommerce({
      searchProducts: vi.fn().mockResolvedValue([product, secondLaptopProduct]),
      getProductById: vi.fn().mockImplementation(async (productId: string) => {
        if (productId === secondLaptopProduct.id) return secondLaptopProduct;
        if (productId === product.id) return product;
        return null;
      }),
      checkProductStock: vi.fn().mockResolvedValue({
        stockStatus: "in_stock",
        lastUpdated: new Date("2026-07-12T00:00:00.000Z"),
      }),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    await runtime.chat({
      conversationId: "session-1",
      message: "Tu van laptop hoc tap va van phong duoi 20 trieu",
    });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "check stock product 2",
    });

    expect(commerce.checkProductStock).toHaveBeenCalledWith(
      secondLaptopProduct.id,
    );
    expect(response.evidence).toContainEqual(
      expect.objectContaining({
        source: "stock",
        content: expect.stringContaining("in_stock"),
      }),
    );
    expect(commerce.addToCart).not.toHaveBeenCalled();
  });

  it("checks current price and promotions for a selected active recommendation", async () => {
    const commerce = createCommerce({
      searchProducts: vi.fn().mockResolvedValue([product, secondLaptopProduct]),
      getProductById: vi.fn().mockImplementation(async (productId: string) => {
        if (productId === secondLaptopProduct.id) return secondLaptopProduct;
        if (productId === product.id) return product;
        return null;
      }),
      checkProductPrice: vi.fn().mockResolvedValue({
        originalPrice: 17_490_000,
        salePrice: 16_490_000,
        lastUpdated: new Date("2026-07-12T00:00:00.000Z"),
      }),
      getActivePromotions: vi.fn().mockResolvedValue([
        {
          id: "promo-1",
          title: "Student discount",
          description: "Extra discount for students.",
          productIds: [secondLaptopProduct.id],
          category: "Laptop",
          discountType: "amount",
          discountValue: 500_000,
          startDate: new Date("2026-07-01T00:00:00.000Z"),
          endDate: new Date("2026-07-31T00:00:00.000Z"),
          isActive: true,
          createdAt: new Date("2026-07-01T00:00:00.000Z"),
          updatedAt: new Date("2026-07-01T00:00:00.000Z"),
        },
      ]),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    await runtime.chat({
      conversationId: "session-1",
      message: "Tu van laptop hoc tap va van phong duoi 20 trieu",
    });

    const priceResponse = await runtime.chat({
      conversationId: "session-1",
      message: "check price product 2",
    });
    expect(commerce.checkProductPrice).toHaveBeenCalledWith(
      secondLaptopProduct.id,
    );
    expect(priceResponse.evidence).toContainEqual(
      expect.objectContaining({
        source: "price",
        content: expect.stringContaining("16490000"),
      }),
    );

    const promotionResponse = await runtime.chat({
      conversationId: "session-1",
      message: "promotion for product 2",
    });
    expect(commerce.getActivePromotions).toHaveBeenCalledWith({
      productId: secondLaptopProduct.id,
      category: secondLaptopProduct.category,
    });
    expect(promotionResponse.evidence).toContainEqual(
      expect.objectContaining({
        source: "promotions",
        content: expect.stringContaining("Student discount"),
      }),
    );
  });

  it("asks which product before an ambiguous cart removal", async () => {
    const commerce = createCommerce({
      removeFromCart: vi.fn(),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "Remove it from cart",
    });

    expect(response.payloads[0]).toMatchObject({
      type: "clarification",
    });
    expect(response.message).toContain("Which product");
    expect(commerce.removeFromCart).not.toHaveBeenCalled();
  });

  it("uses current product page context for this-one cart requests", async () => {
    const commerce = createCommerce({
      getProductById: vi.fn().mockImplementation(async (productId: string) => {
        if (productId === secondLaptopProduct.id) return secondLaptopProduct;
        return null;
      }),
    });
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "add this one to cart",
      currentProductId: secondLaptopProduct.id,
    });

    expect(response.payloads[0]).toMatchObject({
      type: "action_confirmation",
      action: {
        type: "add_to_cart",
        productId: secondLaptopProduct.id,
      },
    });
    expect(commerce.addToCart).not.toHaveBeenCalled();
  });

  it("does not fill shipping, payment, or submit checkout for the shopper", async () => {
    const commerce = createCommerce();
    const runtime = createAgentRuntime({ commerce, llm: createLlm() });

    const response = await runtime.chat({
      conversationId: "session-1",
      message: "Please fill my shipping address and payment form for checkout",
    });

    expect(response.payloads[0]).toMatchObject({
      type: "clarification",
    });
    expect(response.message).toContain("must fill shipping and payment");
    expect(commerce.addToCart).not.toHaveBeenCalled();
    expect(commerce.removeFromCart).not.toHaveBeenCalled();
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
