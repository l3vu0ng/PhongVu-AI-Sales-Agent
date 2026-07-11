import { describe, it, expect, vi } from "vitest";
import { v4 as uuidv4 } from "uuid";
import { searchProducts, getProductDetails } from "@/core/tools/productTools";
import type { Product } from "@/core/types";

describe("Product Tools", () => {
  const mockProduct: Product = {
    id: uuidv4(),
    sku: "TEST-1",
    name: "Test Laptop",
    brand: "Test Brand",
    category: "Laptops",
    priceOriginal: 20000000,
    priceSale: 18000000,
    installmentAvailable: true,
    specs: { ram: "16GB", storage: "512GB SSD", processor: "Intel i7" },
    imageUrls: ["https://example.com/laptop.jpg"],
    stockStatus: "in_stock",
    sourceUrl: "https://example.com/product",
    dataVersion: "v1",
    lastSeenAt: new Date(),
    confidence: 0.95,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockProducts: Product[] = [
    mockProduct,
    {
      id: uuidv4(),
      sku: "TEST-2",
      name: "Test PC",
      brand: "Test Brand",
      category: "Desktops",
      priceOriginal: 15000000,
      installmentAvailable: false,
      specs: { ram: "8GB", storage: "256GB SSD" },
      imageUrls: ["https://example.com/pc.jpg"],
      stockStatus: "low_stock",
      dataVersion: "v1",
      lastSeenAt: new Date(),
      confidence: 0.9,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  // Mock product adapter
  vi.mock("@/infrastructues/supabase/adapter", () => ({
    productAdapter: {
      getProducts: vi.fn().mockResolvedValue(mockProducts),
      getProductById: vi.fn().mockResolvedValue(mockProduct),
    },
  }));

  describe("searchProducts", () => {
    it("should return products matching query", async () => {
      const products = await searchProducts.execute({ query: "laptop" });
      expect(products.length).toBe(2);
    });

    it("should filter by category", async () => {
      const products = await searchProducts.execute({
        query: "",
        category: "Laptops",
      });
      expect(products.length).toBeGreaterThan(0);
    });
  });

  describe("getProductDetails", () => {
    it("should return full product details", async () => {
      const product = await getProductDetails.execute({
        productId: mockProduct.id,
      });
      expect(product).toEqual(mockProduct);
    });
  });
});
