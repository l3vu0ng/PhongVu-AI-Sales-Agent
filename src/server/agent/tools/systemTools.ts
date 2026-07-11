import type { AgentTool } from "../toolRegistry";
import type { CommerceAdapter } from "@/infrastructues/supabase/adapter";
import type { AgentPayload, Event, Evidence } from "@/core/types";

export function createRecordEventTool(
  commerce: Pick<CommerceAdapter, "recordEvent">,
): AgentTool {
  return {
    name: "record_event",
    description: "Record analytics/event data for agent flow.",
    execute: (input) =>
      commerce.recordEvent(input as Omit<Event, "id" | "createdAt">),
  };
}

export function createHandoffToHumanTool(
  commerce: Pick<CommerceAdapter, "recordEvent">,
): AgentTool {
  return {
    name: "handoff_to_human",
    description: "Create a handoff payload when the agent lacks reliable data.",
    execute: async (input) => {
      const params = input as {
        sessionId: string;
        reason: string;
        summary: string;
      };
      await commerce.recordEvent({
        sessionId: params.sessionId,
        eventType: "handoff",
        metadata: { reason: params.reason, summary: params.summary },
      });
      return {
        type: "handoff",
        reason: params.reason,
        summary: params.summary,
      } satisfies AgentPayload;
    },
  };
}

export type RagRetriever = { search: (query: string) => Promise<Evidence[]> };

export function createRagKnowledgeSearchTool(
  retriever?: RagRetriever,
): AgentTool {
  return {
    name: "rag_knowledge_search",
    description: "Internal knowledge retrieval over product/policy evidence.",
    execute: (input) =>
      retriever?.search((input as { query: string }).query) ??
      Promise.resolve([]),
  };
}
