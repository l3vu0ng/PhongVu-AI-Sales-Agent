export function normalizeProductDescription(
  text: string | undefined | null,
): string {
  if (!text) return "";
  return text.trim();
}

export function mapSpecKey(key: string): string {
  const dict: Record<string, string> = {
    cpu: "CPU",
    ram: "RAM",
    vga: "VGA",
    gpu: "GPU",
    screen: "Display",
    storage: "Storage",
    os: "Operating System",
    battery: "Battery",
    weight: "Weight",
    panel: "Panel",
    resolution: "Resolution",
    refresh_rate: "Refresh Rate",
    size: "Size",
    connectivity: "Connectivity",
    audio: "Audio",
    color: "Color",
  };
  return dict[key.toLowerCase()] || key;
}

export function mapCategoryLabel(category: string): string {
  const dict: Record<string, string> = {
    Laptop: "Laptops",
    "Màn hình máy tính": "Monitors",
    "PC - Máy tính bàn": "Desktop PCs",
    "Sản phẩm Apple": "Apple Products",
    "Phụ kiện": "Accessories",
    "Thiết bị âm thanh": "Audio Gear",
    "Gaming Gear": "Gaming Gear",
    "Thiết bị văn phòng": "Office Equipment",
  };

  return dict[category] ?? category;
}

export function filterSpecKeys(key: string): boolean {
  const ignoreList = ["id", "_id", "createdat", "updatedat", "productid"];
  return !ignoreList.includes(key.toLowerCase());
}

const CATEGORY_HIGHLIGHT_KEYS: Array<{ match: RegExp; keys: string[] }> = [
  {
    match: /(laptop|notebook|macbook)/i,
    keys: ["cpu", "ram", "storage", "gpu", "screen", "battery", "weight"],
  },
  {
    match: /(monitor|man hinh|display)/i,
    keys: ["size", "resolution", "panel", "refresh_rate", "connectivity"],
  },
  {
    match: /(headset|headphone|tai nghe|audio)/i,
    keys: ["audio", "connectivity", "battery", "weight", "color"],
  },
  {
    match: /(pc|desktop|may tinh ban|computer)/i,
    keys: ["cpu", "gpu", "ram", "storage", "os"],
  },
];

export function getHighlightedSpecs(params: {
  category: string;
  specs: Record<string, unknown>;
  limit?: number;
}): Array<[string, string]> {
  const normalizedEntries = Object.entries(params.specs)
    .filter(
      ([key, value]) =>
        filterSpecKeys(key) && value !== undefined && value !== null,
    )
    .map(([key, value]) => [key, String(value)] as [string, string]);

  const preferredKeys = CATEGORY_HIGHLIGHT_KEYS.find(({ match }) =>
    match.test(params.category),
  )?.keys ?? ["cpu", "ram", "storage", "screen", "battery"];

  const ordered = preferredKeys
    .map((preferredKey) =>
      normalizedEntries.find(
        ([entryKey]) => entryKey.toLowerCase() === preferredKey.toLowerCase(),
      ),
    )
    .filter((entry): entry is [string, string] => Boolean(entry));

  const fallback = normalizedEntries.filter(
    ([entryKey]) =>
      !ordered.some(
        ([orderedKey]) => orderedKey.toLowerCase() === entryKey.toLowerCase(),
      ),
  );

  return [...ordered, ...fallback].slice(0, params.limit ?? 6);
}
