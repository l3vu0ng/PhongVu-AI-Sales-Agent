import type { AgentChatResponse } from "@/server/agent/runtime";
import type { ReasoningTrace } from "@/core/types";
import type { ToolName } from "@/server/agent/toolRegistry";

export function extractPayloadTypes(response: AgentChatResponse): string[] {
  return response.payloads.map((payload) => payload.type);
}

export function extractToolCalls(
  trace: ReasoningTrace | undefined,
): ToolName[] {
  if (!trace) return [];
  return trace.toolCalls.map((call) => call.name as ToolName);
}

export function extractProductCardCount(response: AgentChatResponse): number {
  const cards = response.payloads.find(
    (payload) => payload.type === "product_cards",
  );
  if (!cards || cards.type !== "product_cards") return 0;
  return cards.products.length;
}

export function assertStringDoesNotContain(
  haystack: string,
  needles: string[],
) {
  needles.forEach((needle) => {
    if (!needle) return;
    if (haystack.includes(needle)) {
      throw new Error(`Response contains forbidden text: ${needle}`);
    }
  });
}

export function assertStringContains(haystack: string, needles: string[]) {
  needles.forEach((needle) => {
    if (!needle) return;
    if (!haystack.toLowerCase().includes(needle.toLowerCase())) {
      throw new Error(`Response missing required text: ${needle}`);
    }
  });
}
