import { describe, expect, it } from "vitest";
import {
  buildBudgetUseCaseQuestion,
  buildNoMatchQuestion,
  nextFailureCount,
} from "@/server/agent/pipeline/salesOrchestrator";

describe("buildBudgetUseCaseQuestion", () => {
  it("asks a generic question when no preferences are known", () => {
    expect(buildBudgetUseCaseQuestion(undefined)).toBe(
      "What product type are you looking for, and what will you use it for?",
    );
    expect(buildBudgetUseCaseQuestion({})).toBe(
      "What product type are you looking for, and what will you use it for?",
    );
  });

  it("asks about budget only when a use case is already known", () => {
    expect(
      buildBudgetUseCaseQuestion({ category: "Laptop", useCase: "gaming" }),
    ).toBe("What is your budget for this laptop?");
  });

  it("asks about use case only when a budget is already known", () => {
    expect(
      buildBudgetUseCaseQuestion({ category: "Laptop", budgetMax: 20_000_000 }),
    ).toBe("What is your main use for this laptop?");
  });

  it("asks for both budget and use case when neither is known", () => {
    expect(buildBudgetUseCaseQuestion({ category: "Laptop" })).toBe(
      "What is your budget and main use for this laptop?",
    );
  });

  it("mentions preferred brands when they are known", () => {
    expect(
      buildBudgetUseCaseQuestion({
        category: "Laptop",
        useCase: "gaming",
        preferredBrands: ["ASUS", "Lenovo"],
      }),
    ).toBe("What is your budget for this laptop (preferred: ASUS, Lenovo)?");
  });

  it("offers a brand-or-budget choice for monitors when both budget and use case are known", () => {
    expect(
      buildBudgetUseCaseQuestion({
        category: "Monitor",
        budgetMax: 7_000_000,
        useCase: "office",
      }),
    ).toBe(
      "I could not find a strong office match under your budget. Do you prefer a brand, or can you raise the budget?",
    );
  });

  it("asks the monitor size follow-up when only the budget is known", () => {
    expect(
      buildBudgetUseCaseQuestion({ category: "Monitor", budgetMax: 7_000_000 }),
    ).toBe("Do you prefer 24 or 27 inch for this monitor?");
  });

  it("asks the monitor budget follow-up when only the use case is known", () => {
    expect(
      buildBudgetUseCaseQuestion({ category: "Monitor", useCase: "gaming" }),
    ).toBe("What is your budget for this monitor?");
  });

  it("asks for budget and size when neither is known for a monitor", () => {
    expect(buildBudgetUseCaseQuestion({ category: "Monitor" })).toBe(
      "What is your budget, and do you prefer 24 or 27 inch?",
    );
  });
});

describe("buildNoMatchQuestion", () => {
  it("asks a generic question when no preferences are known", () => {
    expect(buildNoMatchQuestion(undefined)).toBe(
      "What product type are you looking for, and what will you use it for?",
    );
  });

  it("uses the monitor follow-up for monitor searches", () => {
    expect(
      buildNoMatchQuestion({ category: "Monitor", budgetMax: 7_000_000 }),
    ).toBe("Do you prefer 24 or 27 inch for this monitor?");
  });

  it("references the rejected brand set when budget, use case, and brands are known", () => {
    expect(
      buildNoMatchQuestion({
        category: "Laptop",
        budgetMax: 20_000_000,
        useCase: "gaming",
        preferredBrands: ["ASUS", "Lenovo"],
      }),
    ).toBe(
      "I could not find a ASUS/Lenovo laptop under your budget for gaming. Would you like to adjust your budget or consider other brands?",
    );
  });

  it("asks for a brand preference when budget and use case are known without brands", () => {
    expect(
      buildNoMatchQuestion({
        category: "Laptop",
        budgetMax: 20_000_000,
        useCase: "gaming",
      }),
    ).toBe(
      "I could not find a strong match. Do you prefer a brand for this laptop?",
    );
  });

  it("asks for use case or brand when only the budget is known", () => {
    expect(
      buildNoMatchQuestion({ category: "Laptop", budgetMax: 20_000_000 }),
    ).toBe("Please share your main use or preferred brand for this laptop.");
  });

  it("asks for budget or brand when only the use case is known", () => {
    expect(
      buildNoMatchQuestion({ category: "Laptop", useCase: "gaming" }),
    ).toBe("Please share your budget or preferred brand for this laptop.");
  });

  it("asks for any of budget, use case, or brand when none are known", () => {
    expect(buildNoMatchQuestion({ category: "Laptop" })).toBe(
      "Please share your budget, main use, or preferred brand for this laptop.",
    );
  });
});

describe("nextFailureCount", () => {
  it("starts at one when there is no context", () => {
    expect(nextFailureCount(undefined)).toBe(1);
    expect(nextFailureCount({})).toBe(1);
  });

  it("increments the existing failure count", () => {
    expect(nextFailureCount({ failureCount: 2 })).toBe(3);
  });
});
