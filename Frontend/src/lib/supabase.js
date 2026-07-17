import { createClient } from "@supabase/supabase-js";

console.log("ENV =", import.meta.env);
console.log("URL =", import.meta.env.VITE_SUPABASE_URL);
console.log("KEY =", import.meta.env.VITE_SUPABASE_ANON_KEY);

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let supabase = null;

const isConfigured =
  supabaseUrl &&
  supabaseUrl !== "your_supabase_url_here" &&
  supabaseAnonKey &&
  supabaseAnonKey !== "your_supabase_anon_key_here";

if (isConfigured) {
  try {
    supabase = createClient(supabaseUrl, supabaseAnonKey);
  } catch (err) {
    console.error("[Supabase] Failed to initialize client:", err);
  }
} else {
  console.warn("[Supabase Warning] Supabase is not configured. Please check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Frontend/.env");
}

export const testSupabaseConnection = async () => {
  if (!supabase) {
    return { success: false, message: "Client not initialized" };
  }
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      return { success: false, message: error.message };
    }
    return { success: true, message: "Supabase connection verified successfully!" };
  } catch (err) {
    return { success: false, message: err.message };
  }
};

export default supabase;
