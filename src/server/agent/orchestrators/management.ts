import type { Evidence } from "@/core/types";
import type {
  ManagementOrchestrator,
  OrchestrationRunInput,
  OrchestrationRunResult,
  TaskOrchestrator,
} from "./types";
import { createTinyFishOrchestrator } from "./tinyfish";

const URL_PATTERN = /https?:\/\/[^\s)]+/i;
const TINYFISH_TRIGGER_PATTERN =
  /\b(analyze|analyse|browse|check|crawl|extract|inspect|read|scrape|visit)\b/i;

function extractUrl(message: string): string | undefined {
  return message.match(URL_PATTERN)?.[0]?.replace(/[.,;!?]+$/, "");
}

function shouldUseUrlAutomation(input: OrchestrationRunInput): boolean {
  if (!extractUrl(input.rawMessage)) {
    return false;
  }

  return TINYFISH_TRIGGER_PATTERN.test(input.rawMessage);
}

function summarizeTinyFishResult(result: unknown): string {
  if (!result || typeof result !== "object") {
    return "TinyFish completed the requested URL automation.";
  }

  const value = result as {
    summary?: string;
    title?: string;
    products?: Array<{ name?: string; price?: string | number }>;
  };

  if (value.summary) {
    return value.summary;
  }

  if (value.products?.length) {
    const products = value.products
      .slice(0, 3)
      .map((product) =>
        [product.name, product.price].filter(Boolean).join(" - "),
      )
      .filter(Boolean);

    if (products.length) {
      return `TinyFish extracted products: ${products.join("; ")}`;
    }
  }

  if (value.title) {
    return `TinyFish inspected page: ${value.title}`;
  }

  return "TinyFish completed the requested URL automation.";
}

function toEvidence(params: {
  url: string;
  result: unknown;
  goal: string;
}): Evidence {
  return {
    source: "tinyfish",
    sourceUrl: params.url,
    dataVersion: "tinyfish-url-automation",
    lastUpdated: new Date(),
    confidence: 0.7,
    content: `${params.goal}: ${summarizeTinyFishResult(params.result)}`,
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function createManagementOrchestrator(params: {
  tinyFish?: TaskOrchestrator;
}): ManagementOrchestrator {
  const { tinyFish } = params;

  return {
    async run(input): Promise<OrchestrationRunResult | undefined> {
      // Check if we have either the executor or the direct fallback tinyFish task orchestrator
      if ((!input.executor && !tinyFish) || !shouldUseUrlAutomation(input)) {
        return undefined;
      }

      const url = extractUrl(input.rawMessage);
      if (!url) {
        return undefined;
      }

      const goal = input.rawMessage;
      let rawResult: unknown;
      try {
        if (input.executor) {
          rawResult = await input.executor.boundExecute("browse_and_extract", {
            url,
            goal,
          });
        } else if (tinyFish) {
          rawResult = await tinyFish.orchestrate(goal, {
            ...input.context,
            sessionId: input.sessionId,
            url,
          });
        } else {
          return undefined;
        }
      } catch (error) {
        console.error("ManagementOrchestrator URL automation failed:", error);
        // Degrade gracefully: return failure evidence instead of crashing the turn
        return {
          provider: "tinyfish",
          goal,
          rawResult: { error: errorMessage(error) },
          evidence: [
            {
              source: "tinyfish",
              sourceUrl: url,
              dataVersion: "tinyfish-url-automation",
              lastUpdated: new Date(),
              confidence: 0.7,
              content: `${goal}: Failed to retrieve external information.`,
            },
          ],
        };
      }

      return {
        provider: "tinyfish",
        goal,
        rawResult,
        evidence: [toEvidence({ url, result: rawResult, goal })],
      };
    },
  };
}

export function createConfiguredManagementOrchestrator():
  ManagementOrchestrator | undefined {
  const apiKey = process.env.TINYFISH_API_KEY;
  if (!apiKey) {
    return undefined;
  }

  return createManagementOrchestrator({
    tinyFish: createTinyFishOrchestrator({ apiKey }),
  });
}
