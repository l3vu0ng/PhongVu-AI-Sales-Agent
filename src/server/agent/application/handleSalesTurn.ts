import type { Evidence, Product } from "@/core/types";
import type { RankedProduct } from "@/server/recommendation/reranker";
import type { ToolExecutorPort } from "./ports/toolExecutor";
import type { DirectedSalesTurn } from "../pipeline/turnDirector";
import { handleIntent } from "../pipeline/intentHandler";
import type { ActionResult } from "../pipeline/types";
import type { SessionStateService } from "../state/SessionState";

export type PlannedTurnResult = {
  evidence: Evidence[];
  rawResult?: unknown;
};

export type HandleSalesTurnInput = {
  directedTurn: DirectedSalesTurn;
  sessionId: string;
  rawMessage: string;
  executor: ToolExecutorPort;
  sessionState: SessionStateService;
  plannerResult?: PlannedTurnResult;
  orchestrationEvidence?: Evidence[];
};

function asResultMap(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

async function handlePlannerResult(
  input: HandleSalesTurnInput & { plannerResult: PlannedTurnResult },
): Promise<ActionResult> {
  const { intent } = input.directedTurn;
  const rawResult = asResultMap(input.plannerResult.rawResult);
  const actionResult: ActionResult = { evidence: input.plannerResult.evidence };

  if (Array.isArray(rawResult["recommend_products"])) {
    const rankedProducts = rawResult["recommend_products"] as RankedProduct[];
    actionResult.rankedProducts = rankedProducts;
    actionResult.products = rankedProducts.map((item) => item.product);

    if (intent.type === "product_discovery" || intent.type === "comparison") {
      input.sessionState.mergePreferences({
        category: intent.category,
        preferredBrands: intent.preferredBrands,
        rejectedBrands: intent.rejectedBrands,
        useCase: intent.useCase,
        budgetMax: intent.priceMax,
        needsBudgetAndUseCase: false,
      });
    }

    input.sessionState.clearPendingAction();
    input.sessionState.clearFailures();
    input.sessionState.setRecommendation(
      rankedProducts.map((item) => item.product.id),
    );
    await input.sessionState.persistBestEffort();
    actionResult.sessionPreferences =
      input.sessionState.getContext().preferences;
  }

  if (Array.isArray(rawResult["compare_products"])) {
    actionResult.products = rawResult["compare_products"] as Product[];
  }

  return actionResult;
}

export async function handleSalesTurn(
  input: HandleSalesTurnInput,
): Promise<ActionResult> {
  const actionResult = input.plannerResult
    ? await handlePlannerResult({
        ...input,
        plannerResult: input.plannerResult,
      })
    : await handleIntent(
        input.directedTurn.intent,
        input.sessionId,
        input.executor,
        {
          sessionState: input.sessionState,
          rawMessage: input.rawMessage,
          directedTurn: input.directedTurn,
        },
      );

  if (!input.orchestrationEvidence?.length) return actionResult;

  return {
    ...actionResult,
    evidence: [
      ...(actionResult.evidence ?? []),
      ...input.orchestrationEvidence,
    ],
  };
}
