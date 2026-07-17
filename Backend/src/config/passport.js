import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import crypto from "crypto";
import supabase from "../config/supabase.js";

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID || "dummy-client-id-to-prevent-server-crash",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "dummy-client-secret-to-prevent-server-crash",
      callbackURL: process.env.GOOGLE_CALLBACK_URL || "http://localhost:5000/api/auth/google/callback",
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails[0]?.value;
        if (!email) {
          return done(new Error("No email found in Google profile"), null);
        }

        // Find existing user in Supabase
        const { data: user, error: fetchErr } = await supabase
          .from("users")
          .select("*")
          .eq("email", email.toLowerCase())
          .maybeSingle();

        if (fetchErr) return done(fetchErr, null);

        if (user) {
          // If the user registered locally first, we can optionally link it or just log them in.
          // Let's ensure the details match and update provider if not already set.
          if (user.auth_provider !== "google") {
            const updateFields = {
              auth_provider: "google",
              is_verified: true,
            };
            if (profile.photos?.[0]?.value && !user.avatar) {
              updateFields.avatar = profile.photos[0].value;
              updateFields.profile_photo = profile.photos[0].value;
            }

            const { data: updatedUser, error: updateErr } = await supabase
              .from("users")
              .update(updateFields)
              .eq("id", user.id)
              .select()
              .single();

            if (updateErr) return done(updateErr, null);
            return done(null, { ...updatedUser, _id: updatedUser.id });
          }
          return done(null, { ...user, _id: user.id });
        }

        // Create new user (Student by default)
        const id = crypto.randomUUID();
        const { data: newUser, error: createErr } = await supabase
          .from("users")
          .insert({
            id,
            name: profile.displayName || profile.name?.givenName || "Google User",
            email: email.toLowerCase(),
            avatar: profile.photos?.[0]?.value || "",
            profile_photo: profile.photos?.[0]?.value || "",
            role: "student",
            auth_provider: "google",
            is_verified: true,
            status: "active",
          })
          .select()
          .single();

        if (createErr) return done(createErr, null);
        return done(null, { ...newUser, _id: newUser.id });
      } catch (err) {
        return done(err, null);
      }
    }
  )
);

export default passport;
