import supabase from "../config/supabase.js";

/**
 * Verifies a Supabase access token (JWT) passed from the frontend client.
 * 
 * @param {string} token - The access token JWT from the client.
 * @returns {Promise<{success: boolean, user?: any, error?: string}>} Success status, user data, or error message.
 */
export const verifySupabaseToken = async (token) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    if (!token) {
      throw new Error("Access token is required for verification");
    }

    // getUser automatically contacts Supabase to verify the token signature and expiration
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error) throw error;

    return { success: true, user };
  } catch (error) {
    console.error("[Supabase Auth Service] verifySupabaseToken error:", error);
    return { success: false, error: error.message || String(error) };
  }
};

/**
 * Retrieves the user profile associated with a Supabase JWT token.
 * 
 * @param {string} token - The access token JWT from the client.
 * @returns {Promise<{success: boolean, user?: any, error?: string}>} Success status, user data, or error message.
 */
export const getSupabaseUser = async (token) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    if (!token) {
      throw new Error("Access token is required");
    }

    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error) throw error;

    return { success: true, user };
  } catch (error) {
    console.error("[Supabase Auth Service] getSupabaseUser error:", error);
    return { success: false, error: error.message || String(error) };
  }
};

/**
 * Retrieves session container details for a Supabase JWT token.
 * Since the Node.js backend does not maintain persistent session state,
 * this verifies the token and builds a mock session representation.
 * 
 * @param {string} token - The access token JWT from the client.
 * @returns {Promise<{success: boolean, session?: any, error?: string}>} Success status, session representation, or error message.
 */
export const getSupabaseSession = async (token) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    if (!token) {
      throw new Error("Access token is required");
    }

    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error) throw error;

    return {
      success: true,
      session: {
        access_token: token,
        token_type: "bearer",
        user,
      },
    };
  } catch (error) {
    console.error("[Supabase Auth Service] getSupabaseSession error:", error);
    return { success: false, error: error.message || String(error) };
  }
};
