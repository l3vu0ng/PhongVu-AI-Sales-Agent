import type { Product } from "@/core/types";
import type { ProductSearchCriteria } from "@/server/agent/search/productSearchCriteria";
import { normalizeSearchText } from "@/server/agent/search/searchTextNormalizer";

export type RecommendationContext = {
  priceMax?: number;
  priceMin?: number;
  category?: string;
  preferredBrands?: string[];
  rejectedBrands?: string[];
  useCase?: string;
  criteria?: ProductSearchCriteria;
};

export type RankedProduct = {
  product: Product;
  reasonCodes: string[];
  score: number;
};

export function getProductSalePrice(product: Product): number {
  return product.priceSale ?? product.priceOriginal;
}

function searchableProductText(product: Product): string {
  return normalizeSearchText(
    `${product.name} ${product.brand} ${product.category} ${product.description ?? ""} ${JSON.stringify(product.specs)}`,
  );
}

function parseGbValue(value: unknown): number | undefined {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return undefined;
  const normalized = normalizeSearchText(value);
  const tb = normalized.match(/\b(\d+(?:[.,]\d+)?)\s*tb\b/);
  if (tb?.[1]) return Math.round(Number(tb[1].replace(",", ".")) * 1000);
  const gb = normalized.match(/\b(\d{1,4})\s*gb\b/);
  return gb?.[1] ? Number(gb[1]) : undefined;
}

function maxParsedGbFromText(text: string): number | undefined {
  const matches = Array.from(text.matchAll(/\b(\d+(?:[.,]\d+)?)\s*(tb|gb)\b/g));
  const values = matches.map((match) => {
    const amount = Number((match[1] ?? "0").replace(",", "."));
    return match[2] === "tb" ? Math.round(amount * 1000) : amount;
  });
  return values.length ? Math.max(...values) : undefined;
}

function getSpecText(product: Product, keys: string[]): string {
  return keys
    .map((key) => product.specs[key])
    .filter(
      (value): value is string | number =>
        typeof value === "string" || typeof value === "number",
    )
    .join(" ");
}

function getRamGb(
  product: Product,
  searchableText: string,
): number | undefined {
  const fromSpecs =
    parseGbValue(product.specs.ram) ??
    parseGbValue(product.specs.memory) ??
    parseGbValue(getSpecText(product, ["RAM", "Memory"]));
  if (fromSpecs !== undefined) return fromSpecs;

  const fromText = searchableText.match(/\bram\s*(\d{1,3})\s*gb\b/);
  return fromText?.[1] ? Number(fromText[1]) : undefined;
}

function getStorageGb(
  product: Product,
  searchableText: string,
): number | undefined {
  return (
    parseGbValue(product.specs.storage) ??
    parseGbValue(product.specs.ssd) ??
    parseGbValue(getSpecText(product, ["Storage", "SSD"])) ??
    maxParsedGbFromText(searchableText)
  );
}

function getGpuText(product: Product, searchableText: string): string {
  return normalizeSearchText(
    `${getSpecText(product, ["gpu", "GPU", "graphics", "Graphics", "vga"])} ${searchableText}`,
  );
}

function hasDedicatedGpu(product: Product, searchableText: string): boolean {
  const gpuText = getGpuText(product, searchableText);
  return /\b(rtx|gtx|radeon|rx|arc|quadro|nvidia)\b/.test(gpuText);
}

function getGpuVramGb(
  product: Product,
  searchableText: string,
): number | undefined {
  const gpuText = getGpuText(product, searchableText);
  const explicit = gpuText.match(
    /\b(?:vram|gpu|card|rtx\s*\d{4}|gtx\s*\d{4}|rx\s*\d{4})\s*(?:\w+\s*)?(\d{1,2})\s*gb\b/,
  );
  if (explicit?.[1]) return Number(explicit[1]);
  if (/\brtx\s*(40|30)\d{2}\b/.test(gpuText)) {
    const gb = gpuText.match(/\b(\d{1,2})\s*gb\b/);
    return gb?.[1] ? Number(gb[1]) : undefined;
  }
  return undefined;
}

function productUseCaseMatches(
  searchableText: string,
  useCase: string,
): boolean {
  const normalizedUseCase = normalizeSearchText(useCase).replace(/_/g, " ");
  if (searchableText.includes(normalizedUseCase)) return true;
  if (useCase === "ai_local") {
    return /\b(local ai|train model|cuda|local llm|ollama|pytorch)\b/.test(
      searchableText,
    );
  }
  if (useCase === "web_development") {
    return /\b(code web|web development|frontend|backend|nextjs|reactjs|nodejs)\b/.test(
      searchableText,
    );
  }
  if (useCase === "programming") {
    return /\b(coding|programming|developer|lap trinh)\b/.test(searchableText);
  }
  return false;
}

