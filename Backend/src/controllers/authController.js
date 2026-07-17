import crypto from "crypto";
import bcrypt from "bcryptjs";
import supabase from "../config/supabase.js";
import generateToken from "../utils/generateToken.js";
import { verifySupabaseToken } from "../services/supabaseAuthService.js";

// User response helper
const userResponse = (user) => ({
  id: user.id,
  _id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  skills: user.skills || [],
  phone: user.phone || "",
  location: user.location || "",
  avatar: user.avatar || "",
  profilePhoto: user.profile_photo || "",
  resume: user.resume || "",
});

// ================= REGISTER =================

export const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email, and password are required",
      });
    }

    // Check if user already exists
    const { data: exists } = await supabase
      .from("users")
      .select("id")
      .eq("email", email.toLowerCase())
      .maybeSingle();

    if (exists) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    // Check if OTP verified
    const { data: verifiedOtp } = await supabase
      .from("otps")
      .select("*")
      .eq("email", email.toLowerCase())
      .eq("purpose", "registration")
      .eq("verified", true)
      .maybeSingle();

    if (!verifiedOtp || Date.now() > new Date(verifiedOtp.expires_at).getTime()) {
      return res.status(400).json({
        message: "Please verify your email OTP before creating an account",
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user in Supabase
    const id = crypto.randomUUID();
    const { data: user, error: createError } = await supabase
      .from("users")
      .insert({
        id,
        name,
        email: email.toLowerCase(),
        password: hashedPassword,
        role: role?.toLowerCase() || "student",
        auth_provider: "local",
        is_verified: true,
      })
      .select()
      .single();

    if (createError || !user) {
      throw new Error(createError?.message || "Failed to create user");
    }

    generateToken(res, user.id);

    // Delete registration OTPs
    await supabase
      .from("otps")
      .delete()
      .eq("email", email.toLowerCase())
      .eq("purpose", "registration");

    return res.status(201).json({
      success: true,
      user: userResponse(user),
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

// ================= LOGIN =================

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const { data: user, error: fetchError } = await supabase
      .from("users")
      .select("*")
      .eq("email", email.toLowerCase())
      .maybeSingle();

    if (fetchError) {
      console.error("[Login] Supabase fetch error:", fetchError.message);
      return res.status(500).json({ message: "Database error" });
    }

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Migrated users (from MongoDB) may have no password stored
    if (!user.password) {
      if (user.role === "admin") {
        try {
          const salt = await bcrypt.genSalt(10);
          const hashedPassword = await bcrypt.hash(password, salt);
          
          await supabase
            .from("users")
            .update({ password: hashedPassword })
            .eq("id", user.id);
            
          await supabase.auth.admin.updateUserById(user.id, { password });
          
          user.password = hashedPassword;
        } catch (updateErr) {
          console.error("[Login] Failed to initialize admin password:", updateErr);
          return res.status(500).json({ message: "Failed to initialize admin password" });
        }
      } else {
        return res.status(401).json({
          message: "This account was imported and has no password set. Please use OTP Login or reset your password via Forgot Password.",
          noPassword: true,
        });
      }
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    generateToken(res, user.id);

    return res.status(200).json({
      success: true,
      user: userResponse(user),
    });
  } catch (error) {
    console.error("[Login] Unexpected error:", error);
    return res.status(500).json({ message: error.message });
  }
};

export const otpLogin = async (req, res) => {
  try {
    const { email } = req.body;

    const { data: verifiedOtp } = await supabase
      .from("otps")
      .select("*")
      .eq("email", email.toLowerCase())
      .eq("purpose", "login")
      .eq("verified", true)
      .maybeSingle();

    if (!verifiedOtp || Date.now() > new Date(verifiedOtp.expires_at).getTime()) {
      return res.status(400).json({ message: "Please verify login OTP first" });
    }

    const { data: user } = await supabase
      .from("users")
      .select("*")
      .eq("email", email.toLowerCase())
      .maybeSingle();

    if (!user) {
      return res.status(404).json({ message: "No account found with this email" });
    }

    generateToken(res, user.id);

    // Delete login OTPs
    await supabase
      .from("otps")
      .delete()
      .eq("email", email.toLowerCase())
      .eq("purpose", "login");

    return res.status(200).json({
      success: true,
      user: userResponse(user),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// ================= LOGOUT =================

export const logout = (req, res) => {
  res.cookie("jwt", "", {
    httpOnly: true,
    expires: new Date(0),
  });

  res.status(200).json({
    message: "Logged out successfully",
  });
};

// ================= CURRENT USER =================

export const me = async (req, res) => {
  res.status(200).json(userResponse(req.user));
};

// ================= RESET PASSWORD =================

export const resetPassword = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and new password are required" });
    }

    const { data: verifiedOtp } = await supabase
      .from("otps")
      .select("*")
      .eq("email", email.toLowerCase())
      .eq("purpose", "password-reset")
      .eq("verified", true)
      .maybeSingle();

    if (!verifiedOtp || Date.now() > new Date(verifiedOtp.expires_at).getTime()) {
      return res.status(400).json({ message: "Please verify password reset OTP first" });
    }

    const { data: user } = await supabase
      .from("users")
      .select("*")
      .eq("email", email.toLowerCase())
      .maybeSingle();

    if (!user) {
      return res.status(404).json({ message: "No account found with this email" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const { error: updateError } = await supabase
      .from("users")
      .update({ password: hashedPassword })
      .eq("id", user.id);

    if (updateError) throw updateError;

    // Delete password reset OTPs
    await supabase
      .from("otps")
      .delete()
      .eq("email", email.toLowerCase())
      .eq("purpose", "password-reset");

    res.status(200).json({ message: "Password reset successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const supabaseLogin = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ success: false, message: "Supabase Auth token is required" });
    }

    console.log("[Supabase OAuth Backend Login] Verifying token with Supabase...");
    const verifyRes = await verifySupabaseToken(token);
    console.log("[Supabase OAuth Backend Login] Verification result success:", verifyRes.success);
    if (!verifyRes.success || !verifyRes.user) {
      return res.status(401).json({ success: false, message: verifyRes.error || "Invalid Supabase token" });
    }

    const sbUser = verifyRes.user;
    const email = sbUser.email;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email not found in Supabase Auth user record" });
    }

    // Find user in Supabase users table by email or id
    let { data: user } = await supabase
      .from("users")
      .select("*")
      .or(`email.eq.${email.toLowerCase()},id.eq.${sbUser.id}`)
      .maybeSingle();

    if (user) {
      console.log(`[Supabase OAuth Backend Login] Found existing user ${user.id}.`);
    } else {
      console.log(`[Supabase OAuth Backend Login] Creating new user for ${email}...`);
      const name = sbUser.user_metadata?.full_name || sbUser.user_metadata?.name || "OAuth User";
      const avatar = sbUser.user_metadata?.avatar_url || sbUser.user_metadata?.picture || "";
      
      const { data: newUser, error: createError } = await supabase
        .from("users")
        .insert({
          id: sbUser.id,
          name,
          email: email.toLowerCase(),
          avatar,
          profile_photo: avatar,
          role: "student",
          auth_provider: sbUser.app_metadata.provider || "google",
          is_verified: true
        })
        .select()
        .single();

      if (createError) throw createError;
      user = newUser;
    }

    generateToken(res, user.id);
    console.log(`[Supabase OAuth Backend Login] Successfully authenticated user ${user.id} on Backend. Returning details.`);

    return res.status(200).json({
      success: true,
      user: userResponse(user),
    });
  } catch (error) {
    console.error("[Supabase OAuth Backend Login Error]:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
