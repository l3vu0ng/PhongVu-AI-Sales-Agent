import type { Evidence } from "@/core/types";
import type { CommerceAdapter } from "@/lib/supabase/adapter";
import type { AgentTool } from "../toolRegistry";
import { extractProductSignals } from "../image-search/signalExtraction";
import { recallCatalogMatches } from "../image-search/catalogRecall";
import type { FindProductFromImageResult } from "../image-search/types";

type CommerceForImageSearch = Pick<
  CommerceAdapter,
  | "getConversationAttachment"
  | "markConversationAttachmentStatus"
  | "searchProducts"
>;

function buildAttachmentEvidence(
  attachmentId: string,
  content: string,
): Evidence {
  return {
    source: "conversation_attachment",
    sourceUrl: attachmentId,
    content,
  };
}

export function createFindProductsFromImageTool(params: {
  commerce: CommerceForImageSearch;
}): AgentTool {
  return {
    name: "find_products_from_image",
    description:
      "Find the closest product matches from a conversation image attachment.",
    execute: async (input) => {
      const args = input as {
        attachmentId: string;
        query?: string;
        priceMax?: number;
      };

      const attachment = await params.commerce.getConversationAttachment(
        args.attachmentId,
      );
      if (!attachment) {
        return {
          outcome: "handoff",
          reason: "attachment_not_found",
          summary: "The uploaded image could not be found anymore.",
          evidence: [],
          trace: {
            provider: "catalog_recall",
            attachmentId: args.attachmentId,
            confidence: "low",
            matchedProductIds: [],
          },
        } satisfies FindProductFromImageResult;
      }

      await params.commerce.markConversationAttachmentStatus({
        attachmentId: attachment.id,
        status: "analyzing",
      });

      const signals = extractProductSignals({
        query: args.query,
        originalFileName: attachment.originalFileName,
      });

      const hasStrongSignals =
        Boolean(signals.modelCode || signals.brand || signals.category) ||
        signals.tokens.some((token) => token.length >= 3);

      if (!hasStrongSignals) {
        await params.commerce.markConversationAttachmentStatus({
          attachmentId: attachment.id,
          status: "no_match",
          analysis: { signals, stage: "signal_extraction" },
        });

        return {
          outcome: "clarification",
          question:
            "I need one more hint to identify this image. Share brand, model, or product type.",
          options: ["Laptop", "Phone", "Monitor"],
          evidence: [
            buildAttachmentEvidence(
              attachment.id,
              "Image uploaded but no usable brand/model tokens were extracted.",
            ),
          ],
          trace: {
            provider: "catalog_recall",
            attachmentId: attachment.id,
            confidence: "low",
            matchedProductIds: [],
          },
        } satisfies FindProductFromImageResult;
      }

      const rankedProducts = await recallCatalogMatches({
        searchProducts: params.commerce.searchProducts,
        query: args.query,
        priceMax: args.priceMax,
        signals,
      });

      if (!rankedProducts.length || rankedProducts[0].score < 8) {
        await params.commerce.markConversationAttachmentStatus({
          attachmentId: attachment.id,
          status: "no_match",
          analysis: { signals, stage: "catalog_recall" },
        });

        return {
          outcome: "handoff",
          reason: "no_visual_match",
          summary:
            "I could not confidently match this image to a product in the catalog.",
          evidence: [
            buildAttachmentEvidence(
              attachment.id,
              "Image analyzed but no catalog match passed the confidence threshold.",
            ),
          ],
          trace: {
            provider: "catalog_recall",
            attachmentId: attachment.id,
            confidence: "low",
            matchedProductIds: [],
          },
        } satisfies FindProductFromImageResult;
      }

      const topProducts = rankedProducts.slice(0, 3);
      const confidence = topProducts[0].confidence;
      const evidence: Evidence[] = [
        buildAttachmentEvidence(
          attachment.id,
          `Signals: ${JSON.stringify({
            brand: signals.brand,
            category: signals.category,
            modelCode: signals.modelCode,
            tokens: signals.tokens,
          })}`,
        ),
        ...topProducts.map((item) => ({
          source: "products",
          sourceUrl: item.product.sourceUrl,
          dataVersion: item.product.dataVersion,
          lastUpdated: item.product.lastSeenAt,
          confidence: item.product.confidence,
          content: `${item.product.name} | score=${item.score} | reasons=${item.reasonCodes.join(",")}`,
        })),
      ];

      await params.commerce.markConversationAttachmentStatus({
        attachmentId: attachment.id,
        status: "matched",
        analysis: {
          signals,
          topScore: topProducts[0].score,
          matchedProductIds: topProducts.map((item) => item.product.id),
        },
      });

      return {
        outcome: "matched",
        confidence,
        rankedProducts: topProducts,
        evidence,
        trace: {
          provider: "catalog_recall",
          attachmentId: attachment.id,
          confidence,
          matchedProductIds: topProducts.map((item) => item.product.id),
        },
      } satisfies FindProductFromImageResult;
    },
  };
}
