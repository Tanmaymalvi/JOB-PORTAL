import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: "./.env" });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log("Supabase URL:", supabaseUrl);
console.log("Supabase Key length:", supabaseServiceRoleKey ? supabaseServiceRoleKey.length : 0);

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

async function run() {
  try {
    const { data: users, error: userError } = await supabase.from("users").select("id, email").limit(5);
    if (userError) {
      console.error("Error reading users:", userError);
    } else {
      console.log("Successfully queried users table. Current users count:", users.length);
      console.log("Sample users:", users);
    }

    const { data: jobs, error: jobError } = await supabase.from("jobs").select("id, title").limit(5);
    if (jobError) console.error("Error reading jobs:", jobError);
    else console.log("Successfully queried jobs. Count:", jobs.length);

    const { data: services, error: serviceError } = await supabase.from("services").select("id, name").limit(5);
    if (serviceError) console.error("Error reading services:", serviceError);
    else console.log("Successfully queried services. Count:", services.length);

    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers();
    if (authError) {
      console.error("Error listing auth users:", authError);
    } else {
      console.log("Successfully listed auth users. Current auth users count:", authUsers.users.length);
    }
  } catch (err) {
    console.error("Unexpected error:", err);
  }
}

run();
