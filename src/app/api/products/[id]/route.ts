import { commerceAdapter } from "@/lib/supabase/adapter";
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
    const product = await commerceAdapter.getProductById(id);
    if (!product) {
      return Response.json({ error: "product not found" }, { status: 404 });
    }

    const promotions = await commerceAdapter.getActivePromotions({
      productId: product.id,
      category: product.category,
    });
    const warrantyPolicy = product.warrantyPolicyCode
      ? await commerceAdapter.getWarrantyPolicyByCode(
          product.warrantyPolicyCode,
        )
      : null;

    return Response.json({ product, promotions, warrantyPolicy });
  } catch (error) {
    console.error("Product detail API failed:", error);
    if (isSupabaseConfigurationError(error)) {
      return supabaseConfigurationResponse();
    }
    return Response.json({ error: "failed to load product" }, { status: 500 });
  }
}
