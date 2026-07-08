import { describe, expect, it, vi } from "vitest";
import {
  ATTACHMENT_BUCKET,
  PREVIEW_URL_TTL_SECONDS,
  VENDOR_URL_TTL_SECONDS,
  buildAttachmentPath,
  createAttachmentStore,
} from "@/server/agent/image-search/attachmentStore";

describe("attachmentStore", () => {
  it("builds stable storage paths from attachment metadata", () => {
    expect(
      buildAttachmentPath({
        sessionId: "session-1",
        conversationId: "conversation-1",
        attachmentId: "attachment-1",
        contentType: "image/jpeg",
      }),
    ).toBe("session-1/conversation-1/attachment-1.jpeg");
  });

  it("uploads image and returns signed preview", async () => {
    const commerce = {
      getOrCreateConversation: vi
        .fn()
        .mockResolvedValue({ id: "conversation-1", sessionId: "session-1" }),
      uploadConversationAttachment: vi.fn().mockResolvedValue(undefined),
      createConversationAttachment: vi.fn().mockResolvedValue({
        id: "attachment-1",
        conversationId: "conversation-1",
        sessionId: "session-1",
        storageBucket: ATTACHMENT_BUCKET,
        storagePath: "session-1/conversation-1/attachment-1.jpeg",
        contentType: "image/jpeg",
        byteSize: 128,
        status: "uploaded",
        expiresAt: new Date("2026-07-08T00:00:00.000Z"),
      }),
      createAttachmentSignedUrl: vi
        .fn()
        .mockResolvedValue("https://preview.test"),
      getConversationAttachment: vi.fn(),
      markConversationAttachmentStatus: vi.fn(),
      deleteExpiredConversationAttachments: vi.fn(),
    };

    const store = createAttachmentStore(commerce);
    const result = await store.uploadImage({
      sessionId: "session-1",
      fileName: "camera.jpg",
      contentType: "image/jpeg",
      bytes: new Uint8Array([1, 2, 3]),
      byteSize: 128,
    });

    expect(commerce.uploadConversationAttachment).toHaveBeenCalledWith(
      expect.objectContaining({
        bucket: ATTACHMENT_BUCKET,
        contentType: "image/jpeg",
      }),
    );
    expect(commerce.createAttachmentSignedUrl).toHaveBeenCalledWith({
      bucket: ATTACHMENT_BUCKET,
      path: "session-1/conversation-1/attachment-1.jpeg",
      expiresInSeconds: PREVIEW_URL_TTL_SECONDS,
    });
    expect(result.signedPreviewUrl).toBe("https://preview.test");
  });

  it("creates vendor URLs with shorter ttl", async () => {
    const commerce = {
      getOrCreateConversation: vi.fn(),
      uploadConversationAttachment: vi.fn(),
      createConversationAttachment: vi.fn(),
      createAttachmentSignedUrl: vi
        .fn()
        .mockResolvedValue("https://vendor.test"),
      getConversationAttachment: vi.fn(),
      markConversationAttachmentStatus: vi.fn(),
      deleteExpiredConversationAttachments: vi.fn(),
    };

    const store = createAttachmentStore(commerce);
    await store.createVendorUrl({
      id: "attachment-1",
      conversationId: "conversation-1",
      sessionId: "session-1",
      storageBucket: ATTACHMENT_BUCKET,
      storagePath: "session-1/conversation-1/attachment-1.jpeg",
      contentType: "image/jpeg",
      byteSize: 128,
      status: "uploaded",
      expiresAt: new Date("2026-07-08T00:00:00.000Z"),
      createdAt: new Date("2026-07-07T00:00:00.000Z"),
      updatedAt: new Date("2026-07-07T00:00:00.000Z"),
    });

    expect(commerce.createAttachmentSignedUrl).toHaveBeenCalledWith({
      bucket: ATTACHMENT_BUCKET,
      path: "session-1/conversation-1/attachment-1.jpeg",
      expiresInSeconds: VENDOR_URL_TTL_SECONDS,
    });
  });
});
