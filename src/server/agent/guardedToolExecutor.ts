import type { AgentToolRegistry, ToolName } from "@/server/agent/toolRegistry";

export async function executeTool<TOutput = unknown>(
  registry: AgentToolRegistry,
  name: ToolName,
  input: Record<string, unknown>,
  options: { confirmed?: boolean } = {},
): Promise<TOutput> {
  const tool = registry[name];
  if (!tool) {
    throw new Error(`Unknown tool: ${name}`);
  }

  if (tool.requiresConfirmation && options.confirmed !== true) {
    throw new Error(`${name} requires explicit confirmation`);
  }

  return tool.execute(input) as Promise<TOutput>;
}
