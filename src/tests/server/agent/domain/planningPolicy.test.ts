import { describe, expect, it } from "vitest";
import {
  isPlannerPlanAllowed,
  isReadOnlyPlannerPlan,
} from "@/server/agent/domain/planningPolicy";

describe("planning policy", () => {
  it("accepts a bounded read-only plan", () => {
    expect(
      isReadOnlyPlannerPlan([
        { tool: "check_price", args: { productId: "p1" } },
      ]),
    ).toBe(true);
  });

  it("rejects write capabilities and oversized plans", () => {
    expect(
      isReadOnlyPlannerPlan([
        { tool: "add_to_cart", args: { productId: "p1" } },
      ]),
    ).toBe(false);
    expect(
      isReadOnlyPlannerPlan(
        Array.from({ length: 5 }, () => ({
          tool: "check_price",
          args: { productId: "p1" },
        })),
      ),
    ).toBe(false);
  });

  it("allows only capabilities for the active sales intent", () => {
    const plan = [{ tool: "check_price" as const, args: { productId: "p1" } }];

    expect(isPlannerPlanAllowed(plan, { intentType: "product_action" })).toBe(
      true,
    );
    expect(
      isPlannerPlanAllowed(plan, { intentType: "product_discovery" }),
    ).toBe(false);
  });

  it("blocks tool planning until qualification is complete", () => {
    expect(
      isPlannerPlanAllowed(
        [{ tool: "recommend_products", args: { query: "laptop" } }],
        {
          intentType: "product_discovery",
          missingQualificationFields: ["budgetMax"],
        },
      ),
    ).toBe(false);
  });
});
