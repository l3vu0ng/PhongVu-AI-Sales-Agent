import { commerceAdapter } from "@/infrastructues/supabase/adapter";
import { getDemoProductById } from "@/infrastructues/demoCatalog";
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
    const product =
      (await commerceAdapter.getProductById(id)) ?? getDemoProductById(id);
    if (!product) {
      return Response.json({ error: "product not found" }, { status: 404 });
    }

    const promotions = await commerceAdapter.getActivePromotions({
      productId: product.id,
      category: product.category,
    });

    return Response.json({ product, promotions });
  } catch (error) {
    console.error("Product detail API failed:", error);
    if (isSupabaseConfigurationError(error)) {
      return supabaseConfigurationResponse();
    }
    return Response.json({ error: "failed to load product" }, { status: 500 });
  }
}
