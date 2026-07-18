import type {
  AgentPayload,
  Evidence,
  LLMProviderClient,
  Product,
  ReasoningTrace,
} from "@/core/types";
import {
  commerceAdapter,
  type CommerceAdapter,
} from "@/infrastructues/supabase/adapter";
import { openaiProvider } from "@/server/ai/openaiProvider";
import { createToolRegistry } from "@/server/agent/toolRegistry";
import { createRagRetriever } from "@/server/rag/retriever";
import type { ChatInput } from "./chatInput";
import { routeChatIntent } from "./pipeline/intentRouter";
import { handleIntent } from "./pipeline/intentHandler";
import { generateResponse } from "./pipeline/responseGenerator";
import { SessionStateService } from "./state/SessionState";
import { createBoundToolExecutor } from "./boundToolExecutor";
import type { ToolLifecycleHooks } from "./guardedToolExecutor";
import { ToolExecutionError } from "./guardedToolExecutor";
import { createConfiguredManagementOrchestrator } from "./orchestrators/management";
import type { ManagementOrchestrator } from "./orchestrators/types";
import type { ActionResult } from "./pipeline/types";
import type { RankedProduct } from "../recommendation/reranker";

export type AgentChatResponse = {
  sessionId: string;
  message: string;
  payloads: AgentPayload[];
  evidence: Evidence[];
  debug?: {
    trace: ReasoningTrace;
  };
};

function createTrace(): ReasoningTrace {
  return {
    stages: [],
    toolCalls: [],
  };
}

function startStage(
  trace: ReasoningTrace | undefined,
  name: ReasoningTrace["stages"][number]["name"],
  metadata?: Record<string, unknown>,
): number | undefined {
  if (!trace) return undefined;
  return (
    trace.stages.push({
      name,
      startedAt: new Date().toISOString(),
      metadata,
    }) - 1
  );
}

function endStage(trace: ReasoningTrace | undefined, index?: number) {
  if (!trace) return;
  if (index === undefined) return;
  const stage = trace.stages[index];
  if (!stage) return;
  stage.endedAt = new Date().toISOString();
}

function setStageMetadata(
  trace: ReasoningTrace | undefined,
  index: number | undefined,
  metadata: Record<string, unknown>,
) {
  if (!trace || index === undefined) return;
  const stage = trace.stages[index];
  if (!stage) return;
  stage.metadata = {
    ...(stage.metadata ?? {}),
    ...metadata,
  };
}

