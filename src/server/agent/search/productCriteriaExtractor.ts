import { normalizeSearchText } from "./searchTextNormalizer";
import type {
  ProductSearchCriteria,
  ProductUseCase,
} from "./productSearchCriteria";

type IntentRule = {
  id: string;
  pattern: RegExp;
  apply: Partial<ProductSearchCriteria>;
};

const CATEGORY_RULES: IntentRule[] = [
  {
    id: "category.laptop",
    pattern: /\b(laptops?|notebooks?|macbook|mac book|may tinh xach tay)\b/,
    apply: { category: "Laptop" },
  },
  {
    id: "category.monitor",
    pattern: /\b(monitor|screen|display|man hinh)\b/,
    apply: { category: "Monitor" },
  },
  {
    id: "category.desktop",
    pattern: /\b(desktop|pc|may ban|may tinh ban)\b/,
    apply: { category: "Desktop" },
  },
  {
    id: "category.headphones",
    pattern: /\b(headphone|headphones|headset|earbud|earbuds|tai nghe)\b/,
    apply: { category: "Headphones" },
  },
];

const USE_CASE_RULES: IntentRule[] = [
  {
    id: "use_case.office",
    pattern: /\b(van phong|office|word|excel|email|hop online|zoom)\b/,
    apply: {
      useCases: ["office"],
      ramMinGb: 16,
      batteryPreferred: true,
      quietPreferred: true,
    },
  },
  {
    id: "use_case.study",
    pattern:
      /\b(study|hoc tap|di hoc|hoc sinh|sinh vien|student|learning|hoc)\b/,
    apply: {
      useCases: ["study"],
      ramMinGb: 16,
      portabilityPreferred: true,
      batteryPreferred: true,
    },
  },
  {
    id: "use_case.programming",
    pattern:
      /\b(lap trinh|coding|programming|developer|vscode|android studio)\b/,
    apply: { useCases: ["programming"], ramMinGb: 16, ramPreferredGb: 32 },
  },
  {
    id: "use_case.web_development",
    pattern:
      /\b(code web|web dev|web developer|fullstack|frontend|backend|nextjs|reactjs|nodejs|typescript|javascript)\b/,
    apply: { useCases: ["web_development"], ramMinGb: 16, ramPreferredGb: 32 },
  },
  {
    id: "use_case.ai_cloud_development",
    pattern: /\b(ai agent|openai api|llm api|rag|chatbot|langchain)\b/,
    apply: {
      useCases: ["ai_cloud_development"],
      ramMinGb: 16,
      ramPreferredGb: 32,
    },
  },
  {
    id: "use_case.ai_local",
    pattern:
      /\b(train model|training model|huan luyen mo hinh|chay model local|local llm|llm local|fine tune|finetune|cuda|pytorch cuda|tensorflow gpu|ollama|lm studio|comfyui)\b/,
    apply: {
      useCases: ["ai_local"],
      ramMinGb: 32,
      ramPreferredGb: 64,
      storageMinGb: 1000,
      dedicatedGpuPreferred: true,
      gpuVramMinGb: 8,
    },
  },
  {
    id: "use_case.gaming",
    pattern: /\b(gaming|choi game|laptop game|may choi game)\b/,
    apply: {
      useCases: ["gaming"],
      dedicatedGpuPreferred: true,
      refreshRateMin: 144,
    },
  },
  {
    id: "use_case.esports",
    pattern:
      /\b(esport|esports|valorant|league of legends|lien minh|lol|cs2|dota 2|pubg)\b/,
    apply: {
      useCases: ["esports"],
      dedicatedGpuPreferred: true,
      refreshRateMin: 144,
    },
  },
  {
    id: "use_case.graphic_design",
    pattern:
      /\b(thiet ke do hoa|graphic design|designer|photoshop|illustrator|figma)\b/,
    apply: {
      useCases: ["graphic_design"],
      ramMinGb: 16,
      ramPreferredGb: 32,
      colorAccuratePreferred: true,
    },
  },
  {
    id: "use_case.video_editing",
    pattern: /\b(edit video|chinh sua video|premiere|after effects|davinci)\b/,
    apply: {
      useCases: ["video_editing"],
      ramMinGb: 32,
      storageMinGb: 1000,
      dedicatedGpuPreferred: true,
    },
  },
  {
    id: "use_case.data_science",
    pattern:
      /\b(data science|tensorflow|pytorch|jupyter|scikit learn|machine learning|deep learning)\b/,
    apply: { useCases: ["data_science"], ramMinGb: 32, storageMinGb: 1000 },
  },
  {
    id: "use_case.virtualization",
    pattern: /\b(may ao|vmware|virtualbox|docker|wsl2|wsl|hyper v)\b/,
    apply: { useCases: ["virtualization"], ramMinGb: 32, storageMinGb: 1000 },
  },
  {
    id: "use_case.portable",
    pattern: /\b(nhe|mong nhe|sieu nhe|de mang|de di chuyen|di chuyen)\b/,
    apply: {
      useCases: ["portable"],
      portabilityPreferred: true,
      batteryPreferred: true,
    },
  },
  {
    id: "use_case.basic",
    pattern: /\b(co ban|luot web|xem phim|youtube|dung gia dinh)\b/,
    apply: { useCases: ["basic"], ramMinGb: 8 },
  },
];

