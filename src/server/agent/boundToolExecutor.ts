import type { AgentToolRegistry, ToolName } from "./toolRegistry";
import {
  executeTool,
  type ToolContext,
  type ToolLifecycleHooks,
} from "./guardedToolExecutor";

export function createBoundToolExecutor(params: {
  registry: AgentToolRegistry;
  context: ToolContext;
  hooks?: ToolLifecycleHooks;
}) {
  const { registry, context, hooks } = params;

  return {
    boundExecute: async <TOutput = unknown>(
      name: ToolName,
      input: unknown,
    ): Promise<TOutput> => {
      return executeTool<TOutput>(registry, name, input, { context, hooks });
    },
  };
}
