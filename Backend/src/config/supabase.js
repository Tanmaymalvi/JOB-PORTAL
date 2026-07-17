import dotenv from "dotenv";
dotenv.config();
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let supabase = null;

const isConfigured = 
  supabaseUrl && 
  supabaseUrl !== "your_supabase_url_here" && 
  supabaseServiceRoleKey && 
  supabaseServiceRoleKey !== "your_supabase_service_role_key_here";

if (isConfigured) {
  try {
    supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      }
    });
  } catch (err) {
    console.error(`[Supabase] Failed to initialize client: ${err.message}`);
  }
}

export const testSupabaseConnection = async () => {
  if (!supabase) {
    console.warn("[Supabase Warning] Supabase client is not initialized. Please set valid SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Backend/.env");
    return false;
  }

  try {
    // Test connection by listing users via Supabase Admin API
    const { data, error } = await supabase.auth.admin.listUsers();
    if (error) {
      console.error(`[Supabase Connection Check] Connected to Supabase API but authentication failed: ${error.message}`);
      return false;
    }
    console.log("[Supabase Connection Check] Successfully connected to Supabase and verified credentials!");
    return true;
  } catch (err) {
    console.error(`[Supabase Connection Check] Failed to connect to Supabase: ${err.message}`);
    return false;
  }
};

export default supabase;
