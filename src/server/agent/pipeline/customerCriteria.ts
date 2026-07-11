import type { SessionPreferences } from "@/core/types";

const CATEGORY_PATTERNS: Array<{ category: string; patterns: RegExp[] }> = [
  {
    category: "Laptop",
    patterns: [
      /\blaptops?\b/i,
      /\bnotebooks?\b/i,
      /\bmacbooks?\b/i,
      /m[áa]y\s*t[íi]nh\s*x[áa]ch\s*tay/i,
    ],
  },
  {
    category: "Monitor",
    patterns: [
      /\bmonitors?\b/i,
      /\bscreens?\b/i,
      /\bdisplays?\b/i,
      /m[àa]n\s*h[ìi]nh/i,
    ],
  },
  {
    category: "Desktop",
    patterns: [
      /\bdesktops?\b/i,
      /\bpc\b/i,
      /\bcomputers?\b/i,
      /m[áa]y\s*t[íi]nh\s*b[àa]n/i,
    ],
  },
  {
    category: "Headphones",
    patterns: [
      /\bheadphones?\b/i,
      /\bheadset\b/i,
      /\bearbuds?\b/i,
      /tai\s*nghe/i,
    ],
  },
];

const BRAND_PATTERNS: Array<{ brand: string; patterns: RegExp[] }> = [
  { brand: "Apple", patterns: [/\bapple\b/i, /\bmacbook\b/i] },
  { brand: "ASUS", patterns: [/\basus\b/i, /\btuf\b/i, /\brog\b/i] },
  { brand: "Dell", patterns: [/\bdell\b/i] },
  { brand: "HP", patterns: [/\bhp\b/i, /\bomen\b/i, /\bpavilion\b/i] },
  {
    brand: "Lenovo",
    patterns: [/\blenovo\b/i, /\bthinkpad\b/i, /\blegion\b/i],
  },
  { brand: "Acer", patterns: [/\bacer\b/i, /\bpredator\b/i] },
  { brand: "MSI", patterns: [/\bmsi\b/i] },
];

const USE_CASE_PATTERNS: Array<{ label: string; patterns: RegExp[] }> = [
  {
    label: "coding",
    patterns: [
      /\bcoding\b/i,
      /\bprogramming\b/i,
      /\bdeveloper\b/i,
      /l[ậa]p\s*tr[ìi]nh/i,
    ],
  },
  {
    label: "study",
    patterns: [
      /\bstudy\b/i,
      /\bschool\b/i,
      /\bstudent\b/i,
      /\blearning\b/i,
      /h[ọo]c\s*t[ậa]p/i,
      /\bh[ọo]c\b/i,
      /sinh\s*vi[eê]n/i,
    ],
  },
  {
    label: "office",
    patterns: [
      /\boffice\b/i,
      /\bwork\b/i,
      /\bexcel\b/i,
      /l[àa]m\s*vi[ệe]c/i,
      /v[ăa]n\s*ph[òo]ng/i,
    ],
  },
  {
    label: "gaming",
    patterns: [/\bgaming\b/i, /\bgame\b/i, /\besports?\b/i, /ch[ơo]i\s*game/i],
  },
  {
    label: "design",
    patterns: [
      /\bdesign\b/i,
      /\bphotoshop\b/i,
      /\bvideo editing\b/i,
      /thi[ếe]t\s*k[ếe]/i,
      /[đd][ồo]\s*h[oọ][aạ]/i,
    ],
  },
  {
    label: "ai",
    patterns: [/\bai\b/i, /\bmachine learning\b/i, /\bdocker\b/i],
  },
];

const BROAD_INTENT_PATTERN =
  /\b(i want|want|need|looking for|look for|buy|purchase|get)\b|mu[ốo]n\s*mua|c[ầa]n|t[ìi]m/i;

export type ExtractedCustomerCriteria = {
  category?: string;
  preferredBrands?: string[];
  useCase?: string;
  budgetMax?: number;
  needsBudgetAndUseCase: boolean;
};

export function extractBudgetMax(message: string): number | undefined {
  const millionMatch = message.match(
    /(\d+(?:[.,]\d+)?)\s*(m|million|mil|trieu|triệu)/i,
  );
  if (millionMatch?.[1]) {
    return Math.round(Number(millionMatch[1].replace(",", ".")) * 1_000_000);
  }

  const underMatch = message.match(
    /(?:under|below|around|max|budget)\s*(\d{7,})/i,
  );
  if (underMatch?.[1]) {
    return Number(underMatch[1]);
  }

  const rawAmount = message.match(/\b(\d{7,})\b/);
  return rawAmount?.[1] ? Number(rawAmount[1]) : undefined;
}

export function extractCustomerCriteria(
  message: string,
): ExtractedCustomerCriteria {
  const category = CATEGORY_PATTERNS.find(({ patterns }) =>
    patterns.some((pattern) => pattern.test(message)),
  )?.category;

  const preferredBrands = BRAND_PATTERNS.filter(({ patterns }) =>
    patterns.some((pattern) => pattern.test(message)),
  ).map(({ brand }) => brand);

  const useCases = USE_CASE_PATTERNS.filter(({ patterns }) =>
    patterns.some((pattern) => pattern.test(message)),
  ).map(({ label }) => label);

  const budgetMax = extractBudgetMax(message);
  const needsBudgetAndUseCase = Boolean(
    category && BROAD_INTENT_PATTERN.test(message),
  );

  return {
    category,
    preferredBrands: preferredBrands.length ? preferredBrands : undefined,
    useCase: useCases.length ? useCases.join(", ") : undefined,
    budgetMax,
    needsBudgetAndUseCase,
  };
}

export function mergeSessionPreferences(
  current: SessionPreferences | undefined,
  next: ExtractedCustomerCriteria,
): SessionPreferences {
  const categoryChanged = Boolean(
    current?.category &&
    next.category &&
    current.category.toLowerCase() !== next.category.toLowerCase(),
  );
  const base = categoryChanged ? undefined : current;

  return {
    ...base,
    category: next.category ?? base?.category,
    budgetMax: next.budgetMax ?? base?.budgetMax,
    useCase: next.useCase ?? base?.useCase,
    preferredBrands:
      next.preferredBrands && next.preferredBrands.length > 0
        ? next.preferredBrands
        : base?.preferredBrands,
  };
}

export function buildRecommendationQuery(params: {
  rawQuery: string;
  preferences: SessionPreferences | undefined;
}): string {
  const parts = [
    params.preferences?.category,
    params.preferences?.preferredBrands?.join(" "),
    params.preferences?.useCase,
    params.rawQuery,
  ]
    .map((part) => part?.trim())
    .filter(Boolean);

  return Array.from(new Set(parts)).join(" ").trim();
}

export function needsBudgetAndUseCase(
  preferences: SessionPreferences | undefined,
  intentNeedsBudgetAndUseCase = false,
): boolean {
  if (!preferences?.category) {
    return false;
  }

  // Monitor category needs size/use-case in addition to budget
  if (preferences.category.toLowerCase() === "monitor") {
    if (preferences.budgetMax && preferences.useCase) {
      return false;
    }
    return true;
  }

  // Category + budget is sufficient to search — useCase is nice-to-have
  if (preferences.budgetMax) {
    return false;
  }

  // If not flagged by intent AND useCase exists, proceed without budget
  if (!intentNeedsBudgetAndUseCase && preferences.useCase) {
    return false;
  }

  return true;
}
