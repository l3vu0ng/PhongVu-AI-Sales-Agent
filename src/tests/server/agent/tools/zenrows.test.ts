import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { createScrapeCompetitorPriceTool } from "@/server/agent/tools/zenrows";

describe("scrapeCompetitorPriceTool", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv, ZENROWS_API_KEY: "test-key" };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("should scrape prices from competitors", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        products: [{ name: "Laptop AI", price: "20,000,000" }],
      }),
    });

    const tool = createScrapeCompetitorPriceTool();
    const result = await tool.execute(
      { query: "Laptop AI CellphoneS" },
      { sessionId: "1", roles: [] },
    );

    expect(result).toHaveProperty("products");
    expect(global.fetch).toHaveBeenCalled();
  });

  it("should handle fetch errors gracefully", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("Network error"));

    const tool = createScrapeCompetitorPriceTool();
    const result = await tool.execute(
      { query: "Laptop" },
      { sessionId: "1", roles: [] },
    );

    expect(result).toEqual({ error: "Failed to scrape competitor prices" });
  });
});
