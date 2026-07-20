import type { Intent, ActionResult } from "./types";
import type { ConversationContextStore } from "../application/ports/conversationContextStore";
import type { ToolExecutorPort } from "../application/ports/toolExecutor";
import type { RankedProduct } from "@/server/recommendation/reranker";
import type {
  AgentSalesContext,
  Evidence,
  Product,
  Promotion,
} from "@/core/types";
import type { FindProductFromImageResult } from "../image-search/types";
import {
  buildRecommendationQuery,
  needsBudgetAndUseCase,
  extractCustomerCriteria,
} from "./customerCriteria";
import {
  buildBudgetUseCaseQuestion,
  buildNoMatchQuestion,
} from "./salesOrchestrator";
import type { DirectedSalesTurn } from "./turnDirector";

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

async function loadLastRecommendationDetails(
  executor: ToolExecutorPort,
  productIds: string[],
  selectedIndex?: number,
): Promise<RankedProduct[]> {
  const rankedProducts: RankedProduct[] = [];
  const selectedProductIds =
    selectedIndex === undefined
      ? productIds.slice(0, 3)
      : productIds[selectedIndex]
        ? [productIds[selectedIndex]]
        : [];

  for (const [index, productId] of selectedProductIds.entries()) {
    try {
      const product = await executor.boundExecute<Product | null>(
        "get_product_details",
        { productId },
      );
      if (product) {
        rankedProducts.push({
          product,
          score: 100 - index,
          reasonCodes: ["previous_recommendation", "detail_requested"],
        });
      }
    } catch {
      // Skip stale product ids and keep any remaining recommendation details.
    }
  }

  return rankedProducts;
}

