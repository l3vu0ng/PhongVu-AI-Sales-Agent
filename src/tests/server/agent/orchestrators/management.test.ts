import { describe, expect, it, vi } from "vitest";
import { createManagementOrchestrator } from "@/server/agent/orchestrators/management";
import type { TaskOrchestrator } from "@/server/agent/orchestrators/types";

function createTinyFishStub(): TaskOrchestrator {
  return {
    provider: "tinyfish",
    orchestrate: vi.fn().mockResolvedValue({
      products: [{ name: "TinyFish Product", price: "1000000" }],
    }),
  };
}

describe("createManagementOrchestrator", () => {
  it("delegates URL automation tasks to browse_and_extract tool when executor is provided", async () => {
    const executor = {
      boundExecute: vi.fn().mockResolvedValue({
        products: [{ name: "Executor Product", price: "2000000" }],
      }),
    };
    const orchestrator = createManagementOrchestrator({});

    const result = await orchestrator.run({
      intent: { type: "knowledge_search", query: "check url" },
      sessionId: "session-1",
      rawMessage: "Extract products from https://example.com/listing",
      executor,
    });

    expect(executor.boundExecute).toHaveBeenCalledWith("browse_and_extract", {
      url: "https://example.com/listing",
      goal: "Extract products from https://example.com/listing",
    });
    expect(result).toMatchObject({
      provider: "tinyfish",
      evidence: [
        expect.objectContaining({
          source: "tinyfish",
          sourceUrl: "https://example.com/listing",
          content: expect.stringContaining("Executor Product"),
        }),
      ],
    });
  });

  it("falls back to tinyFish task orchestrator when executor is not provided", async () => {
    const tinyFish = createTinyFishStub();
    const orchestrator = createManagementOrchestrator({ tinyFish });

    const result = await orchestrator.run({
      intent: { type: "knowledge_search", query: "check url" },
      sessionId: "session-1",
      rawMessage: "Extract products from https://example.com/listing",
    });

    expect(tinyFish.orchestrate).toHaveBeenCalledWith(
      "Extract products from https://example.com/listing",
      expect.objectContaining({
        sessionId: "session-1",
        url: "https://example.com/listing",
      }),
    );
    expect(result).toMatchObject({
      provider: "tinyfish",
      evidence: [
        expect.objectContaining({
          source: "tinyfish",
          sourceUrl: "https://example.com/listing",
          content: expect.stringContaining("TinyFish Product"),
        }),
      ],
    });
  });

  it("handles tool execution error gracefully and returns fallback evidence", async () => {
    const executor = {
      boundExecute: vi.fn().mockRejectedValue(new Error("Network Error")),
    };
    const orchestrator = createManagementOrchestrator({});

    const result = await orchestrator.run({
      intent: { type: "knowledge_search", query: "check url" },
      sessionId: "session-1",
      rawMessage: "Extract products from https://example.com/listing",
      executor,
    });

    expect(result).toMatchObject({
      provider: "tinyfish",
      evidence: [
        expect.objectContaining({
          source: "tinyfish",
          sourceUrl: "https://example.com/listing",
          content: expect.stringContaining(
            "Failed to retrieve external information",
          ),
        }),
      ],
    });
  });

  it("leaves normal shopping chat in the internal flow", async () => {
    const tinyFish = createTinyFishStub();
    const orchestrator = createManagementOrchestrator({ tinyFish });

    const result = await orchestrator.run({
      intent: { type: "product_discovery", query: "laptop under 20 million" },
      sessionId: "session-1",
      rawMessage: "laptop under 20 million",
    });

    expect(result).toBeUndefined();
    expect(tinyFish.orchestrate).not.toHaveBeenCalled();
  });

  it("does not browse catalog-only requests just because they contain a URL", async () => {
    const tinyFish = createTinyFishStub();
    const executor = {
      boundExecute: vi.fn().mockResolvedValue({}),
    };
    const orchestrator = createManagementOrchestrator({ tinyFish });

    const result = await orchestrator.run({
      intent: { type: "product_discovery", query: "laptop phongvu" },
      sessionId: "session-1",
      rawMessage:
        "I want a laptop like https://phongvu.vn/laptop but under 20 million",
      executor,
    });

    expect(result).toBeUndefined();
    expect(executor.boundExecute).not.toHaveBeenCalled();
    expect(tinyFish.orchestrate).not.toHaveBeenCalled();
  });
});
