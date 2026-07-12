import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { createTinyFishOrchestrator } from "@/server/agent/orchestrators/tinyfish";

vi.mock("@tiny-fish/sdk", () => {
  return {
    TinyFish: class {
      agent = {
        stream: vi.fn().mockResolvedValue([
          { type: "STARTED", run_id: "abc123" },
          { type: "PROGRESS", run_id: "abc123", purpose: "Check page" },
          {
            type: "COMPLETE",
            run_id: "abc123",
            status: "COMPLETED",
            result: { products: [{ name: "Test Product", price: "100" }] },
          },
        ]),
      };
    },
  };
});

describe("createTinyFishOrchestrator", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv, TINYFISH_API_KEY: "test-tinyfish-key" };
    vi.clearAllMocks();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("should orchestrate task using TinyFish SDK", async () => {
    const orchestrator = createTinyFishOrchestrator({
      apiKey: process.env.TINYFISH_API_KEY!,
    });
    const result = await orchestrator.orchestrate("Extract products", {
      url: "https://test.com",
    });

    expect(result).toHaveProperty("products");
    expect(
      (result as { products: { name: string; price: string }[] }).products[0]
        .name,
    ).toBe("Test Product");
  });

  it("should throw error if url is not provided in context", async () => {
    const orchestrator = createTinyFishOrchestrator({
      apiKey: process.env.TINYFISH_API_KEY!,
    });

    await expect(
      orchestrator.orchestrate("Extract products", {}),
    ).rejects.toThrow(
      "URL must be provided in context for TinyFish automation.",
    );
  });
});