export async function handleIntent(
  intent: Intent,
  sessionId: string,
  executor: ToolExecutorPort,
  options?: {
    sessionState?: import("../state/SessionState").SessionStateService;
    /** @deprecated SessionStateService owns context persistence. */
    commerce?: ConversationContextStore;
    rawMessage?: string;
    directedTurn?: DirectedSalesTurn;
  },
): Promise<ActionResult> {
  if (intent.type === "greeting") {
    return {};
  }

  if (intent.type === "checkout_boundary") {
    return {
      clarification: {
        question:
          "For your privacy, you must fill shipping and payment information yourself. I can guide you through the checkout steps.",
      },
    };
  }

  if (intent.type === "handoff") {
    if (intent.reason === "customer_requested") {
      try {
        await executor.boundExecute("handoff_to_human", {
          reason: intent.reason,
          summary: intent.query,
        });
      } catch {
        return {
          clarification: {
            question:
              "Hiện tôi chưa thể kết nối tư vấn viên. Bạn có thể cho tôi biết sản phẩm cần hỗ trợ không?",
          },
        };
      }
    }

    return {
      handoffReason: intent.reason,
      handoffSummary: intent.query,
    };
  }

  if (intent.type === "knowledge_search") {
    const evidence = await executor
      .boundExecute<Evidence[]>("rag_knowledge_search", {
        query: intent.query,
      })
      .catch(() => []);

    if (!evidence.length) {
      return {
        clarification: {
          question:
            "Bạn muốn biết chính sách bảo hành, đổi trả, trả góp hay giao hàng?",
        },
      };
    }

    return { evidence: evidence.slice(0, 5) };
  }

  if (intent.type === "cart_action") {
    let productSnapshot: Product | undefined;
    let productId = intent.productId;

    if (!productId && intent.selectedIndex !== undefined) {
      const rankedProducts = await loadLastRecommendationDetails(
        executor,
        options?.sessionState?.getContext().lastRecommendation?.productIds ??
          [],
        intent.selectedIndex,
      );
      productSnapshot = rankedProducts[0]?.product;
      productId = productSnapshot?.id;
    }

    if (!productId) {
      return {
        clarification: {
          question: "Which product would you like to add to your cart?",
        },
      };
    }

    if (!productSnapshot) {
      try {
        const prod = await executor.boundExecute<Product | null>(
          "get_product_details",
          { productId },
        );
        productSnapshot = prod ?? undefined;
      } catch {
        productSnapshot = undefined;
      }
    }

    if (!productSnapshot) {
      throw new Error(`Product not found: ${productId}`);
    }

    const actionId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    if (options?.sessionState) {
      options.sessionState.setPendingAction({
        kind: "confirm_cart_action",
        actionId,
        action: {
          type: intent.action,
          actionId,
          productId,
          productSnapshot,
          quantity: intent.quantity,
        },
        expectedPrice:
          productSnapshot.priceSale ?? productSnapshot.priceOriginal,
        expectedStockStatus: productSnapshot.stockStatus ?? "in_stock",
        dataVersion: productSnapshot.dataVersion ?? "v1",
        askedAt: new Date().toISOString(),
        expiresAt,
        status: "pending",
      });
      await options.sessionState.persistRequired();
    }

    return {
      pendingAction: {
        action: {
          type: intent.action,
          actionId,
          productId,
          productSnapshot,
          quantity: intent.quantity,
        },
        risk: "medium",
        explanation: "This changes the cart, so I need your confirmation.",
      },
    };
  }

  if (intent.type === "recommendation_followup") {
    const rankedProducts = await loadLastRecommendationDetails(
      executor,
      options?.sessionState?.getContext().lastRecommendation?.productIds ?? [],
      intent.selectedIndex,
    );

    if (!rankedProducts.length) {
      return {
        clarification: {
          question:
            "Which product from the previous list would you like more details on?",
        },
      };
    }

    if (intent.selectedIndex !== undefined && options?.sessionState) {
      options.sessionState.focusRecommendation(rankedProducts[0].product.id);
      await options.sessionState.persistBestEffort();
    }

    const selectedProducts = rankedProducts.map((item) => item.product);
    return {
      products: selectedProducts,
      rankedProducts,
      evidence: selectedProducts.map(productEvidence),
    };
  }

  if (intent.type === "product_action") {
    const rankedProducts = await loadLastRecommendationDetails(
      executor,
      options?.sessionState?.getContext().lastRecommendation?.productIds ?? [],
      intent.selectedIndex,
    );

    if (!rankedProducts.length) {
      return {
        clarification: {
          question:
            "Which product from the previous list would you like me to open or check?",
        },
      };
    }

    if (intent.selectedIndex !== undefined && options?.sessionState) {
      options.sessionState.focusRecommendation(rankedProducts[0].product.id);
      await options.sessionState.persistBestEffort();
    }

    const selectedProducts = rankedProducts.map((item) => item.product);
    const evidence = selectedProducts.map(productEvidence);
    if (intent.action === "check_stock") {
      for (const product of selectedProducts) {
        const stock = await executor.boundExecute<{
          stockStatus: Product["stockStatus"];
          lastUpdated: Date;
        }>("check_stock", { productId: product.id });
        evidence.push({
          source: "stock",
          sourceUrl: product.sourceUrl,
          dataVersion: product.dataVersion,
          lastUpdated: stock.lastUpdated,
          confidence: product.confidence,
          content: `${product.name} stock status: ${stock.stockStatus}`,
        });
      }
    }
    if (intent.action === "check_price") {
      for (const product of selectedProducts) {
        const price = await executor.boundExecute<{
          originalPrice: number;
          salePrice?: number;
          lastUpdated: Date;
        } | null>("check_price", { productId: product.id });
        if (price) {
          evidence.push({
            source: "price",
            sourceUrl: product.sourceUrl,
            dataVersion: product.dataVersion,
            lastUpdated: price.lastUpdated,
            confidence: product.confidence,
            content: `${product.name} current price: ${price.salePrice ?? price.originalPrice}; original price: ${price.originalPrice}`,
          });
        }
      }
    }
    if (intent.action === "check_promotions") {
      for (const product of selectedProducts) {
        const promotions = await executor.boundExecute<Promotion[]>(
          "get_promotions",
          { productId: product.id, category: product.category },
        );
        evidence.push({
          source: "promotions",
          sourceUrl: product.sourceUrl,
          dataVersion: product.dataVersion,
          lastUpdated: product.lastSeenAt,
          confidence: product.confidence,
          content: promotions.length
            ? `${product.name} promotions: ${promotions.map((promotion) => promotion.title).join(", ")}`
            : `${product.name} promotions: none active`,
        });
      }
    }
    return {
      products: selectedProducts,
      rankedProducts,
      evidence,
      productAction: {
        question:
          intent.action === "open_all_products"
            ? "Opening all recommended products."
            : intent.action === "open_product_detail"
              ? "Opening the selected product."
              : "Checking the selected product.",
        actions: [intent.action],
      },
    };
  }

  if (intent.type === "visual_product_discovery") {
    let visualResult: FindProductFromImageResult;
    try {
      visualResult = await executor.boundExecute<FindProductFromImageResult>(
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
            "Sorry, I encountered an issue analyzing this image. Could you describe the product you are looking for instead?",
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

      if (options?.sessionState) {
        options.sessionState.mergePreferences(criteria);
      }
      const mergedPreferences =
        options?.sessionState?.getContext().preferences ?? criteria;

      if (needsBudgetAndUseCase(mergedPreferences, true)) {
        if (options?.sessionState) {
          options.sessionState.setPendingAction({
            kind: "collect_budget_use_case",
            askedAt: new Date().toISOString(),
            missingFields: [
              ...(mergedPreferences.budgetMax ? [] : (["budgetMax"] as const)),
              ...(mergedPreferences.useCase ? [] : (["useCase"] as const)),
            ],
            sourceIntent: "product_discovery",
          });
          await options.sessionState.persistBestEffort();
        }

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
        rankedProducts = await executor.boundExecute<RankedProduct[]>(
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
        if (options?.sessionState) {
          options.sessionState.recordFailure();
          options.sessionState.setPendingAction({
            kind: "collect_budget_use_case",
            askedAt: new Date().toISOString(),
            missingFields: [
              ...(mergedPreferences.budgetMax ? [] : (["budgetMax"] as const)),
              ...(mergedPreferences.useCase ? [] : (["useCase"] as const)),
            ],
            sourceIntent: "product_discovery",
          });
          await options.sessionState.persistBestEffort();
        }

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
          await executor
            .boundExecute<Evidence[]>("rag_knowledge_search", {
              query: recommendationQuery,
            })
            .catch(() => [])
        ).slice(0, 3),
      ];

      if (options?.sessionState) {
        options.sessionState.clearPendingAction();
        options.sessionState.clearFailures();
        options.sessionState.setRecommendation(
          selectedProducts.map((product) => product.id),
        );
        await options.sessionState.persistBestEffort();
      }

      return {
        products: selectedProducts,
        rankedProducts: selectedRankedProducts,
        evidence,
        visualOutcome: "category_fallback",
      };
    }

    if (visualResult.outcome === "handoff") {
      if (options?.sessionState) {
        options.sessionState.mergePreferences({
          category: intent.category,
          preferredBrands: intent.preferredBrands,
          rejectedBrands: intent.rejectedBrands,
          useCase: intent.useCase,
          budgetMax: intent.priceMax,
          needsBudgetAndUseCase: false,
        });
        options.sessionState.setPendingAction({
          kind: "clarify_product_match",
          askedAt: new Date().toISOString(),
          missingFields: ["preferredBrands", "budgetMax"],
          sourceIntent: "visual_product_discovery",
        });
        options.sessionState.recordFailure();
        await options.sessionState.persistBestEffort();
      }
      return {
        clarification: {
          question:
            "Please share the product name, brand, or budget so I can narrow it down.",
        },
        evidence: visualResult.evidence,
      };
    }

    if (options?.sessionState) {
      const productIds = visualResult.rankedProducts.map(
        (item) => item.product.id,
      );
      options.sessionState.clearPendingAction();
      options.sessionState.clearFailures();
      options.sessionState.setRecommendation(productIds);
      await options.sessionState.persistBestEffort();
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

  const query = intent.query;
  const isComparison = intent.type === "comparison";
  const contextualUseCase = inferContextualUseCase({
    intent,
    context: options?.sessionState?.getContext(),
    rawMessage: options?.rawMessage,
  });
  if (options?.sessionState) {
    options.sessionState.mergePreferences({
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
    });
  }
  const mergedPreferences = options?.sessionState?.getContext().preferences ?? {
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
  };

  const directedMissingFields =
    options?.directedTurn?.qualification.missingFields ?? [];
  if (
    intent.type === "product_discovery" &&
    (directedMissingFields.length > 0 ||
      needsBudgetAndUseCase(
        mergedPreferences,
        intent.needsBudgetAndUseCase ||
          options?.sessionState?.getContext().pending?.kind ===
            "collect_budget_use_case",
      ))
  ) {
    if (options?.sessionState) {
      options.sessionState.setPendingAction({
        kind: "collect_budget_use_case",
        askedAt: new Date().toISOString(),
        missingFields: directedMissingFields.length
          ? directedMissingFields
          : [
              ...(mergedPreferences.budgetMax ? [] : (["budgetMax"] as const)),
              ...(mergedPreferences.useCase ? [] : (["useCase"] as const)),
            ],
        sourceIntent: "product_discovery",
      });
      await options.sessionState.persistBestEffort();
    }

    return {
      clarification: {
        question: buildBudgetUseCaseQuestion(mergedPreferences),
      },
      sessionPreferences: mergedPreferences,
    };
  }

  const recommendationQuery = buildRecommendationQuery({
    rawQuery: options?.rawMessage?.trim() || query,
    preferences: mergedPreferences,
  });

  let rankedProducts: RankedProduct[] = [];
  try {
    rankedProducts = await executor.boundExecute<RankedProduct[]>(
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
      sessionPreferences: mergedPreferences,
    };
  }

  if (!rankedProducts.length) {
    if (options?.sessionState) {
      options.sessionState.recordFailure();
      options.sessionState.setPendingAction({
        kind: "collect_budget_use_case",
        askedAt: new Date().toISOString(),
        missingFields: [
          ...(mergedPreferences.budgetMax ? [] : (["budgetMax"] as const)),
          ...(mergedPreferences.useCase ? [] : (["useCase"] as const)),
        ],
        sourceIntent: "product_discovery",
      });
      await options.sessionState.persistBestEffort();
    }
    await executor
      .boundExecute("record_event", {
        sessionId,
        eventType: "handoff",
        metadata: {
          reason: "no_product_data",
          query: recommendationQuery,
          category: mergedPreferences.category,
          preferredBrands: mergedPreferences.preferredBrands,
        },
      })
      .catch(() => undefined);
    return {
      clarification: {
        question: buildNoMatchQuestion(mergedPreferences),
      },
      sessionPreferences: mergedPreferences,
    };
  }

  const selectedRankedProducts = rankedProducts.slice(0, isComparison ? 4 : 3);
  const selectedProducts = selectedRankedProducts.map((item) => item.product);

  const evidence = [
    ...selectedProducts.map(productEvidence),
    ...(
      await executor
        .boundExecute<Evidence[]>("rag_knowledge_search", {
          query: recommendationQuery,
        })
        .catch(() => [])
    ).slice(0, 3),
  ];

  if (options?.sessionState) {
    options.sessionState.clearPendingAction();
    options.sessionState.clearFailures();
    options.sessionState.setRecommendation(
      selectedProducts.map((product) => product.id),
    );
    await options.sessionState.persistBestEffort();
  }

  await executor
    .boundExecute("record_event", {
      sessionId,
      eventType: "chat_start",
      metadata: {
        query: recommendationQuery,
        productIds: selectedProducts.map((product) => product.id),
        evidenceCount: evidence.length,
      },
    })
    .catch(() => undefined);

  return {
    products: selectedProducts,
    rankedProducts: selectedRankedProducts,
    evidence,
    sessionPreferences: mergedPreferences,
  };
}
