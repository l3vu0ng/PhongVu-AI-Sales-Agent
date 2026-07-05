import { RtcTokenBuilder, RtcRole } from "agora-token";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      channelName?: string;
      uid?: number;
      role?: "publisher" | "subscriber";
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

    if (!appId || !appCertificate) {
      return Response.json(
        { error: "Agora credentials are not configured on server" },
        { status: 500 },
      );
    }

    const uid = body.uid ?? 0;
    const role =
      body.role === "subscriber" ? RtcRole.SUBSCRIBER : RtcRole.PUBLISHER;

    const expirationInSeconds = 3600;
    const currentTimestamp = Math.floor(Date.now() / 1000);
    const privilegeExpiredTs = currentTimestamp + expirationInSeconds;

    const token = RtcTokenBuilder.buildTokenWithUid(
      appId,
      appCertificate,
      channelName,
      uid,
      role,
      privilegeExpiredTs,
      privilegeExpiredTs,
    );

    return Response.json({
      token,
      channelName,
      uid,
      expiresAt: privilegeExpiredTs,
    });
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return Response.json(
      { error: "Failed to generate token", details: errorMessage },
      { status: 500 },
    );
  }
}
