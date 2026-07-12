import type { Evidence, Product, Promotion } from "@/core/types";

type RagCommerce = {
  searchProducts: (params?: {
    query?: string;
    category?: string;
    priceMax?: number;
  }) => Promise<Product[]>;
  getActivePromotions: (params?: {
    productId?: string;
    category?: string;
  }) => Promise<Promotion[]>;
};

function productToEvidence(product: Product): Evidence {
  const specs = Object.entries(product.specs)
    .map(([key, value]) => `${key}: ${String(value)}`)
    .join(", ");

  return {
    source: "products",
    sourceUrl: product.sourceUrl,
    dataVersion: product.dataVersion,
    lastUpdated: product.lastSeenAt,
    confidence: product.confidence,
    content: [
      product.name,
      product.brand,
      product.category,
      product.description,
      specs,
      product.warrantyDetails,
      product.warrantyMonths
        ? `Warranty: ${product.warrantyMonths} months`
        : undefined,
    ]
      .filter(Boolean)
      .join(" | "),
  };
}

function promotionToEvidence(promotion: Promotion): Evidence {
  return {
    source: "promotions",
    dataVersion: "supabase-promotions",
    lastUpdated: promotion.startDate,
    content: [promotion.title, promotion.description, promotion.category]
      .filter(Boolean)
      .join(" | "),
  };
}

export function createRagRetriever({ commerce }: { commerce: RagCommerce }) {
  return {
    async search(query: string): Promise<Evidence[]> {
      const products = await commerce.searchProducts({ query });
      const productEvidence = products.slice(0, 5).map(productToEvidence);

      const categories = Array.from(
        new Set(products.map((product) => product.category)),
      ).slice(0, 3);
      const promotionGroups = await Promise.all(
        categories.map((category) =>
          commerce.getActivePromotions({ category }),
        ),
      );
      const promotionEvidence = promotionGroups
        .flat()
        .slice(0, 5)
        .map(promotionToEvidence);

      return [...productEvidence, ...promotionEvidence];
    },
  };
}
