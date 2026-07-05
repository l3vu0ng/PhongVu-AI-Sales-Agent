import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { POST as postToken } from "@/app/api/voice/token/route";
import { POST as postAgent } from "@/app/api/voice/agent/route";

describe("Voice Routes", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_AGORA_APP_ID: "994e175bc9d843088ac7f19754916b75",
      AGORA_APP_CERTIFICATE: "4c878edee9e64ac29802fe327ea89b2a",
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  describe("POST /api/voice/token", () => {
    it("should reject requests missing channelName with status 400", async () => {
      const response = await postToken(
        new Request("http://localhost/api/voice/token", {
          method: "POST",
          body: JSON.stringify({}),
        }),
      );

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        error: "channelName is required",
      });
    });

    it("should generate an RTC Token successfully when channelName is provided", async () => {
      const response = await postToken(
        new Request("http://localhost/api/voice/token", {
          method: "POST",
          body: JSON.stringify({ channelName: "test-channel" }),
        }),
      );

      expect(response.status).toBe(200);
      const data = (await response.json()) as {
        token: string;
        channelName: string;
      };
      expect(data).toHaveProperty("token");
      expect(data.channelName).toBe("test-channel");
      expect(data.token).toBeTypeOf("string");
      expect(data.token.length).toBeGreaterThan(0);
    });

    it("should return 500 if Agora App ID or Certificate is missing", async () => {
      delete process.env.NEXT_PUBLIC_AGORA_APP_ID;
      delete process.env.AGORA_APP_CERTIFICATE;

      const response = await postToken(
        new Request("http://localhost/api/voice/token", {
          method: "POST",
          body: JSON.stringify({ channelName: "test-channel" }),
        }),
      );

      expect(response.status).toBe(500);
      await expect(response.json()).resolves.toMatchObject({
        error: "Agora credentials are not configured on server",
      });
    });

    it("should catch unexpected errors and return 500", async () => {
      // Cause an error by passing an invalid request object that throws on .json()
      const response = await postToken({
        json: () => {
          throw new Error("Unexpected error");
        },
      } as unknown as Request);

      expect(response.status).toBe(500);
      await expect(response.json()).resolves.toMatchObject({
        error: "Failed to generate token",
        details: "Unexpected error",
      });
    });
  });

  describe("POST /api/voice/agent", () => {
    it("should reject requests missing channelName with status 400", async () => {
      const response = await postAgent(
        new Request("http://localhost/api/voice/agent", {
          method: "POST",
          body: JSON.stringify({}),
        }),
      );

      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toMatchObject({
        error: "channelName is required",
      });
    });

    it("should show request payload if customer credentials are not configured", async () => {
      // Ensure customer credentials are not set
      delete process.env.AGORA_CUSTOMER_ID;
      delete process.env.AGORA_CUSTOMER_SECRET;
      vi.spyOn(Math, "random").mockReturnValue(0);

      const response = await postAgent(
        new Request("http://localhost/api/voice/agent", {
          method: "POST",
          body: JSON.stringify({ channelName: "test-channel" }),
        }),
      );

      expect(response.status).toBe(200);
      const data = (await response.json()) as {
        canJoinRealAgora: boolean;
        requestPayload: {
          properties: {
            channel: string;
            agent_rtc_uid: string;
          };
        };
      };
      expect(data.canJoinRealAgora).toBe(false);
      expect(data.requestPayload.properties.channel).toBe("test-channel");
      expect(data.requestPayload.properties.agent_rtc_uid).toBe("10000");
    });

    it("should attempt calling Agora API and handle response error if customer credentials are configured", async () => {
      process.env.AGORA_CUSTOMER_ID = "test-id";
      process.env.AGORA_CUSTOMER_SECRET = "test-secret";

      // Mock the fetch request to Agora REST API
      const mockFetch = vi.spyOn(global, "fetch").mockResolvedValue({
        ok: false,
        status: 401,
        text: vi.fn().mockResolvedValue("Unauthorized credentials"),
      } as unknown as Response);

      const response = await postAgent(
        new Request("http://localhost/api/voice/agent", {
          method: "POST",
          body: JSON.stringify({ channelName: "test-channel" }),
        }),
      );

      expect(response.status).toBe(500);
      await expect(response.json()).resolves.toMatchObject({
        error: "Agora Agent API returned an error",
        status: 401,
        details: "Unauthorized credentials",
      });

      expect(mockFetch).toHaveBeenCalled();
    });

    it("should return 500 if Agora App ID or Certificate is missing", async () => {
      delete process.env.NEXT_PUBLIC_AGORA_APP_ID;
      delete process.env.AGORA_APP_CERTIFICATE;

      const response = await postAgent(
        new Request("http://localhost/api/voice/agent", {
          method: "POST",
          body: JSON.stringify({ channelName: "test-channel" }),
        }),
      );

      expect(response.status).toBe(500);
      await expect(response.json()).resolves.toMatchObject({
        error: "Agora credentials (App ID / Certificate) are not configured",
      });
    });

    it("should successfully invite agent and return 200 if API call succeeds", async () => {
      process.env.AGORA_CUSTOMER_ID = "test-id";
      process.env.AGORA_CUSTOMER_SECRET = "test-secret";

      const mockFetch = vi.spyOn(global, "fetch").mockResolvedValue({
        ok: true,
        json: vi
          .fn()
          .mockResolvedValue({ success: true, agentId: "agent-123" }),
      } as unknown as Response);

      const response = await postAgent(
        new Request("http://localhost/api/voice/agent", {
          method: "POST",
          body: JSON.stringify({
            channelName: "test-channel",
            systemPrompt: "Test prompt",
          }),
        }),
      );

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        message: "Agent successfully invited to the channel",
        canJoinRealAgora: true,
        data: { success: true, agentId: "agent-123" },
      });

      expect(mockFetch).toHaveBeenCalled();
    });

    it("should catch unexpected errors and return 500", async () => {
      // Cause an error by passing an invalid request object that throws on .json()
      const response = await postAgent({
        json: () => {
          throw new Error("Unexpected error");
        },
      } as unknown as Request);

      expect(response.status).toBe(500);
      await expect(response.json()).resolves.toMatchObject({
        error: "Failed to invite agent",
        details: "Unexpected error",
      });
    });
  });
});
