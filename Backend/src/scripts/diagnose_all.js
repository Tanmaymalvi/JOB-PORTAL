/**
 * Comprehensive backend diagnostic:
 * 1. Test Supabase service role key (is the leading space causing issues?)
 * 2. Test JWT_SECRET placeholder
 * 3. Test whether migrated users have passwords
 * 4. Full auth middleware simulation
 */
import dotenv from "dotenv";
dotenv.config();

import { createClient } from "@supabase/supabase-js";
import jwt from "jsonwebtoken";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

async function run() {
  console.log("=== COMPREHENSIVE AUTH DIAGNOSTIC ===\n");

  // 1. Check env variables
  console.log("[ENV CHECK]");
  console.log("  SUPABASE_URL:", process.env.SUPABASE_URL ? "SET" : "MISSING");
  const sKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  console.log("  SUPABASE_SERVICE_ROLE_KEY:", sKey ? `"${sKey.substring(0,20)}..." (${sKey.length} chars, starts with space: ${sKey.startsWith(' ')})` : "MISSING");
  console.log("  JWT_SECRET:", process.env.JWT_SECRET === "your_jwt_secret_key_here" ? "⚠️  PLACEHOLDER (insecure but functional)" : process.env.JWT_SECRET ? "SET (custom)" : "MISSING");
  console.log("  EMAIL_USER:", process.env.EMAIL_USER || "MISSING");
  console.log("  PORT:", process.env.PORT || "5000 (default)");
  console.log("  CLIENT_URL:", process.env.CLIENT_URL || "MISSING");

  // 2. Test Supabase connection
  console.log("\n[SUPABASE CONNECTION]");
  const { data: authCheck, error: authErr } = await supabase.auth.admin.listUsers();
  if (authErr) {
    console.error("  ❌ Supabase auth.admin.listUsers() FAILED:", authErr.message);
  } else {
    console.log("  ✔ Supabase connected. Total auth users:", authCheck?.users?.length);
  }

  // 3. Check users table
  console.log("\n[USERS TABLE]");
  const { count, error: countErr } = await supabase
    .from("users")
    .select("*", { count: "exact", head: true });
  if (countErr) {
    console.error("  ❌ Cannot query users table:", countErr.message);
  } else {
    console.log("  Total users in Supabase:", count);
  }

  // 4. Check users without passwords (would fail login)
  const { data: noPassUsers } = await supabase
    .from("users")
    .select("id, email, auth_provider")
    .is("password", null);
  
  if (noPassUsers && noPassUsers.length) {
    console.log(`  ⚠️  ${noPassUsers.length} users with NULL password (cannot do email login):`);
    noPassUsers.slice(0, 5).forEach(u => console.log(`     ${u.email} (${u.auth_provider})`));
  } else {
    console.log("  ✔ All users have passwords stored");
  }

  // 5. Simulate JWT token for a real user
  console.log("\n[JWT SIMULATION]");
  const { data: sampleUser } = await supabase
    .from("users")
    .select("id, email")
    .eq("auth_provider", "local")
    .not("password", "is", null)
    .limit(1)
    .maybeSingle();

  if (sampleUser) {
    const token = jwt.sign({ userId: sampleUser.id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log("  Generated JWT for:", sampleUser.email);
    console.log("  Decoded userId:", decoded.userId);
    console.log("  userId matches original:", decoded.userId === sampleUser.id ? "✔" : "❌");
    
    // Test auth middleware lookup
    const { data: found } = await supabase
      .from("users")
      .select("id, email")
      .eq("id", decoded.userId)
      .single();
    console.log("  Can find user by JWT userId:", found ? "✔" : "❌");
  } else {
    console.log("  No local-auth users with passwords found to test JWT");
  }

  // 6. Test OTPs table
  console.log("\n[OTPS TABLE]");
  const { count: otpCount, error: otpErr } = await supabase
    .from("otps")
    .select("*", { count: "exact", head: true });
  if (otpErr) {
    console.error("  ❌ Cannot query otps table:", otpErr.message);
  } else {
    console.log("  Total OTPs in table:", otpCount);
  }

  console.log("\n=== DIAGNOSTIC COMPLETE ===");
}

run().catch(console.error);
