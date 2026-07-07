import { agentRuntime } from "@/server/agent/runtime";
import { parseChatRequestBody } from "@/server/agent/chatInput";

export async function POST(request: Request) {
  const parsed = parseChatRequestBody(await request.json().catch(() => ({})));
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const response = await agentRuntime.chat(parsed.value);
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify(response)}\n\n`),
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
