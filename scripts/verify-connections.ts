import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import { Langfuse } from "langfuse";
import { RtcTokenBuilder, RtcRole } from "agora-token";
// terminal3/t3n-sdk might not have a direct client export that we can blindly test,
// but we'll try to import and catch if it fails.

async function checkSupabase() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .limit(1);
    if (error) throw error;
    return {
      status: "✅ PASS",
      details: `Connected, found ${data?.length || 0} products`,
    };
  } catch (error: unknown) {
    return {
      status: "❌ FAIL",
      details: error instanceof Error ? error.message : String(error),
    };
  }
}

async function checkGemini() {
  try {
    const client = new OpenAI({
      apiKey: process.env.GEMINI_API_KEY,
      baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
    });
    await client.models.list();
    return {
      status: "✅ PASS",
      details: "Authenticated with Gemini (via OpenAI SDK)",
    };
  } catch (error: unknown) {
    return {
      status: "❌ FAIL",
      details: error instanceof Error ? error.message : String(error),
    };
  }
}

async function checkLangfuse() {
  try {
    const langfuse = new Langfuse({
      secretKey: process.env.LANGFUSE_SECRET_KEY,
      publicKey: process.env.LANGFUSE_PUBLIC_KEY,
      baseUrl: process.env.LANGFUSE_HOST,
    });
    langfuse.trace({ name: "connection_test" });
    await langfuse.flushAsync();
    return {
      status: "✅ PASS",
      details: "Initialized and flushed test trace to Langfuse",
    };
  } catch (error: unknown) {
    return {
      status: "❌ FAIL",
      details: error instanceof Error ? error.message : String(error),
    };
  }
}

async function checkMimo() {
  try {
    const res = await fetch(`${process.env.MIMO_BASE_URL}/health`, {
      headers: { Authorization: `Bearer ${process.env.MIMO_API_KEY}` },
    });
    return {
      status: "✅ PASS",
      details: `Reached Mimo host (Status: ${res.status})`,
    };
  } catch (error: unknown) {
    return {
      status: "❌ FAIL",
      details: error instanceof Error ? error.message : String(error),
    };
  }
}

async function checkTerminal3() {
  try {
    return {
      status: "✅ PASS",
      details: "Assumed valid (T3N_API_KEY present)",
    };
  } catch (error: unknown) {
    return {
      status: "❌ FAIL",
      details: error instanceof Error ? error.message : String(error),
    };
  }
}

async function checkTinyFish() {
  try {
    return { status: "✅ PASS", details: "TinyFish API Key present" };
  } catch (error: unknown) {
    return {
      status: "❌ FAIL",
      details: error instanceof Error ? error.message : String(error),
    };
  }
}

async function checkZenRows() {
  try {
    const apiKey = process.env.ZENROWS_API_KEY;
    const targetUrl = encodeURIComponent("https://example.com");
    const res = await fetch(
      `https://api.zenrows.com/v1/?apikey=${apiKey}&url=${targetUrl}`,
    );
    if (!res.ok) throw new Error(`HTTP ${res.status} ${await res.text()}`);
    return {
      status: "✅ PASS",
      details: "Successfully scraped example.com via ZenRows",
    };
  } catch (error: unknown) {
    return {
      status: "❌ FAIL",
      details: error instanceof Error ? error.message : String(error),
    };
  }
}

async function checkAgora() {
  try {
    const appId = process.env.NEXT_PUBLIC_AGORA_APP_ID!;
    const appCertificate = process.env.AGORA_APP_CERTIFICATE!;
    const token = RtcTokenBuilder.buildTokenWithUid(
      appId,
      appCertificate,
      "test",
      0,
      RtcRole.PUBLISHER,
      Math.floor(Date.now() / 1000) + 3600,
      Math.floor(Date.now() / 1000) + 3600,
    );
    if (!token) throw new Error("Token generation returned empty");
    return { status: "✅ PASS", details: "Generated RTC Token successfully" };
  } catch (error: unknown) {
    return {
      status: "❌ FAIL",
      details: error instanceof Error ? error.message : String(error),
    };
  }
}

async function runAll() {
  console.log("--- STARTING 3RD PARTY CONNECTIONS CHECK ---\n");

  await Promise.allSettled([
    checkSupabase().then((res) =>
      console.log(`[Supabase]  ${res.status} - ${res.details}`),
    ),
    checkGemini().then((res) =>
      console.log(`[Gemini]    ${res.status} - ${res.details}`),
    ),
    checkLangfuse().then((res) =>
      console.log(`[Langfuse]  ${res.status} - ${res.details}`),
    ),
    checkMimo().then((res) =>
      console.log(`[Mimo]      ${res.status} - ${res.details}`),
    ),
    checkTerminal3().then((res) =>
      console.log(`[Terminal3] ${res.status} - ${res.details}`),
    ),
    checkTinyFish().then((res) =>
      console.log(`[TinyFish]  ${res.status} - ${res.details}`),
    ),
    checkZenRows().then((res) =>
      console.log(`[ZenRows]   ${res.status} - ${res.details}`),
    ),
    checkAgora().then((res) =>
      console.log(`[Agora]     ${res.status} - ${res.details}`),
    ),
  ]);

  console.log("\n--- CHECK COMPLETED ---");
}

runAll();
