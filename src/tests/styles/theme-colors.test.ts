import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

function selectorBlock(selector: string) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`${escaped}\\s*{(?<body>[^}]*)}`, "m"));
  return match?.groups?.body ?? "";
}

describe("theme color rules", () => {
  it("uses blue for primary action buttons instead of red", () => {
    const primaryButton = selectorBlock(".button-primary");
    const primaryButtonHover = selectorBlock(".button-primary:hover");
    const headerSearchButton = selectorBlock(".header-search button");
    const cartLinkBadge = selectorBlock(".cart-link span");

    expect(primaryButton).toContain("var(--pv-blue)");
    expect(primaryButton).not.toContain("var(--red)");
    expect(primaryButtonHover).toContain("var(--pv-blue-dark)");
    expect(headerSearchButton).toContain("var(--pv-blue)");
    expect(headerSearchButton).not.toContain("var(--red)");
    expect(cartLinkBadge).toContain("var(--pv-blue)");
    expect(cartLinkBadge).not.toContain("var(--red)");
  });
});
