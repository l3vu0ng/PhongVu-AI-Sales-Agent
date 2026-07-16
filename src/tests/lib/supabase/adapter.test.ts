import { describe, expect, it, beforeEach, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

describe("supabase adapter", () => {
  let mockClient: {
    from: import("vitest").Mock;
    storage: {
      from: import("vitest").Mock;
      createBucket: import("vitest").Mock;
    };
  };
  let chainable: {
    select: import("vitest").Mock;
    insert: import("vitest").Mock;
    update: import("vitest").Mock;
    delete: import("vitest").Mock;
    eq: import("vitest").Mock;
    gte: import("vitest").Mock;
    lte: import("vitest").Mock;
    or: import("vitest").Mock;
    ilike: import("vitest").Mock;
    is: import("vitest").Mock;
    limit: import("vitest").Mock;
    single: import("vitest").Mock;
    maybeSingle: import("vitest").Mock;
    then: (resolve: (val: unknown) => void) => void;
  };

  beforeEach(() => {
    vi.stubGlobal("process", {
      env: {
        NEXT_PUBLIC_SUPABASE_URL: "http://localhost",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "mock",
      },
    });

    chainable = {
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lte: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      ilike: vi.fn().mockReturnThis(),
      is: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: {}, error: null }),
      maybeSingle: vi.fn().mockResolvedValue({ data: {}, error: null }),
      then: function (resolve: (val: unknown) => void) {
        resolve({ data: [], error: null });
      },
    };

    const storageBucket = {
      upload: vi.fn().mockResolvedValue({ data: {}, error: null }),
      createSignedUrl: vi.fn().mockResolvedValue({
        data: { signedUrl: "https://signed.test" },
        error: null,
      }),
      remove: vi.fn().mockResolvedValue({ data: [], error: null }),
    };

    mockClient = {
      from: vi.fn().mockReturnValue(chainable),
      storage: {
        from: vi.fn().mockReturnValue(storageBucket),
        createBucket: vi.fn().mockResolvedValue({ data: {}, error: null }),
      },
    };

    vi.doMock("@/infrastructues/supabase", () => ({
      isSupabaseConfigured: true,
      supabase: mockClient,
    }));
  });

  const getAdapter = async () => {
    const { createSupabaseCommerceAdapter } =
      await import("@/infrastructues/supabase/adapter");
    return createSupabaseCommerceAdapter(
      mockClient as unknown as SupabaseClient,
    );
  };

  it("searchProducts", async () => {
    const adapter = await getAdapter();
    const res = await adapter.searchProducts({
      category: "laptop",
      brand: "asus",
      priceMin: 100,
      priceMax: 1000,
      query: "abc",
    });
    expect(res).toEqual([]);
    expect(mockClient.from).toHaveBeenCalledWith("products");
    expect(chainable.select).toHaveBeenCalled();
    expect(chainable.eq).toHaveBeenCalledWith("category", "laptop");
    expect(chainable.ilike).toHaveBeenCalledWith("brand", "asus");
    expect(chainable.gte).toHaveBeenCalledWith("price_sale", 100);
    expect(chainable.lte).toHaveBeenCalledWith("price_sale", 1000);
    expect(chainable.or).toHaveBeenCalled();
  });

  it("searchProducts sanitizes PostgREST OR search terms", async () => {
    const adapter = await getAdapter();
    await adapter.searchProducts({
      query:
        "Laptop coding, study I want a laptop under 20 million VND for coding and study. (20%)",
    });

    const orFilter = chainable.or.mock.calls.at(-1)?.[0] as string;
    expect(orFilter).toContain(
      "name.ilike.%Laptop coding study I want a laptop under 20 million VND for coding and study. 20%",
    );
    expect(orFilter).not.toContain("coding, study");
    expect(orFilter).not.toContain("(20%)");
  });

  it("getProductById", async () => {
    const adapter = await getAdapter();
    chainable.maybeSingle.mockResolvedValueOnce({
      data: { id: "123", name: "abc", category: "laptop" },
      error: null,
    });
    const res = await adapter.getProductById("123");
    expect(res?.id).toBe("123");
    expect(mockClient.from).toHaveBeenCalledWith("products");
    expect(chainable.eq).toHaveBeenCalledWith("id", "123");
  });

  it("checkProductStock", async () => {
    const adapter = await getAdapter();
    chainable.maybeSingle.mockResolvedValueOnce({
      data: { id: "123", stock_status: "in_stock" },
      error: null,
    });
    const res = await adapter.checkProductStock("123");
    expect(res.stockStatus).toBe("in_stock");
  });

  it("checkProductPrice", async () => {
    const adapter = await getAdapter();
    chainable.maybeSingle.mockResolvedValueOnce({
      data: { id: "123", price_original: 100, price_sale: 90 },
      error: null,
    });
    const res = await adapter.checkProductPrice("123");
    expect(res?.originalPrice).toBe(100);
    expect(res?.salePrice).toBe(90);
  });

  it("getActivePromotions", async () => {
    const adapter = await getAdapter();
    chainable.then = function (resolve: (val: unknown) => void) {
      resolve({
        data: [
          {
            id: "promo1",
            title: "Promo",
            discount_type: "percentage",
            discount_value: 10,
            is_active: true,
            product_ids: ["123"],
          },
        ],
        error: null,
      });
    };
    const res = await adapter.getActivePromotions({
      category: "laptop",
      productId: "123",
    });
    expect(res.length).toBe(1);
    expect(res[0].id).toBe("promo1");
  });

  it("getCartBySession", async () => {
    const adapter = await getAdapter();
    chainable.then = function (resolve: (val: unknown) => void) {
      resolve({
        data: [
          { id: "cart1", session_id: "s1", product_id: "p1", quantity: 2 },
        ],
        error: null,
      });
    };
    const res = await adapter.getCartBySession("s1");
    expect(res.length).toBe(1);
    expect(res[0].productId).toBe("p1");
  });

  it("addToCart", async () => {
    const adapter = await getAdapter();
    chainable.single.mockResolvedValueOnce({
      data: { id: "cart1", session_id: "s1", product_id: "p1", quantity: 2 },
      error: null,
    });
    const res = await adapter.addToCart({
      sessionId: "s1",
      productId: "p1",
      quantity: 2,
    });
    expect(res.productId).toBe("p1");
    expect(chainable.insert).toHaveBeenCalled();
  });

  it("recordEvent", async () => {
    const adapter = await getAdapter();
    chainable.single.mockResolvedValueOnce({
      data: { id: "e1", session_id: "s1", event_type: "product_view" },
      error: null,
    });
    const res = await adapter.recordEvent({
      sessionId: "s1",
      eventType: "product_view",
      metadata: {},
    });
    expect(res.eventType).toBe("product_view");
  });

  it("getEventsBySession", async () => {
    const adapter = await getAdapter();
    chainable.then = function (resolve: (val: unknown) => void) {
      resolve({
        data: [{ id: "e1", session_id: "s1", event_type: "product_view" }],
        error: null,
      });
    };
    const res = await adapter.getEventsBySession("s1");
    expect(res.length).toBe(1);
  });

  it("getOrCreateConversation - exists", async () => {
    const adapter = await getAdapter();
    chainable.maybeSingle.mockResolvedValueOnce({
      data: { id: "c1", session_id: "s1", messages: [], agent_context: {} },
      error: null,
    });
    const res = await adapter.getOrCreateConversation("s1");
    expect(res.id).toBe("c1");
    expect(res.agentContext).toEqual({});
  });

  it("getOrCreateConversation - creates new", async () => {
    const adapter = await getAdapter();
    chainable.maybeSingle.mockResolvedValueOnce({ data: null, error: null });
    chainable.single.mockResolvedValueOnce({
      data: { id: "c2", session_id: "s1", messages: [], agent_context: {} },
      error: null,
    });
    const res = await adapter.getOrCreateConversation("s1");
    expect(res.id).toBe("c2");
    expect(chainable.insert).toHaveBeenCalledWith({
      id: expect.any(String),
      session_id: "s1",
      messages: [],
    });
  });

  it("getConversationContext returns the persisted agent context", async () => {
    const adapter = await getAdapter();
    chainable.maybeSingle.mockResolvedValueOnce({
      data: {
        id: "c1",
        session_id: "s1",
        messages: [],
        agent_context: {
          preferences: { category: "Laptop", budgetMax: 20000000 },
        },
      },
      error: null,
    });

    const context = await adapter.getConversationContext("s1");
    expect(context).toMatchObject({
      preferences: { category: "Laptop", budgetMax: 20000000 },
    });
  });

  it("addMessage", async () => {
    const adapter = await getAdapter();
    chainable.maybeSingle.mockResolvedValueOnce({
      data: { id: "c1", session_id: "s1", messages: [], agent_context: {} },
      error: null,
    });
    chainable.single.mockResolvedValueOnce({
      data: {
        id: "c1",
        session_id: "s1",
        messages: [{ id: "m1", role: "user", content: "hello" }],
      },
      error: null,
    });
    const res = await adapter.addMessage({
      conversationId: "c1",
      message: { role: "user", content: "hello" },
    });
    expect(res.messages.length).toBe(1);
    expect(chainable.update).toHaveBeenCalled();
  });

  it("updateConversationContext merges preferences without dropping nested fields", async () => {
    const adapter = await getAdapter();
    chainable.maybeSingle.mockResolvedValueOnce({
      data: {
        id: "c1",
        session_id: "s1",
        messages: [],
        agent_context: {
          preferences: { category: "Laptop", budgetMax: 20000000 },
          pending: {
            kind: "collect_budget_use_case",
            askedAt: "2026-07-08T00:00:00.000Z",
            missingFields: ["budgetMax"],
            sourceIntent: "product_discovery",
          },
          failureCount: 1,
          lastRecommendation: { productIds: ["p1", "p2"] },
        },
      },
      error: null,
    });
    chainable.single.mockResolvedValueOnce({
      data: {
        id: "c1",
        session_id: "s1",
        messages: [],
        agent_context: {
          preferences: {
            category: "Laptop",
            budgetMax: 20000000,
            useCase: "coding",
          },
          pending: undefined,
          failureCount: 0,
          lastRecommendation: { productIds: ["p1", "p2"] },
        },
      },
      error: null,
    });

    const conversation = await adapter.updateConversationContext("s1", {
      preferences: { useCase: "coding" },
      pending: undefined,
      failureCount: 0,
    });

    expect(chainable.update).toHaveBeenCalledWith(
      expect.objectContaining({
        agent_context: {
          preferences: {
            category: "Laptop",
            budgetMax: 20000000,
            useCase: "coding",
          },
          pending: undefined,
          failureCount: 0,
          lastRecommendation: { productIds: ["p1", "p2"] },
        },
        updated_at: expect.any(String),
      }),
    );
    expect(conversation.agentContext?.preferences).toMatchObject({
      category: "Laptop",
      budgetMax: 20000000,
      useCase: "coding",
    });
    expect(conversation.agentContext?.pending).toBeUndefined();
    expect(conversation.agentContext?.failureCount).toBe(0);
    expect(conversation.agentContext?.lastRecommendation).toEqual({
      productIds: ["p1", "p2"],
    });
  });

  it("createConversationAttachment", async () => {
    const adapter = await getAdapter();
    chainable.single.mockResolvedValueOnce({
      data: {
        id: "a1",
        conversation_id: "c1",
        session_id: "s1",
        storage_bucket: "conversation-attachments",
        storage_path: "s1/c1/a1.jpg",
        content_type: "image/jpeg",
        byte_size: 1024,
        status: "uploaded",
      },
      error: null,
    });
    const res = await adapter.createConversationAttachment({
      conversationId: "c1",
      sessionId: "s1",
      storageBucket: "conversation-attachments",
      storagePath: "s1/c1/a1.jpg",
      contentType: "image/jpeg",
      byteSize: 1024,
    });
    expect(res.id).toBe("a1");
    expect(mockClient.from).toHaveBeenCalledWith("conversation_attachments");
  });

  it("getConversationAttachment", async () => {
    const adapter = await getAdapter();
    chainable.maybeSingle.mockResolvedValueOnce({
      data: {
        id: "a1",
        conversation_id: "c1",
        session_id: "s1",
        storage_bucket: "conversation-attachments",
        storage_path: "s1/c1/a1.jpg",
        content_type: "image/jpeg",
        byte_size: 1024,
        status: "uploaded",
      },
      error: null,
    });
    const res = await adapter.getConversationAttachment("a1");
    expect(res?.id).toBe("a1");
    expect(chainable.is).toHaveBeenCalledWith("deleted_at", null);
  });

  it("markConversationAttachmentStatus", async () => {
    const adapter = await getAdapter();
    chainable.single.mockResolvedValueOnce({
      data: {
        id: "a1",
        conversation_id: "c1",
        session_id: "s1",
        storage_bucket: "conversation-attachments",
        storage_path: "s1/c1/a1.jpg",
        content_type: "image/jpeg",
        byte_size: 1024,
        status: "matched",
      },
      error: null,
    });
    const res = await adapter.markConversationAttachmentStatus({
      attachmentId: "a1",
      status: "matched",
      analysis: { confidence: "high" },
    });
    expect(res.status).toBe("matched");
    expect(chainable.update).toHaveBeenCalled();
  });

  it("createAttachmentSignedUrl", async () => {
    const adapter = await getAdapter();
    const res = await adapter.createAttachmentSignedUrl({
      bucket: "conversation-attachments",
      path: "s1/c1/a1.jpg",
      expiresInSeconds: 300,
    });
    expect(res).toBe("https://signed.test");
    expect(mockClient.storage.from).toHaveBeenCalledWith(
      "conversation-attachments",
    );
  });

  it("deleteExpiredConversationAttachments", async () => {
    const adapter = await getAdapter();
    chainable.then = function (resolve: (val: unknown) => void) {
      resolve({
        data: [
          {
            id: "a1",
            conversation_id: "c1",
            session_id: "s1",
            storage_bucket: "conversation-attachments",
            storage_path: "s1/c1/a1.jpg",
            content_type: "image/jpeg",
            byte_size: 1024,
            status: "uploaded",
          },
        ],
        error: null,
      });
    };
    const res = await adapter.deleteExpiredConversationAttachments(
      new Date("2026-07-07T00:00:00.000Z"),
    );
    expect(res).toHaveLength(1);
    expect(mockClient.storage.from).toHaveBeenCalledWith(
      "conversation-attachments",
    );
  });

  it("createOrder", async () => {
    const adapter = await getAdapter();
    chainable.single.mockResolvedValueOnce({
      data: {
        id: "o1",
        status: "pending",
        customer_name: "test",
        shipping_address: "home",
      },
      error: null,
    });
    const res = await adapter.createOrder({
      sessionId: "s1",
      customerName: "test",
      shippingAddress: "home",
      subtotal: 100,
      status: "pending",
    });
    expect(res.id).toBe("o1");
  });

  it("createOrderItems", async () => {
    const adapter = await getAdapter();
    chainable.then = function (resolve: (val: unknown) => void) {
      resolve({
        data: [
          {
            id: "oi1",
            order_id: "o1",
            product_id: "p1",
            quantity: 1,
            unit_price: 100,
          },
        ],
        error: null,
      });
    };
    const res = await adapter.createOrderItems("o1", [
      {
        productId: "p1",
        quantity: 1,
        unitPrice: 100,
        productSnapshot: {} as import("@/core/types").Product,
      },
    ]);
    expect(res.length).toBe(1);
  });

  it("createOrderItems - empty", async () => {
    const adapter = await getAdapter();
    const res = await adapter.createOrderItems("o1", []);
    expect(res.length).toBe(0);
  });

  it("createPayment", async () => {
    const adapter = await getAdapter();
    chainable.single.mockResolvedValueOnce({
      data: { id: "pay1", status: "paid", amount: 100 },
      error: null,
    });
    const res = await adapter.createPayment({
      orderId: "o1",
      provider: "card",
      amount: 100,
      status: "paid",
      transactionId: "txn1",
    });
    expect(res.id).toBe("pay1");
  });

  it("getOrderConfirmation", async () => {
    const adapter = await getAdapter();
    // order
    chainable.maybeSingle.mockResolvedValueOnce({
      data: { id: "o1" },
      error: null,
    });
    // items
    const origThen = chainable.then;
    chainable.then = function (resolve: (val: unknown) => void) {
      resolve({ data: [{ id: "oi1" }], error: null });
      chainable.then = origThen;
    };
    // payment
    chainable.maybeSingle.mockResolvedValueOnce({
      data: { id: "pay1" },
      error: null,
    });

    const res = await adapter.getOrderConfirmation("o1");
    expect(res?.order.id).toBe("o1");
    expect(res?.items.length).toBe(1);
  });

  it("getOrderConfirmation - no order", async () => {
    const adapter = await getAdapter();
    chainable.maybeSingle.mockResolvedValueOnce({ data: null, error: null });
    const res = await adapter.getOrderConfirmation("o1");
    expect(res).toBeNull();
  });

  it("createWarrantyTicket", async () => {
    const adapter = await getAdapter();
    chainable.single.mockResolvedValueOnce({
      data: { id: "w1", serial_number: "sn1" },
      error: null,
    });
    const res = await adapter.createWarrantyTicket({
      orderId: "o1",
      productId: "p1",
      serialNumber: "sn1",
      customerPhone: "123",
      serviceCenter: "sc1",
      issueDescription: "issue",
    });
    expect(res.id).toBe("w1");
  });

  it("getWarrantyBySerial", async () => {
    const adapter = await getAdapter();
    chainable.maybeSingle.mockResolvedValueOnce({
      data: { id: "w1", serial_number: "sn1" },
      error: null,
    });
    const res = await adapter.getWarrantyBySerial("sn1");
    expect(res?.id).toBe("w1");
  });

  it("getWarrantyPolicies", async () => {
    const adapter = await getAdapter();
    chainable.then = function (resolve: (val: unknown) => void) {
      resolve({ data: [{ id: "wp1", code: "code1" }], error: null });
    };
    const res = await adapter.getWarrantyPolicies();
    expect(res.length).toBe(1);
  });

  it("getWarrantyPolicyByCode", async () => {
    const adapter = await getAdapter();
    chainable.maybeSingle.mockResolvedValueOnce({
      data: { id: "wp1", code: "code1" },
      error: null,
    });
    const res = await adapter.getWarrantyPolicyByCode("code1");
    expect(res?.id).toBe("wp1");
  });

  it("uploadConversationAttachment - bucket exists", async () => {
    const adapter = await getAdapter();
    const mockUpload = vi.fn().mockResolvedValue({ data: {}, error: null });
    mockClient.storage.from.mockReturnValue({
      upload: mockUpload,
    });

    await adapter.uploadConversationAttachment({
      bucket: "conversation-attachments",
      path: "s1/c1/a1.jpg",
      file: new Uint8Array([1, 2]),
      contentType: "image/jpeg",
    });

    expect(mockUpload).toHaveBeenCalledWith(
      "s1/c1/a1.jpg",
      expect.any(Uint8Array),
      {
        contentType: "image/jpeg",
        upsert: false,
      },
    );
    expect(mockClient.storage.createBucket).not.toHaveBeenCalled();
  });

  it("uploadConversationAttachment - bucket does not exist (auto-creates bucket and retries)", async () => {
    const adapter = await getAdapter();
    const mockUpload = vi
      .fn()
      .mockRejectedValueOnce({
        message: "Bucket not found",
        status: 400,
        statusCode: "404",
      })
      .mockResolvedValueOnce({ data: {}, error: null });

    mockClient.storage.from.mockReturnValue({
      upload: mockUpload,
    });

    await adapter.uploadConversationAttachment({
      bucket: "conversation-attachments",
      path: "s1/c1/a1.jpg",
      file: new Uint8Array([1, 2]),
      contentType: "image/jpeg",
    });

    expect(mockUpload).toHaveBeenCalledTimes(2);
    expect(mockClient.storage.createBucket).toHaveBeenCalledWith(
      "conversation-attachments",
      {
        public: false,
      },
    );
  });
});
