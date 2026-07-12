import { NextRequest } from "next/server";
import { POST } from "@/app/api/cart/sync/route";
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the Supabase client
vi.mock("@/infrastructues/supabase", () => ({
  supabase: {
    from: vi.fn(() => ({
      delete: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      in: vi.fn().mockReturnThis(),
    })),
  },
}));

describe("POST /api/cart/sync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 400 if sessionId is missing", async () => {
    const request = new NextRequest("http://localhost/api/cart/sync", {
      method: "POST",
      body: JSON.stringify({ items: [] }),
    });

    // Test fails because route does not exist yet
    try {
      const response = await POST(request);
      expect(response.status).toBe(400);
    } catch (e) {
      // Catch error due to missing POST function
      throw e;
    }
  });

  it("syncs cart items successfully", async () => {
    const mockItems = [
      {
        id: "item-1",
        product_id: "123e4567-e89b-12d3-a456-426614174000",
        quantity: 2,
      },
      {
        id: "item-2",
        product_id: "123e4567-e89b-12d3-a456-426614174001",
        quantity: 1,
      },
    ];

    const request = new NextRequest("http://localhost/api/cart/sync", {
      method: "POST",
      body: JSON.stringify({
        sessionId: "test-session-123",
        items: mockItems,
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
  });
});
