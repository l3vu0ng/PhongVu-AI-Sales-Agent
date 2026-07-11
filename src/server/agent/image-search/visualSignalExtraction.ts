import { z } from "zod";
import { attachmentStore } from "./attachmentStore";
import { openaiVisionProvider } from "../../ai/openaiVisionProvider";
import type { UploadedImageAttachment, VisualProductSignals } from "./types";

const visualProductSignalsSchema = z.object({
  category: z.string().optional(),
  categoryConfidence: z.enum(["high", "medium", "low"]),
  brand: z.string().optional(),
  brandConfidence: z.enum(["high", "medium", "low"]).optional(),
  series: z.string().optional(),
  modelCode: z.string().optional(),
  visibleText: z.array(z.string()).default([]),
  color: z.string().optional(),
  formFactor: z.string().optional(),
  productTypeDescription: z.string().optional(),
  tokens: z.array(z.string()).default([]),
  uncertaintyReasons: z.array(z.string()).default([]),
});

export async function extractVisualSignals(params: {
  attachment: UploadedImageAttachment;
  userQuery?: string;
}): Promise<VisualProductSignals> {
  try {
    const imageUrl = await attachmentStore.createVendorUrl(params.attachment);
    const rawSignals = await openaiVisionProvider.extractProductSignals({
      imageUrl,
      userQuery: params.userQuery,
    });

    const parsed = visualProductSignalsSchema.parse(rawSignals);
    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown_error";
    return {
      categoryConfidence: "low",
      brandConfidence: "low",
      visibleText: [],
      tokens: [],
      uncertaintyReasons: [message],
    };
  }
}
