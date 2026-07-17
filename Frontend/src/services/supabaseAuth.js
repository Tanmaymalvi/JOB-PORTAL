import supabase from "../lib/supabase";

/**
 * Sign up a new user with email and password using Supabase Auth.
 * 
 * @param {string} email - The user's email address.
 * @param {string} password - The user's secure password.
 * @returns {Promise<{success: boolean, data?: any, error?: string}>} Success status, data payload, or error message.
 */
export const signUpWithEmail = async (email, password) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });
    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error("[Supabase Auth] signUpWithEmail error:", error);
    return { success: false, error: error.message || String(error) };
  }
};

/**
 * Sign in an existing user with email and password using Supabase Auth.
 * 
 * @param {string} email - The user's email address.
 * @param {string} password - The user's password.
 * @returns {Promise<{success: boolean, data?: any, error?: string}>} Success status, data payload, or error message.
 */
export const signInWithEmail = async (email, password) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error("[Supabase Auth] signInWithEmail error:", error);
    return { success: false, error: error.message || String(error) };
  }
};

/**
 * Sign out the currently logged-in user.
 * 
 * @returns {Promise<{success: boolean, error?: string}>} Success status or error message.
 */
export const signOutUser = async () => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error("[Supabase Auth] signOutUser error:", error);
    return { success: false, error: error.message || String(error) };
  }
};

/**
 * Retrieve the profile info of the currently authenticated Supabase user.
 * 
 * @returns {Promise<{success: boolean, user?: any, error?: string}>} Success status, user data, or error message.
 */
export const getCurrentUser = async () => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) throw error;
    return { success: true, user };
  } catch (error) {
    console.error("[Supabase Auth] getCurrentUser error:", error);
    return { success: false, error: error.message || String(error) };
  }
};

/**
 * Get the current Supabase session configuration.
 * 
 * @returns {Promise<{success: boolean, session?: any, error?: string}>} Success status, session details, or error message.
 */
export const getCurrentSession = async () => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    return { success: true, session };
  } catch (error) {
    console.error("[Supabase Auth] getCurrentSession error:", error);
    return { success: false, error: error.message || String(error) };
  }
};

/**
 * Force refresh the active Supabase session.
 * 
 * @returns {Promise<{success: boolean, session?: any, error?: string}>} Success status, session details, or error message.
 */
export const refreshSession = async () => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    const { data: { session }, error } = await supabase.auth.refreshSession();
    if (error) throw error;
    return { success: true, session };
  } catch (error) {
    console.error("[Supabase Auth] refreshSession error:", error);
    return { success: false, error: error.message || String(error) };
  }
};

/**
 * Sign in with an OAuth provider (e.g. Google or LinkedIn) using Supabase Auth.
 */
export const signInWithProvider = async (provider) => {
  try {
    if (!supabase) {
      throw new Error("Supabase client is not initialized");
    }
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/login?oauth=supabase`,
      },
    });
    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error(`[Supabase Auth] signInWithProvider ${provider} error:`, error);
    return { success: false, error: error.message || String(error) };
  }
};
