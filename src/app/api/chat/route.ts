import { agentRuntime } from "@/server/agent/runtime";
import { parseChatRequestBody } from "@/server/agent/chatInput";

export async function POST(request: Request) {
  const parsed = parseChatRequestBody(await request.json().catch(() => ({})));
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const response = await agentRuntime.chat(parsed.value);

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
