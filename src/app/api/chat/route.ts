import { agentRuntime } from "@/server/agent/runtime";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    sessionId?: string;
    message?: string;
  };

  if (!body.message?.trim()) {
    return Response.json({ error: "message is required" }, { status: 400 });
  }

  const sessionId = body.sessionId?.trim() || crypto.randomUUID();
  try {
    const response = await agentRuntime.chat({
      sessionId,
      message: body.message,
    });

    return Response.json(response);
  } catch (error) {
    console.error("Chat API Error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return Response.json(
      { error: "Internal Server Error", details: errorMessage },
      { status: 500 },
    );
  }
}
