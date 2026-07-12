import type { LLMProviderClient, LLMResponse } from "@/core/types";
import { traceLLMGeneration } from "@/core/utils/tracing";

type KimiResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
  };
};

const DEFAULT_MODEL = "kimi-k2.6";
const KIMI_API_BASE_URL = "https://api.moonshot.ai/v1";

export function createKimiProvider(
  options: {
    apiKey?: string;
    baseUrl?: string;
  } = {},
): LLMProviderClient {
  const apiKey = options.apiKey ?? process.env.KIMI_API_KEY ?? "";
  const baseUrl =
    options.baseUrl ?? process.env.KIMI_BASE_URL ?? KIMI_API_BASE_URL;

  return {
    async chat(params): Promise<LLMResponse> {
      if (!apiKey) {
        throw new Error("KIMI_API_KEY is required");
      }

      const model = params.model ?? DEFAULT_MODEL;
      const systemPrompt = params.systemPrompt;

      const formattedMessages = params.messages.map((message) => ({
        role: message.role,
        content: message.content,
      }));

      if (systemPrompt) {
        formattedMessages.unshift({
          role: "system",
          content: systemPrompt,
        });
      }

      return traceLLMGeneration(
        "kimi",
        model,
        params.messages,
        systemPrompt,
        async () => {
          const response = await fetch(`${baseUrl}/chat/completions`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model,
              messages: formattedMessages,
              temperature: params.temperature ?? 0.3,
              max_tokens: params.maxTokens ?? 1024,
            }),
          });

          if (!response.ok) {
            let errorBody = "";
            try {
              errorBody = await response.text();
            } catch {
              // ignore
            }
            throw new Error(
              `Kimi API request failed: ${response.status} ${response.statusText} - ${errorBody}`,
            );
          }

          const data = (await response.json()) as KimiResponse;
          const content = data.choices?.[0]?.message?.content?.trim() ?? "";

          return {
            content,
            model,
            usage: {
              inputTokens: data.usage?.prompt_tokens ?? 0,
              outputTokens: data.usage?.completion_tokens ?? 0,
            },
          };
        },
      );
    },
  };
}

export const kimiProvider = createKimiProvider();
