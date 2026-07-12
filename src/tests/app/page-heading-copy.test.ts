import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function readSource(path: string) {
  return readFileSync(join(process.cwd(), path), "utf8");
}

describe("page heading copy", () => {
  it("removes the catalog intro copy above product filters", () => {
    const source = readSource("src/app/products/page.tsx");

    expect(source).not.toContain("Product catalog");
    expect(source).not.toContain("Browse by category");
    expect(source).not.toContain(
      "Search, filter, compare, and add products to cart from one screen.",
    );
  });

  it("removes the cart eyebrow and helper copy while keeping the page title", () => {
    const source = readSource("src/app/cart/page.tsx");

    expect(source).not.toContain('<span className="eyebrow">Cart</span>');
    expect(source).not.toContain(
      "Review quantities and totals before moving to checkout.",
    );
    expect(source).toContain("Your cart");
  });
});
