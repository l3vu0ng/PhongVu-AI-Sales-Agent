import type { AgentTool } from "../toolRegistry";

import { z } from "zod";

export type ScrapeCompetitorPriceInput = {
  query: string;
};

export type ScrapeCompetitorPriceOutput = {
  products?: { name: string; price: string }[];
  error?: string;
};

export function createScrapeCompetitorPriceTool(): AgentTool<
  ScrapeCompetitorPriceInput,
  ScrapeCompetitorPriceOutput
> {
  return {
    name: "scrape_competitor_prices",
    description:
      "Scrape pricing data from competitor websites (e.g., CellphoneS, LaptopWorld) using ZenRows to compare with Phong Vu.",
    inputSchema: z.object({ query: z.string() }),
    riskLevel: "read",
    allowedRoles: ["customer", "agent", "admin"],
    requiresApproval: false,
    execute: async (input) => {
      try {
        const apiKey = process.env.ZENROWS_API_KEY;
        if (!apiKey) {
          throw new Error("ZENROWS_API_KEY is not set");
        }

        // Mocking a ZenRows API call, as we don't have the exact target URL structure
        // In reality, this would hit https://api.zenrows.com/v1/ with the target URL
        const response = await fetch("https://api.zenrows.com/v1/", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            url: `https://cellphones.com.vn/catalogsearch/result?q=${encodeURIComponent(input.query)}`,
            // ZenRows parameters for premium proxy, js rendering etc.
            js_render: true,
          }),
        });

        if (!response.ok) {
          throw new Error(`ZenRows API returned ${response.status}`);
        }

        const data = await response.json();
        return data; // Assume it returns { products: [...] } for this mock
      } catch (error) {
        console.error("Failed to scrape competitor prices:", error);
        return { error: "Failed to scrape competitor prices" };
      }
    },
  };
}
  