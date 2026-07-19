import {
  READ_ONLY_PLANNER_CAPABILITIES,
  type ReadOnlyPlannerCapability,
} from "./capabilities";

export type PlannerToolCall = {
  tool: ReadOnlyPlannerCapability;
  args: unknown;
};

export type PlanningTurn = {
  intentType: string;
  missingQualificationFields?: readonly string[];
};

const READ_ONLY_CAPABILITIES = new Set<string>(READ_ONLY_PLANNER_CAPABILITIES);

const CAPABILITIES_BY_INTENT: Readonly<
  Record<string, ReadonlySet<ReadOnlyPlannerCapability>>
> = {
  product_discovery: new Set([
    "recommend_products",
    "rag_knowledge_search",
    "browse_and_extract",
  ]),
  comparison: new Set([
    "recommend_products",
    "compare_products",
    "rag_knowledge_search",
  ]),
  knowledge_search: new Set(["rag_knowledge_search", "browse_and_extract"]),
  product_action: new Set([
    "get_product_details",
    "check_stock",
    "check_price",
    "get_promotions",
    "compare_products",
  ]),
  recommendation_followup: new Set(["get_product_details"]),
};

function isPlannerToolCall(value: unknown): value is PlannerToolCall {
  return (
    typeof value === "object" &&
    value !== null &&
    "tool" in value &&
    typeof value.tool === "string" &&
    READ_ONLY_CAPABILITIES.has(value.tool)
  );
}

export function isReadOnlyPlannerPlan(
  value: unknown,
): value is PlannerToolCall[] {
  return (
    Array.isArray(value) && value.length <= 4 && value.every(isPlannerToolCall)
  );
}

export function isPlannerPlanAllowed(
  plan: readonly PlannerToolCall[],
  turn: PlanningTurn,
): boolean {
  if (plan.length === 0) return true;
  if (turn.missingQualificationFields?.length) return false;

  const allowed = CAPABILITIES_BY_INTENT[turn.intentType];
  return Boolean(allowed) && plan.every((call) => allowed.has(call.tool));
}
