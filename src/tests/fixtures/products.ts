import type { Product, Promotion } from "@/core/types";

export const testProduct: Product = {
  id: "11111111-1111-4111-8111-111111111111",
  sku: "PV-LAP-001",
  name: "Laptop AI Pro 14",
  brand: "PhongVu",
  category: "Laptop",
  priceOriginal: 25000000,
  priceSale: 22990000,
  installmentAvailable: true,
  specs: { cpu: "Core Ultra 7", ram: "32GB", storage: "1TB SSD" },
  description: "Laptop cho AI, lap trinh va do hoa nhe.",
  imageUrls: ["https://example.com/laptop.jpg"],
  rating: 4.8,
  reviewCount: 128,
  warrantyMonths: 24,
  warrantyDetails: "Bao hanh chinh hang 24 thang.",
  stockStatus: "in_stock",
  sourceUrl: "https://phongvu.vn/p/pv-lap-001",
  dataVersion: "supabase-v1",
  lastSeenAt: new Date("2026-07-04T00:00:00.000Z"),
  confidence: 0.98,
  createdAt: new Date("2026-07-04T00:00:00.000Z"),
  updatedAt: new Date("2026-07-04T00:00:00.000Z"),
};

export const testMonitor: Product = {
  ...testProduct,
  id: "22222222-2222-4222-8222-222222222222",
  sku: "PV-MON-001",
  name: "Monitor Studio 27",
  category: "Monitor",
  priceOriginal: 7500000,
  priceSale: 6990000,
};

export const testPromotion: Promotion = {
  id: "33333333-3333-4333-8333-333333333333",
  title: "Giam 10% khi mua kem phu kien",
  description: "Ap dung cho san pham laptop trong thang nay.",
  discountType: "percentage",
  discountValue: 10,
  productIds: [testProduct.id],
  category: "Laptop",
  startDate: new Date("2026-07-01T00:00:00.000Z"),
  endDate: new Date("2026-07-31T00:00:00.000Z"),
  isActive: true,
};
