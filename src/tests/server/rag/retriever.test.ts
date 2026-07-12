import { describe, expect, it, vi } from "vitest";
import type { Product } from "@/core/types";
import { createRagRetriever } from "@/server/rag/retriever";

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
      useCase: "hoc AI, lap trinh Python va xu ly du lieu",
    },
    imageUrls: ["https://example.com/laptop.jpg"],
    warrantyMonths: 24,
    stockStatus: "in_stock",
    dataVersion: "supabase-v1",
    lastSeenAt: new Date("2026-07-04T00:00:00.000Z"),
    confidence: 0.98,
    createdAt: new Date("2026-07-04T00:00:00.000Z"),
    updatedAt: new Date("2026-07-04T00:00:00.000Z"),
  },
];

describe("internal RAG retriever", () => {
  it("retrieves grounded product evidence from commerce data without exposing a RAG API", async () => {
    const retriever = createRagRetriever({
      commerce: {
        searchProducts: vi.fn().mockResolvedValue(products),
        getActivePromotions: vi.fn().mockResolvedValue([]),
      },
    });

    const evidence = await retriever.search("laptop hoc AI");

    expect(evidence).toHaveLength(1);
    expect(evidence[0]).toMatchObject({
      source: "products",
      dataVersion: "supabase-v1",
      content: expect.stringContaining("Laptop AI Pro 14"),
    });
  });
});
