import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const PROJECT_VERSION = "phongvu-market-2026-07-11";
const CHECKED_AT = "2026-07-11";
const CATEGORY_ORDER = [
  "Gaming Gear",
  "Laptop",
  "Màn hình máy tính",
  "PC - Máy tính bàn",
  "Phụ kiện",
  "Sản phẩm Apple",
  "Thiết bị âm thanh",
  "Thiết bị văn phòng",
];

const SKIP_SPEC_NAMES = new Set([
  "Bảo hành",
  "Thương hiệu",
  "Đơn vị tính",
  "Tỉ lệ quy đổi",
  "Loại hàng",
  "Cân nặng đóng gói (g)",
  "Chiều dài đóng gói (cm)",
  "Chiều rộng đóng gói (cm)",
  "Chiều cao đóng gói (cm)",
]);

const SPEC_NAME_MAP = [
  [/cpu|bộ vi xử lý|vi xử lý|chip/i, "cpu"],
  [/ram|bộ nhớ/i, "ram"],
  [/ổ cứng|ssd|hdd|lưu trữ/i, "storage"],
  [/vga|gpu|card đồ họa|đồ họa/i, "gpu"],
  [/màn hình|kích thước màn/i, "screen"],
  [/độ phân giải/i, "resolution"],
  [/tần số|refresh/i, "refresh_rate"],
  [/tấm nền|panel/i, "panel"],
  [/hệ điều hành|os/i, "os"],
  [/pin|battery/i, "battery"],
  [/trọng lượng|cân nặng \(g\)/i, "weight"],
  [/màu sắc|màu/i, "color"],
  [/kết nối|cổng giao tiếp|giao tiếp/i, "connectivity"],
  [/cổng kết nối|ports?/i, "ports"],
  [/switch/i, "switch"],
  [/dpi|độ phân giải chuột/i, "dpi"],
  [/loại bàn phím|loại chuột|loại tai nghe|loại loa|loại máy|loại/i, "type"],
  [/tên|model|mã sản phẩm/i, "model"],
  [/part-number|part number|partnumber/i, "partNumber"],
  [/series/i, "series"],
  [/layout|kích thước|kích thước/i, "size"],
  [/công suất/i, "power"],
  [/chức năng|tính năng/i, "features"],
  [/tốc độ/i, "speed"],
  [/chuẩn/i, "standard"],
  [/nhu cầu/i, "useCase"],
];

