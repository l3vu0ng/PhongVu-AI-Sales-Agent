import { afterEach, describe, expect, it, vi } from "vitest";
import { extractVisualSignals } from "@/server/agent/image-search/visualSignalExtraction";
import { mergeSignals } from "@/server/agent/image-search/signalExtraction";
import { openaiVisionProvider } from "@/server/ai/openaiVisionProvider";
import { attachmentStore } from "@/server/agent/image-search/attachmentStore";
import type {
  UploadedImageAttachment,
  VisualProductSignals,
} from "@/server/agent/image-search/types";

vi.mock("@/server/ai/openaiVisionProvider", () => ({
  openaiVisionProvider: {
    extractProductSignals: vi.fn(),
  },
}));

vi.mock("@/server/agent/image-search/attachmentStore", () => ({
  attachmentStore: {
    createVendorUrl: vi
      .fn()
      .mockResolvedValue("https://example.com/signed-url.jpg"),
  },
}));

const dummyAttachment: UploadedImageAttachment = {
  id: "attachment-123",
  conversationId: "conv-123",
  sessionId: "session-123",
  storageBucket: "bucket",
  storagePath: "path/to/img.png",
  contentType: "image/png",
  byteSize: 1024,
  status: "uploaded",
  expiresAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("visualSignalExtraction", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("extracts and validates visual signals from attachment", async () => {
    const mockVisionResponse = {
      category: "Laptop",
      categoryConfidence: "high" as const,
      brand: "Asus",
      brandConfidence: "high" as const,
      series: "TUF Gaming",
      modelCode: "FA507NV",
      visibleText: ["ASUS TUF"],
      color: "Black",
      formFactor: "Laptop",
      productTypeDescription: "Gaming Laptop",
      tokens: ["asus", "tuf", "laptop"],
      uncertaintyReasons: [],
    };

    vi.mocked(openaiVisionProvider.extractProductSignals).mockResolvedValue(
      mockVisionResponse,
    );

    const result = await extractVisualSignals({
      attachment: dummyAttachment,
      userQuery: "Find a laptop",
    });

    expect(attachmentStore.createVendorUrl).toHaveBeenCalledWith(
      dummyAttachment,
    );
    expect(openaiVisionProvider.extractProductSignals).toHaveBeenCalledWith({
      imageUrl: "https://example.com/signed-url.jpg",
      userQuery: "Find a laptop",
    });
    expect(result).toEqual(mockVisionResponse);
  });

  it("gracefully falls back to low-confidence signals when vision provider throws", async () => {
    vi.mocked(openaiVisionProvider.extractProductSignals).mockRejectedValue(
      new Error("Timeout"),
    );

    const result = await extractVisualSignals({
      attachment: dummyAttachment,
    });

    expect(result.categoryConfidence).toBe("low");
    expect(result.brandConfidence).toBe("low");
    expect(result.uncertaintyReasons).toContain("Timeout");
  });

  it("maps non-Error failures to an unknown_error reason", async () => {
    vi.mocked(openaiVisionProvider.extractProductSignals).mockRejectedValue(
      "boom",
    );

    const result = await extractVisualSignals({
      attachment: dummyAttachment,
    });

    expect(result.categoryConfidence).toBe("low");
    expect(result.uncertaintyReasons).toContain("unknown_error");
  });

  it("falls back to low-confidence signals when the provider payload fails validation", async () => {
    vi.mocked(openaiVisionProvider.extractProductSignals).mockResolvedValue(
      // Missing the required categoryConfidence field.
      { tokens: ["laptop"] } as unknown as VisualProductSignals,
    );

    const result = await extractVisualSignals({
      attachment: dummyAttachment,
    });

    expect(result.categoryConfidence).toBe("low");
    expect(result.tokens).toEqual([]);
    expect(result.uncertaintyReasons.length).toBeGreaterThan(0);
  });
});

describe("signalExtraction merging", () => {
  it("merges signals in priority order: user text > OCR/visible text > visual inference > filename", () => {
    const textSignals = {
      brand: "Asus",
      category: undefined,
      modelCode: undefined, // no model code in query
      tokens: ["asus", "laptop", "recommendation"],
    };

    const visualSignals = {
      category: "laptop",
      categoryConfidence: "high" as const,
      brand: "Dell", // Conflict with query!
      brandConfidence: "medium" as const,
      series: "TUF Gaming",
      modelCode: "FA507NV",
      visibleText: ["ASUS TUF FA507NV"],
      tokens: ["gaming", "fa507nv"],
      uncertaintyReasons: [],
    };

    const { merged, uncertaintyReasons } = mergeSignals({
      textSignals,
      visualSignals,
    });

    // Brand from text (Asus) outranks brand from vision (Dell)
    expect(merged.brand).toBe("Asus");
    expect(uncertaintyReasons.some((r) => r.includes("brand_conflict"))).toBe(
      true,
    );

    // Category from vision fallback is mapped to normalized casing
    expect(merged.category).toBe("Laptop");

    // Model code from vision/OCR is captured
    expect(merged.modelCode).toBe("FA507NV");

    // Tokens are merged correctly
    expect(merged.tokens).toContain("asus");
    expect(merged.tokens).toContain("gaming");
    expect(merged.tokens).toContain("fa507nv");
  });
});
