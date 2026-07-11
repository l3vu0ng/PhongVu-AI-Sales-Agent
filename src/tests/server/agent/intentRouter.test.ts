import { describe, expect, it } from "vitest";
import {
  routeChatIntent,
  routeIntent,
} from "@/server/agent/pipeline/intentRouter";

describe("routeChatIntent", () => {
  it("extracts category and clarification need for broad laptop shopping intents", () => {
    expect(routeIntent("I want to buy a new laptop")).toMatchObject({
      type: "product_discovery",
      category: "Laptop",
      needsBudgetAndUseCase: true,
    });
  });

  it("extracts budget and use case from follow-up replies", () => {
    const intent = routeIntent("Budget 20 million, coding and study");
    expect(intent).toMatchObject({
      type: "product_discovery",
      priceMax: 20000000,
    });
    expect(
      intent.type === "product_discovery" ? intent.useCase : undefined,
    ).toEqual(expect.stringContaining("coding"));
    expect(
      intent.type === "product_discovery" ? intent.useCase : undefined,
    ).toEqual(expect.stringContaining("study"));
  });

  it("extracts all slots from a complete English laptop request", () => {
    const intent = routeIntent(
      "I want a laptop under 20 million VND for coding and study.",
    );
    expect(intent).toMatchObject({
      type: "product_discovery",
      category: "Laptop",
      priceMax: 20000000,
    });
    expect(
      intent.type === "product_discovery" ? intent.useCase : undefined,
    ).toEqual(expect.stringContaining("coding"));
    expect(
      intent.type === "product_discovery" ? intent.useCase : undefined,
    ).toEqual(expect.stringContaining("study"));
  });

  it("routes short affirmative replies as recommendation follow-up", () => {
    expect(routeIntent("co")).toMatchObject({
      type: "recommendation_followup",
      action: "show_more_details",
    });

    expect(routeIntent("xem them thong tin")).toMatchObject({
      type: "recommendation_followup",
      action: "show_more_details",
    });
  });

  it("routes ordinal product references as recommendation follow-up", () => {
    expect(routeIntent("san pham 2")).toMatchObject({
      type: "recommendation_followup",
      action: "show_more_details",
      selectedIndex: 1,
    });

    expect(routeIntent("sản phẩm thứ hai")).toMatchObject({
      type: "recommendation_followup",
      action: "show_more_details",
      selectedIndex: 1,
    });
  });

  it("extracts plural product categories from comparison requests", () => {
    expect(
      routeIntent("Compare ASUS and Lenovo laptops under 25 million VND."),
    ).toMatchObject({
      type: "comparison",
      category: "Laptop",
      priceMax: 25000000,
      preferredBrands: ["ASUS", "Lenovo"],
    });
  });

  it("routes attachment-only input to visual product discovery", () => {
    expect(
      routeChatIntent({
        conversationId: "session-1",
        attachmentId: "attachment-1",
      }),
    ).toMatchObject({
      type: "visual_product_discovery",
      attachmentId: "attachment-1",
      query: undefined,
    });
  });

  it("preserves text signals when routing visual product discovery", () => {
    expect(
      routeChatIntent({
        conversationId: "session-1",
        attachmentId: "attachment-1",
        message: "Laptop duoi 25 trieu",
      }),
    ).toMatchObject({
      type: "visual_product_discovery",
      attachmentId: "attachment-1",
      query: "Laptop duoi 25 trieu",
      priceMax: 25000000,
      category: "Laptop",
    });
  });
});
