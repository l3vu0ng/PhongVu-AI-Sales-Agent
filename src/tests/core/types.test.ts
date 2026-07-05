import { describe, it, expect } from "vitest";
import {
  productSchema,
  promotionSchema,
  cartItemSchema,
  agentSessionSchema,
} from "@/core/types/zod";
import { v4 as uuidv4 } from "uuid";

describe("Core Types", () => {
  describe("productSchema", () => {
    it("validates a valid product", () => {
      const product = {
        id: uuidv4(),
        sku: "TEST-123",
        name: "Test Product",
        brand: "Test Brand",
        category: "Electronics",
        priceOriginal: 1000000,
        installmentAvailable: true,
        specs: { ram: "16GB", storage: "512GB" },
        imageUrls: ["https://example.com/image.jpg"],
        stockStatus: "in_stock",
        dataVersion: "v1",
        lastSeenAt: new Date(),
        confidence: 0.9,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const result = productSchema.safeParse(product);
      expect(result.success).toBe(true);
    });

    it("fails validation for invalid stock status", () => {
      const invalidProduct = {
        id: uuidv4(),
        sku: "TEST-123",
        name: "Test Product",
        brand: "Test Brand",
        category: "Electronics",
        priceOriginal: 1000000,
        installmentAvailable: true,
        specs: { ram: "16GB", storage: "512GB" },
        imageUrls: ["https://example.com/image.jpg"],
        stockStatus: "invalid_status",
        dataVersion: "v1",
        lastSeenAt: new Date(),
        confidence: 0.9,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const result = productSchema.safeParse(invalidProduct);
      expect(result.success).toBe(false);
    });
  });

  describe("promotionSchema", () => {
    it("validates a valid promotion", () => {
      const promotion = {
        id: uuidv4(),
        title: "Summer Sale",
        discountType: "percentage",
        discountValue: 10,
        isActive: true,
      };
      const result = promotionSchema.safeParse(promotion);
      expect(result.success).toBe(true);
    });
  });

  describe("cartItemSchema", () => {
    it("validates a valid cart item with quantity 1", () => {
      const cartItem = {
        id: uuidv4(),
        sessionId: "test-session",
        productId: uuidv4(),
        quantity: 1,
        addedAt: new Date(),
      };
      const result = cartItemSchema.safeParse(cartItem);
      expect(result.success).toBe(true);
    });

    it("fails validation for quantity less than 1", () => {
      const invalidCartItem = {
        id: uuidv4(),
        sessionId: "test-session",
        productId: uuidv4(),
        quantity: 0,
        addedAt: new Date(),
      };
      const result = cartItemSchema.safeParse(invalidCartItem);
      expect(result.success).toBe(false);
    });
  });

  describe("agentSessionSchema", () => {
    it("validates a valid agent session", () => {
      const session = {
        id: "test-session",
        preferences: {
          budgetMin: 500000,
          budgetMax: 10000000,
        },
        lastInteractionAt: new Date(),
        createdAt: new Date(),
      };
      const result = agentSessionSchema.safeParse(session);
      expect(result.success).toBe(true);
    });
  });
});
