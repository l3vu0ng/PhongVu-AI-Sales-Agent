import type { AgentTool } from "../toolRegistry";
import type { CommerceToolsPort } from "../application/ports/commerceTools";
import type { AgentPayload, Event, Evidence } from "@/core/types";
import { z } from "zod";

export function createRecordEventTool(
  commerce: Pick<CommerceToolsPort, "recordEvent">,
): AgentTool {
  return {
    name: "record_event",
    description: "Record analytics/event data for agent flow.",
    inputSchema: z.object({
      eventType: z.string(),
      productId: z.string().optional(),
      metadata: z.record(z.string(), z.unknown()).optional(),
    }),
    riskLevel: "write",
    allowedRoles: ["customer", "agent", "admin"],
    requiresApproval: false,
    execute: (input, context) => {
      const args = input as {
        eventType: string;
        productId?: string;
        metadata?: Record<string, unknown>;
      };
      return commerce.recordEvent({
        sessionId: context.sessionId,
        eventType: args.eventType,
        productId: args.productId,
        metadata: args.metadata,
      } as Omit<Event, "id" | "createdAt">);
    },
  };
}

export function createHandoffToHumanTool(
  commerce: Pick<CommerceToolsPort, "recordEvent">,
): AgentTool {
  return {
    name: "handoff_to_human",
    description: "Create a handoff payload when the agent lacks reliable data.",
    inputSchema: z.object({
      reason: z.string().optional(),
      summary: z.string().optional(),
    }),
    riskLevel: "write",
    allowedRoles: ["customer", "agent", "admin"],
    requiresApproval: false,
    execute: async (input, context) => {
      const args = input as {
        reason?: string;
        summary?: string;
      };
      await commerce.recordEvent({
        sessionId: context.sessionId,
        eventType: "handoff",
        metadata: { reason: args.reason, summary: args.summary },
      });
      return {
        type: "handoff",
        reason: args.reason ?? "Unknown",
        summary: args.summary ?? "No summary provided",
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
    inputSchema: z.object({ query: z.string() }),
    riskLevel: "read",
    allowedRoles: ["customer", "agent", "admin"],
    requiresApproval: false,
    execute: (input) =>
      retriever?.search((input as { query: string }).query) ??
      Promise.resolve([]),
  };
}
