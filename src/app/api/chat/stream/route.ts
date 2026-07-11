import { agentRuntime } from "@/server/agent/runtime";
import { parseChatRequestBody } from "@/server/agent/chatInput";
import { cookies } from "next/headers";

function isDebugEnabled(request: Request): boolean {
  const debugHeader = request.headers.get("x-agent-debug");
  const envEnabled = process.env.AGENT_DEBUG_TRACES === "1";
  const notProd = process.env.NODE_ENV !== "production";
  return debugHeader === "1" && envEnabled && notProd;
}

function stripDebug<T extends { debug?: unknown }>(value: T): Omit<T, "debug"> {
  const { debug: _debug, ...rest } = value;
  return rest;
}

export async function POST(request: Request) {
  const parsed = parseChatRequestBody(await request.json().catch(() => ({})));
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const debugEnabled = isDebugEnabled(request);

  const cookieStore = await cookies();
  let sessionId = cookieStore.get("agent_session")?.value;
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    cookieStore.set("agent_session", sessionId, {
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  const response = await agentRuntime.chat(parsed.value, {
    debug: debugEnabled,
    sessionId,
  });
  const responseBody = debugEnabled ? response : stripDebug(response);
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify(responseBody)}\n\n`),
      );
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
