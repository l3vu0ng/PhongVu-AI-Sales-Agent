export type ProductUseCase =
  | "office"
  | "study"
  | "programming"
  | "web_development"
  | "ai_cloud_development"
  | "ai_local"
  | "gaming"
  | "esports"
  | "aaa_gaming"
  | "graphic_design"
  | "photo_editing"
  | "video_editing"
  | "data_analytics"
  | "data_science"
  | "virtualization"
  | "portable"
  | "basic";

export type ProductSearchCriteria = {
  rawQuery: string;
  normalizedQuery: string;
  category?: string;
  useCases: ProductUseCase[];
  intentStrength?: "primary" | "normal" | "occasional";
  priceMin?: number;
  priceMax?: number;
  preferredBrands: string[];
  rejectedBrands: string[];
  ramMinGb?: number;
  ramPreferredGb?: number;
  storageMinGb?: number;
  dedicatedGpuRequired?: boolean;
  dedicatedGpuPreferred?: boolean;
  gpuVramMinGb?: number;
  displaySizeMin?: number;
  displaySizeMax?: number;
  refreshRateMin?: number;
  resolutionMin?: "fhd" | "qhd" | "4k";
  oledPreferred?: boolean;
  colorAccuratePreferred?: boolean;
  weightMaxKg?: number;
  portabilityPreferred?: boolean;
  batteryPreferred?: boolean;
  quietPreferred?: boolean;
  numericKeypadPreferred?: boolean;
  excludedFeatures: string[];
  softKeywords: string[];
  matchedRuleIds: string[];
};

export type ProductSearchParams = {
  category?: string;
  priceMin?: number;
  priceMax?: number;
  query?: string;
  brand?: string;
  excludedBrands?: string[];
  ramMinGb?: number;
  storageMinGb?: number;
  dedicatedGpuRequired?: boolean;
  gpuVramMinGb?: number;
  weightMaxKg?: number;
  refreshRateMin?: number;
  limit?: number;
};
