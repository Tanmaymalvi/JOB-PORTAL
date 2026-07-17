import dotenv from "dotenv";
dotenv.config();

import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

const TEST_EMAIL = `diagtest_${Date.now()}@test.com`;
const TEST_PASSWORD = "TestPass123!";

async function run() {
  console.log("=== LOGIN DIAGNOSTIC ===\n");

  // 1. Test INSERT into users
  console.log("[1] Testing INSERT into users table...");
  const salt = await bcrypt.genSalt(10);
  const hashed = await bcrypt.hash(TEST_PASSWORD, salt);
  const id = crypto.randomUUID();

  const { data: inserted, error: insertErr } = await supabase
    .from("users")
    .insert({
      id,
      name: "Diag Test",
      email: TEST_EMAIL,
      password: hashed,
      role: "student",
      auth_provider: "local",
      is_verified: true,
    })
    .select("id, email, password")
    .single();

  if (insertErr) {
    console.error("❌ INSERT FAILED:", insertErr.message);
    return;
  }
  console.log("✔ INSERT succeeded. User id:", inserted.id);
  console.log("  password field returned:", inserted.password ? "YES (length=" + inserted.password.length + ")" : "NULL/MISSING");

  // 2. Test SELECT by email
  console.log("\n[2] Testing SELECT by email...");
  const { data: fetched, error: selectErr } = await supabase
    .from("users")
    .select("*")
    .eq("email", TEST_EMAIL)
    .maybeSingle();

  if (selectErr || !fetched) {
    console.error("❌ SELECT FAILED:", selectErr?.message || "No row found");
    await supabase.from("users").delete().eq("id", id);
    return;
  }
  console.log("✔ SELECT succeeded.");
  console.log("  password field in fetched row:", fetched.password ? "YES (length=" + fetched.password.length + ")" : "NULL/MISSING");

  // 3. Test bcrypt compare
  console.log("\n[3] Testing bcrypt.compare...");
  if (!fetched.password) {
    console.error("❌ password is null/empty in fetched row — bcrypt.compare will fail!");
  } else {
    const match = await bcrypt.compare(TEST_PASSWORD, fetched.password);
    console.log("  bcrypt.compare result:", match ? "✔ MATCH" : "❌ NO MATCH");
  }

  // 4. Cleanup
  await supabase.from("users").delete().eq("id", id);
  console.log("\n[4] Cleanup done.");
  console.log("\n=== DIAGNOSTIC COMPLETE ===");
}

run().catch(console.error);
