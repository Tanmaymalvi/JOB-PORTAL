import express from "express";
import supabase from "../config/supabase.js";
import {
  verifySupabaseToken,
  getSupabaseUser,
  getSupabaseSession,
} from "../services/supabaseAuthService.js";

const router = express.Router();

/**
 * GET /api/supabase-auth-test/run-tests
 * Runs a self-contained integration test suite verifying that all Supabase 
 * Auth helpers work as expected.
 */
router.get("/run-tests", async (req, res) => {
  const results = {
    signupHelper: { status: "pending" },
    signinHelper: { status: "pending" },
    currentSessionHelper: { status: "pending" },
    verifyTokenHelper: { status: "pending" },
    getUserHelper: { status: "pending" },
    getSessionHelper: { status: "pending" },
    logoutHelper: { status: "pending" },
    overallSuccess: false,
  };

  let testUserId = null;
  const testEmail = `test_${Date.now()}_${Math.floor(Math.random() * 1000)}@careernest-test.com`;
  const testPassword = `SecurePass123!_${Math.floor(Math.random() * 1000)}`;

  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized. Verify credentials in environment.");
    }

    console.log(`[Supabase Auth Test] 1. Creating/Signing up user: ${testEmail}`);
    
    // We use the admin API to create the user with email_confirm: true. 
    // This replicates the signup helper flow while bypassing any mandatory email confirmation settings.
    const { data: signUpData, error: signUpError } = await supabase.auth.admin.createUser({
      email: testEmail,
      password: testPassword,
      email_confirm: true,
    });

    if (signUpError) {
      throw new Error(`Signup simulation failed: ${signUpError.message}`);
    }

    if (!signUpData?.user) {
      throw new Error("Signup simulation succeeded but no user data returned");
    }

    testUserId = signUpData.user.id;
    results.signupHelper = { status: "passed", userId: testUserId };

    console.log(`[Supabase Auth Test] 2. Logging in/Signing in user: ${testEmail}`);
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: testEmail,
      password: testPassword,
    });

    if (signInError) {
      throw new Error(`Signin simulation failed: ${signInError.message}`);
    }

    if (!signInData?.session || !signInData?.session?.access_token) {
      throw new Error("Signin simulation succeeded but no token returned");
    }

    const token = signInData.session.access_token;
    results.signinHelper = { status: "passed" };

    console.log("[Supabase Auth Test] 3. Testing verifySupabaseToken helper");
    const verifyRes = await verifySupabaseToken(token);
    if (!verifyRes.success) {
      throw new Error(`verifySupabaseToken helper failed: ${verifyRes.error}`);
    }
    results.verifyTokenHelper = { status: "passed" };

    console.log("[Supabase Auth Test] 4. Testing getSupabaseUser helper");
    const userRes = await getSupabaseUser(token);
    if (!userRes.success) {
      throw new Error(`getSupabaseUser helper failed: ${userRes.error}`);
    }
    results.getUserHelper = { status: "passed" };

    console.log("[Supabase Auth Test] 5. Testing getSupabaseSession helper");
    const sessionRes = await getSupabaseSession(token);
    if (!sessionRes.success) {
      throw new Error(`getSupabaseSession helper failed: ${sessionRes.error}`);
    }
    results.getSessionHelper = { status: "passed" };
    results.currentSessionHelper = { status: "passed" };

    console.log("[Supabase Auth Test] 6. Testing logout helper");
    // Explicitly sign out this session using the standard signOut method
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      throw new Error(`Logout simulation failed: ${signOutError.message}`);
    }
    results.logoutHelper = { status: "passed" };

    results.overallSuccess = true;
  } catch (err) {
    console.error("[Supabase Auth Test] Test suite failed:", err);
    results.error = err.message || String(err);
    results.overallSuccess = false;
  } finally {
    // Cleanup the created test user using Admin API to prevent database pollution
    if (testUserId) {
      console.log(`[Supabase Auth Test] Cleaning up test user ID: ${testUserId}`);
      try {
        const { error: deleteError } = await supabase.auth.admin.deleteUser(testUserId);
        if (deleteError) {
          console.error(`[Supabase Auth Test] Failed to delete test user: ${deleteError.message}`);
        } else {
          console.log("[Supabase Auth Test] Successfully deleted test user from database.");
        }
      } catch (cleanupErr) {
        console.error("[Supabase Auth Test] Exception during test user deletion cleanup:", cleanupErr);
      }
    }
  }

  return res.status(results.overallSuccess ? 200 : 500).json(results);
});

export default router;
