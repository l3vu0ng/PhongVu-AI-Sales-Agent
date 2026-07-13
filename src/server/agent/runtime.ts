import type {
  AgentPayload,
  AgentSalesContext,
  ConversationMessage,
  Evidence,
  LLMProviderClient,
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
import {
  extractCustomerCriteria,
  mergeSessionPreferences,
} from "./pipeline/customerCriteria";
import type { AgentTool, AgentToolRegistry, ToolName } from "./toolRegistry";
import { createConfiguredManagementOrchestrator } from "./orchestrators/management";
import type { ManagementOrchestrator } from "./orchestrators/types";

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

function wrapRegistryForTrace(
  registry: AgentToolRegistry,
  trace: ReasoningTrace,
): AgentToolRegistry {
  const wrapped = {} as AgentToolRegistry;

  (Object.keys(registry) as ToolName[]).forEach((name) => {
    const tool = registry[name] as AgentTool;
    wrapped[name] = {
      ...tool,
      execute: async (input) => {
        const toolIndex =
          trace.toolCalls.push({
            name,
            startedAt: new Date().toISOString(),
          }) - 1;
        try {
          const output = await tool.execute(input);
          trace.toolCalls[toolIndex] = {
            ...trace.toolCalls[toolIndex],
            endedAt: new Date().toISOString(),
            ok: true,
          };
          return output;
        } catch (error) {
          trace.toolCalls[toolIndex] = {
            ...trace.toolCalls[toolIndex],
            endedAt: new Date().toISOString(),
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          };
          throw error;
        }
      },
    };
  });

  return wrapped;
}

function extractProductIdsFromPayloads(payloads: AgentPayload[] | undefined) {
  const productCards = payloads?.find(
    (payload) => payload.type === "product_cards",
  );
  if (!productCards || productCards.type !== "product_cards") {
    return [];
  }

  return productCards.products
    .map((card) => card.product.id)
    .filter((id): id is string => Boolean(id));
}

function hydrateRecommendationContext(
  context: AgentSalesContext | undefined,
  messages: ConversationMessage[],
): AgentSalesContext | undefined {
  let hydratedContext = context;

  if (!hydratedContext?.lastRecommendation?.productIds.length) {
    for (const message of [...messages].reverse()) {
      if (message.role !== "assistant") continue;

      const productIds = [
        ...extractProductIdsFromPayloads(message.payloads),
        ...extractProductIdsFromPayloads(
          message.payload ? [message.payload] : undefined,
        ),
      ];

      if (productIds.length) {
        hydratedContext = {
          ...hydratedContext,
          lastRecommendation: {
            productIds: Array.from(new Set(productIds)),
          },
        };
        break;
      }
    }
  }

  let recoveredPreferences = hydratedContext?.preferences;
  for (const message of messages.slice(-6)) {
    if (message.role !== "user" || !message.content.trim()) continue;
    recoveredPreferences = mergeSessionPreferences(
      recoveredPreferences,
      extractCustomerCriteria(message.content),
    );
  }

  if (recoveredPreferences) {
    hydratedContext = {
      ...hydratedContext,
      preferences: {
        ...recoveredPreferences,
        language: hydratedContext?.preferences?.language,
      },
    };
  }

  return hydratedContext;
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

      const toolRegistryWithTrace = trace
        ? wrapRegistryForTrace(toolRegistry, trace)
        : toolRegistry;

      endStage(trace, inputStage);

      const hydratedContext = hydrateRecommendationContext(
        conversation.agentContext,
        conversation.messages,
      );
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
      });
      setStageMetadata(trace, planningStage, {
        provider: orchestrationResult?.provider,
        evidenceCount: orchestrationResult?.evidence.length ?? 0,
      });
      endStage(trace, planningStage);

      const toolSelectionStage = startStage(trace, "tool_selection", {
        candidateTools: Object.keys(toolRegistry),
      });
      endStage(trace, toolSelectionStage);

      const toolExecutionStage = startStage(trace, "tool_execution");
      const actionResult = await handleIntent(
        intent,
        sessionId,
        toolRegistryWithTrace,
        {
          context: hydratedContext,
          commerce,
          rawMessage,
        },
      );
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