function loadEnv() {
  const env = {};
  const content = readFileSync(".env", "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed
      .slice(index + 1)
      .trim()
      .replace(/^['"]|['"]$/g, "");
    env[key] = value;
  }
  return env;
}

function decodeHtml(value = "") {
  return value
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function stripHtml(value = "") {
  return decodeHtml(
    value
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|li|h2|h3)>/gi, "\n")
      .replace(/<[^>]*>/g, " "),
  )
    .replace(/\s*\n\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseNextData(html) {
  const match = html.match(
    /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/,
  );
  if (!match) return null;
  return JSON.parse(match[1]);
}

function extractJsonLdProduct(html) {
  const scripts = [
    ...html.matchAll(
      /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
    ),
  ];
  for (const script of scripts) {
    try {
      const parsed = JSON.parse(script[1]);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      const product = items.find((item) => item?.["@type"] === "Product");
      if (product) return product;
    } catch {
      // Ignore malformed third-party JSON-LD.
    }
  }
  return null;
}

function cleanProductName(name) {
  return decodeHtml(name)
    .replace(/^Máy tính xách tay\s*\/\s*Laptop\s+/i, "Laptop ")
    .replace(/^Máy tính để bàn\s*\/\s*PC\s+/i, "PC ")
    .replace(/^Màn hình LCD\s+/i, "Màn hình ")
    .replace(/^Màn hình máy tính\s+/i, "Màn hình ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeSku(sku) {
  const raw = String(sku ?? "")
    .replace(/^PV-/i, "")
    .trim();
  return raw ? `PV-${raw}` : "";
}

function toNumber(value, fallback = null) {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = Number(String(value).replace(/[^\d.]/g, ""));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function attrValue(attribute) {
  const values = Array.isArray(attribute?.values)
    ? attribute.values
    : attribute?.value
      ? [attribute.value]
      : [];
  return values.map(String).map(decodeHtml).filter(Boolean).join(", ");
}

function specKeyForName(name, used) {
  const cleanName = decodeHtml(name);
  for (const [pattern, key] of SPEC_NAME_MAP) {
    if (pattern.test(cleanName)) {
      let candidate = key;
      let index = 2;
      while (used.has(candidate)) {
        candidate = `${key}${index}`;
        index += 1;
      }
      return candidate;
    }
  }

  const fallback = cleanName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_([a-z])/g, (_, char) => char.toUpperCase())
    .replace(/^([A-Z])/, (char) => char.toLowerCase());

  let candidate = fallback || "detail";
  let index = 2;
  while (used.has(candidate)) {
    candidate = `${fallback || "detail"}${index}`;
    index += 1;
  }
  return candidate;
}

function addSpec(specs, key, value) {
  const stringValue = decodeHtml(String(value ?? ""));
  if (!stringValue || stringValue === "0") return;
  if (Object.keys(specs).length >= 12) return;
  specs[key] = stringValue;
}

function buildSpecs({ detail, category, name, brand }) {
  const specs = {};
  const used = new Set();
  const groups = Array.isArray(detail?.attributeGroups)
    ? detail.attributeGroups
    : [];
  const attributes = Array.isArray(detail?.attributes) ? detail.attributes : [];

  for (const group of groups) {
    const nameValue = decodeHtml(group?.name ?? "");
    const value = decodeHtml(group?.value ?? "");
    if (!nameValue || !value || SKIP_SPEC_NAMES.has(nameValue)) continue;
    const key = specKeyForName(nameValue, used);
    used.add(key);
    addSpec(specs, key, value);
  }

  for (const attribute of attributes) {
    const nameValue = decodeHtml(attribute?.name ?? "");
    const value = attrValue(attribute);
    if (!nameValue || !value || SKIP_SPEC_NAMES.has(nameValue)) continue;
    const key = specKeyForName(nameValue, used);
    used.add(key);
    addSpec(specs, key, value);
  }

  const shortDescription = stripHtml(detail?.shortDescription ?? "");
  if (shortDescription) {
    for (const line of shortDescription.split(/\s*[-•]\s*/).filter(Boolean)) {
      const [label, ...rest] = line.split(":");
      if (rest.length === 0) continue;
      const key = specKeyForName(label, used);
      used.add(key);
      addSpec(specs, key, rest.join(":"));
    }
  }

  if (Object.keys(specs).length < 3) {
    addSpec(specs, "model", name.replace(new RegExp(`^${brand}\\s+`, "i"), ""));
    addSpec(specs, "brand", brand);
    addSpec(specs, "type", category);
    const colorMatch = name.match(
      /\(([^)]*(?:Đen|Trắng|Xám|Bạc|Đỏ|Xanh)[^)]*)\)/i,
    );
    if (colorMatch) addSpec(specs, "color", colorMatch[1]);
  }

  return specs;
}

function imageList(info, detail, jsonLd, fallbackRows) {
  const urls = [];
  const push = (url) => {
    if (
      typeof url === "string" &&
      url.startsWith("http") &&
      !urls.includes(url)
    ) {
      urls.push(url);
    }
  };
  push(info?.imageUrl);
  if (Array.isArray(detail?.images)) {
    for (const image of detail.images) {
      push(image?.url ?? image?.imageUrl ?? image);
    }
  }
  if (Array.isArray(jsonLd?.image)) jsonLd.image.forEach(push);
  else push(jsonLd?.image);
  for (const url of fallbackRows) push(url);
  return urls;
}

function warrantyPolicyCode(category, warrantyMonths) {
  if (warrantyMonths === 36) return "standard_36m";
  if (warrantyMonths === 24) return "standard_24m";
  if (["Gaming Gear", "Phụ kiện", "Thiết bị âm thanh"].includes(category)) {
    return "accessories_standard";
  }
  return "standard_12m";
}

function fallbackWarrantyMonths(category) {
  return ["Gaming Gear", "Phụ kiện", "Thiết bị âm thanh"].includes(category)
    ? 12
    : 24;
}

async function fetchDetail(url) {
  let lastError;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          "accept-language": "vi-VN,vi;q=0.9,en;q=0.8",
          "user-agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36",
        },
      });
      if (response.ok) return response.text();
      lastError = new Error(`Fetch failed ${response.status} for ${url}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 750));
  }
  throw lastError;
}

function deterministicId(index) {
  return `20000000-0000-4000-8000-${String(index).padStart(12, "0")}`;
}

function hasMojibake(value) {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return (
    /[�]/.test(text) ||
    /\b(?:Phong V\?|B\?o|h\?nh|ch\?nh|s\?ch|M\?|Thi\?t|Ph\?)\b/.test(text)
  );
}

function assertRow(row) {
  const required = [
    "id",
    "sku",
    "name",
    "brand",
    "category",
    "price_original",
    "image_url",
    "source_url",
    "warranty_policy_code",
  ];
  for (const key of required) {
    if (!row[key]) throw new Error(`Missing ${key} for ${row.name}`);
  }
  const checked = {
    name: row.name,
    category: row.category,
    subcategory: row.subcategory,
    specs: row.specs,
    warranty_details: row.warranty_details,
  };
  if (hasMojibake(checked))
    throw new Error(`Mojibake detected for ${row.name}`);
  const forbiddenSpecKeys = [
    "source",
    "checkedAt",
    "sourceCategoryUrl",
    "originalSku",
  ];
  const leakedSpecKey = forbiddenSpecKeys.find((key) => key in row.specs);
  if (leakedSpecKey) {
    throw new Error(
      `Metadata spec key ${leakedSpecKey} leaked for ${row.name}`,
    );
  }
  const meaningfulSpecCount = Object.keys(row.specs).length;
  if (meaningfulSpecCount < 3) {
    throw new Error(`Not enough specs for ${row.name}`);
  }
}

async function mapWithConcurrency(items, limit, mapper) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await mapper(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

function sortRows(rows) {
  return rows.toSorted((a, b) => {
    const categoryDelta =
      CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category);
    if (categoryDelta) return categoryDelta;
    return `${a.brand ?? ""} ${a.name}`.localeCompare(
      `${b.brand ?? ""} ${b.name}`,
      "vi",
    );
  });
}

async function buildRow(row, index) {
  const html = await fetchDetail(row.source_url);
  const nextData = parseNextData(html);
  const serverProduct = nextData?.props?.pageProps?.serverProduct?.product;
  const info = serverProduct?.productInfo ?? {};
  const detail = serverProduct?.productDetail ?? {};
  const prices = Array.isArray(serverProduct?.prices)
    ? serverProduct.prices[0]
    : {};
  const jsonLd = extractJsonLdProduct(html) ?? {};
  const name = cleanProductName(info.name ?? jsonLd.name ?? row.name);
  const brand = decodeHtml(info.brand?.name ?? jsonLd.brand?.name ?? row.brand);
  const images = imageList(info, detail, jsonLd, [
    row.image_url,
    ...(Array.isArray(row.image_urls) ? row.image_urls : []),
  ]);
  const warrantyMonths =
    toNumber(info.warranty?.months, null) ??
    toNumber(row.warranty_months, null) ??
    fallbackWarrantyMonths(row.category);
  const originalPrice =
    toNumber(prices?.supplierRetailPrice, null) ??
    toNumber(prices?.sellPrice, null) ??
    toNumber(jsonLd.offers?.price, null) ??
    toNumber(row.price_original, 0);
  const salePrice =
    toNumber(prices?.terminalPrice, null) ??
    toNumber(prices?.latestPrice, null) ??
    toNumber(row.price_sale, null);
  const rebuilt = {
    id: deterministicId(index + 41),
    sku: normalizeSku(info.sku ?? jsonLd.sku ?? row.sku),
    name,
    brand,
    category: row.category,
    subcategory: brand,
    price_original: originalPrice,
    price_sale: salePrice && salePrice !== originalPrice ? salePrice : null,
    installment_available: (salePrice ?? originalPrice) >= 3000000,
    specs: buildSpecs({
      detail,
      category: row.category,
      name,
      brand,
    }),
    image_url: images[0],
    image_urls: images,
    rating: row.rating ?? 4.7,
    review_count: row.review_count ?? 50,
    warranty_months: warrantyMonths,
    warranty_details: `Bảo hành chính hãng ${warrantyMonths} tháng theo chính sách Phong Vũ.`,
    stock_status:
      jsonLd.offers?.availability?.includes("InStock") ||
      row.stock_status === "in_stock"
        ? "in_stock"
        : (row.stock_status ?? "in_stock"),
    source_url: row.source_url,
    data_version: PROJECT_VERSION,
    last_seen_at: `${CHECKED_AT}T00:00:00+07:00`,
    confidence: 0.98,
    warranty_policy_code: warrantyPolicyCode(row.category, warrantyMonths),
  };
  assertRow(rebuilt);
  return rebuilt;
}

async function verifyImage(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, {
      method: "HEAD",
      signal: controller.signal,
    });
    return response.ok || response.status === 405;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

async function main() {
  const apply = process.argv.includes("--apply");
  const env = loadEnv();
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
    );
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  const { data: sourceRows, error } = await supabase
    .from("products")
    .select("*")
    .eq("data_version", PROJECT_VERSION);
  if (error) throw error;
  if (!sourceRows || sourceRows.length !== 120) {
    throw new Error(`Expected 120 source rows, got ${sourceRows?.length ?? 0}`);
  }

  const sortedSourceRows = sortRows(sourceRows);
  const rows = await mapWithConcurrency(sortedSourceRows, 5, buildRow);

  const byCategory = new Map();
  for (const row of rows) {
    byCategory.set(row.category, (byCategory.get(row.category) ?? 0) + 1);
  }
  for (const category of CATEGORY_ORDER) {
    if (byCategory.get(category) !== 15) {
      throw new Error(
        `Expected 15 rows for ${category}, got ${byCategory.get(category) ?? 0}`,
      );
    }
  }

  const skuSet = new Set(rows.map((row) => row.sku));
  if (skuSet.size !== rows.length)
    throw new Error("Duplicate SKU in rebuilt rows");

  const imageChecks = await mapWithConcurrency(rows, 10, (row) =>
    verifyImage(row.image_url),
  );
  const failedImages = rows.filter((_, index) => !imageChecks[index]);
  if (failedImages.length) {
    throw new Error(
      `Image URL validation failed: ${failedImages
        .slice(0, 5)
        .map((row) => row.sku)
        .join(", ")}`,
    );
  }

  console.log(
    JSON.stringify(
      {
        mode: apply ? "apply" : "dry-run",
        rows: rows.length,
        categories: Object.fromEntries(byCategory),
        firstId: rows[0].id,
        lastId: rows.at(-1).id,
      },
      null,
      2,
    ),
  );

  if (!apply) return;

  const { error: deleteError } = await supabase
    .from("products")
    .delete()
    .eq("data_version", PROJECT_VERSION);
  if (deleteError) throw deleteError;

  const { error: insertError } = await supabase.from("products").insert(rows);
  if (insertError) throw insertError;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
