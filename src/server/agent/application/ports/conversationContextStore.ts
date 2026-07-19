import type { AgentSalesContext } from "@/core/types";

export interface ConversationContextStore {
  updateConversationContext(
    sessionId: string,
    context: AgentSalesContext,
  ): Promise<unknown>;
}
