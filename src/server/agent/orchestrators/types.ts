import type { AgentSalesContext, Evidence } from "@/core/types";
import type { ToolExecutorPort } from "../application/ports/toolExecutor";
import type { Intent } from "../domain/intent";

export type OrchestrationProvider = "tinyfish" | "llm_planner";

export type OrchestrationContext = Record<string, unknown> & {
  url?: string;
  sessionId?: string;
};

export type OrchestrationTurnContext = Record<string, unknown> & {
  agentContext?: AgentSalesContext;
  salesPhase?: string;
  qualification?: {
    requiredFields?: readonly string[];
    missingFields?: readonly string[];
  };
};

export type OrchestrationRunInput = {
  intent: Intent;
  sessionId: string;
  rawMessage: string;
  context?: OrchestrationTurnContext;
  executor?: ToolExecutorPort;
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
