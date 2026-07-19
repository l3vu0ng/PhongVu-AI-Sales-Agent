import { describe, expect, it } from "vitest";
import type { Intent } from "@/server/agent/domain/intent";
import {
  evaluateSalesTurn,
  type SalesPhase,
} from "@/server/agent/domain/salesTurnPolicy";

describe("sales turn policy", () => {
  it("keeps discovery in qualification while required facts are missing", () => {
    const decision = evaluateSalesTurn({
      type: "product_discovery",
      query: "I need a laptop",
      category: "Laptop",
      needsBudgetAndUseCase: true,
    });

    expect(decision).toEqual({
      phase: "qualification",
      qualification: {
        requiredFields: ["budgetMax", "useCase"],
        missingFields: ["budgetMax", "useCase"],
      },
    });
  });

  it("uses persisted preferences to complete qualification", () => {
    const decision = evaluateSalesTurn(
      {
        type: "product_discovery",
        query: "show me options",
        needsBudgetAndUseCase: true,
      },
      {
        preferences: { budgetMax: 30_000_000, useCase: "gaming" },
      },
    );

    expect(decision.phase).toBe("recommendation");
    expect(decision.qualification.missingFields).toEqual([]);
  });

  it.each([
    [{ type: "greeting", message: "hello" }, "opening"],
    [{ type: "checkout_boundary", query: "checkout" }, "checkout"],
    [{ type: "handoff", reason: "test", query: "help" }, "recovery"],
    [{ type: "cart_action", action: "add_to_cart", quantity: 1 }, "conversion"],
    [{ type: "knowledge_search", query: "warranty" }, "consideration"],
  ] satisfies Array<[Intent, SalesPhase]>)(
    "maps $0.type intent to %s phase",
    (intent, phase) => {
      expect(evaluateSalesTurn(intent).phase).toBe(phase);
    },
  );
});
