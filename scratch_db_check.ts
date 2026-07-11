import { createClient } from "@supabase/supabase-js";
import { createSupabaseCommerceAdapter } from "./src/lib/supabase/adapter";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);
const adapter = createSupabaseCommerceAdapter(supabase);

async function checkConversations() {
  // Query the latest conversations
  const { data, error } = await supabase
    .from("conversations")
    .select("session_id, agent_context, updated_at, messages")
    .order("updated_at", { ascending: false })
    .limit(3);

  if (error) {
    console.error("Error querying conversations:", error);
    return;
  }

  console.log("=== Latest Conversations in DB ===");
  data.forEach((conv, idx) => {
    console.log(`\n[${idx}] Session: ${conv.session_id} | Updated: ${conv.updated_at}`);
    console.log("Agent Context:", JSON.stringify(conv.agent_context, null, 2));
    
    // Check if the user messages match the recent trace
    const userMessages = conv.messages
      ?.filter((m: any) => m.role === "user")
      ?.map((m: any) => m.content);
    console.log("Recent User Messages:", userMessages);
  });
}

checkConversations().catch(console.error);
