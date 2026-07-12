import { describe, expect, it } from "vitest";
import { extractProductSignals } from "@/server/agent/image-search/signalExtraction";

describe("extractProductSignals", () => {
  it("extracts brand, category, model code, and searchable tokens", () => {
    const signals = extractProductSignals({
      query: "Find this ASUS TUF Gaming A15 laptop",
      originalFileName: "asus-fa507nv-product.jpg",
    });

    expect(signals.brand).toBe("asus");
    expect(signals.category).toBe("Laptop");
    expect(signals.modelCode?.toLowerCase()).toContain("fa507nv");
    expect(signals.tokens).toEqual(
      expect.arrayContaining([
        "asus",
        "tuf",
        "gaming",
        "a15",
        "laptop",
        "fa507nv",
      ]),
    );
  });
});
