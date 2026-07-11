import type { Intent, ActionResult } from "./types";
import type { AgentToolRegistry } from "../toolRegistry";
import { executeTool } from "../guardedToolExecutor";
import type { RankedProduct } from "@/server/recommendation/reranker";
import type { AgentSalesContext, Evidence, Product } from "@/core/types";
import type { FindProductFromImageResult } from "../image-search/types";
import type { CommerceAdapter } from "@/infrastructues/supabase/adapter";
import {
  buildRecommendationQuery,
  mergeSessionPreferences,
  needsBudgetAndUseCase,
  extractCustomerCriteria,
} from "./customerCriteria";
import {
  buildBudgetUseCaseQuestion,
  buildNoMatchQuestion,
  nextFailureCount,
} from "./salesOrchestrator";

function productEvidence(product: Product): Evidence {
  return {
    source: "products",
    sourceUrl: product.sourceUrl,
    dataVersion: product.dataVersion,
    lastUpdated: product.lastSeenAt,
    confidence: product.confidence,
    content:
      `${product.name} | ${product.brand} | ${product.category} | ${product.description ?? ""}`.trim(),
  };
}

function inferContextualUseCase(params: {
  intent: Intent;
  context?: AgentSalesContext;
  rawMessage?: string;
}): string | undefined {
  if (
    params.intent.type !== "product_discovery" ||
    params.intent.useCase ||
    params.context?.preferences?.category?.toLowerCase() !== "monitor"
  ) {
    return undefined;
  }

  const message = params.rawMessage?.trim() ?? "";
  const sizeMatch = message.match(/\b(2[247]|3[024])\s*(?:inch|in|")?\b/i);
  if (!sizeMatch?.[1]) {
    return undefined;
  }

  return `${sizeMatch[1]} inch monitor`;
}

export async function handleIntent(
  intent: Intent,
  sessionId: string,
  registry: AgentToolRegistry,
  options?: {
    context?: AgentSalesContext;
    commerce?: Pick<CommerceAdapter, "updateConversationContext">;
    rawMessage?: string;
  },
): Promise<ActionResult> {
  if (intent.type === "greeting") {
    return {};
  }

  if (intent.type === "cart_action") {
    let productSnapshot: Product | undefined;
    if (intent.productId) {
      try {
        const prod = await executeTool<Product | null>(
          registry,
          "get_product_details",
          { productId: intent.productId },
        );
        productSnapshot = prod ?? undefined;
      } catch {
        productSnapshot = undefined;
      }
    }

    return {
      pendingAction: {
        action: {
          type: "add_to_cart",
          productId: intent.productId,
          productSnapshot,
          quantity: intent.quantity,
        },
        risk: "medium",
        explanation: "This changes the cart, so I need your confirmation.",
      },
    };
  }

  if (intent.type === "visual_product_discovery") {
    let visualResult: FindProductFromImageResult;
    try {
      visualResult = await executeTool<FindProductFromImageResult>(
        registry,
        "find_products_from_image",
        {
          attachmentId: intent.attachmentId,
          query: intent.query,
          priceMax: intent.priceMax,
        },
      );
    } catch (error) {
      console.error("Image processing failed:", error);
      return {
        clarification: {
          question:
            "Xin lỗi, tôi gặp sự cố khi phân tích hình ảnh này. Bạn có thể mô tả sản phẩm bạn đang tìm kiếm thay thế được không?",
        },
      };
    }

    if (visualResult.outcome === "clarification") {
      return {
        clarification: {
          question: visualResult.question,
          options: visualResult.options,
        },
        evidence: visualResult.evidence,
      };
    }

    if (visualResult.outcome === "category_fallback") {
      const category = visualResult.category;
      const criteria = extractCustomerCriteria(intent.query || "");
      criteria.category = category;

      if (visualResult.mergedSignals.brand && !criteria.preferredBrands) {
        criteria.preferredBrands = [visualResult.mergedSignals.brand];
      }

      const mergedPreferences = mergeSessionPreferences(
        options?.context?.preferences,
        criteria,
      );

      if (needsBudgetAndUseCase(mergedPreferences, true)) {
        await options?.commerce
          ?.updateConversationContext(sessionId, {
            preferences: { ...mergedPreferences, language: "en" },
            pending: {
              kind: "collect_budget_use_case",
              askedAt: new Date().toISOString(),
              missingFields: [
                ...(mergedPreferences.budgetMax
                  ? []
                  : (["budgetMax"] as const)),
                ...(mergedPreferences.useCase ? [] : (["useCase"] as const)),
              ],
              sourceIntent: "product_discovery",
            },
          })
          .catch(() => undefined);

        return {
          clarification: {
            question: buildBudgetUseCaseQuestion(mergedPreferences),
          },
          evidence: visualResult.evidence,
        };
      }

      const recommendationQuery = buildRecommendationQuery({
        rawQuery: intent.query || "",
        preferences: mergedPreferences,
      });

      let rankedProducts: RankedProduct[] = [];
      try {
        rankedProducts = await executeTool<RankedProduct[]>(
          registry,
          "recommend_products",
          {
            query: recommendationQuery,
            category: mergedPreferences.category,
            preferredBrands: mergedPreferences.preferredBrands,
            rejectedBrands: mergedPreferences.rejectedBrands,
            useCase: mergedPreferences.useCase,
            priceMax: mergedPreferences.budgetMax,
            criteria: criteria.searchCriteria,
          },
        );
      } catch (error) {
        console.error("Tool execution failed during visual fallback:", error);
        return {
          clarification: {
            question: buildBudgetUseCaseQuestion(mergedPreferences),
          },
          evidence: visualResult.evidence,
        };
      }

      if (!rankedProducts.length) {
        const failureCount = nextFailureCount(options?.context);
        await options?.commerce
          ?.updateConversationContext(sessionId, {
            preferences: { ...mergedPreferences, language: "en" },
            pending: {
              kind: "collect_budget_use_case",
              askedAt: new Date().toISOString(),
              missingFields: [
                ...(mergedPreferences.budgetMax
                  ? []
                  : (["budgetMax"] as const)),
                ...(mergedPreferences.useCase ? [] : (["useCase"] as const)),
              ],
              sourceIntent: "product_discovery",
            },
            failureCount,
          })
          .catch(() => undefined);

        return {
          clarification: {
            question: buildNoMatchQuestion(mergedPreferences),
          },
          evidence: visualResult.evidence,
        };
      }

      const selectedRankedProducts = rankedProducts.slice(0, 3);
      const selectedProducts = selectedRankedProducts.map(
        (item) => item.product,
      );

      const evidence = [
        ...visualResult.evidence,
        ...selectedProducts.map(productEvidence),
        ...(
          await executeTool<Evidence[]>(registry, "rag_knowledge_search", {
            query: recommendationQuery,
          }).catch(() => [])
        ).slice(0, 3),
      ];

      await options?.commerce
        ?.updateConversationContext(sessionId, {
          preferences: { ...mergedPreferences, language: "en" },
          pending: undefined,
          failureCount: 0,
          lastRecommendation: {
            productIds: selectedProducts.map((product) => product.id),
          },
        })
        .catch(() => undefined);

      return {
        products: selectedProducts,
        rankedProducts: selectedRankedProducts,
        evidence,
        visualOutcome: "category_fallback",
      };
    }

    if (visualResult.outcome === "handoff") {
      const preferences = mergeSessionPreferences(
        options?.context?.preferences,
        {
          category: intent.category,
          preferredBrands: intent.preferredBrands,
          rejectedBrands: intent.rejectedBrands,
          useCase: intent.useCase,
          budgetMax: intent.priceMax,
          needsBudgetAndUseCase: false,
        },
      );
      await options?.commerce
        ?.updateConversationContext(sessionId, {
          preferences: { ...preferences, language: "en" },
          pending: {
            kind: "clarify_product_match",
            askedAt: new Date().toISOString(),
            missingFields: ["preferredBrands", "budgetMax"],
            sourceIntent: "visual_product_discovery",
          },
          failureCount: nextFailureCount(options?.context),
        })
        .catch(() => undefined);
      return {
        clarification: {
          question:
            "Please share the product name, brand, or budget so I can narrow it down.",
        },
        evidence: visualResult.evidence,
      };
    }

    return {
      products: visualResult.rankedProducts.map((item) => item.product),
      rankedProducts: visualResult.rankedProducts.map((item) => ({
        product: item.product,
        score: item.score,
        reasonCodes: item.reasonCodes,
      })),
      evidence: visualResult.evidence,
      visualOutcome: "matched",
    };
  }

  const query =
    intent.type === "knowledge_search" ? intent.query : intent.query;
  const isComparison = intent.type === "comparison";
  const contextualUseCase = inferContextualUseCase({
    intent,
    context: options?.context,
    rawMessage: options?.rawMessage,
  });
  const mergedPreferences = mergeSessionPreferences(
    options?.context?.preferences,
    {
      category:
        intent.type === "product_discovery" || intent.type === "comparison"
          ? intent.category
          : undefined,
      preferredBrands:
        intent.type === "product_discovery" || intent.type === "comparison"
          ? intent.preferredBrands
          : undefined,
      rejectedBrands:
        intent.type === "product_discovery" || intent.type === "comparison"
          ? intent.rejectedBrands
          : undefined,
      useCase:
        intent.type === "product_discovery" || intent.type === "comparison"
          ? (intent.useCase ?? contextualUseCase)
          : undefined,
      budgetMax:
        intent.type === "product_discovery" || intent.type === "comparison"
          ? intent.priceMax
          : undefined,
      needsBudgetAndUseCase: false,
    },
  );

  if (
    intent.type === "product_discovery" &&
    needsBudgetAndUseCase(
      mergedPreferences,
      intent.needsBudgetAndUseCase ||
        options?.context?.pending?.kind === "collect_budget_use_case",
    )
  ) {
    await options?.commerce
      ?.updateConversationContext(sessionId, {
        preferences: { ...mergedPreferences, language: "en" },
        pending: {
          kind: "collect_budget_use_case",
          askedAt: new Date().toISOString(),
          missingFields: [
            ...(mergedPreferences.budgetMax ? [] : (["budgetMax"] as const)),
            ...(mergedPreferences.useCase ? [] : (["useCase"] as const)),
          ],
          sourceIntent: "product_discovery",
        },
      })
      .catch(() => undefined);

    return {
      clarification: {
        question: buildBudgetUseCaseQuestion(mergedPreferences),
      },
    };
  }

  const recommendationQuery = buildRecommendationQuery({
    rawQuery: options?.rawMessage?.trim() || query,
    preferences: mergedPreferences,
  });

  let rankedProducts: RankedProduct[] = [];
  try {
    rankedProducts = await executeTool<RankedProduct[]>(
      registry,
      "recommend_products",
      {
        query: recommendationQuery,
        category: mergedPreferences.category,
        preferredBrands: mergedPreferences.preferredBrands,
        rejectedBrands: mergedPreferences.rejectedBrands,
        useCase: mergedPreferences.useCase,
        priceMax: mergedPreferences.budgetMax,
        criteria:
          intent.type === "product_discovery" || intent.type === "comparison"
            ? intent.searchCriteria
            : undefined,
      },
    );
  } catch (error) {
    console.error("Tool execution failed:", error);
    return {
      clarification: {
        question: buildBudgetUseCaseQuestion(mergedPreferences),
      },
    };
  }

  if (!rankedProducts.length) {
    const failureCount = nextFailureCount(options?.context);
    await options?.commerce
      ?.updateConversationContext(sessionId, {
        preferences: { ...mergedPreferences, language: "en" },
        pending: {
          kind: "collect_budget_use_case",
          askedAt: new Date().toISOString(),
          missingFields: [
            ...(mergedPreferences.budgetMax ? [] : (["budgetMax"] as const)),
            ...(mergedPreferences.useCase ? [] : (["useCase"] as const)),
          ],
          sourceIntent: "product_discovery",
        },
        failureCount,
      })
      .catch(() => undefined);
    await executeTool(registry, "record_event", {
      sessionId,
      eventType: "handoff",
      metadata: {
        reason: "no_product_data",
        query: recommendationQuery,
        category: mergedPreferences.category,
        preferredBrands: mergedPreferences.preferredBrands,
      },
    }).catch(() => undefined);
    return {
      clarification: {
        question: buildNoMatchQuestion(mergedPreferences),
      },
    };
  }

  const selectedRankedProducts = rankedProducts.slice(0, isComparison ? 4 : 3);
  const selectedProducts = selectedRankedProducts.map((item) => item.product);

  const evidence = [
    ...selectedProducts.map(productEvidence),
    ...(
      await executeTool<Evidence[]>(registry, "rag_knowledge_search", {
        query: recommendationQuery,
      }).catch(() => [])
    ).slice(0, 3),
  ];

  await options?.commerce
    ?.updateConversationContext(sessionId, {
      preferences: { ...mergedPreferences, language: "en" },
      pending: undefined,
      failureCount: 0,
      lastRecommendation: {
        productIds: selectedProducts.map((product) => product.id),
      },
    })
    .catch(() => undefined);

  await executeTool(registry, "record_event", {
    sessionId,
    eventType: "chat_start",
    metadata: {
      query: recommendationQuery,
      productIds: selectedProducts.map((product) => product.id),
      evidenceCount: evidence.length,
    },
  }).catch(() => undefined);

  return {
    products: selectedProducts,
    rankedProducts: selectedRankedProducts,
    evidence,
  };
}
