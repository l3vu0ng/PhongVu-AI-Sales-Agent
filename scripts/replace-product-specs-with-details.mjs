import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const METADATA_KEYS = new Set([
  "source",
  "checkedAt",
  "sourceCategoryUrl",
  "originalSku",
  "brand",
  "category",
]);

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

function loadEnv() {
  const env = {};
  const content = readFileSync(".env", "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index === -1) continue;
    env[trimmed.slice(0, index)] = trimmed
      .slice(index + 1)
      .trim()
      .replace(/^['"]|['"]$/g, "");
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
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseNextData(html) {
  const match = html.match(
    /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/,
  );
  if (!match) throw new Error("Missing __NEXT_DATA__");
  return JSON.parse(match[1]);
}

async function fetchHtml(url) {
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

function specKey(name) {
  const label = decodeHtml(name);
  const map = [
    [/cpu|bộ vi xử lý|vi xử lý|chip/i, "cpu"],
    [/ram|bộ nhớ/i, "ram"],
    [/ổ cứng|ssd|hdd|lưu trữ/i, "storage"],
    [/vga|gpu|card đồ họa|đồ họa/i, "gpu"],
    [/màn hình|kích thước màn/i, "screen"],
    [/độ phân giải/i, "resolution"],
    [/tần số|refresh/i, "refreshRate"],
    [/tấm nền|panel/i, "panel"],
    [/hệ điều hành|os/i, "os"],
    [/pin|battery/i, "battery"],
    [/trọng lượng|cân nặng \(g\)/i, "weight"],
    [/màu sắc|màu/i, "color"],
    [/kết nối|cổng giao tiếp|giao tiếp/i, "connectivity"],
    [/cổng kết nối/i, "ports"],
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
  for (const [pattern, key] of map) {
    if (pattern.test(label)) return key;
  }
  return label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_([a-z])/g, (_, char) => char.toUpperCase())
    .replace(/^([A-Z])/, (char) => char.toLowerCase());
}

function addSpec(specs, key, value) {
  const cleanKey = specKey(key);
  const cleanValue = decodeHtml(String(value ?? ""));
  if (!cleanKey || !cleanValue || cleanValue === "0") return;
  if (METADATA_KEYS.has(cleanKey)) return;
  if (specs[cleanKey]) {
    let suffix = 2;
    while (specs[`${cleanKey}${suffix}`]) suffix += 1;
    specs[`${cleanKey}${suffix}`] = cleanValue;
    return;
  }
  specs[cleanKey] = cleanValue;
}

function buildSpecs(product, currentRow) {
  const info = product.productInfo ?? {};
  const detail = product.productDetail ?? {};
  const specs = {};

  for (const group of detail.attributeGroups ?? []) {
    const name = decodeHtml(group?.name ?? "");
    const value = decodeHtml(group?.value ?? "");
    if (!name || !value || SKIP_SPEC_NAMES.has(name)) continue;
    addSpec(specs, name, value);
  }

  for (const attr of detail.attributes ?? []) {
    const name = decodeHtml(attr?.name ?? "");
    const value = Array.isArray(attr?.values)
      ? attr.values.map(String).map(decodeHtml).filter(Boolean).join(", ")
      : "";
    if (!name || !value || SKIP_SPEC_NAMES.has(name)) continue;
    addSpec(specs, name, value);
  }

  const fallbackSpecs = currentRow.specs ?? {};
  for (const [key, value] of Object.entries(fallbackSpecs)) {
    if (METADATA_KEYS.has(key)) continue;
    addSpec(specs, key, value);
  }

  addSpec(specs, "model", info.name ?? currentRow.name);
  const cpuMatch = (info.name ?? currentRow.name).match(
    /\(([^)]*(?:Core|Ryzen|Snapdragon|Apple M|Intel|AMD)[^)]*)\)/i,
  );
  if (cpuMatch) addSpec(specs, "cpu", cpuMatch[1]);

  return Object.fromEntries(Object.entries(specs).slice(0, 16));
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

function hasMojibake(value) {
  const text = JSON.stringify(value);
  return (
    /[�]/.test(text) ||
    /Phong V\?|B\?o|h\?nh|ch\?nh|s\?ch|M\?|Thi\?t|Ph\?/.test(text)
  );
}

async function main() {
  const apply = process.argv.includes("--apply");
  const env = loadEnv();
  const supabase = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  );

  const { data: rows, error } = await supabase
    .from("products")
    .select("id, name, specs, source_url")
    .order("category", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  if (!rows?.length) throw new Error("No products found");

  const updates = await mapWithConcurrency(rows, 5, async (row) => {
    const html = await fetchHtml(row.source_url);
    const product = parseNextData(html).props.pageProps.serverProduct.product;
    const specs = buildSpecs(product, row);
    const realSpecCount = Object.keys(specs).filter(
      (key) => !METADATA_KEYS.has(key),
    ).length;
    if (realSpecCount < 3) {
      throw new Error(`Not enough detailed specs for ${row.name}`);
    }
    if ([...METADATA_KEYS].some((key) => Object.hasOwn(specs, key))) {
      throw new Error(`Metadata key leaked into specs for ${row.name}`);
    }
    if (hasMojibake(specs)) {
      throw new Error(`Mojibake detected in specs for ${row.name}`);
    }
    return { id: row.id, specs };
  });

  console.log(
    JSON.stringify(
      {
        mode: apply ? "apply" : "dry-run",
        rows: updates.length,
        sample: updates.slice(0, 3),
      },
      null,
      2,
    ),
  );

  if (!apply) return;
  for (const update of updates) {
    const { error: updateError } = await supabase
      .from("products")
      .update({ specs: update.specs })
      .eq("id", update.id);
    if (updateError) throw updateError;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
