import type { Product } from "@/core/types";

export type RecommendationContext = {
  priceMax?: number;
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
      let score = product.confidence;

      if (context.priceMax === undefined || salePrice <= context.priceMax) {
        reasonCodes.push("budget_fit");
        score += 2;
      }

      if (product.stockStatus === "in_stock") {
        reasonCodes.push("in_stock");
        score += 2;
      } else if (product.stockStatus === "low_stock") {
        reasonCodes.push("low_stock");
        score += 0.5;
      }

      if (product.priceSale && product.priceSale < product.priceOriginal) {
        reasonCodes.push("promotion_match");
        score += 1;
      }

      if (
        context.category &&
        product.category.toLowerCase() === context.category.toLowerCase()
      ) {
        reasonCodes.push("category_match");
        score += 1;
      }

      if (
        context.preferredBrands?.some(
          (brand) => brand.toLowerCase() === product.brand.toLowerCase(),
        )
      ) {
        reasonCodes.push("brand_preference");
        score += 1;
      }

      const searchableText =
        `${product.name} ${product.category} ${product.description ?? ""} ${JSON.stringify(product.specs)}`.toLowerCase();
      if (
        context.useCase &&
        searchableText.includes(context.useCase.toLowerCase())
      ) {
        reasonCodes.push("use_case_fit");
        score += 1;
      }

      if (!reasonCodes.length) {
        reasonCodes.push("catalog_match");
      }

      return { product, reasonCodes, score };
    })
    .sort((a, b) => b.score - a.score);
}
