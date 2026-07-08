import { describe, expect, it, vi } from "vitest";
import { createFindProductsFromImageTool } from "@/server/agent/tools/findProductsFromImageTool";
import type { Product } from "@/core/types";
import type { FindProductFromImageResult } from "@/server/agent/image-search/types";

const asusProduct: Product = {
  id: "product-1",
  sku: "PV-ASUS-001",
  name: "ASUS TUF Gaming A15 FA507NV",
  brand: "Asus",
  category: "Laptop",
  priceOriginal: 28000000,
  priceSale: 25990000,
  installmentAvailable: true,
  specs: { cpu: "Ryzen 7", ram: "16GB", storage: "512GB SSD" },
  description: "Gaming laptop for creators and students.",
  imageUrls: ["https://example.com/asus.jpg"],
  warrantyMonths: 24,
  stockStatus: "in_stock",
  sourceUrl: "https://phongvu.vn/asus-tuf-a15",
  dataVersion: "supabase-v1",
  lastSeenAt: new Date("2026-07-07T00:00:00.000Z"),
  confidence: 0.95,
  createdAt: new Date("2026-07-07T00:00:00.000Z"),
  updatedAt: new Date("2026-07-07T00:00:00.000Z"),
};

const dellProduct: Product = {
  ...asusProduct,
  id: "product-2",
  sku: "PV-DELL-001",
  name: "Dell Inspiron 15",
  brand: "Dell",
  sourceUrl: "https://phongvu.vn/dell-inspiron-15",
};

describe("findProductsFromImageTool", () => {
  it("matches products from image hints and ranks catalog results", async () => {
    const commerce = {
      getConversationAttachment: vi.fn().mockResolvedValue({
        id: "attachment-1",
        originalFileName: "asus-fa507nv-photo.jpg",
      }),
      markConversationAttachmentStatus: vi.fn().mockResolvedValue(undefined),
      searchProducts: vi
        .fn()
        .mockResolvedValueOnce([asusProduct])
        .mockResolvedValueOnce([asusProduct, dellProduct])
        .mockResolvedValueOnce([asusProduct])
        .mockResolvedValueOnce([asusProduct, dellProduct]),
    };

    const tool = createFindProductsFromImageTool({ commerce });
    const result = (await tool.execute({
      attachmentId: "attachment-1",
      query: "Find this ASUS TUF A15 laptop",
      priceMax: 30000000,
    })) as FindProductFromImageResult;

    expect(result.outcome).toBe("matched");
    if (result.outcome !== "matched") {
      throw new Error("expected matched result");
    }
    expect(result.rankedProducts[0]?.product.id).toBe("product-1");
    expect(commerce.markConversationAttachmentStatus).toHaveBeenCalledWith(
      expect.objectContaining({ status: "analyzing" }),
    );
    expect(commerce.markConversationAttachmentStatus).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: "matched" }),
    );
  });

  it("asks for clarification when attachment has no usable search signals", async () => {
    const commerce = {
      getConversationAttachment: vi.fn().mockResolvedValue({
        id: "attachment-1",
        originalFileName: "image.jpg",
      }),
      markConversationAttachmentStatus: vi.fn().mockResolvedValue(undefined),
      searchProducts: vi.fn(),
    };

    const tool = createFindProductsFromImageTool({ commerce });
    const result = (await tool.execute({
      attachmentId: "attachment-1",
      query: "",
    })) as FindProductFromImageResult;

    expect(result.outcome).toBe("clarification");
    expect(commerce.searchProducts).not.toHaveBeenCalled();
    expect(commerce.markConversationAttachmentStatus).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: "no_match" }),
    );
  });
});
