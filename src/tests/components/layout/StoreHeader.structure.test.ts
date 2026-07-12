import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(
  join(process.cwd(), "src/components/layout/StoreHeader.tsx"),
  "utf8",
);

describe("StoreHeader structure", () => {
  it("does not render non-clickable utility links or search suggestions", () => {
    expect(source).not.toContain("utilityItems");
    expect(source).not.toContain("searchSuggestions");
    expect(source).not.toContain("Hệ thống Showroom");
    expect(source).not.toContain("MacBook Air M5");
  });
});
