import type { LLMProviderClient, LLMResponse } from "@/core/types";
import { traceLLMGeneration } from "@/core/utils/tracing";

type OpenAIChatCompletionsResponse = {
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

const DEFAULT_MODEL = "gpt-4o-mini";
const OPENAI_API_BASE_URL = "https://api.openai.com/v1";

export function createOpenAIProvider(
  options: {
    apiKey?: string;
    baseUrl?: string;
    model?: string;
  } = {},
): LLMProviderClient {
  const apiKey = options.apiKey ?? process.env.OPENAI_API_KEY ?? "";
  const baseUrl =
    options.baseUrl ?? process.env.OPENAI_BASE_URL ?? OPENAI_API_BASE_URL;
  const defaultModel =
    options.model ?? process.env.OPENAI_MODEL ?? DEFAULT_MODEL;

  return {
    async chat(params): Promise<LLMResponse> {
      if (!apiKey) {
        throw new Error("OPENAI_API_KEY is required");
      }

      const model = params.model ?? defaultModel;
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
        "openai",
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
              `OpenAI API request failed: ${response.status} ${response.statusText} - ${errorBody}`,
            );
          }

          const data = (await response.json()) as OpenAIChatCompletionsResponse;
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

export const openaiProvider = createOpenAIProvider();
