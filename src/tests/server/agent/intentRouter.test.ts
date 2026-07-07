import { describe, expect, it } from "vitest";
import { routeChatIntent } from "@/server/agent/pipeline/intentRouter";

describe("routeChatIntent", () => {
  it("routes attachment-only input to visual product discovery", () => {
    expect(
      routeChatIntent({
        sessionId: "session-1",
        attachmentId: "attachment-1",
      }),
    ).toMatchObject({
      type: "visual_product_discovery",
      attachmentId: "attachment-1",
      query: undefined,
    });
  });

  it("preserves text signals when routing visual product discovery", () => {
    expect(
      routeChatIntent({
        sessionId: "session-1",
        attachmentId: "attachment-1",
        message: "Laptop duoi 25 trieu",
      }),
    ).toMatchObject({
      type: "visual_product_discovery",
      attachmentId: "attachment-1",
      query: "Laptop duoi 25 trieu",
      priceMax: 25000000,
    });
  });
});
