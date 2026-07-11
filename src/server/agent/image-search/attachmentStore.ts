import { commerceAdapter } from "@/infrastructues/supabase/adapter";
import type { MessageAttachment } from "@/core/types";
import type { UploadedImageAttachment } from "./types";

export const CHAT_IMAGE_UPLOAD_MAX_BYTES = 8 * 1024 * 1024;
export const ATTACHMENT_BUCKET = "conversation-attachments";
export const PREVIEW_URL_TTL_SECONDS = 300;
export const VENDOR_URL_TTL_SECONDS = 120;
export const ATTACHMENT_TTL_HOURS = 24;
export const ACCEPTED_IMAGE_CONTENT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

type AttachmentCommerce = Pick<
  typeof commerceAdapter,
  | "getOrCreateConversation"
  | "createConversationAttachment"
  | "getConversationAttachment"
  | "markConversationAttachmentStatus"
  | "uploadConversationAttachment"
  | "createAttachmentSignedUrl"
  | "deleteExpiredConversationAttachments"
>;

export function buildAttachmentPath(params: {
  sessionId: string;
  conversationId: string;
  attachmentId: string;
  contentType: string;
}): string {
  const extension = params.contentType.split("/")[1] || "bin";
  return `${params.sessionId}/${params.conversationId}/${params.attachmentId}.${extension}`;
}

export function toMessageAttachment(
  attachment: UploadedImageAttachment,
  previewUrl?: string,
): MessageAttachment {
  return {
    id: attachment.id,
    type: "image",
    contentType: attachment.contentType,
    previewUrl,
    width: attachment.width,
    height: attachment.height,
    status: attachment.status === "deleted" ? "failed" : attachment.status,
  };
}

export function createAttachmentStore(
  commerce: AttachmentCommerce = commerceAdapter,
) {
  return {
    async uploadImage(params: {
      sessionId: string;
      fileName?: string;
      contentType: string;
      bytes: Uint8Array;
      byteSize: number;
      width?: number;
      height?: number;
    }) {
      const conversation = await commerce.getOrCreateConversation(
        params.sessionId,
      );
      const attachmentId = crypto.randomUUID();
      const storagePath = buildAttachmentPath({
        sessionId: params.sessionId,
        conversationId: conversation.id,
        attachmentId,
        contentType: params.contentType,
      });

      await commerce.uploadConversationAttachment({
        bucket: ATTACHMENT_BUCKET,
        path: storagePath,
        file: params.bytes,
        contentType: params.contentType,
      });

      const attachment = await commerce.createConversationAttachment({
        conversationId: conversation.id,
        sessionId: params.sessionId,
        storageBucket: ATTACHMENT_BUCKET,
        storagePath,
        originalFileName: params.fileName,
        contentType: params.contentType,
        byteSize: params.byteSize,
        width: params.width,
        height: params.height,
        expiresAt: new Date(Date.now() + ATTACHMENT_TTL_HOURS * 60 * 60 * 1000),
      });

      const signedPreviewUrl = await commerce.createAttachmentSignedUrl({
        bucket: attachment.storageBucket,
        path: attachment.storagePath,
        expiresInSeconds: PREVIEW_URL_TTL_SECONDS,
      });

      return {
        attachment,
        conversation,
        signedPreviewUrl,
      };
    },

    async getAttachmentPreview(attachmentId: string) {
      const attachment = await commerce.getConversationAttachment(attachmentId);
      if (!attachment) {
        return null;
      }

      const signedPreviewUrl = await commerce.createAttachmentSignedUrl({
        bucket: attachment.storageBucket,
        path: attachment.storagePath,
        expiresInSeconds: PREVIEW_URL_TTL_SECONDS,
      });

      return {
        attachment,
        signedPreviewUrl,
      };
    },

    async createVendorUrl(attachment: UploadedImageAttachment) {
      return commerce.createAttachmentSignedUrl({
        bucket: attachment.storageBucket,
        path: attachment.storagePath,
        expiresInSeconds: VENDOR_URL_TTL_SECONDS,
      });
    },

    async markStatus(
      attachmentId: string,
      status: UploadedImageAttachment["status"],
      analysis?: Record<string, unknown>,
    ) {
      return commerce.markConversationAttachmentStatus({
        attachmentId,
        status,
        analysis,
      });
    },

    async cleanupExpired(now?: Date) {
      return commerce.deleteExpiredConversationAttachments(now);
    },
  };
}

export const attachmentStore = createAttachmentStore();