const BRAND_RULES: Array<{ brand: string; pattern: RegExp }> = [
  { brand: "Apple", pattern: /\b(apple|macbook|mac book)\b/ },
  { brand: "ASUS", pattern: /\b(asus|rog|tuf|zenbook|vivobook|proart)\b/ },
  {
    brand: "Dell",
    pattern: /\b(dell|xps|inspiron|latitude|precision|alienware)\b/,
  },
  { brand: "HP", pattern: /\b(hp|pavilion|envy|spectre|omen|victus)\b/ },
  { brand: "Lenovo", pattern: /\b(lenovo|thinkpad|ideapad|legion|loq|yoga)\b/ },
  { brand: "Acer", pattern: /\b(acer|aspire|nitro|predator|swift)\b/ },
  { brand: "MSI", pattern: /\b(msi|katana|cyborg|prestige|creator)\b/ },
];

const OCCASIONAL_PATTERN =
  /\b(thinh thoang|lau lau|thi thoang|it khi|game nhe|choi nhe|khong choi nhieu)\b/;
const PRIMARY_PATTERN =
  /\b(chu yeu|muc dich chinh|uu tien nhat|quan trong nhat|dung chinh de)\b/;

function maxNumber(current: number | undefined, incoming: number | undefined) {
  if (incoming === undefined) return current;
  if (current === undefined) return incoming;
  return Math.max(current, incoming);
}

function mergeUnique<T>(current: T[], incoming: T[] | undefined): T[] {
  return Array.from(new Set([...current, ...(incoming ?? [])]));
}

function mergeCriteria(
  target: ProductSearchCriteria,
  incoming: Partial<ProductSearchCriteria>,
): ProductSearchCriteria {
  return {
    ...target,
    ...incoming,
    useCases: mergeUnique(target.useCases, incoming.useCases),
    preferredBrands: mergeUnique(
      target.preferredBrands,
      incoming.preferredBrands,
    ),
    rejectedBrands: mergeUnique(target.rejectedBrands, incoming.rejectedBrands),
    excludedFeatures: mergeUnique(
      target.excludedFeatures,
      incoming.excludedFeatures,
    ),
    softKeywords: mergeUnique(target.softKeywords, incoming.softKeywords),
    matchedRuleIds: target.matchedRuleIds,
    ramMinGb: maxNumber(target.ramMinGb, incoming.ramMinGb),
    ramPreferredGb: maxNumber(target.ramPreferredGb, incoming.ramPreferredGb),
    storageMinGb: maxNumber(target.storageMinGb, incoming.storageMinGb),
    gpuVramMinGb: maxNumber(target.gpuVramMinGb, incoming.gpuVramMinGb),
    refreshRateMin: maxNumber(target.refreshRateMin, incoming.refreshRateMin),
    dedicatedGpuRequired:
      target.dedicatedGpuRequired || incoming.dedicatedGpuRequired || undefined,
    dedicatedGpuPreferred:
      target.dedicatedGpuPreferred ||
      incoming.dedicatedGpuPreferred ||
      undefined,
    portabilityPreferred:
      target.portabilityPreferred || incoming.portabilityPreferred || undefined,
    batteryPreferred:
      target.batteryPreferred || incoming.batteryPreferred || undefined,
    quietPreferred:
      target.quietPreferred || incoming.quietPreferred || undefined,
    colorAccuratePreferred:
      target.colorAccuratePreferred ||
      incoming.colorAccuratePreferred ||
      undefined,
    numericKeypadPreferred:
      target.numericKeypadPreferred ||
      incoming.numericKeypadPreferred ||
      undefined,
  };
}

function extractBudget(
  text: string,
): Pick<ProductSearchCriteria, "priceMin" | "priceMax"> {
  const range = text.match(
    /\b(?:khoang|tam)?\s*(\d+(?:[.,]\d+)?)\s*[-/]\s*(\d+(?:[.,]\d+)?)\s*(trieu|m|million|mil|tr)\b/,
  );
  if (range?.[1] && range[2]) {
    return {
      priceMin: Math.round(Number(range[1].replace(",", ".")) * 1_000_000),
      priceMax: Math.round(Number(range[2].replace(",", ".")) * 1_000_000),
    };
  }

  const million = text.match(
    /\b(?:duoi|toi da|max|budget|ngan sach|under|below|tam|khoang)?\s*(\d+(?:[.,]\d+)?)\s*(trieu|m|million|mil|tr)\b/,
  );
  if (million?.[1]) {
    return {
      priceMax: Math.round(Number(million[1].replace(",", ".")) * 1_000_000),
    };
  }

  const raw = text.match(
    /\b(?:duoi|toi da|max|budget|under|below)?\s*(\d{7,})\b/,
  );
  return raw?.[1] ? { priceMax: Number(raw[1]) } : {};
}

