import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import type { Evidence, LLMProviderClient } from "@/core/types";
import {
  isPlannerPlanAllowed,
  isReadOnlyPlannerPlan,
  type PlannerToolCall,
} from "../domain/planningPolicy";
import type { OrchestrationRunInput, OrchestrationRunResult } from "./types";

export type LLMPlannerMode = "off" | "shadow" | "enabled";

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

type PlannerGraphState = {
  input: OrchestrationRunInput;
  shouldExecute: boolean;
  plan?: PlannerToolCall[];
  rawResult: Record<string, unknown>;
  evidence: Evidence[];
  rejectedReason?: string;
};

const PlannerGraphAnnotation = Annotation.Root({
  input: Annotation<OrchestrationRunInput>(),
  shouldExecute: Annotation<boolean>(),
  plan: Annotation<PlannerToolCall[] | undefined>(),
  rawResult: Annotation<Record<string, unknown>>(),
  evidence: Annotation<Evidence[]>(),
  rejectedReason: Annotation<string | undefined>(),
});

function parsePlannerPlan(content: string): unknown {
  return JSON.parse(
    content
      .replace(/^```json/m, "")
      .replace(/```$/m, "")
      .trim(),
  );
}

function plannerContext(input: OrchestrationRunInput): string {
  return JSON.stringify({
    shortTermContext: input.context?.agentContext ?? {},
    salesPhase: input.context?.salesPhase,
    qualification: input.context?.qualification,
  });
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
  const planNode = async (
    state: typeof PlannerGraphAnnotation.State,
  ): Promise<Partial<PlannerGraphState>> => {
    try {
      const response = await params.llm.chat({
        systemPrompt: PLANNER_SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: `User query: ${state.input.rawMessage}\nContext: ${plannerContext(state.input)}`,
          },
        ],
        temperature: 0.1,
        maxTokens: 500,
      });

      let parsedPlan: unknown;
      try {
        parsedPlan = parsePlannerPlan(response.content);
      } catch {
        console.error("LLM Planner returned invalid JSON:", response.content);
        return { rejectedReason: "invalid_json" };
      }

      if (!isReadOnlyPlannerPlan(parsedPlan)) {
        console.warn(
          "LLM Planner returned invalid plan or write tools:",
          parsedPlan,
        );
        return { rejectedReason: "invalid_plan" };
      }

      return { plan: parsedPlan };
    } catch (error) {
      console.error("LLM Planner execution failed:", error);
      return { rejectedReason: "planning_failed" };
    }
  };

  const validateNode = (
    state: typeof PlannerGraphAnnotation.State,
  ): Partial<PlannerGraphState> => {
    if (state.rejectedReason || !state.plan) {
      return {};
    }

    if (
      !isPlannerPlanAllowed(state.plan, {
        intentType: state.input.intent.type,
        missingQualificationFields:
          state.input.context?.qualification?.missingFields,
      })
    ) {
      console.warn(
        "LLM Planner returned a plan outside the active sales phase:",
        state.plan,
      );
      return { rejectedReason: "sales_phase_mismatch" };
    }

    return {};
  };

  const executeNode = async (
    state: typeof PlannerGraphAnnotation.State,
  ): Promise<Partial<PlannerGraphState>> => {
    if (!state.input.executor || !state.plan?.length) {
      return { rejectedReason: "executor_unavailable" };
    }

    const evidence: Evidence[] = [];
    const rawResult: Record<string, unknown> = {};

    try {
      for (const call of state.plan) {
        const result = await state.input.executor.boundExecute(
          call.tool,
          call.args,
        );
        rawResult[call.tool] = result;
        evidence.push({
          source: "llm_planner",
          sourceUrl: "internal",
          dataVersion: "langgraph-v1",
          lastUpdated: new Date(),
          confidence: 0.9,
          content: `Executed ${call.tool}: ${JSON.stringify(result)}`,
        });
      }

      return { rawResult, evidence };
    } catch (error) {
      console.error("LLM Planner tool execution failed:", error);
      return { rejectedReason: "tool_execution_failed" };
    }
  };

  const routeAfterValidation = (
    state: typeof PlannerGraphAnnotation.State,
  ): "execute_tools" | typeof END => {
    if (
      state.rejectedReason ||
      !state.shouldExecute ||
      !state.plan ||
      state.plan.length === 0
    ) {
      return END;
    }

    return "execute_tools";
  };

  const graph = new StateGraph(PlannerGraphAnnotation)
    .addNode("create_plan", planNode)
    .addNode("validate_plan", validateNode)
    .addNode("execute_tools", executeNode)
    .addEdge(START, "create_plan")
    .addEdge("create_plan", "validate_plan")
    .addConditionalEdges("validate_plan", routeAfterValidation, [
      "execute_tools",
      END,
    ])
    .addEdge("execute_tools", END)
    .compile();

  const invokeGraph = (input: OrchestrationRunInput, shouldExecute: boolean) =>
    graph.invoke({
      input,
      shouldExecute,
      plan: undefined,
      rawResult: {},
      evidence: [],
      rejectedReason: undefined,
    });

  return {
    async run(input): Promise<OrchestrationRunResult | undefined> {
      if (params.mode === "off") {
        return undefined;
      }

      if (params.mode === "shadow") {
        invokeGraph(input, false)
          .then((state) => {
            if (state.plan?.length && !state.rejectedReason) {
              console.log(
                "[SHADOW] LLM Planner generated plan:",
                JSON.stringify(state.plan),
              );
            }
          })
          .catch((err) => console.error("[SHADOW] LLM Planner failed:", err));
        return undefined;
      }

      const state = await invokeGraph(input, true);

      if (
        state.rejectedReason ||
        !state.plan?.length ||
        !state.evidence.length
      ) {
        return undefined;
      }

      return {
        provider: "llm_planner",
        goal: input.rawMessage,
        rawResult: state.rawResult,
        evidence: state.evidence,
      };
    },
  };
}
