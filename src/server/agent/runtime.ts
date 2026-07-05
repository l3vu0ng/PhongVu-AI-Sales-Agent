import type { LLMProviderClient } from "@/core/types";
import { commerceAdapter, type CommerceAdapter } from "@/lib/supabase/adapter";
import { geminiProvider } from "@/server/ai/geminiProvider";
import { mimoProvider } from "@/server/ai/mimoProvider";
import { createToolRegistry } from "@/server/agent/toolRegistry";
import { createRagRetriever } from "@/server/rag/retriever";
import { routeIntent } from "./pipeline/intentRouter";
import { handleIntent } from "./pipeline/intentHandler";
import { generateResponse } from "./pipeline/responseGenerator";
import type { AgentPayload, Evidence } from "@/core/types";

type ChatInput = {
  sessionId: string;
  message: string;
};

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
  const primaryLlm = params.llm ?? geminiProvider;
  const fallbackLlm = params.fallbackLlm ?? mimoProvider;
  const ragRetriever = createRagRetriever({ commerce });
  const toolRegistry = createToolRegistry({ commerce, ragRetriever });

  return {
    async chat(input: ChatInput): Promise<AgentChatResponse> {
      const intent = routeIntent(input.message);
      const actionResult = await handleIntent(
        intent,
        input.sessionId,
        toolRegistry,
      );

      try {
        return await generateResponse(
          intent,
          actionResult,
          input.sessionId,
          primaryLlm,
          input.message.trim(),
        );
      } catch (error) {
        console.warn("Primary LLM failed, using fallback LLM:", error);
        return await generateResponse(
          intent,
          actionResult,
          input.sessionId,
          fallbackLlm,
          input.message.trim(),
        );
      }
    },
  };
}

export const agentRuntime = createAgentRuntime();