export function rankProducts(
  products: Product[],
  context: RecommendationContext = {},
): RankedProduct[] {
  return products
    .map((product) => {
      const salePrice = getProductSalePrice(product);
      const reasonCodes: string[] = [];
      let score = 0;
      const criteria = context.criteria;

      const searchableText = searchableProductText(product);

      if (
        context.useCase &&
        searchableText.includes(context.useCase.toLowerCase())
      ) {
        reasonCodes.push("use_case_fit");
        score += 6;
      }

      for (const useCase of criteria?.useCases ?? []) {
        if (productUseCaseMatches(searchableText, useCase)) {
          if (!reasonCodes.includes("use_case_fit")) {
            reasonCodes.push("use_case_fit");
          }
          score += criteria?.intentStrength === "occasional" ? 2 : 5;
        }
      }

      if (
        context.category &&
        product.category.toLowerCase() === context.category.toLowerCase()
      ) {
        reasonCodes.push("category_match");
        score += 4;
      }

      if (
        context.preferredBrands?.some(
          (brand) => brand.toLowerCase() === product.brand.toLowerCase(),
        )
      ) {
        reasonCodes.push("brand_preference");
        score += 3;
      }

      const rejectedBrands = [
        ...(context.rejectedBrands ?? []),
        ...(criteria?.rejectedBrands ?? []),
      ];
      if (
        rejectedBrands.some(
          (brand) => brand.toLowerCase() === product.brand.toLowerCase(),
        )
      ) {
        reasonCodes.push("brand_rejected_penalty");
        score -= 100;
      }

      const preferredBrands = criteria?.preferredBrands ?? [];
      if (
        preferredBrands.some(
          (brand) => brand.toLowerCase() === product.brand.toLowerCase(),
        ) &&
        !reasonCodes.includes("brand_preference")
      ) {
        reasonCodes.push("brand_preference");
        score += 3;
      }

      if (context.priceMax === undefined || salePrice <= context.priceMax) {
        reasonCodes.push("budget_fit");
        score += 1.5;
      } else {
        reasonCodes.push("over_budget");
      }

      if (product.stockStatus === "in_stock") {
        reasonCodes.push("in_stock");
        score += 2.5;
      } else if (product.stockStatus === "low_stock") {
        reasonCodes.push("low_stock");
        score += 1;
      }

      if (product.priceSale && product.priceSale < product.priceOriginal) {
        reasonCodes.push("promotion_match");
        score += 0.5;
      }

      if (criteria) {
        const ramGb = getRamGb(product, searchableText);
        if (criteria.ramMinGb !== undefined) {
          if (ramGb !== undefined && ramGb >= criteria.ramMinGb) {
            reasonCodes.push("ram_fit");
            score += 3;
          } else if (ramGb !== undefined) {
            reasonCodes.push("explicit_requirement_miss");
            score -= 1.5;
          }
        }

        const storageGb = getStorageGb(product, searchableText);
        if (criteria.storageMinGb !== undefined) {
          if (storageGb !== undefined && storageGb >= criteria.storageMinGb) {
            reasonCodes.push("storage_fit");
            score += 2;
          } else if (storageGb !== undefined) {
            reasonCodes.push("explicit_requirement_miss");
            score -= 1;
          }
        }

        if (criteria.dedicatedGpuRequired || criteria.dedicatedGpuPreferred) {
          if (hasDedicatedGpu(product, searchableText)) {
            reasonCodes.push("gpu_fit");
            score += criteria.dedicatedGpuRequired ? 4 : 2.5;
          } else if (criteria.dedicatedGpuRequired) {
            reasonCodes.push("explicit_requirement_miss");
            score -= 3;
          }
        }

        const gpuVramGb = getGpuVramGb(product, searchableText);
        if (criteria.gpuVramMinGb !== undefined) {
          if (gpuVramGb !== undefined && gpuVramGb >= criteria.gpuVramMinGb) {
            reasonCodes.push("vram_fit");
            score += 2;
          } else if (gpuVramGb !== undefined) {
            reasonCodes.push("explicit_requirement_miss");
            score -= 1;
          }
        }

        if (
          criteria.portabilityPreferred &&
          /\b(light|thin|portable|nhe|mong)\b/.test(searchableText)
        ) {
          reasonCodes.push("portable_fit");
          score += 1.5;
        }

        if (
          criteria.batteryPreferred &&
          /\b(battery|pin|long battery)\b/.test(searchableText)
        ) {
          reasonCodes.push("battery_fit");
          score += 1;
        }
      }

      score += product.confidence * 1.5;
      score += Math.min((product.rating ?? 0) / 5, 1);
      score += Math.min((product.reviewCount ?? 0) / 200, 1);
      score += Math.min((product.warrantyMonths ?? 0) / 24, 1);

      if (!reasonCodes.length) {
        reasonCodes.push("catalog_match");
      }

      return { product, reasonCodes, score };
    })
    .sort((a, b) => b.score - a.score);
}
