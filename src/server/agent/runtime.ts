import type { LLMProviderClient } from "@/core/types";
import { commerceAdapter, type CommerceAdapter } from "@/lib/supabase/adapter";
import { openaiProvider } from "@/server/ai/openaiProvider";
import { createToolRegistry } from "@/server/agent/toolRegistry";
import { createRagRetriever } from "@/server/rag/retriever";
import type { ChatInput } from "./chatInput";
import { routeChatIntent } from "./pipeline/intentRouter";
import { handleIntent } from "./pipeline/intentHandler";
import { generateResponse } from "./pipeline/responseGenerator";
import type { AgentPayload, Evidence, ReasoningTrace } from "@/core/types";
import type { AgentTool, AgentToolRegistry, ToolName } from "./toolRegistry";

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

export function createAgentRuntime(
  params: {
    commerce?: Partial<CommerceAdapter>;
    llm?: LLMProviderClient;
    fallbackLlm?: LLMProviderClient;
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
      const conversation = await commerce.getOrCreateConversation(
        sessionId,
      );
      endStage(trace, contextStage);

      const intentStage = startStage(trace, "intent_classification");
      const intent = routeChatIntent(input);
      endStage(trace, intentStage);

      const toolRegistryWithTrace = trace
        ? wrapRegistryForTrace(toolRegistry, trace)
        : toolRegistry;

      endStage(trace, inputStage);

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
          context: conversation.agentContext,
          commerce,
          rawMessage: input.message?.trim() ?? "",
        },
      );
      endStage(trace, toolExecutionStage);
      const rawMessage = input.message?.trim() ?? "";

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
