import { describe, expect, it } from "vitest";
import { directSalesTurn } from "@/server/agent/pipeline/turnDirector";

describe("directSalesTurn", () => {
  it("keeps a partial reply in qualification until all requested fields exist", () => {
    const turn = directSalesTurn(
      {
        conversationId: "s1",
        message: "Ngân sách 25 triệu",
      },
      {
        preferences: { category: "Laptop" },
        pending: {
          kind: "collect_budget_use_case",
          askedAt: "2026-07-18T00:00:00.000Z",
          missingFields: ["budgetMax", "useCase"],
          sourceIntent: "product_discovery",
        },
      },
    );

    expect(turn.phase).toBe("qualification");
    expect(turn.qualification.missingFields).toEqual(["useCase"]);
    expect(turn.intent).toMatchObject({
      type: "product_discovery",
      priceMax: 25_000_000,
    });
  });

  it("moves to recommendation when the final requested field arrives", () => {
    const turn = directSalesTurn(
      {
        conversationId: "s1",
        message: "Dùng để học AI và code",
      },
      {
        preferences: { category: "Laptop", budgetMax: 25_000_000 },
        pending: {
          kind: "collect_budget_use_case",
          askedAt: "2026-07-18T00:00:00.000Z",
          missingFields: ["useCase"],
          sourceIntent: "product_discovery",
        },
      },
    );

    expect(turn.phase).toBe("recommendation");
    expect(turn.qualification.missingFields).toEqual([]);
  });

  it("resolves this-product references from the focused recommendation", () => {
    const turn = directSalesTurn(
      {
        conversationId: "s1",
        message: "Thêm cái này vào giỏ",
      },
      {
        lastRecommendation: {
          productIds: ["p1", "p2", "p3"],
          focusedProductId: "p2",
        },
      },
    );

    expect(turn.phase).toBe("conversion");
    expect(turn.intent).toMatchObject({
      type: "cart_action",
      productId: "p2",
      action: "add_to_cart",
    });
  });

  it("routes policy and out-of-scope questions to non-commerce phases", () => {
    expect(
      directSalesTurn({
        conversationId: "s1",
        message: "Chính sách bảo hành laptop thế nào?",
      }),
    ).toMatchObject({
      phase: "consideration",
      intent: { type: "knowledge_search" },
    });

    expect(
      directSalesTurn({
        conversationId: "s1",
        message: "Kể tôi một chuyện cười",
      }),
    ).toMatchObject({
      phase: "recovery",
      intent: { type: "handoff", reason: "out_of_scope" },
    });
  });
});
