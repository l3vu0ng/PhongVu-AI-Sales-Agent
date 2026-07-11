import { commerceAdapter } from "@/infrastructues/supabase/adapter";
import {
  isSupabaseConfigurationError,
  supabaseConfigurationResponse,
} from "@/app/api/_utils";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  try {
    const confirmation = await commerceAdapter.getOrderConfirmation(id);
    if (!confirmation) {
      return Response.json({ error: "order not found" }, { status: 404 });
    }
    return Response.json(confirmation);
  } catch (error) {
    console.error("Order confirmation API failed:", error);
    if (isSupabaseConfigurationError(error)) {
      return supabaseConfigurationResponse();
    }
    return Response.json(
      { error: "failed to load order confirmation" },
      { status: 500 },
    );
  }
}
