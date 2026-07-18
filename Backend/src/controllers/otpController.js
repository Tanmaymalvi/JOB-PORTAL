import dotenv from "dotenv";
dotenv.config();

import crypto from "crypto";
import { Resend } from "resend";
import supabase from "../config/supabase.js";

const resend = new Resend(process.env.RESEND_API_KEY);

// ================= SEND OTP =================

export const sendOTP = async (req, res) => {
  console.log("START SEND OTP");

  try {
    const { email, purpose } = req.body;

    if (!email || !purpose) {
      return res.status(400).json({
        success: false,
        message: "Email and purpose are required",
      });
    }

    const lowerEmail = email.toLowerCase();

    // ================= USER CHECK =================

    const { data: exists } = await supabase
      .from("users")
      .select("id")
      .eq("email", lowerEmail)
      .maybeSingle();

    if (purpose === "registration") {
      if (exists) {
        return res.status(400).json({
          success: false,
          message: "User already exists",
        });
      }
    } else if (purpose === "password-reset" || purpose === "login") {
      if (!exists) {
        return res.status(404).json({
          success: false,
          message: "No account found with this email",
        });
      }
      console.log("User Found");
    }

    // ================= GENERATE OTP =================

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    console.log("OTP Generated");

    // Delete existing OTPs for the same email and purpose
    await supabase
      .from("otps")
      .delete()
      .eq("email", lowerEmail)
      .eq("purpose", purpose);

    // ================= SAVE OTP =================

    const { error: insertError } = await supabase
      .from("otps")
      .insert({
        id: crypto.randomUUID(),
        email: lowerEmail,
        otp,
        purpose,
        expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        verified: false,
      });

    if (insertError) {
      console.error("Supabase Insert Error:", insertError);
      throw insertError;
    }

    console.log("OTP Saved");

    // ================= SEND EMAIL =================

    console.log("Sending Email");

    const { data, error: sendError } = await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: lowerEmail,
      subject: "CareerNest OTP Verification",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #0f172a; margin-top: 0;">CareerNest</h2>
          <p style="color: #334155; font-size: 16px;">Your OTP is:</p>
          <div style="background-color: #f1f5f9; padding: 15px; border-radius: 6px; text-align: center; margin: 20px 0;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #0284c7;">${otp}</span>
          </div>
          <p style="color: #64748b; font-size: 14px;">Valid for 5 minutes.</p>
          <p style="color: #ef4444; font-weight: 500; font-size: 14px;">Do not share this OTP.</p>
        </div>
      `,
      text: `CareerNest\n\nYour OTP is:\n\n${otp}\n\nValid for 5 minutes.\n\nDo not share this OTP.`
    });

    if (sendError) {
      console.error("Resend API Error details:", sendError);
      throw sendError;
    }

    console.log("Email Sent Successfully");

    return res.status(200).json({
      success: true,
      message: "OTP sent successfully",
    });

  } catch (error) {
    console.log("Error Sending Email");
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to send OTP",
      error: error.message,
    });
  }
};

// ================= VERIFY OTP =================

export const verifyOTP = async (req, res) => {
  try {
    const { email, otp, purpose } = req.body;

    if (!email || !otp || !purpose) {
      return res.status(400).json({
        success: false,
        message: "Email, OTP and purpose are required",
      });
    }

    const lowerEmail = email.toLowerCase();

    const { data: otpRecord } = await supabase
      .from("otps")
      .select("*")
      .eq("email", lowerEmail)
      .eq("otp", String(otp))
      .eq("purpose", purpose)
      .maybeSingle();

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP",
      });
    }

    if (Date.now() > new Date(otpRecord.expires_at).getTime()) {
      await supabase
        .from("otps")
        .delete()
        .eq("id", otpRecord.id);

      return res.status(400).json({
        success: false,
        message: "OTP expired",
      });
    }

    const { error: updateError } = await supabase
      .from("otps")
      .update({
        verified: true,
      })
      .eq("id", otpRecord.id);

    if (updateError) throw updateError;

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully",
    });

  } catch (error) {
    console.error("VERIFY OTP ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to verify OTP",
      error: error.message,
    });
  }
};