import type { Product } from "@/core/types";

export type RecommendationContext = {
  priceMax?: number;
  priceMin?: number;
  category?: string;
  preferredBrands?: string[];
  useCase?: string;
};

export type RankedProduct = {
  product: Product;
  reasonCodes: string[];
  score: number;
};

export function getProductSalePrice(product: Product): number {
  return product.priceSale ?? product.priceOriginal;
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

      const searchableText =
        `${product.name} ${product.brand} ${product.category} ${product.description ?? ""} ${JSON.stringify(product.specs)}`.toLowerCase();

      if (
        context.useCase &&
        searchableText.includes(context.useCase.toLowerCase())
      ) {
        reasonCodes.push("use_case_fit");
        score += 6;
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
