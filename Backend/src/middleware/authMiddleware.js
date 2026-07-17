import jwt from "jsonwebtoken";
import supabase from "../config/supabase.js";

const mongoIdToUuid = (id) => {
  if (!id) return null;
  const hex = String(id);
  if (hex.length !== 24) return id;
  return `00000000-${hex.substring(0, 4)}-${hex.substring(4, 8)}-${hex.substring(8, 12)}-${hex.substring(12)}`;
};

export const protect = async (req, res, next) => {
  try {
    const bearerToken = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.split(" ")[1]
      : null;
    const token = req.cookies?.jwt || bearerToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Not authorized, please login",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "JWT_SECRET is not configured",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = mongoIdToUuid(decoded.userId);

    // Fetch user from Supabase users table
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("*")
      .eq("id", userId)
      .single();

    if (userError || !user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    // Attach user profile with legacy compatible fields
    req.user = {
      ...user,
      _id: decoded.userId,
      authProvider: user.auth_provider,
      profilePhoto: user.profile_photo,
      isVerified: user.is_verified,
    };
    return next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid token",
    });
  }
};

export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Not authorized",
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden",
      });
    }

    next();
  };