function extractBrands(text: string): {
  preferredBrands: string[];
  rejectedBrands: string[];
} {
  const rejected = new Set<string>();
  const preferred = new Set<string>();

  for (const rule of BRAND_RULES) {
    const excludedPattern = new RegExp(
      `\\b(?:khong lay|khong muon|khong chon|loai|tru|tranh)\\s+(?:hang\\s+)?${rule.pattern.source}`,
    );
    if (excludedPattern.test(text)) {
      rejected.add(rule.brand);
      continue;
    }

    if (rule.pattern.test(text) && !rejected.has(rule.brand)) {
      preferred.add(rule.brand);
    }
  }

  return {
    preferredBrands: Array.from(preferred),
    rejectedBrands: Array.from(rejected),
  };
}

function extractExplicitSpecs(text: string): Partial<ProductSearchCriteria> {
  const specs: Partial<ProductSearchCriteria> = {};
  const ram = text.match(/\b(?:ram\s*)?(\d{1,3})\s*gb\s*(?:ram)?\b/);
  if (ram?.[1]) specs.ramMinGb = Number(ram[1]);

  const storage = text.match(
    /\b(\d+(?:[.,]\d+)?)\s*(tb|gb)\s*(?:ssd|nvme|storage|bo nho)?\b/,
  );
  if (storage?.[1] && storage[2]) {
    const amount = Number(storage[1].replace(",", "."));
    specs.storageMinGb =
      storage[2] === "tb" ? Math.round(amount * 1000) : amount;
  }

  const vram = text.match(/\b(?:vram|gpu|card)\s*(\d{1,2})\s*gb\b/);
  if (vram?.[1]) specs.gpuVramMinGb = Number(vram[1]);

  if (/\b(card roi|gpu roi|rtx|radeon rx)\b/.test(text)) {
    specs.dedicatedGpuPreferred = true;
  }

  const refresh = text.match(/\b(120|144|165|180|240|300|360)\s*hz\b/);
  if (refresh?.[1]) specs.refreshRateMin = Number(refresh[1]);

  if (/\boled\b/.test(text)) specs.oledPreferred = true;
  if (/\b(4k|uhd)\b/.test(text)) specs.resolutionMin = "4k";
  else if (/\b(2k|qhd|1440p)\b/.test(text)) specs.resolutionMin = "qhd";
  else if (/\b(fhd|full hd|1080p)\b/.test(text)) specs.resolutionMin = "fhd";

  const weight = text.match(
    /\b(?:duoi|khong qua|toi da|max|nhe hon)\s*(\d(?:[.,]\d{1,2})?)\s*kg\b/,
  );
  if (weight?.[1]) specs.weightMaxKg = Number(weight[1].replace(",", "."));

  return specs;
}

function applyMatchedRules(
  criteria: ProductSearchCriteria,
  rules: IntentRule[],
) {
  return rules.reduce((next, rule) => {
    if (!rule.pattern.test(criteria.normalizedQuery)) return next;
    const merged = mergeCriteria(next, rule.apply);
    merged.matchedRuleIds = [...next.matchedRuleIds, rule.id];
    return merged;
  }, criteria);
}

export function extractProductSearchCriteria(
  rawQuery: string,
): ProductSearchCriteria {
  const normalizedQuery = normalizeSearchText(rawQuery);
  let criteria: ProductSearchCriteria = {
    rawQuery,
    normalizedQuery,
    useCases: [],
    preferredBrands: [],
    rejectedBrands: [],
    excludedFeatures: [],
    softKeywords: normalizedQuery
      ? normalizedQuery.split(" ").slice(0, 12)
      : [],
    matchedRuleIds: [],
  };

  criteria = applyMatchedRules(criteria, CATEGORY_RULES);
  criteria = applyMatchedRules(criteria, USE_CASE_RULES);
  criteria = mergeCriteria(criteria, extractBudget(normalizedQuery));
  criteria = mergeCriteria(criteria, extractBrands(normalizedQuery));
  criteria = mergeCriteria(criteria, extractExplicitSpecs(normalizedQuery));

  if (OCCASIONAL_PATTERN.test(normalizedQuery)) {
    criteria.intentStrength = "occasional";
  } else if (PRIMARY_PATTERN.test(normalizedQuery)) {
    criteria.intentStrength = "primary";
  } else if (criteria.useCases.length) {
    criteria.intentStrength = "normal";
  }

  if (criteria.rejectedBrands.length) {
    criteria.preferredBrands = criteria.preferredBrands.filter(
      (brand) => !criteria.rejectedBrands.includes(brand),
    );
  }

  return criteria;
}

export type { ProductSearchCriteria, ProductUseCase };
