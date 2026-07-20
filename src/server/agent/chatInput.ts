export type ChatInput = {
  conversationId: string;
  message?: string;
  attachmentId?: string;
  currentProductId?: string;
};

export type ParsedChatRequest =
  | {
      ok: true;
      value: ChatInput;
    }
  | {
      ok: false;
      error: string;
    };

export function parseChatRequestBody(body: unknown): ParsedChatRequest {
  const payload = (body ?? {}) as {
    conversationId?: string;
    message?: string;
    attachmentId?: string;
    currentProductId?: string;
  };

  const message = payload.message?.trim();
  const attachmentId = payload.attachmentId?.trim();
  const currentProductId = payload.currentProductId?.trim();

  if (!message && !attachmentId) {
    return {
      ok: false,
      error: "message or attachmentId is required",
    };
  }

  return {
    ok: true,
    value: {
      conversationId: payload.conversationId?.trim() || crypto.randomUUID(),
      message,
      attachmentId,
      currentProductId,
    },
  };
}
