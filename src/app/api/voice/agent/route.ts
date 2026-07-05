import { RtcTokenBuilder, RtcRole } from "agora-token";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      channelName?: string;
      userName?: string;
      systemPrompt?: string;
    };

    const channelName = body.channelName?.trim();
    if (!channelName) {
      return Response.json(
        { error: "channelName is required" },
        { status: 400 },
      );
    }

    const appId = process.env.NEXT_PUBLIC_AGORA_APP_ID;
    const appCertificate = process.env.AGORA_APP_CERTIFICATE;
    const customerId = process.env.AGORA_CUSTOMER_ID;
    const customerSecret = process.env.AGORA_CUSTOMER_SECRET;

    if (!appId || !appCertificate) {
      return Response.json(
        {
          error: "Agora credentials (App ID / Certificate) are not configured",
        },
        { status: 500 },
      );
    }

    // Generate RTC token for the AI Agent
    const agentUid = Math.floor(Math.random() * (999999 - 10000 + 1)) + 10000;
    const role = RtcRole.PUBLISHER;
    const expirationInSeconds = 3600;
    const currentTimestamp = Math.floor(Date.now() / 1000);
    const privilegeExpiredTs = currentTimestamp + expirationInSeconds;

    const agentToken = RtcTokenBuilder.buildTokenWithUid(
      appId,
      appCertificate,
      channelName,
      agentUid,
      role,
      privilegeExpiredTs,
      privilegeExpiredTs,
    );

    // Build the Agora Conversational AI Agent config
    const agentName = `phongvu_agent_${channelName}`;
    const agoraRequestBody = {
      name: agentName,
      properties: {
        channel: channelName,
        token: agentToken,
        agent_rtc_uid: agentUid.toString(),
        remote_rtc_uids: ["*"],
        idle_timeout: 120,
        advanced_features: {
          enable_aivad: true,
        },
        asr: {
          language: "vi-VN",
          vendor: "microsoft", // Default speech-to-text vendor
        },
        tts: {
          vendor: "microsoft",
          params: {
            voice_name: "vi-VN-HoaiMyNeural", // Vietnamese voice neural
          },
        },
        llm: {
          url: "https://api.openai.com/v1/chat/completions",
          api_key: process.env.OPENAI_API_KEY || "",
          system_messages: [
            {
              role: "system",
              content:
                body.systemPrompt ||
                "Bạn là trợ lý ảo tư vấn bán hàng của Phong Vũ. Bạn trả lời ngắn gọn, tự nhiên, thân thiện bằng tiếng Việt và hỗ trợ khách hàng mua sắm.",
            },
          ],
          params: {
            model: "gpt-4o-mini",
          },
        },
        vad: {
          mode: "interrupt",
        },
      },
    };

    // If customer credentials are not set, return configuration payload for testing
    if (!customerId || !customerSecret) {
      return Response.json({
        message:
          "Agora Customer ID or Secret not configured. Showing request payload.",
        canJoinRealAgora: false,
        requestPayload: agoraRequestBody,
        endpoint: `https://api.agora.io/api/conversational-ai-agent/v2/projects/${appId}/join`,
      });
    }

    // Call Agora Conversational AI API to join the agent to the channel
    const authHeader =
      "Basic " +
      Buffer.from(`${customerId}:${customerSecret}`).toString("base64");
    const agoraResponse = await fetch(
      `https://api.agora.io/api/conversational-ai-agent/v2/projects/${appId}/join`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: authHeader,
        },
        body: JSON.stringify(agoraRequestBody),
      },
    );

    if (!agoraResponse.ok) {
      const errorResponse = await agoraResponse.text();
      return Response.json(
        {
          error: "Agora Agent API returned an error",
          status: agoraResponse.status,
          details: errorResponse,
        },
        { status: 500 },
      );
    }

    const responseData = await agoraResponse.json();
    return Response.json({
      message: "Agent successfully invited to the channel",
      canJoinRealAgora: true,
      data: responseData,
    });
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return Response.json(
      { error: "Failed to invite agent", details: errorMessage },
      { status: 500 },
    );
  }
}
