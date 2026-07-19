import type { Evidence } from "@/core/types";
import type { CommerceToolsPort } from "../application/ports/commerceTools";
import type { AgentTool } from "../toolRegistry";
import {
  extractProductSignals,
  mergeSignals,
} from "../image-search/signalExtraction";
import { recallCatalogMatches } from "../image-search/catalogRecall";
import { extractVisualSignals } from "../image-search/visualSignalExtraction";
import type { FindProductFromImageResult } from "../image-search/types";

type CommerceForImageSearch = Pick<
  CommerceToolsPort,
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

import { z } from "zod";

export function createFindProductsFromImageTool(params: {
  commerce: CommerceForImageSearch;
}): AgentTool {
  return {
    name: "find_products_from_image",
    description:
      "Find the closest product matches from a conversation image attachment.",
    inputSchema: z.object({
      attachmentId: z.string(),
      query: z.string().optional(),
      priceMax: z.number().optional(),
    }),
    riskLevel: "read",
    allowedRoles: ["customer", "agent", "admin"],
    requiresApproval: false,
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
            provider: "openai",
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

      // 1. Extract visual signals using the OpenAI vision provider
      const visualSignals = await extractVisualSignals({
        attachment,
        userQuery: args.query,
      });

      // 2. Extract text/filename signals
      const textSignals = extractProductSignals({
        query: args.query,
        originalFileName: attachment.originalFileName,
      });

      // 3. Merge visual and text/filename signals
      const { merged: signals, uncertaintyReasons } = mergeSignals({
        textSignals,
        visualSignals,
      });

      // 4. Check if we have any valid search signals
      const hasAnySignals =
        Boolean(signals.modelCode || signals.brand || signals.category) ||
        signals.tokens.some((token) => token.length >= 3);

      if (!hasAnySignals) {
        const analysis: Record<string, unknown> = {
          stage: "vision_extraction",
          visionProvider: "openai",
          visualSignals,
          mergedSignals: signals,
          matchedProductIds: [],
          fallbackReason: "no_visual_signal",
        };

        await params.commerce.markConversationAttachmentStatus({
          attachmentId: attachment.id,
          status: "no_match",
          analysis,
        });

        return {
          outcome: "clarification",
          question:
            "I need one more hint to identify this image. Share brand, model, or product type.",
          options: ["Laptop", "Phone", "Monitor"],
          evidence: [
            buildAttachmentEvidence(
              attachment.id,
              "Image uploaded but no usable brand/model/category signals were extracted.",
            ),
          ],
          trace: {
            provider: "openai",
            attachmentId: attachment.id,
            confidence: "low",
            matchedProductIds: [],
            fallbackReason: "no_visual_signal",
          },
        } satisfies FindProductFromImageResult;
      }

      // 5. Retrieve matching products and score them
      const rankedProducts = await recallCatalogMatches({
        searchProducts: params.commerce.searchProducts,
        query: args.query,
        priceMax: args.priceMax,
        signals,
      });

      // 6. Apply confidence mapping and outcome policy
      const hasMatchedProducts = rankedProducts.length > 0;
      const topProductScore = hasMatchedProducts ? rankedProducts[0].score : 0;
      const isExactMatch =
        hasMatchedProducts &&
        (topProductScore >= 14 ||
          rankedProducts[0].reasonCodes.includes("model_match"));

      if (isExactMatch) {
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
            source: "products" as const,
            sourceUrl: item.product.sourceUrl,
            dataVersion: item.product.dataVersion,
            lastUpdated: item.product.lastSeenAt,
            confidence: item.product.confidence,
            content: `${item.product.name} | score=${item.score} | reasons=${item.reasonCodes.join(",")}`,
          })),
        ];

        const analysis: Record<string, unknown> = {
          stage: "catalog_recall",
          visionProvider: "openai",
          visualSignals,
          mergedSignals: signals,
          topScore: topProductScore,
          matchedProductIds: topProducts.map((item) => item.product.id),
        };

        await params.commerce.markConversationAttachmentStatus({
          attachmentId: attachment.id,
          status: "matched",
          analysis,
        });

        return {
          outcome: "matched",
          confidence,
          rankedProducts: topProducts,
          evidence,
          trace: {
            provider: "openai",
            attachmentId: attachment.id,
            confidence,
            matchedProductIds: topProducts.map((item) => item.product.id),
          },
        } satisfies FindProductFromImageResult;
      }

      // 7. Check if we can do category fallback
      const hasCategory = Boolean(signals.category);
      const isCategoryConfidenceReliable =
        visualSignals.categoryConfidence === "high" ||
        visualSignals.categoryConfidence === "medium" ||
        (!visualSignals.category && signals.category);

      if (hasCategory && isCategoryConfidenceReliable) {
        const analysis: Record<string, unknown> = {
          stage: "category_fallback",
          visionProvider: "openai",
          visualSignals,
          mergedSignals: signals,
          topScore: topProductScore || undefined,
          matchedProductIds: [],
          fallbackReason: hasMatchedProducts
            ? "weak_model_match"
            : "category_only",
        };

        await params.commerce.markConversationAttachmentStatus({
          attachmentId: attachment.id,
          status: "no_match",
          analysis,
        });

        return {
          outcome: "category_fallback",
          category: signals.category!,
          visualSignals,
          mergedSignals: signals,
          evidence: [
            buildAttachmentEvidence(
              attachment.id,
              `Visual category fallback to ${signals.category}. Reasons: ${uncertaintyReasons.join(", ")}`,
            ),
          ],
          trace: {
            provider: "openai",
            attachmentId: attachment.id,
            confidence: "low",
            matchedProductIds: [],
            fallbackReason: hasMatchedProducts
              ? "weak_model_match"
              : "category_only",
          },
        } satisfies FindProductFromImageResult;
      }

      // 8. Otherwise, require clarification
      const analysis: Record<string, unknown> = {
        stage: "vision_extraction",
        visionProvider: "openai",
        visualSignals,
        mergedSignals: signals,
        topScore: topProductScore || undefined,
        matchedProductIds: [],
        fallbackReason: "no_visual_signal",
      };

      await params.commerce.markConversationAttachmentStatus({
        attachmentId: attachment.id,
        status: "no_match",
        analysis,
      });

      return {
        outcome: "clarification",
        question:
          "I need one more hint to identify this image. Share brand, model, or product type.",
        options: ["Laptop", "Phone", "Monitor"],
        evidence: [
          buildAttachmentEvidence(
            attachment.id,
            `Unclear category confidence: ${visualSignals.categoryConfidence}. Reasons: ${uncertaintyReasons.join(", ")}`,
          ),
        ],
        trace: {
          provider: "openai",
          attachmentId: attachment.id,
          confidence: "low",
          matchedProductIds: [],
          fallbackReason: "no_visual_signal",
        },
      } satisfies FindProductFromImageResult;
    },
  };
}
