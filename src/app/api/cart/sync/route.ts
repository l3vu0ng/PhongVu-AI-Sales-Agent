import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/infrastructues/supabase";
import { z } from "zod";

const syncSchema = z.object({
  sessionId: z.string().min(1),
  items: z
    .array(
      z.object({
        product_id: z.string().uuid(),
        quantity: z.number().int().min(1),
      }),
    )
    .optional()
    .default([]),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = syncSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Invalid payload" },
        { status: 400 },
      );
    }

    const { sessionId, items } = parsed.data;

    // Overwrite the cart for this session: first delete all existing, then insert new
    const { error: deleteError } = await supabase
      .from("cart_items")
      .delete()
      .eq("session_id", sessionId);

    if (deleteError) {
      return NextResponse.json(
        { success: false, error: deleteError.message },
        { status: 500 },
      );
    }

    if (items.length > 0) {
      // Filter out products that don't exist to prevent foreign key errors (e.g. from stale localStorage data)
      const { data: existingProducts } = await supabase
        .from("products")
        .select("id")
        .in(
          "id",
          items.map((i) => i.product_id),
        );

      const validProductIds = new Set(existingProducts?.map((p) => p.id) || []);
      const validItems = items.filter((item) =>
        validProductIds.has(item.product_id),
      );

      if (validItems.length > 0) {
        const { error: insertError } = await supabase.from("cart_items").insert(
          validItems.map((item) => ({
            id: crypto.randomUUID(),
            session_id: sessionId,
            product_id: item.product_id,
            quantity: item.quantity,
          })),
        );

        if (insertError) {
          return NextResponse.json(
            { success: false, error: insertError.message },
            { status: 500 },
          );
        }
      }
    }

    return NextResponse.json(
      { success: true, message: "Cart synced successfully" },
      { status: 200 },
    );
  } catch (error) {
    console.error("Cart sync error:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
