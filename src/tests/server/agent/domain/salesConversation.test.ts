import { describe, expect, it } from "vitest";
import { SalesConversation } from "@/server/agent/domain/salesConversation";

describe("SalesConversation", () => {
  it("owns short-term sales state transitions", () => {
    const conversation = new SalesConversation();

    conversation.mergePreferences({
      category: "Laptop",
      budgetMax: 30_000_000,
    });
    conversation.setRecommendation(["p1", "p2"]);
    conversation.focusRecommendation("p2");
    conversation.recordFailure();

    expect(conversation.snapshot()).toMatchObject({
      preferences: { category: "Laptop", budgetMax: 30_000_000 },
      lastRecommendation: {
        productIds: ["p1", "p2"],
        focusedProductId: "p2",
      },
      failureCount: 1,
    });
  });

  it("resets stale preferences when the product category changes", () => {
    const conversation = new SalesConversation({
      preferences: {
        category: "Laptop",
        useCase: "gaming",
        preferredBrands: ["ASUS"],
      },
    });

    conversation.mergePreferences({ category: "Monitor" });

    expect(conversation.snapshot().preferences).toEqual({
      category: "Monitor",
      budgetMax: undefined,
      useCase: undefined,
      preferredBrands: undefined,
      rejectedBrands: undefined,
    });
  });

  it("does not expose mutable state references", () => {
    const recommendationIds = ["p1"];
    const conversation = new SalesConversation();
    conversation.setRecommendation(recommendationIds);

    recommendationIds.push("p2");
    const snapshot = conversation.snapshot();
    snapshot.lastRecommendation?.productIds.push("p3");

    expect(conversation.snapshot().lastRecommendation?.productIds).toEqual([
      "p1",
    ]);
  });
});
