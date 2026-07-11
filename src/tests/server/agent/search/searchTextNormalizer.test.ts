import { describe, expect, it } from "vitest";
import { normalizeSearchText } from "@/server/agent/search/searchTextNormalizer";

describe("normalizeSearchText", () => {
  it("normalizes Vietnamese accents and technical terms deterministically", () => {
    expect(normalizeSearchText("Laptop học AI, chạy C++ và máy ảo")).toBe(
      "laptop hoc ai chay cpp va may ao",
    );
  });

  it("normalizes JavaScript framework spellings", () => {
    expect(normalizeSearchText("Next.js + React.js developer")).toBe(
      "nextjs reactjs developer",
    );
  });

  it("keeps exclusion and preference phrases searchable", () => {
    expect(normalizeSearchText("Không lấy MacBook, ưu tiên ASUS")).toBe(
      "khong lay macbook uu tien asus",
    );
  });
});
