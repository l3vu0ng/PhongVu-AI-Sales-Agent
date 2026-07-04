import type { LLMProviderClient } from '@/core/types'
import { commerceAdapter, type CommerceAdapter } from '@/lib/supabase/adapter'
import { geminiProvider } from '@/server/ai/geminiProvider'
import { createToolRegistry } from '@/server/agent/toolRegistry'
import { createRagRetriever } from '@/server/rag/retriever'
import { routeIntent } from './pipeline/intentRouter'
import { handleIntent } from './pipeline/intentHandler'
import { generateResponse } from './pipeline/responseGenerator'
import type { AgentPayload, Evidence } from '@/core/types'

type ChatInput = {
  sessionId: string
  message: string
}

export type AgentChatResponse = {
  sessionId: string
  message: string
  payloads: AgentPayload[]
  evidence: Evidence[]
}

export function createAgentRuntime(params: {
  commerce?: Partial<CommerceAdapter>
  llm?: LLMProviderClient
} = {}) {
  const commerce = { ...commerceAdapter, ...params.commerce } as CommerceAdapter
  const llm = params.llm ?? geminiProvider
  const ragRetriever = createRagRetriever({ commerce })
  const toolRegistry = createToolRegistry({ commerce, ragRetriever })

  return {
    async chat(input: ChatInput): Promise<AgentChatResponse> {
      const intent = routeIntent(input.message)
      const actionResult = await handleIntent(intent, input.sessionId, toolRegistry)
      return generateResponse(intent, actionResult, input.sessionId, llm, input.message.trim())
    },
  }
}

export const agentRuntime = createAgentRuntime()
