import {
  ACCEPTED_IMAGE_CONTENT_TYPES,
  CHAT_IMAGE_UPLOAD_MAX_BYTES,
  attachmentStore,
} from "@/server/agent/image-search/attachmentStore";
import { isSupabaseConfigured } from "@/infrastructues/supabase";
import { supabaseConfigurationResponseEnglish } from "@/app/api/_utils";

function parseMaxUploadBytes(): number {
  const rawValue = process.env.CHAT_IMAGE_UPLOAD_MAX_BYTES;
  if (!rawValue) return CHAT_IMAGE_UPLOAD_MAX_BYTES;
  const parsed = Number(rawValue);
  return Number.isFinite(parsed) && parsed > 0
    ? parsed
    : CHAT_IMAGE_UPLOAD_MAX_BYTES;
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured) {
    return supabaseConfigurationResponseEnglish();
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return Response.json(
      { error: "multipart form data is required" },
      { status: 400 },
    );
  }

  const sessionId = String(formData.get("sessionId") ?? "").trim();
  if (!sessionId) {
    return Response.json({ error: "sessionId is required" }, { status: 400 });
  }

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    return Response.json({ error: "image file is required" }, { status: 400 });
  }

  if (!ACCEPTED_IMAGE_CONTENT_TYPES.has(fileEntry.type)) {
    return Response.json(
      {
        error:
          "unsupported file type. Allowed types: image/jpeg, image/png, image/webp",
      },
      { status: 400 },
    );
  }

  const maxUploadBytes = parseMaxUploadBytes();
  if (fileEntry.size > maxUploadBytes) {
    return Response.json(
      {
        error: `file too large. Maximum size is ${maxUploadBytes} bytes`,
      },
      { status: 400 },
    );
  }

  const bytes = new Uint8Array(await fileEntry.arrayBuffer());
  const { attachment, conversation, signedPreviewUrl } =
    await attachmentStore.uploadImage({
      sessionId,
      fileName: fileEntry.name,
      contentType: fileEntry.type,
      bytes,
      byteSize: fileEntry.size,
    });

  return Response.json({
    attachmentId: attachment.id,
    conversationId: conversation.id,
    contentType: attachment.contentType,
    byteSize: attachment.byteSize,
    signedPreviewUrl,
    expiresAt: attachment.expiresAt.toISOString(),
  });
}
