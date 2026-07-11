import { langfuse } from "@/infrastructues/langfuse";
import type {
  ToolDefinition,
  LLMMessage,
  LLMResponse,
  LLMModel,
} from "@/core/types";

// Tracing wrapper for any tool
export function traceTool<TInput = Record<string, unknown>, TOutput = unknown>(
  tool: ToolDefinition<TInput, TOutput>,
): ToolDefinition<TInput, TOutput> {
  return {
    ...tool,
    execute: async (input: TInput) => {
      const span = langfuse.span({
        name: tool.name,
        input,
        metadata: {
          toolDescription: tool.description,
        },
      });

      try {
        const output = await tool.execute(input);
        span.end({ output });
        return output;
      } catch (error) {
        span.end({ statusMessage: String(error), level: "ERROR" });
        throw error;
      }
    },
  };
}

/**
 * Common tracing wrapper for LLM provider generations
 */
export async function traceLLMGeneration(
  providerName: string,
  model: LLMModel | string,
  messages: LLMMessage[],
  systemPrompt: string | undefined,
  fetchFn: () => Promise<LLMResponse>,
): Promise<LLMResponse> {
  const generation = langfuse.generation({
    name: `${providerName}_generation`,
    model: model,
    modelParameters: {
      provider: providerName,
    },
    input: {
      systemPrompt,
      messages,
    },
  });

  try {
    const response = await fetchFn();

    generation.end({
      output: response.content,
      usage: response.usage
        ? {
            promptTokens: response.usage.inputTokens,
            completionTokens: response.usage.outputTokens,
            totalTokens:
              response.usage.inputTokens + response.usage.outputTokens,
          }
        : undefined,
    });

    return response;
  } catch (error) {
    generation.end({
      statusMessage: String(error),
      level: "ERROR",
    });
    throw error;
  }
}
