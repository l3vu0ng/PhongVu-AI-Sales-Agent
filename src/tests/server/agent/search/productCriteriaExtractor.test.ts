import { describe, expect, it } from "vitest";
import { extractProductSearchCriteria } from "@/server/agent/search/productCriteriaExtractor";

describe("extractProductSearchCriteria", () => {
  it("extracts AI-local laptop criteria from a Vietnamese shopping query", () => {
    const criteria = extractProductSearchCriteria(
      "Em cần laptop dưới 30 triệu để học AI, train model local, nhẹ càng tốt",
    );

    expect(criteria).toMatchObject({
      category: "Laptop",
      priceMax: 30_000_000,
      ramMinGb: 32,
      storageMinGb: 1000,
      dedicatedGpuPreferred: true,
      gpuVramMinGb: 8,
      portabilityPreferred: true,
    });
    expect(criteria.useCases).toEqual(
      expect.arrayContaining(["ai_local", "study", "portable"]),
    );
    expect(criteria.matchedRuleIds).toEqual(
      expect.arrayContaining(["use_case.ai_local", "category.laptop"]),
    );
  });

  it("extracts preferred and rejected brands without treating rejected brands as preferred", () => {
    const criteria = extractProductSearchCriteria(
      "Không lấy MacBook, ưu tiên ASUS, dùng để code web dưới 25 triệu",
    );

    expect(criteria.preferredBrands).toEqual(["ASUS"]);
    expect(criteria.rejectedBrands).toEqual(["Apple"]);
    expect(criteria.useCases).toEqual(
      expect.arrayContaining(["web_development"]),
    );
    expect(criteria.priceMax).toBe(25_000_000);
    expect(criteria.preferredBrands).not.toContain("Apple");
  });

  it("marks occasional gaming as secondary to study", () => {
    const criteria = extractProductSearchCriteria(
      "Chủ yếu học tập, thỉnh thoảng chơi Valorant",
    );

    expect(criteria.useCases).toEqual(
      expect.arrayContaining(["study", "esports"]),
    );
    expect(criteria.intentStrength).toBe("occasional");
    expect(criteria.dedicatedGpuPreferred).toBe(true);
    expect(criteria.dedicatedGpuRequired).toBeUndefined();
  });
});
