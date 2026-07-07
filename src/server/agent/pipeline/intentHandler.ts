import type { Intent, ActionResult } from "./types";
import type { AgentToolRegistry } from "../toolRegistry";
import { executeTool } from "../guardedToolExecutor";
import type { RankedProduct } from "@/server/recommendation/reranker";
import type { Evidence, Product } from "@/core/types";


export async function handleIntent(
  intent: Intent,
  sessionId: string,
  registry: AgentToolRegistry,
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
        explanation:
          "Them vao gio hang la hanh dong anh huong den hanh trinh mua hang.",
      },
    };
  }

  const query =
    intent.type === "knowledge_search" ? intent.query : intent.query;
  const isComparison = intent.type === "comparison";

  let rankedProducts: RankedProduct[] = [];
  try {
    rankedProducts = await executeTool<RankedProduct[]>(
      registry,
      "recommend_products",
      {
        query,
        priceMax:
          intent.type === "product_discovery" || intent.type === "comparison"
            ? intent.priceMax
            : undefined,
      },
    );
  } catch (error) {
    console.error("Tool execution failed:", error);
    return {
      handoffReason: "lỗi hệ thống khi gọi tool",
      handoffSummary:
        "Gặp lỗi trong quá trình xử lý yêu cầu. Cần nhân viên hỗ trợ.",
    };
  }

  if (!rankedProducts.length) {
    await executeTool(registry, "record_event", {
      sessionId,
      eventType: "handoff",
      metadata: { reason: "no_product_data", query },
    }).catch(() => undefined);
    // REMOVED handoff return here to allow RAG search to run for general questions
  }

  const selectedRankedProducts = rankedProducts.slice(0, isComparison ? 4 : 3);
  const selectedProducts = selectedRankedProducts.map((item) => item.product);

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

  const evidence = [
    ...selectedProducts.map(productEvidence),
    ...(
      await executeTool<Evidence[]>(registry, "rag_knowledge_search", { query })
    ).slice(0, 3),
  ];

  await executeTool(registry, "record_event", {
    sessionId,
    eventType: "chat_start",
    metadata: {
      query,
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
