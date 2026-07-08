import type { LLMProviderClient } from "@/core/types";
import { commerceAdapter, type CommerceAdapter } from "@/lib/supabase/adapter";
import { kimiProvider } from "@/server/ai/kimiProvider";
import { createToolRegistry } from "@/server/agent/toolRegistry";
import { createRagRetriever } from "@/server/rag/retriever";
import type { ChatInput } from "./chatInput";
import { routeChatIntent } from "./pipeline/intentRouter";
import { handleIntent } from "./pipeline/intentHandler";
import { generateResponse } from "./pipeline/responseGenerator";
import type { AgentPayload, Evidence } from "@/core/types";

export type AgentChatResponse = {
  sessionId: string;
  message: string;
  payloads: AgentPayload[];
  evidence: Evidence[];
};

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
  const primaryLlm = params.llm ?? kimiProvider;
  const fallbackLlm = params.fallbackLlm ?? kimiProvider;
  const ragRetriever = createRagRetriever({ commerce });
  const toolRegistry = createToolRegistry({ commerce, ragRetriever });

  return {
    async chat(input: ChatInput): Promise<AgentChatResponse> {
      const conversation = await commerce.getOrCreateConversation(
        input.sessionId,
      );
      const intent = routeChatIntent(input);
      const actionResult = await handleIntent(
        intent,
        input.sessionId,
        toolRegistry,
        {
          context: conversation.agentContext,
          commerce,
          rawMessage: input.message?.trim() ?? "",
        },
      );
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
        const response = await generateResponse(
          intent,
          actionResult,
          input.sessionId,
          primaryLlm,
          rawMessage,
        );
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
        return response;
      } catch (error) {
        console.warn("Primary LLM failed, using fallback LLM:", error);
        const response = await generateResponse(
          intent,
          actionResult,
          input.sessionId,
          fallbackLlm,
          rawMessage,
        );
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
        return response;
      }
    },
  };
}

export const agentRuntime = createAgentRuntime();
