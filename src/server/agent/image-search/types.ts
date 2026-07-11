import type { Evidence, Product } from "@/core/types";

export type UploadedImageAttachmentStatus =
  "uploaded" | "analyzing" | "matched" | "no_match" | "failed" | "deleted";

export type UploadedImageAttachment = {
  id: string;
  conversationId: string;
  sessionId: string;
  storageBucket: string;
  storagePath: string;
  originalFileName?: string;
  contentType: string;
  byteSize: number;
  width?: number;
  height?: number;
  sha256?: string;
  status: UploadedImageAttachmentStatus;
  analysis?: Record<string, unknown>;
  expiresAt: Date;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

export type ReverseImageCandidate = {
  title: string;
  url?: string;
  snippet?: string;
  source: "tinyfish" | "zenrows" | "manual" | "unknown";
  rawConfidence?: number;
};

export type ExtractedProductSignals = {
  brand?: string;
  series?: string;
  modelCode?: string;
  category?: string;
  cpu?: string;
  gpu?: string;
  ram?: string;
  storage?: string;
  tokens: string[];
};

export type VisualRankedProduct = {
  product: Product;
  confidence: "high" | "medium";
  score: number;
  reasonCodes: string[];
  mismatchReasons: string[];
};

export type VisualProductSignals = {
  category?: string;
  categoryConfidence: "high" | "medium" | "low";
  brand?: string;
  brandConfidence?: "high" | "medium" | "low";
  series?: string;
  modelCode?: string;
  visibleText: string[];
  color?: string;
  formFactor?: string;
  productTypeDescription?: string;
  tokens: string[];
  uncertaintyReasons: string[];
};

export type AttachmentVisualAnalysis = {
  stage: "vision_extraction" | "catalog_recall" | "category_fallback";
  visionProvider: "openai";
  visualSignals: VisualProductSignals;
  mergedSignals: ExtractedProductSignals;
  topScore?: number;
  matchedProductIds: string[];
  fallbackReason?: "weak_model_match" | "category_only" | "no_visual_signal";
};

export type ImageSearchTrace = {
  provider: string;
  attachmentId: string;
  confidence: "high" | "medium" | "low";
  matchedProductIds: string[];
  fallbackReason?: "weak_model_match" | "category_only" | "no_visual_signal";
};

export type FindProductFromImageResult =
  | {
      outcome: "matched";
      confidence: "high" | "medium";
      rankedProducts: VisualRankedProduct[];
      evidence: Evidence[];
      trace: ImageSearchTrace;
    }
  | {
      outcome: "category_fallback";
      category: string;
      visualSignals: VisualProductSignals;
      mergedSignals: ExtractedProductSignals;
      evidence: Evidence[];
      trace: ImageSearchTrace;
    }
  | {
      outcome: "clarification";
      question: string;
      options?: string[];
      evidence: Evidence[];
      trace: ImageSearchTrace;
    }
  | {
      outcome: "handoff";
      reason: string;
      summary: string;
      evidence: Evidence[];
      trace: ImageSearchTrace;
    };

