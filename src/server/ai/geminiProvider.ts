import type { LLMMessage, LLMProviderClient, LLMResponse } from "@/core/types";
import { traceLLMGeneration } from "@/core/utils/tracing";

type GeminiUsage = {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
};

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  usageMetadata?: GeminiUsage;
};

const DEFAULT_MODEL = "gemini-2.0-flash";
const GEMINI_API_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

function toGeminiRole(role: LLMMessage["role"]): "user" | "model" {
  return role === "assistant" ? "model" : "user";
}

export function createGeminiProvider(
  options: {
    apiKey?: string;
    baseUrl?: string;
  } = {},
): LLMProviderClient {
  const apiKey = options.apiKey ?? process.env.GEMINI_API_KEY ?? "";
  const baseUrl = options.baseUrl ?? GEMINI_API_BASE_URL;

  return {
    async chat(params): Promise<LLMResponse> {
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY is required");
      }

      const model = params.model ?? DEFAULT_MODEL;
      const systemPrompt = params.systemPrompt;
      const messages = params.messages.filter(
        (message) => message.role !== "system",
      );
      const inlineSystemMessages = params.messages
        .filter((message) => message.role === "system")
        .map((message) => message.content)
        .join("\n");
      const finalSystemPrompt = [systemPrompt, inlineSystemMessages]
        .filter(Boolean)
        .join("\n");

      return traceLLMGeneration(
        "gemini",
        model,
        messages,
        systemPrompt,
        async () => {
          const response = await fetch(
            `${baseUrl}/models/${model}:generateContent?key=${apiKey}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                systemInstruction: finalSystemPrompt
                  ? {
                      parts: [{ text: finalSystemPrompt }],
                    }
                  : undefined,
                contents: messages.map((message) => ({
                  role: toGeminiRole(message.role),
                  parts: [{ text: message.content }],
                })),
                generationConfig: {
                  temperature: params.temperature ?? 0.3,
                  maxOutputTokens: params.maxTokens ?? 1024,
                },
              }),
            },
          );

          if (!response.ok) {
            throw new Error(`Gemini request failed: ${response.status}`);
          }

          const data = (await response.json()) as GeminiResponse;
          const content =
            data.candidates?.[0]?.content?.parts
              ?.map((part) => part.text ?? "")
              .join("")
              .trim() ?? "";

          return {
            content,
            model,
            usage: {
              inputTokens: data.usageMetadata?.promptTokenCount ?? 0,
              outputTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
            },
          };
        },
      );
    },
  };
}

export const geminiProvider = createGeminiProvider();
