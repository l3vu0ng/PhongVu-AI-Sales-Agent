import { commerceAdapter } from "@/infrastructues/supabase/adapter";
import { confirmCartAction } from "@/server/agent/cartConfirm";
import { SessionStateService } from "@/server/agent/state/SessionState";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    sessionId?: string;
    actionId?: string;
  };

  if (!body.sessionId) {
    return Response.json({ error: "sessionId is required" }, { status: 400 });
  }

  if (!body.actionId) {
    return Response.json({ error: "actionId is required" }, { status: 400 });
  }

  try {
    const conversation = await commerceAdapter.getOrCreateConversation(
      body.sessionId,
    );
    const sessionState = SessionStateService.hydrate(
      body.sessionId,
      commerceAdapter,
      conversation.messages,
      conversation.agentContext,
    );

    const result = await confirmCartAction({
      commerce: commerceAdapter,
      sessionId: body.sessionId,
      sessionState,
      actionId: body.actionId,
    });

    return Response.json(result);
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "cart confirmation failed",
      },
      { status: 400 },
    );
  }
}
