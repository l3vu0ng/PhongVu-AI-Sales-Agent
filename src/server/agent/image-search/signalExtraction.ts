import type { ExtractedProductSignals, VisualProductSignals } from "./types";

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

export function mergeSignals(params: {
  textSignals: ExtractedProductSignals;
  visualSignals: VisualProductSignals;
}): {
  merged: ExtractedProductSignals;
  uncertaintyReasons: string[];
} {
  const { textSignals, visualSignals } = params;
  const uncertaintyReasons: string[] = [
    ...(visualSignals.uncertaintyReasons ?? []),
  ];

  // 1. Model code: User text outranks visibleText (OCR) and visual modelCode
  let modelCode = textSignals.modelCode;
  if (!modelCode && visualSignals.modelCode) {
    modelCode = visualSignals.modelCode;
  }
  // Check if any of visibleText contains a model code structure
  if (!modelCode && visualSignals.visibleText) {
    for (const text of visualSignals.visibleText) {
      const code = extractModelCode(text);
      if (code) {
        modelCode = code;
        break;
      }
    }
  }

  // 2. Category: User text (explicit category keyword) outranks visual inference
  let category = textSignals.category;
  if (!category && visualSignals.category) {
    // Standardize category casing to match catalog categories
    const normalizedCategory =
      CATEGORY_KEYWORDS.find(
        (ck) =>
          ck.category.toLowerCase() === visualSignals.category?.toLowerCase(),
      )?.category ?? visualSignals.category;
    category = normalizedCategory;
  }

  // Note category conflicts
  if (
    textSignals.category &&
    visualSignals.category &&
    textSignals.category.toLowerCase() !== visualSignals.category.toLowerCase()
  ) {
    uncertaintyReasons.push(
      `category_conflict: text says ${textSignals.category}, vision says ${visualSignals.category}`,
    );
  }

  // 3. Brand: User text brand outranks visual brand
  let brand = textSignals.brand;
  if (!brand && visualSignals.brand) {
    const known = KNOWN_BRANDS.find(
      (b) => b === visualSignals.brand?.toLowerCase(),
    );
    brand = known
      ? known.charAt(0).toUpperCase() + known.slice(1)
      : visualSignals.brand;
  }

  if (
    textSignals.brand &&
    visualSignals.brand &&
    textSignals.brand.toLowerCase() !== visualSignals.brand.toLowerCase()
  ) {
    uncertaintyReasons.push(
      `brand_conflict: text says ${textSignals.brand}, vision says ${visualSignals.brand}`,
    );
  }

  // 4. Series
  const series = textSignals.series || visualSignals.series;

  // 5. Tokens: combine text tokens and visual tokens/visibleText words
  const tokenSet = new Set<string>(textSignals.tokens);

  if (visualSignals.tokens) {
    for (const token of visualSignals.tokens) {
      tokenSet.add(token.toLowerCase());
    }
  }
  if (visualSignals.visibleText) {
    for (const phrase of visualSignals.visibleText) {
      const tokensFromPhrase = toTokens(phrase);
      for (const t of tokensFromPhrase) {
        tokenSet.add(t);
      }
    }
  }

  // If color, form factor are present, add them as tokens
  if (visualSignals.color) {
    const colorTokens = toTokens(visualSignals.color);
    for (const t of colorTokens) tokenSet.add(t);
  }
  if (visualSignals.formFactor) {
    const ffTokens = toTokens(visualSignals.formFactor);
    for (const t of ffTokens) tokenSet.add(t);
  }

  const mergedTokens = Array.from(tokenSet);

  return {
    merged: {
      brand,
      category,
      modelCode,
      series,
      tokens: mergedTokens,
    },
    uncertaintyReasons,
  };
}
