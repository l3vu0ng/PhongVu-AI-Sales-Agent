import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";
import { demoProducts, demoWarranties } from "../src/lib/demoCatalog";

const envPath = path.resolve(process.cwd(), ".env");
let envContent = "";
try {
  envContent = fs.readFileSync(envPath, "utf-8");
} catch (e) {
  console.warn("No .env file found at root, relying on process.env");
}

const env: Record<string, string> = {};
envContent.split("\n").forEach(line => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    env[match[1]] = match[2]?.trim() || "";
  }
});

const supabaseUrl = env["NEXT_PUBLIC_SUPABASE_URL"] || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = env["SUPABASE_SERVICE_ROLE_KEY"] || env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase credentials in .env");
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function seed() {
  console.log("Seeding started...");

  const productsToInsert = demoProducts.map(p => ({
    id: p.id,
    sku: p.sku,
    name: p.name,
    brand: p.brand,
    category: p.category,
    subcategory: p.subcategory,
    price_original: p.priceOriginal,
    price_sale: p.priceSale,
    installment_available: p.installmentAvailable,
    specs: p.specs,
    description: p.description,
    image_urls: p.imageUrls,
    rating: p.rating,
    review_count: p.reviewCount,
    warranty_months: p.warrantyMonths,
    warranty_details: p.warrantyDetails,
    stock_status: p.stockStatus,
    source_url: p.sourceUrl,
    data_version: p.dataVersion,
    last_seen_at: p.lastSeenAt,
    confidence: p.confidence,
  }));

  const { data, error } = await supabase.from('products').upsert(productsToInsert);

  if (error) {
    console.error("Error inserting products:", error);
  } else {
    console.log(`Inserted ${productsToInsert.length} products successfully.`);
  }

  // Seed warranties
  console.log("Seeding warranties...");
  const warrantiesToInsert = demoWarranties.map(w => ({
    code: w.code,
    name: w.name,
    description: w.description,
    duration_months: w.durationMonths,
    exchange_policy: w.exchangePolicy,
    terms_and_conditions: w.termsAndConditions
  }));

  const { error: wError } = await supabase.from('warranty_policies').upsert(warrantiesToInsert, { onConflict: 'code' });
  
  if (wError) {
    console.error("Error inserting warranty policies:", wError);
  } else {
    console.log(`Inserted ${warrantiesToInsert.length} warranty policies successfully.`);
  }
}

seed().catch(console.error);
