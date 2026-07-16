import { z } from "zod";
import { TinyFish } from "@tiny-fish/sdk";
import type { AgentTool } from "../toolRegistry";
import { ToolExecutionError } from "../guardedToolExecutor";

export type BrowseAndExtractInput = {
  url: string;
  goal: string;
};

export type BrowseAndExtractOutput = {
  products?: { name?: string; price?: string | number }[];
  title?: string;
  summary?: string;
  error?: string;
};

const ALLOWED_DOMAINS = [
  "phongvu.vn",
  "cellphones.com.vn",
  "example.com",
  "test.com",
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
];

function isUrlAllowed(urlStr: string): boolean {
  try {
    const url = new URL(urlStr);
    const hostname = url.hostname.toLowerCase();
    
    // Check if hostname matches any allowed domain exactly, or ends with .domain
    return ALLOWED_DOMAINS.some((domain) => {
      return hostname === domain || hostname.endsWith("." + domain);
    });
  } catch {
    return false;
  }
}

export function createBrowseAndExtractTool(): AgentTool<
  BrowseAndExtractInput,
  BrowseAndExtractOutput
> {
  return {
    name: "browse_and_extract",
    description: "Browse a specific URL and extract product details or page summary based on a goal.",
    inputSchema: z.object({
      url: z.string().url(),
      goal: z.string(),
    }),
    riskLevel: "read",
    allowedRoles: ["customer", "agent", "admin"],
    requiresApproval: false,
    execute: async (input) => {
      if (!isUrlAllowed(input.url)) {
        let hostname = input.url;
        try {
          hostname = new URL(input.url).hostname;
        } catch {}
        throw new ToolExecutionError(
          "ROLE_FORBIDDEN",
          `URL domain not authorized by security policy: ${hostname}`,
        );
      }

      const apiKey = process.env.TINYFISH_API_KEY;
      if (!apiKey) {
        throw new ToolExecutionError("TOOL_FAILED", "TINYFISH_API_KEY is not set");
      }

      // Ensure API key is set in env before client instantiation if not already there
      if (!process.env.TINYFISH_API_KEY) {
        process.env.TINYFISH_API_KEY = apiKey;
      }

      const client = new TinyFish();

      const timeoutMs = 15000;
      const maxRetries = 1;
      let attempt = 0;

      const runStream = async (): Promise<any> => {
        const stream = await client.agent.stream({
          url: input.url,
          goal: input.goal,
        });

        let finalResult = null;
        for await (const event of stream) {
          if (event.type === "COMPLETE") {
            finalResult = event.result;
          }
        }
        if (!finalResult) {
          throw new Error("No completion result from TinyFish SDK");
        }
        return finalResult;
      };

      while (true) {
        try {
          const result = await Promise.race([
            runStream(),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error("Timeout")), timeoutMs),
            ),
          ]);
          return result;
        } catch (error: any) {
          attempt++;
          if (attempt > maxRetries) {
            console.error(`browse_and_extract failed after ${attempt} attempts:`, error);
            // Return safe error response so the chat degrades gracefully
            return {
              error: `Failed to browse and extract from URL: ${error.message || error}`,
            };
          }
          console.warn(`browse_and_extract attempt ${attempt} failed, retrying...`, error);
        }
      }
    },
  };
}
