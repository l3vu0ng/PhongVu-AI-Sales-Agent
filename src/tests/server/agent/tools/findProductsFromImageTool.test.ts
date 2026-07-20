import { afterEach, describe, expect, it, vi } from "vitest";
import { createFindProductsFromImageTool } from "@/server/agent/tools/findProductsFromImageTool";
import type { Product } from "@/core/types";
import type { FindProductFromImageResult } from "@/server/agent/image-search/types";
import { extractVisualSignals } from "@/server/agent/image-search/visualSignalExtraction";

vi.mock("@/server/agent/image-search/visualSignalExtraction", () => ({
  extractVisualSignals: vi.fn(),
}));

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
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("matches products from image hints and ranks catalog results with exact model", async () => {
    vi.mocked(extractVisualSignals).mockResolvedValue({
      category: "Laptop",
      categoryConfidence: "high",
      brand: "Asus",
      brandConfidence: "high",
      modelCode: "FA507NV",
      visibleText: ["ASUS TUF FA507NV"],
      tokens: ["asus", "tuf", "laptop"],
      uncertaintyReasons: [],
    });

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
    const result = (await tool.execute(
      {
        attachmentId: "attachment-1",
        query: "Find this ASUS TUF A15 laptop",
        priceMax: 30000000,
      },
      { sessionId: "1", roles: [] },
    )) as FindProductFromImageResult;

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

  it("falls back to category recommendation when exact model is not identified", async () => {
    vi.mocked(extractVisualSignals).mockResolvedValue({
      category: "Laptop",
      categoryConfidence: "high",
      brandConfidence: "low",
      visibleText: [],
      tokens: ["laptop"],
      uncertaintyReasons: ["unclear"],
    });

    const commerce = {
      getConversationAttachment: vi.fn().mockResolvedValue({
        id: "attachment-1",
        originalFileName: "unclear-image.jpg",
      }),
      markConversationAttachmentStatus: vi.fn().mockResolvedValue(undefined),
      searchProducts: vi.fn().mockResolvedValue([]),
    };

    const tool = createFindProductsFromImageTool({ commerce });
    const result = (await tool.execute(
      {
        attachmentId: "attachment-1",
        query: "Laptop recommendation please",
      },
      { sessionId: "1", roles: [] },
    )) as FindProductFromImageResult;

    expect(result.outcome).toBe("category_fallback");
    if (result.outcome !== "category_fallback") {
      throw new Error("expected category_fallback result");
    }
    expect(result.category).toBe("Laptop");
    expect(commerce.markConversationAttachmentStatus).toHaveBeenLastCalledWith(
      expect.objectContaining({
        status: "no_match",
        analysis: expect.objectContaining({
          stage: "category_fallback",
          fallbackReason: "category_only",
        }),
      }),
    );
  });

  it("asks for clarification when attachment has no usable search signals", async () => {
    vi.mocked(extractVisualSignals).mockResolvedValue({
      categoryConfidence: "low",
      brandConfidence: "low",
      visibleText: [],
      tokens: [],
      uncertaintyReasons: ["low_confidence"],
    });

    const commerce = {
      getConversationAttachment: vi.fn().mockResolvedValue({
        id: "attachment-1",
        originalFileName: "image.jpg",
      }),
      markConversationAttachmentStatus: vi.fn().mockResolvedValue(undefined),
      searchProducts: vi.fn().mockResolvedValue([]),
    };

    const tool = createFindProductsFromImageTool({ commerce });
    const result = (await tool.execute(
      {
        attachmentId: "attachment-1",
        query: "",
      },
      { sessionId: "1", roles: [] },
    )) as FindProductFromImageResult;

    expect(result.outcome).toBe("clarification");
    expect(commerce.markConversationAttachmentStatus).toHaveBeenLastCalledWith(
      expect.objectContaining({
        status: "no_match",
        analysis: expect.objectContaining({
          stage: "vision_extraction",
          fallbackReason: "no_visual_signal",
        }),
      }),
    );
  });

  it("gracefully falls back to text/filename signals when provider fails", async () => {
    vi.mocked(extractVisualSignals).mockResolvedValue({
      categoryConfidence: "low",
      brandConfidence: "low",
      visibleText: [],
      tokens: [],
      uncertaintyReasons: ["provider_timeout"],
    });

    const commerce = {
      getConversationAttachment: vi.fn().mockResolvedValue({
        id: "attachment-1",
        originalFileName: "asus-fa507nv-laptop.jpg",
      }),
      markConversationAttachmentStatus: vi.fn().mockResolvedValue(undefined),
      searchProducts: vi.fn().mockResolvedValue([asusProduct]),
    };

    const tool = createFindProductsFromImageTool({ commerce });
    const result = (await tool.execute(
      {
        attachmentId: "attachment-1",
        query: "",
      },
      { sessionId: "1", roles: [] },
    )) as FindProductFromImageResult;

    expect(result.outcome).toBe("matched");
  });
});
