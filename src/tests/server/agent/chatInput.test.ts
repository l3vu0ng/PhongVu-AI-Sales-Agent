import { describe, it, expect } from "vitest";
import { parseChatRequestBody } from "@/server/agent/chatInput";

describe("parseChatRequestBody", () => {
  it("fails if message and attachmentId are both missing", () => {
    const result = parseChatRequestBody({});
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("message or attachmentId is required");
    }
  });

  it("parses valid message and returns conversationId if provided", () => {
    const result = parseChatRequestBody({
      conversationId: "conv-123",
      message: "Hello",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.conversationId).toBe("conv-123");
      expect(result.value.message).toBe("Hello");
    }
  });

  it("returns a newly generated conversationId if not provided", () => {
    const result = parseChatRequestBody({
      message: "Hello",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.conversationId).toBeDefined();
      // Should be a valid UUID v4
      expect(result.value.conversationId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
    }
  });

  it("trims whitespace from inputs", () => {
    const result = parseChatRequestBody({
      conversationId: " conv-123 ",
      message: " Hello ",
      attachmentId: " att-123 ",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.conversationId).toBe("conv-123");
      expect(result.value.message).toBe("Hello");
      expect(result.value.attachmentId).toBe("att-123");
    }
  });

  it("parses current product page context when provided", () => {
    const result = parseChatRequestBody({
      conversationId: "conv-123",
      message: "add this one to cart",
      currentProductId: "11111111-1111-4111-8111-111111111111",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.currentProductId).toBe(
        "11111111-1111-4111-8111-111111111111",
      );
    }
  });
});
