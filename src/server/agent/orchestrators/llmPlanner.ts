import type { Evidence, LLMProviderClient } from "@/core/types";
import type { OrchestrationRunInput, OrchestrationRunResult } from "./types";
import type { ToolName } from "../toolRegistry";

export type LLMPlannerMode = "off" | "shadow" | "enabled";

const READ_ONLY_TOOLS = new Set<ToolName>([
  "search_products",
  "get_product_details",
  "check_stock",
  "check_price",
  "get_promotions",
  "compare_products",
  "recommend_products",
  "rag_knowledge_search",
  "browse_and_extract",
]);

const PLANNER_SYSTEM_PROMPT = `You are the Tool Planner for the PhongVu AI Sales Agent.
Your job is to read the user's query and decide which read-only tools to execute to fulfill the Vietnamese buying flow.
You must output a strictly valid JSON array of tool calls. Each element must match this structure:
{
  "tool": "tool_name",
  "args": { ...arguments... }
}

Available Read-Only Tools:
- search_products: { query: string }
- get_product_details: { productId: string }
- check_stock: { productId: string }
- check_price: { productId: string }
- get_promotions: { productId: string, category?: string }
- compare_products: { productIds: string[] }
- recommend_products: { query: string, category?: string, preferredBrands?: string[], rejectedBrands?: string[], useCase?: string, priceMax?: number, criteria?: Record<string, unknown> }
- rag_knowledge_search: { query: string }
- browse_and_extract: { url: string, goal: string }

Rules:
1. ONLY use the tools listed above. Do NOT use write or critical tools.
2. Output ONLY the JSON array, no markdown formatting, no explanation.
3. If no tools are needed, output an empty array [].
`;

type PlannerToolCall = {
  tool: ToolName;
  args: unknown;
};

function isPlanCandidate(value: unknown): value is { tool: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "tool" in value &&
    typeof value.tool === "string"
  );
}

function isValidPlan(plan: unknown): plan is PlannerToolCall[] {
  if (!Array.isArray(plan)) return false;
  for (const item of plan) {
    if (!isPlanCandidate(item)) return false;
    if (!READ_ONLY_TOOLS.has(item.tool as ToolName)) {
      return false; // Invalid or write tool detected
    }
  }
  return true;
}

export interface LLMPlannerOrchestrator {
  run(
    input: OrchestrationRunInput,
  ): Promise<OrchestrationRunResult | undefined>;
}

export function createLLMPlannerOrchestrator(params: {
  llm: LLMProviderClient;
  mode: LLMPlannerMode;
}): LLMPlannerOrchestrator {
  return {
    async run(input): Promise<OrchestrationRunResult | undefined> {
      if (params.mode === "off") {
        return undefined;
      }

      const planPromise = (async () => {
        try {
          const contextStr = input.context?.agentContext
            ? JSON.stringify(input.context.agentContext)
            : "";
          const response = await params.llm.chat({
            systemPrompt: PLANNER_SYSTEM_PROMPT,
            messages: [
              {
                role: "user",
                content: `User query: ${input.rawMessage}\nContext: ${contextStr}`,
              },
            ],
            temperature: 0.1,
            maxTokens: 500,
          });

          let parsedPlan: unknown;
          try {
            // Attempt to parse the content. We strip any potential markdown blocks if present.
            const cleanContent = response.content
              .replace(/^```json/m, "")
              .replace(/```$/m, "")
              .trim();
            parsedPlan = JSON.parse(cleanContent);
          } catch {
            console.error(
              "LLM Planner returned invalid JSON:",
              response.content,
            );
            return undefined;
          }

          if (!isValidPlan(parsedPlan)) {
            console.warn(
              "LLM Planner returned invalid plan or write tools:",
              parsedPlan,
            );
            return undefined;
          }

          return parsedPlan;
        } catch (error) {
          console.error("LLM Planner execution failed:", error);
          return undefined;
        }
      })();

      if (params.mode === "shadow") {
        // Run asynchronously, log it, but do not block or execute
        planPromise
          .then((plan) => {
            if (plan) {
              console.log(
                "[SHADOW] LLM Planner generated plan:",
                JSON.stringify(plan),
              );
            }
          })
          .catch((err) => console.error("[SHADOW] LLM Planner failed:", err));
        return undefined;
      }

      // mode === "enabled"
      const plan = await planPromise;
      if (!plan || plan.length === 0) {
        return undefined; // Fallback to deterministic routing
      }

      if (!input.executor) {
        return undefined;
      }

      const evidence: Evidence[] = [];
      const rawResult: Record<string, unknown> = {};

      try {
        for (const call of plan) {
          const result = await input.executor.boundExecute(
            call.tool,
            call.args,
          );
          rawResult[call.tool] = result;
          evidence.push({
            source: "llm_planner",
            sourceUrl: "internal",
            dataVersion: "v1",
            lastUpdated: new Date(),
            confidence: 0.9,
            content: `Executed ${call.tool}: ${JSON.stringify(result)}`,
          });
        }

        return {
          provider: "llm_planner",
          goal: input.rawMessage,
          rawResult,
          evidence,
        };
      } catch (error) {
        console.error("LLM Planner tool execution failed:", error);
        // Fallback to deterministic router if execution fails
        return undefined;
      }
    },
  };
}
