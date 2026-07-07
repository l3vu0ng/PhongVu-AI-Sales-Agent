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
      const intent = routeChatIntent(input);
      const actionResult = await handleIntent(
        intent,
        input.sessionId,
        toolRegistry,
      );
      const rawMessage = input.message?.trim() ?? "";

      try {
        return await generateResponse(
          intent,
          actionResult,
          input.sessionId,
          primaryLlm,
          rawMessage,
        );
      } catch (error) {
        console.warn("Primary LLM failed, using fallback LLM:", error);
        return await generateResponse(
          intent,
          actionResult,
          input.sessionId,
          fallbackLlm,
          rawMessage,
        );
      }
    },
  };
}

export const agentRuntime = createAgentRuntime();
