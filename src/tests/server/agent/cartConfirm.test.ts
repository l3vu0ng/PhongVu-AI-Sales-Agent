/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it, vi } from "vitest";
import { confirmCartAction } from "@/server/agent/cartConfirm";
import { SessionStateService } from "@/server/agent/state/SessionState";
import type { CommerceAdapter } from "@/infrastructues/supabase/adapter";
import type { Product, ConfirmCartActionPendingState } from "@/core/types";

const mockProduct: Product = {
  id: "product-123",
  sku: "PV-LAP-123",
  name: "Mock Laptop Gaming",
  brand: "ASUS",
  category: "Laptop",
  priceOriginal: 25000000,
  priceSale: 23000000,
  installmentAvailable: true,
  specs: {},
  description: "Gaming laptop",
  imageUrls: [],
  warrantyMonths: 24,
  stockStatus: "in_stock",
  sourceUrl: "https://example.com/mock",
  dataVersion: "v1",
  lastSeenAt: new Date(),
  confidence: 0.9,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("cart confirmation boundaries", () => {
  const mockExecutor = {
    boundExecute: vi.fn().mockImplementation((name, input) => {
      if (name === "add_to_cart") {
        return Promise.resolve({
          id: "cart-item-1",
          sessionId: "s1",
          productId: input.productId,
          quantity: input.quantity ?? 1,
          addedAt: new Date(),
        });
      }
      if (name === "remove_from_cart") {
        return Promise.resolve({ removedProductId: input.productId });
      }
      if (name === "record_event") {
        return Promise.resolve();
      }
      return Promise.resolve();
    }),
  };

  const mockCommerce = {
    addToCart: vi.fn(),
    removeFromCart: vi.fn(),
    recordEvent: vi.fn(),
    getProductById: vi.fn().mockResolvedValue(mockProduct),
    updateConversationContext: vi.fn().mockResolvedValue({}),
  } as unknown as Pick<
    CommerceAdapter,
    | "addToCart"
    | "removeFromCart"
    | "recordEvent"
    | "getProductById"
    | "updateConversationContext"
  >;

  it("adds to cart successfully and transitions state", async () => {
    const actionId = "action-123-uuid";
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    const sessionState = new SessionStateService("s1", mockCommerce, {
      pending: {
        kind: "confirm_cart_action",
        actionId,
        action: {
          type: "add_to_cart",
          actionId,
          productId: "product-123",
          quantity: 2,
        },
        expectedPrice: 23000000,
        expectedStockStatus: "in_stock",
        dataVersion: "v1",
        askedAt: new Date().toISOString(),
        expiresAt,
        status: "pending",
      },
    });

    mockExecutor.boundExecute.mockResolvedValueOnce({
      id: "cart-item-1",
      sessionId: "s1",
      productId: "product-123",
      quantity: 2,
      addedAt: new Date(),
    });

    const result = await confirmCartAction({
      commerce: mockCommerce as unknown as Parameters<
        typeof confirmCartAction
      >[0]["commerce"],
      sessionId: "s1",
      sessionState,
      actionId,
      executor: mockExecutor as any,
    });

    expect(mockExecutor.boundExecute).toHaveBeenCalledWith(
      "add_to_cart",
      expect.objectContaining({
        productId: "product-123",
        quantity: 2,
      }),
    );
    expect(result).toHaveProperty("cartItem");
    const pending = sessionState.getContext().pending;
    expect(pending?.kind).toBe("confirm_cart_action");
    expect((pending as ConfirmCartActionPendingState).status).toBe("consumed");
  });

  it("rejects confirmation if no pending cart action exists", async () => {
    const sessionState = new SessionStateService("s1", mockCommerce, {});

    await expect(
      confirmCartAction({
        commerce: mockCommerce as unknown as Parameters<
          typeof confirmCartAction
        >[0]["commerce"],
        sessionId: "s1",
        sessionState,
        actionId: "some-action-id",
        executor: mockExecutor as any,
      }),
    ).rejects.toThrow("No pending cart action found for this session");
  });

  it("rejects confirmation on actionId mismatch (ownership)", async () => {
    const sessionState = new SessionStateService("s1", mockCommerce, {
      pending: {
        kind: "confirm_cart_action",
        actionId: "correct-action-id",
        action: { type: "add_to_cart", productId: "product-123" },
        expectedPrice: 23000000,
        expectedStockStatus: "in_stock",
        dataVersion: "v1",
        askedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        status: "pending",
      },
    });

    await expect(
      confirmCartAction({
        commerce: mockCommerce as unknown as Parameters<
          typeof confirmCartAction
        >[0]["commerce"],
        sessionId: "s1",
        sessionState,
        actionId: "incorrect-action-id",
        executor: mockExecutor as any,
      }),
    ).rejects.toThrow("Action ID mismatch or ownership validation failed");
  });

  it("rejects confirmation when expired", async () => {
    const actionId = "action-123";
    const sessionState = new SessionStateService("s1", mockCommerce, {
      pending: {
        kind: "confirm_cart_action",
        actionId,
        action: { type: "add_to_cart", productId: "product-123" },
        expectedPrice: 23000000,
        expectedStockStatus: "in_stock",
        dataVersion: "v1",
        askedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() - 1000).toISOString(), // expired 1s ago
        status: "pending",
      },
    });

    await expect(
      confirmCartAction({
        commerce: mockCommerce as unknown as Parameters<
          typeof confirmCartAction
        >[0]["commerce"],
        sessionId: "s1",
        sessionState,
        actionId,
        executor: mockExecutor as any,
      }),
    ).rejects.toThrow("Confirmation request has expired");
  });

  it("supports idempotency by returning success immediately if already consumed", async () => {
    const actionId = "action-123";
    const sessionState = new SessionStateService("s1", mockCommerce, {
      pending: {
        kind: "confirm_cart_action",
        actionId,
        action: { type: "add_to_cart", productId: "product-123", quantity: 2 },
        expectedPrice: 23000000,
        expectedStockStatus: "in_stock",
        dataVersion: "v1",
        askedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        status: "consumed",
      },
    });

    mockExecutor.boundExecute.mockClear();

    const result = await confirmCartAction({
      commerce: mockCommerce as unknown as Parameters<
        typeof confirmCartAction
      >[0]["commerce"],
      sessionId: "s1",
      sessionState,
      actionId,
      executor: mockExecutor as any,
    });

    // Should not call addToCart again
    expect(mockExecutor.boundExecute).not.toHaveBeenCalledWith(
      "add_to_cart",
      expect.anything(),
    );
    expect(result).toHaveProperty("cartItem");
  });

  it("rejects if action is currently processing", async () => {
    const actionId = "action-123";
    const sessionState = new SessionStateService("s1", mockCommerce, {
      pending: {
        kind: "confirm_cart_action",
        actionId,
        action: { type: "add_to_cart", productId: "product-123" },
        expectedPrice: 23000000,
        expectedStockStatus: "in_stock",
        dataVersion: "v1",
        askedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        status: "processing",
      },
    });

    await expect(
      confirmCartAction({
        commerce: mockCommerce as unknown as Parameters<
          typeof confirmCartAction
        >[0]["commerce"],
        sessionId: "s1",
        sessionState,
        actionId,
        executor: mockExecutor as any,
      }),
    ).rejects.toThrow("Action is currently being processed");
  });

  it("rejects if price has changed (stale snapshot check)", async () => {
    const actionId = "action-123";
    const sessionState = new SessionStateService("s1", mockCommerce, {
      pending: {
        kind: "confirm_cart_action",
        actionId,
        action: { type: "add_to_cart", productId: "product-123" },
        expectedPrice: 20000000, // old price
        expectedStockStatus: "in_stock",
        dataVersion: "v1",
        askedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        status: "pending",
      },
    });

    // mock current product price is 23000000 (different from 20000000)
    vi.mocked(mockCommerce.getProductById).mockResolvedValueOnce(mockProduct);

    await expect(
      confirmCartAction({
        commerce: mockCommerce as unknown as Parameters<
          typeof confirmCartAction
        >[0]["commerce"],
        sessionId: "s1",
        sessionState,
        actionId,
        executor: mockExecutor as any,
      }),
    ).rejects.toThrow(
      "Product price or stock status has changed, please re-confirm",
    );

    // should clear pending action on stale details
    expect(sessionState.getContext().pending).toBeUndefined();
  });

  it("allows retrying if previous attempt was failed", async () => {
    const actionId = "action-123";
    const sessionState = new SessionStateService("s1", mockCommerce, {
      pending: {
        kind: "confirm_cart_action",
        actionId,
        action: { type: "add_to_cart", productId: "product-123", quantity: 1 },
        expectedPrice: 23000000,
        expectedStockStatus: "in_stock",
        dataVersion: "v1",
        askedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        status: "failed",
      },
    });

    mockExecutor.boundExecute.mockResolvedValueOnce({
      id: "cart-item-2",
      sessionId: "s1",
      productId: "product-123",
      quantity: 1,
      addedAt: new Date(),
    });

    const result = await confirmCartAction({
      commerce: mockCommerce as unknown as Parameters<
        typeof confirmCartAction
      >[0]["commerce"],
      sessionId: "s1",
      sessionState,
      actionId,
      executor: mockExecutor as any,
    });

    expect(mockExecutor.boundExecute).toHaveBeenCalled();
    expect(result).toHaveProperty("cartItem");
    const pending = sessionState.getContext().pending;
    expect(pending?.kind).toBe("confirm_cart_action");
    expect((pending as ConfirmCartActionPendingState).status).toBe("consumed");
  });
});
