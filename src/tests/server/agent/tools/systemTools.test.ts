import { describe, expect, it, vi } from "vitest";
import type { Event } from "@/core/types";
import {
  createHandoffToHumanTool,
  createRagKnowledgeSearchTool,
  createRecordEventTool,
} from "@/server/agent/tools/systemTools";

const context = { sessionId: "session-1", roles: [] };

const recordedEvent: Event = {
  id: "event-1",
  sessionId: "session-1",
  eventType: "chat_start",
  metadata: {},
  createdAt: new Date("2026-07-01T00:00:00.000Z"),
};

describe("record_event tool", () => {
  it("records the event with the session id and provided fields", async () => {
    const recordEvent = vi.fn().mockResolvedValue(recordedEvent);
    const tool = createRecordEventTool({ recordEvent });

    const result = await tool.execute(
      { eventType: "chat_start", productId: "product-1", metadata: { a: 1 } },
      context,
    );

    expect(recordEvent).toHaveBeenCalledWith({
      sessionId: "session-1",
      eventType: "chat_start",
      productId: "product-1",
      metadata: { a: 1 },
    });
    expect(result).toEqual(recordedEvent);
  });
});

describe("handoff_to_human tool", () => {
  it("returns the provided reason and summary and records the handoff", async () => {
    const recordEvent = vi
      .fn()
      .mockResolvedValue({ ...recordedEvent, eventType: "handoff" });
    const tool = createHandoffToHumanTool({ recordEvent });

    const result = await tool.execute(
      { reason: "no_product_data", summary: "No matching laptop" },
      context,
    );

    expect(recordEvent).toHaveBeenCalledWith({
      sessionId: "session-1",
      eventType: "handoff",
      metadata: { reason: "no_product_data", summary: "No matching laptop" },
    });
    expect(result).toEqual({
      type: "handoff",
      reason: "no_product_data",
      summary: "No matching laptop",
    });
  });

  it("falls back to a default reason and summary when omitted", async () => {
    const recordEvent = vi
      .fn()
      .mockResolvedValue({ ...recordedEvent, eventType: "handoff" });
    const tool = createHandoffToHumanTool({ recordEvent });

    const result = await tool.execute({}, context);

    expect(result).toEqual({
      type: "handoff",
      reason: "Unknown",
      summary: "No summary provided",
    });
  });
});

describe("rag_knowledge_search tool", () => {
  it("returns retriever results when a retriever is configured", async () => {
    const search = vi
      .fn()
      .mockResolvedValue([{ source: "policy", content: "24 month warranty" }]);
    const tool = createRagKnowledgeSearchTool({ search });

    const result = await tool.execute({ query: "warranty" }, context);

    expect(search).toHaveBeenCalledWith("warranty");
    expect(result).toEqual([
      { source: "policy", content: "24 month warranty" },
    ]);
  });

  it("returns an empty array when no retriever is configured", async () => {
    const tool = createRagKnowledgeSearchTool(undefined);

    const result = await tool.execute({ query: "warranty" }, context);

    expect(result).toEqual([]);
  });
});
