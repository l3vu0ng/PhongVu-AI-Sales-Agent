import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/chat/route";

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => ({
    get: vi.fn(() => ({ value: "guest-session-123" })),
  })),
}));

const { chatMock } = vi.hoisted(() => ({
  chatMock: vi.fn(),
}));

vi.mock("@/server/agent/runtime", () => ({
  agentRuntime: {
    chat: chatMock,
  },
}));

describe("POST /api/chat", () => {
  beforeEach(() => {
    chatMock.mockReset();
    chatMock.mockResolvedValue({
      sessionId: "session-1",
      message: "ok",
      payloads: [],
      evidence: [],
    });
    delete process.env.AGENT_DEBUG_TRACES;
  });

  it("rejects empty requests before reaching the agent runtime", async () => {
    const response = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        body: JSON.stringify({ sessionId: "session-1", message: "" }),
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: "message or attachmentId is required",
    });
    expect(chatMock).not.toHaveBeenCalled();
  });

  it("accepts image-only chat requests", async () => {
    const response = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        body: JSON.stringify({
          conversationId: "session-1",
          attachmentId: "attachment-1",
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(chatMock).toHaveBeenCalledWith(
      {
        conversationId: "session-1",
        attachmentId: "attachment-1",
        message: undefined,
      },
      { debug: false, sessionId: "guest-session-123" },
    );
  });

  it("accepts text and image together", async () => {
    const response = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        body: JSON.stringify({
          conversationId: "session-1",
          message: "ASUS M1502NAQ-BQ021W",
          attachmentId: "attachment-1",
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(chatMock).toHaveBeenCalledWith(
      {
        conversationId: "session-1",
        message: "ASUS M1502NAQ-BQ021W",
        attachmentId: "attachment-1",
      },
      { debug: false, sessionId: "guest-session-123" },
    );
  });

  it("does not include debug trace unless explicitly enabled", async () => {
    chatMock.mockResolvedValue({
      sessionId: "session-1",
      message: "ok",
      payloads: [],
      evidence: [],
      debug: { trace: { stages: [], toolCalls: [] } },
    });

    const response = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        body: JSON.stringify({
          conversationId: "session-1",
          message: "hello",
        }),
      }),
    );

    await expect(response.json()).resolves.not.toHaveProperty("debug");
  });

  it("includes debug trace when enabled and requested", async () => {
    process.env.AGENT_DEBUG_TRACES = "1";
    chatMock.mockResolvedValue({
      sessionId: "session-1",
      message: "ok",
      payloads: [],
      evidence: [],
      debug: { trace: { stages: [], toolCalls: [] } },
    });

    const response = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "x-agent-debug": "1" },
        body: JSON.stringify({
          conversationId: "session-1",
          message: "hello",
        }),
      }),
    );

    await expect(response.json()).resolves.toHaveProperty("debug");
  });
});
