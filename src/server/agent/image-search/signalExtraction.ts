import type { ExtractedProductSignals } from "./types";

const KNOWN_BRANDS = [
  "apple",
  "asus",
  "acer",
  "amd",
  "anker",
  "corsair",
  "dell",
  "gigabyte",
  "hp",
  "huawei",
  "kingston",
  "lenovo",
  "lg",
  "logitech",
  "msi",
  "razer",
  "samsung",
  "xiaomi",
];

const CATEGORY_KEYWORDS: Array<{ category: string; keywords: string[] }> = [
  { category: "Laptop", keywords: ["laptop", "notebook", "macbook"] },
  { category: "Phone", keywords: ["phone", "iphone", "smartphone"] },
  { category: "Monitor", keywords: ["monitor", "display", "man hinh"] },
  { category: "Keyboard", keywords: ["keyboard", "ban phim"] },
  { category: "Mouse", keywords: ["mouse", "chuot"] },
  { category: "Headset", keywords: ["headset", "tai nghe", "earbuds"] },
  { category: "SSD", keywords: ["ssd", "nvme"] },
  { category: "RAM", keywords: ["ram", "ddr4", "ddr5"] },
];

const STOP_TOKENS = new Set([
  "anh",
  "cho",
  "co",
  "cua",
  "find",
  "from",
  "help",
  "hinh",
  "image",
  "img",
  "jpeg",
  "jpg",
  "look",
  "mau",
  "nay",
  "please",
  "product",
  "san",
  "search",
  "the",
  "tim",
  "toi",
  "this",
  "tu",
  "upload",
  "vam",
  "webp",
  "png",
]);

function normalizeText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[_-]+/g, " ")
    .replace(/[^\p{L}\p{N}\s/]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function toTokens(value: string): string[] {
  return normalizeText(value)
    .toLowerCase()
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(
      (token) =>
        token.length >= 2 && !STOP_TOKENS.has(token) && !/^\d+$/.test(token),
    );
}

function extractBrand(tokens: string[]): string | undefined {
  return tokens.find((token) => KNOWN_BRANDS.includes(token));
}

function extractCategory(tokens: string[]): string | undefined {
  const matched = CATEGORY_KEYWORDS.find(({ keywords }) =>
    keywords.some((keyword) => tokens.includes(keyword)),
  );
  return matched?.category;
}

function extractModelCode(rawText: string): string | undefined {
  const normalized = normalizeText(rawText);
  const tokenMatches =
    normalized.match(/[A-Za-z]{0,4}\d[A-Za-z0-9-]{2,}/g) ?? [];
  const bestMatch = tokenMatches.sort(
    (left, right) => right.length - left.length,
  )[0];
  return bestMatch?.trim();
}

export function extractProductSignals(params: {
  query?: string;
  originalFileName?: string;
}): ExtractedProductSignals {
  const combinedText = [params.query, params.originalFileName]
    .filter(Boolean)
    .join(" ");
  const tokens = Array.from(new Set(toTokens(combinedText)));
  const brand = extractBrand(tokens);
  const category = extractCategory(tokens);
  const modelCode = extractModelCode(
    [params.query, params.originalFileName].filter(Boolean).join(" "),
  );

  return {
    brand,
    category,
    modelCode,
    tokens,
  };
}
