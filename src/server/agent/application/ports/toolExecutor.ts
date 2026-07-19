import type { AgentCapability } from "../../domain/capabilities";

export interface ToolExecutorPort {
  boundExecute<T>(name: AgentCapability, input: unknown): Promise<T>;
}
