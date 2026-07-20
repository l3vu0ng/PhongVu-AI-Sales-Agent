import { z } from "zod";
import { TinyFish } from "@tiny-fish/sdk";
import type { Evidence } from "@/core/types";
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
  error?: {
    code: "TINYFISH_TIMEOUT" | "TINYFISH_MALFORMED_OUTPUT" | "TINYFISH_FAILED";
    message: string;
    retryable: boolean;
  };
  evidence: Evidence[];
  trace: {
    provider: "tinyfish";
    url: string;
    goal: string;
    attempts: number;
    progress: string[];
    outcome: "completed" | "timeout" | "malformed_output" | "failed";
  };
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

function getUrlProtocol(value: string): string | undefined {
  try {
    return new URL(value).protocol;
  } catch {
    return undefined;
  }
}

const inputSchema = z.object({
  url: z
    .string()
    .url()
    .refine(
      (value) => ["http:", "https:"].includes(getUrlProtocol(value) ?? ""),
      {
        message: "URL must use http or https",
      },
    ),
  goal: z.string().trim().min(4).max(500),
});

const tinyFishResultSchema = z.object({
  products: z
    .array(
      z.object({
        name: z.string().optional(),
        price: z.union([z.string(), z.number()]).optional(),
      }),
    )
    .optional(),
  title: z.string().optional(),
  summary: z.string().optional(),
});

type TinyFishStreamEvent =
  | { type: "PROGRESS"; purpose?: string }
  | { type: "COMPLETE"; result?: unknown }
  | { type: string; [key: string]: unknown };

type TinyFishClient = {
  agent: {
    stream(input: {
      url: string;
      goal: string;
    }): Promise<AsyncIterable<TinyFishStreamEvent>>;
  };
};

type BrowseAndExtractOptions = {
  clientFactory?: () => TinyFishClient;
  timeoutMs?: number;
  maxRetries?: number;
};

class TinyFishTimeoutError extends Error {
  constructor() {
    super("browse_and_extract timed out before TinyFish completed");
    this.name = "TinyFishTimeoutError";
  }
}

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

function toSafeFailure(params: {
  code: NonNullable<BrowseAndExtractOutput["error"]>["code"];
  message: string;
  retryable: boolean;
  input: BrowseAndExtractInput;
  attempts: number;
  progress: string[];
  outcome: BrowseAndExtractOutput["trace"]["outcome"];
}): BrowseAndExtractOutput {
  return {
    error: {
      code: params.code,
      message: params.message,
      retryable: params.retryable,
    },
    evidence: [],
    trace: {
      provider: "tinyfish",
      url: params.input.url,
      goal: params.input.goal,
      attempts: params.attempts,
      progress: params.progress,
      outcome: params.outcome,
    },
  };
}

function normalizeOutput(params: {
  input: BrowseAndExtractInput;
  attempts: number;
  progress: string[];
  result: unknown;
}): BrowseAndExtractOutput {
  const parsed = tinyFishResultSchema.safeParse(params.result);
  if (!parsed.success) {
    return toSafeFailure({
      code: "TINYFISH_MALFORMED_OUTPUT",
      message: "TinyFish returned output outside the browse_and_extract schema",
      retryable: false,
      input: params.input,
      attempts: params.attempts,
      progress: params.progress,
      outcome: "malformed_output",
    });
  }

  const content =
    parsed.data.summary ??
    parsed.data.title ??
    `Extracted content from ${params.input.url}`;

  return {
    ...parsed.data,
    evidence: [
      {
        source: "tinyfish",
        sourceUrl: params.input.url,
        content,
        confidence: 0.7,
      },
    ],
    trace: {
      provider: "tinyfish",
      url: params.input.url,
      goal: params.input.goal,
      attempts: params.attempts,
      progress: params.progress,
      outcome: "completed",
    },
  };
}

export function createBrowseAndExtractTool(
  options: BrowseAndExtractOptions = {},
): AgentTool<BrowseAndExtractInput, BrowseAndExtractOutput> {
  const {
    clientFactory = () => new TinyFish() as TinyFishClient,
    timeoutMs = 15_000,
    maxRetries = 1,
  } = options;

  return {
    name: "browse_and_extract",
    description:
      "Browse an approved URL and extract bounded product details or a page summary for a stated goal.",
    inputSchema,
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
        throw new ToolExecutionError(
          "TOOL_FAILED",
          "TINYFISH_API_KEY is not set",
        );
      }

      const runStream = async (): Promise<{
        result: unknown;
        progress: string[];
      }> => {
        const client = clientFactory();
        const stream = await client.agent.stream({
          url: input.url,
          goal: input.goal,
        });

        const progress: string[] = [];
        let finalResult: unknown;
        for await (const event of stream) {
          if (event.type === "PROGRESS" && typeof event.purpose === "string") {
            progress.push(event.purpose);
          }
          if (event.type === "COMPLETE") {
            finalResult = event.result;
          }
        }
        if (finalResult === undefined) {
          throw new Error("No completion result from TinyFish SDK");
        }
        return { result: finalResult, progress };
      };

      let attempts = 0;
      let lastProgress: string[] = [];

      while (attempts <= maxRetries) {
        attempts += 1;
        try {
          const { result, progress } = await Promise.race([
            runStream(),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new TinyFishTimeoutError()), timeoutMs),
            ),
          ]);
          lastProgress = progress;
          return normalizeOutput({ input, attempts, progress, result });
        } catch (error) {
          if (error instanceof TinyFishTimeoutError) {
            if (attempts > maxRetries) {
              return toSafeFailure({
                code: "TINYFISH_TIMEOUT",
                message: error.message,
                retryable: true,
                input,
                attempts,
                progress: lastProgress,
                outcome: "timeout",
              });
            }
            continue;
          }

          if (attempts > maxRetries) {
            return toSafeFailure({
              code: "TINYFISH_FAILED",
              message: "TinyFish failed while browsing the approved URL",
              retryable: true,
              input,
              attempts,
              progress: lastProgress,
              outcome: "failed",
            });
          }
        }
      }

      return toSafeFailure({
        code: "TINYFISH_FAILED",
        message: "TinyFish failed while browsing the approved URL",
        retryable: true,
        input,
        attempts,
        progress: lastProgress,
        outcome: "failed",
      });
    },
  };
}
