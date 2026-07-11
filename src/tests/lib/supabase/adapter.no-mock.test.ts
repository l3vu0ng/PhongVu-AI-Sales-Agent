import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Supabase production adapter", () => {
  it("does not hardcode product, promotion, cart, event, or conversation data", () => {
    const source = readFileSync(
      resolve(process.cwd(), "src/infrastructues/supabase/adapter.ts"),
      "utf8",
    );

    expect(source).not.toMatch(
      /mockProducts|mockCartItems|mockEvents|mockConversations/,
    );
    expect(source).not.toContain("PHONGVU-LAP-001");
    expect(source).not.toContain("Giáº£m giÃ¡ mÃ¹a hÃ¨");
  });
});
