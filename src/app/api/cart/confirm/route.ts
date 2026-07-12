import { commerceAdapter } from "@/infrastructues/supabase/adapter";
import { confirmCartAction } from "@/server/agent/cartConfirm";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    sessionId?: string;
    confirmed?: boolean;
    action?: {
      type?: string;
      productId?: string;
      quantity?: number;
    };
  };

  if (!body.sessionId) {
    return Response.json({ error: "sessionId is required" }, { status: 400 });
  }

  if (
    (body.action?.type !== "add_to_cart" &&
      body.action?.type !== "remove_from_cart") ||
    !body.action.productId
  ) {
    return Response.json(
      { error: "add_to_cart action with productId is required" },
      { status: 400 },
    );
  }

  try {
    const result = await confirmCartAction({
      commerce: commerceAdapter,
      sessionId: body.sessionId,
      confirmed: body.confirmed === true,
      action: {
        type: body.action.type,
        productId: body.action.productId,
        quantity: body.action.quantity ?? 1,
      },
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
