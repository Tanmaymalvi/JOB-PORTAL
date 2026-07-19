import jwt from "jsonwebtoken";

const generateToken = (res, userId) => {
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

  const req = res.req;
  const isSecure = process.env.NODE_ENV === "production" || 
                   (req && (req.secure || req.headers["x-forwarded-proto"] === "https"));

  res.cookie("jwt", token, {
    httpOnly: true,
    secure: isSecure,
    sameSite: isSecure ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

export default generateToken;
