export const AGENT_CAPABILITIES = [
  "search_products",
  "get_product_details",
  "compare_products",
  "check_price",
  "check_stock",
  "get_promotions",
  "recommend_products",
  "add_to_cart",
  "remove_from_cart",
  "record_event",
  "handoff_to_human",
  "rag_knowledge_search",
  "scrape_competitor_prices",
  "find_products_from_image",
  "browse_and_extract",
] as const;

export type AgentCapability = (typeof AGENT_CAPABILITIES)[number];

export const READ_ONLY_PLANNER_CAPABILITIES = [
  "search_products",
  "get_product_details",
  "check_stock",
  "check_price",
  "get_promotions",
  "compare_products",
  "recommend_products",
  "rag_knowledge_search",
  "browse_and_extract",
] as const satisfies readonly AgentCapability[];

export type ReadOnlyPlannerCapability =
  (typeof READ_ONLY_PLANNER_CAPABILITIES)[number];
