/**
 * Full Registration + Login E2E Test
 * Tests: Send OTP → Verify OTP → Register → Login
 */
import dotenv from "dotenv";
dotenv.config();

import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

const BASE_URL = `http://localhost:${process.env.PORT || 5000}/api`;
const TEST_EMAIL = `e2etest_${Date.now()}@test.com`;
const TEST_PASSWORD = "TestPass123!";

async function apiPost(path, body) {
  const resp = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await resp.json();
  return { status: resp.status, data: json };
}

async function cleanupUser(email) {
  await supabase.from("otps").delete().eq("email", email.toLowerCase());
  await supabase.from("users").delete().eq("email", email.toLowerCase());
}

async function run() {
  console.log("=== FULL REGISTRATION + LOGIN E2E TEST ===\n");
  console.log("Test email:", TEST_EMAIL);

  // Cleanup any leftover test data
  await cleanupUser(TEST_EMAIL);

  // STEP 1: Send registration OTP
  console.log("\n[1] POST /api/otp/send (purpose=registration)...");
  const otpSendRes = await apiPost("/otp/send", { email: TEST_EMAIL, purpose: "registration" });
  console.log("  Status:", otpSendRes.status, "| Body:", JSON.stringify(otpSendRes.data));
  
  if (otpSendRes.status !== 200) {
    console.error("❌ OTP send FAILED - cannot continue");
    await cleanupUser(TEST_EMAIL);
    return;
  }
  console.log("✔ OTP sent");

  // STEP 2: Read the OTP from Supabase directly (bypass email)
  const { data: otpRow } = await supabase
    .from("otps")
    .select("otp")
    .eq("email", TEST_EMAIL.toLowerCase())
    .eq("purpose", "registration")
    .maybeSingle();

  if (!otpRow) {
    console.error("❌ OTP row NOT FOUND in Supabase — OTP insert may have failed");
    await cleanupUser(TEST_EMAIL);
    return;
  }
  const theOtp = otpRow.otp;
  console.log("  OTP retrieved from Supabase:", theOtp);

  // STEP 3: Verify OTP
  console.log("\n[2] POST /api/otp/verify...");
  const otpVerifyRes = await apiPost("/otp/verify", {
    email: TEST_EMAIL,
    otp: theOtp,
    purpose: "registration",
  });
  console.log("  Status:", otpVerifyRes.status, "| Body:", JSON.stringify(otpVerifyRes.data));
  if (otpVerifyRes.status !== 200) {
    console.error("❌ OTP verify FAILED - cannot continue");
    await cleanupUser(TEST_EMAIL);
    return;
  }
  console.log("✔ OTP verified");

  // STEP 4: Register user
  console.log("\n[3] POST /api/auth/register...");
  const registerRes = await apiPost("/auth/register", {
    name: "E2E Test User",
    email: TEST_EMAIL,
    password: TEST_PASSWORD,
    role: "student",
  });
  console.log("  Status:", registerRes.status, "| Body:", JSON.stringify(registerRes.data));
  if (registerRes.status !== 201) {
    console.error("❌ Register FAILED - cannot continue");
    await cleanupUser(TEST_EMAIL);
    return;
  }
  console.log("✔ User registered");

  // STEP 5: Check user exists in Supabase with hashed password
  const { data: savedUser } = await supabase
    .from("users")
    .select("id, email, password")
    .eq("email", TEST_EMAIL.toLowerCase())
    .maybeSingle();

  if (!savedUser) {
    console.error("❌ User NOT FOUND in Supabase after registration!");
    await cleanupUser(TEST_EMAIL);
    return;
  }
  console.log("\n[4] User in Supabase:");
  console.log("  id:", savedUser.id);
  console.log("  email:", savedUser.email);
  console.log("  password hash stored:", savedUser.password ? `YES (${savedUser.password.length} chars)` : "NULL ❌");

  // STEP 6: Login
  console.log("\n[5] POST /api/auth/login...");
  const loginRes = await apiPost("/auth/login", {
    email: TEST_EMAIL,
    password: TEST_PASSWORD,
  });
  console.log("  Status:", loginRes.status, "| Body:", JSON.stringify(loginRes.data));
  if (loginRes.status === 200 && loginRes.data.success) {
    console.log("✔ LOGIN SUCCEEDED - user:", loginRes.data.user?.email);
  } else {
    console.error("❌ LOGIN FAILED");

    // Debug: manually check password in DB
    if (savedUser?.password) {
      const match = await bcrypt.compare(TEST_PASSWORD, savedUser.password);
      console.log("  Manual bcrypt.compare result:", match ? "MATCH ✔" : "NO MATCH ❌");
    }
  }

  // Cleanup
  await cleanupUser(TEST_EMAIL);
  console.log("\n[6] Cleanup done.");
  console.log("\n=== E2E TEST COMPLETE ===");
}

run().catch(console.error);
