import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createConfiguredManagementOrchestrator,
  createManagementOrchestrator,
} from "@/server/agent/orchestrators/management";
import type { TaskOrchestrator } from "@/server/agent/orchestrators/types";

// Avoid constructing the real TinyFish SDK client when the configured
// orchestrator factory is exercised.
vi.mock("@/server/agent/orchestrators/tinyfish", () => ({
  createTinyFishOrchestrator: vi.fn(() => ({
    provider: "tinyfish",
    orchestrate: vi.fn(),
  })),
}));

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

  it("returns undefined when neither an executor nor TinyFish is available", async () => {
    const orchestrator = createManagementOrchestrator({});

    const result = await orchestrator.run({
      intent: { type: "knowledge_search", query: "check url" },
      sessionId: "session-1",
      rawMessage: "Extract products from https://example.com/listing",
    });

    expect(result).toBeUndefined();
  });

  describe("summarizeTinyFishResult", () => {
    async function runWithResult(rawResult: unknown) {
      const executor = { boundExecute: vi.fn().mockResolvedValue(rawResult) };
      const orchestrator = createManagementOrchestrator({});
      return orchestrator.run({
        intent: { type: "knowledge_search", query: "check url" },
        sessionId: "session-1",
        rawMessage: "Extract products from https://example.com/listing",
        executor,
      });
    }

    it("prefers the summary field when TinyFish returns one", async () => {
      const result = await runWithResult({ summary: "All products listed" });
      expect(result?.evidence[0].content).toContain("All products listed");
    });

    it("summarizes up to three extracted products when no summary is present", async () => {
      const result = await runWithResult({
        products: [
          { name: "A", price: "1" },
          { name: "B", price: "2" },
          { name: "C", price: "3" },
          { name: "D", price: "4" },
        ],
      });

      expect(result?.evidence[0].content).toContain(
        "TinyFish extracted products: A - 1; B - 2; C - 3",
      );
      expect(result?.evidence[0].content).not.toContain("D");
    });

    it("falls back to the page title when there are no products or summary", async () => {
      const result = await runWithResult({ title: "Catalog Page" });
      expect(result?.evidence[0].content).toContain(
        "TinyFish inspected page: Catalog Page",
      );
    });

    it("uses the default summary when extracted products carry no usable fields", async () => {
      const result = await runWithResult({ products: [{}] });
      expect(result?.evidence[0].content).toContain(
        "TinyFish completed the requested URL automation.",
      );
    });

    it("uses the default summary when the result is not an object", async () => {
      const result = await runWithResult(null);
      expect(result?.evidence[0].content).toContain(
        "TinyFish completed the requested URL automation.",
      );
    });
  });
});

describe("createConfiguredManagementOrchestrator", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("returns undefined when the TinyFish API key is not configured", () => {
    delete process.env.TINYFISH_API_KEY;
    expect(createConfiguredManagementOrchestrator()).toBeUndefined();
  });

  it("builds a TinyFish-backed orchestrator when the API key is configured", () => {
    process.env.TINYFISH_API_KEY = "tf-key";
    const orchestrator = createConfiguredManagementOrchestrator();
    expect(orchestrator).toBeDefined();
    expect(typeof orchestrator?.run).toBe("function");
  });
});
