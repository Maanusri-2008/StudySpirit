const { createClient } = require("@supabase/supabase-js");

let client;

function getSupabaseClient() {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY are required");
  }

  const normalizedUrl = url.replace(/\/rest\/v1\/?$/, "").replace(/\/$/, "");
  client = createClient(normalizedUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

async function connectDB() {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("users").select("id").limit(1);
  if (error) throw new Error(`Supabase connection failed: ${error.message}`);
  console.log("Connected to Supabase");
}

module.exports = { connectDB, getSupabaseClient };
