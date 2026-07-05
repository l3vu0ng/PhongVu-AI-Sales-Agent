import { langfuse } from "@/lib/langfuse";
import type { ToolDefinition } from "@/core/types";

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