function isPlannerRawResult(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function compactSearchCriteriaForTrace(
  criteria: unknown,
): Record<string, unknown> | undefined {
  if (!criteria || typeof criteria !== "object") return undefined;
  const value = criteria as {
    normalizedQuery?: string;
    category?: string;
    useCases?: string[];
    priceMin?: number;
    priceMax?: number;
    preferredBrands?: string[];
    rejectedBrands?: string[];
    ramMinGb?: number;
    storageMinGb?: number;
    dedicatedGpuRequired?: boolean;
    dedicatedGpuPreferred?: boolean;
    gpuVramMinGb?: number;
    portabilityPreferred?: boolean;
    matchedRuleIds?: string[];
  };

  return {
    normalizedQuery: value.normalizedQuery,
    category: value.category,
    useCases: value.useCases,
    priceMin: value.priceMin,
    priceMax: value.priceMax,
    preferredBrands: value.preferredBrands,
    rejectedBrands: value.rejectedBrands,
    ramMinGb: value.ramMinGb,
    storageMinGb: value.storageMinGb,
    dedicatedGpuRequired: value.dedicatedGpuRequired,
    dedicatedGpuPreferred: value.dedicatedGpuPreferred,
    gpuVramMinGb: value.gpuVramMinGb,
    portabilityPreferred: value.portabilityPreferred,
    matchedRuleIds: value.matchedRuleIds,
  };
}

function createTraceHooks(trace: ReasoningTrace): ToolLifecycleHooks {
  // Store start times by callId
  const callStarts = new Map<string, number>();

  return {
    beforeTool: (call) => {
      callStarts.set(call.callId, Date.now());
      trace.toolCalls.push({
        name: call.name,
        startedAt: new Date().toISOString(),
      });
    },
    afterTool: (call, _output) => {
      const toolCall = trace.toolCalls.find(
        (t) => t.name === call.name && !t.endedAt,
      );
      if (toolCall) {
        toolCall.endedAt = new Date().toISOString();
        toolCall.ok = true;
      }
      callStarts.delete(call.callId);
    },
    onToolError: (call, error) => {
      const toolCall = trace.toolCalls.find(
        (t) => t.name === call.name && !t.endedAt,
      );
      if (toolCall) {
        toolCall.endedAt = new Date().toISOString();
        toolCall.ok = false;
        if (error instanceof ToolExecutionError) {
          toolCall.error = error.code;
        } else {
          toolCall.error = "TOOL_FAILED";
        }
      }
      callStarts.delete(call.callId);
    },
  };
}
export function createAgentRuntime(
  params: {
    commerce?: Partial<CommerceAdapter>;
    llm?: LLMProviderClient;
    fallbackLlm?: LLMProviderClient;
    managementOrchestrator?: ManagementOrchestrator;
  } = {},
) {
  const commerce = {
    ...commerceAdapter,
    ...params.commerce,
  } as CommerceAdapter;
  const primaryLlm = params.llm ?? openaiProvider;
  const fallbackLlm = params.fallbackLlm ?? openaiProvider;
  const ragRetriever = createRagRetriever({ commerce });
  const toolRegistry = createToolRegistry({ commerce, ragRetriever });
  const managementOrchestrator =
    "managementOrchestrator" in params
      ? params.managementOrchestrator
      : createConfiguredManagementOrchestrator();

  return {
    async chat(
      input: ChatInput,
      options?: { debug?: boolean; sessionId?: string; userId?: string },
    ): Promise<AgentChatResponse> {
      const trace = options?.debug ? createTrace() : undefined;
      const inputStage = startStage(trace, "input", {
        hasMessage: Boolean(input.message?.trim()),
        hasAttachment: Boolean(input.attachmentId?.trim()),
      });

      const sessionId = options?.sessionId ?? input.conversationId;
      const contextStage = startStage(trace, "context_retrieval");
      const conversation = await commerce.getOrCreateConversation(sessionId);
      endStage(trace, contextStage);

      const intentStage = startStage(trace, "intent_classification");
      const intent = routeChatIntent(input);
      setStageMetadata(trace, intentStage, {
        intentType: intent.type,
        searchCriteria:
          "searchCriteria" in intent
            ? compactSearchCriteriaForTrace(intent.searchCriteria)
            : undefined,
      });
      endStage(trace, intentStage);

      const traceHooks = trace ? createTraceHooks(trace) : undefined;
      const toolExecutor = createBoundToolExecutor({
        registry: toolRegistry,
        context: {
          sessionId,
          userId: options?.userId,
          roles: ["customer"],
        },
        hooks: traceHooks,
      });

      endStage(trace, inputStage);

      const sessionState = SessionStateService.hydrate(
        sessionId,
        commerce,
        conversation.messages,
        conversation.agentContext,
      );
      const hydratedContext = sessionState.getContext();
      const rawMessage = input.message?.trim() ?? "";

      const planningStage = startStage(trace, "planning", {
        hasManagementOrchestrator: Boolean(managementOrchestrator),
      });
      const orchestrationResult = await managementOrchestrator?.run({
        intent,
        sessionId,
        rawMessage,
        context: hydratedContext
          ? { agentContext: hydratedContext }
          : undefined,
        executor: toolExecutor,
      });
      setStageMetadata(trace, planningStage, {
        provider: orchestrationResult?.provider,
        evidenceCount: orchestrationResult?.evidence.length ?? 0,
      });
      endStage(trace, planningStage);

      const toolSelectionStage = startStage(trace, "tool_selection", {
        candidateTools: Object.keys(toolRegistry),
      });
      const { createLLMPlannerOrchestrator } =
        await import("./orchestrators/llmPlanner");
      const plannerMode = (process.env.LLM_PLANNER_MODE || "off") as
        "off" | "shadow" | "enabled";
      const llmPlanner = createLLMPlannerOrchestrator({
        llm: primaryLlm,
        mode: plannerMode,
      });

      const plannerResult = await llmPlanner.run({
        intent,
        sessionId,
        rawMessage,
        context: hydratedContext
          ? { agentContext: hydratedContext }
          : undefined,
        executor: toolExecutor,
      });

      setStageMetadata(trace, toolSelectionStage, {
        plannerMode,
        plannerProvider: plannerResult?.provider,
        plannerSuccess: Boolean(plannerResult),
      });
      endStage(trace, toolSelectionStage);

      const toolExecutionStage = startStage(trace, "tool_execution");

      let actionResult: ActionResult;
      if (plannerResult) {
        actionResult = { evidence: plannerResult.evidence };
        const rawResult = isPlannerRawResult(plannerResult.rawResult)
          ? plannerResult.rawResult
          : {};
        if (Array.isArray(rawResult["recommend_products"])) {
          actionResult.rankedProducts = rawResult[
            "recommend_products"
          ] as RankedProduct[];
        }
        if (Array.isArray(rawResult["compare_products"])) {
          actionResult.products = rawResult["compare_products"] as Product[];
        }
      } else {
        actionResult = await handleIntent(intent, sessionId, toolExecutor, {
          sessionState,
          commerce,
          rawMessage,
        });
      }
      if (orchestrationResult?.evidence.length) {
        actionResult.evidence = [
          ...(actionResult.evidence ?? []),
          ...orchestrationResult.evidence,
        ];
      }
      endStage(trace, toolExecutionStage);

      if (rawMessage) {
        await commerce
          .addMessage({
            conversationId: conversation.id,
            message: {
              role: "user",
              content: rawMessage,
            },
          })
          .catch(() => undefined);
      }

      try {
        const responseStage = startStage(trace, "response_generation");
        const response = await generateResponse(
          intent,
          actionResult,
          sessionId,
          primaryLlm,
          rawMessage,
        );
        endStage(trace, responseStage);
        await commerce
          .addMessage({
            conversationId: conversation.id,
            message: {
              role: "assistant",
              content: response.message,
              payloads: response.payloads,
              payload: response.payloads[0],
            },
          })
          .catch(() => undefined);
        return trace ? { ...response, debug: { trace } } : response;
      } catch (error) {
        console.warn("Primary LLM failed, using fallback LLM:", error);
        const responseStage = startStage(trace, "response_generation", {
          fallback: true,
        });
        const response = await generateResponse(
          intent,
          actionResult,
          sessionId,
          fallbackLlm,
          rawMessage,
        );
        endStage(trace, responseStage);
        await commerce
          .addMessage({
            conversationId: conversation.id,
            message: {
              role: "assistant",
              content: response.message,
              payloads: response.payloads,
              payload: response.payloads[0],
            },
          })
          .catch((err) => console.error("[context-write-fail]", err));
        return trace ? { ...response, debug: { trace } } : response;
      }
    },
  };
}

export const agentRuntime = createAgentRuntime();
