import type { Evidence } from "@/core/types";
import type { ToolName } from "@/server/agent/toolRegistry";
import type { Intent } from "@/server/agent/pipeline/types";

export type OrchestrationProvider = "tinyfish" | "llm_planner";

export type OrchestrationContext = Record<string, unknown> & {
  url?: string;
  sessionId?: string;
};

export type OrchestrationRunInput = {
  intent: Intent;
  sessionId: string;
  rawMessage: string;
  context?: Record<string, unknown>;
  executor?: {
    boundExecute: <T>(name: ToolName, input: unknown) => Promise<T>;
  };
};

export type OrchestrationRunResult = {
  provider: OrchestrationProvider;
  goal: string;
  evidence: Evidence[];
  rawResult?: unknown;
};

export interface TaskOrchestrator {
  provider: OrchestrationProvider;
  orchestrate(goal: string, context: OrchestrationContext): Promise<unknown>;
}

export interface ManagementOrchestrator {
  run(
    input: OrchestrationRunInput,
  ): Promise<OrchestrationRunResult | undefined>;
}
