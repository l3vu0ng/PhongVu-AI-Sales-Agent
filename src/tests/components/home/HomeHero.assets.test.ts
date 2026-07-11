import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(
  join(process.cwd(), "src/components/home/HomeHero.tsx"),
  "utf8",
);

describe("HomeHero asset layout", () => {
  it("uses the provided banner assets for the homepage promo grid", () => {
    expect(source).toContain("@/assets/banner/bigbanner1.webp");
    expect(source).toContain("@/assets/minibanner/banner1.gif");
    expect(source).toContain("@/assets/minibanner/banner6.webp");
    expect(source).not.toContain("WEEKEND FLASH SALE");
    expect(source).not.toContain("Gaming laptops up to 10% off");
  });
});
