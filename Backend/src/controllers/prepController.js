import crypto from "crypto";
import supabase from "../config/supabase.js";

export const getExperiences = async (req, res) => {
  try {
    const { data: experiences, error } = await supabase
      .from("company_experiences")
      .select("*, user:users(name, email, avatar)")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const mapped = experiences.map((e) => ({
      ...e,
      _id: e.id,
      companyName: e.company_name,
      userId: e.user_id,
      user: e.user ? { _id: e.user_id, name: e.user.name, email: e.user.email, avatar: e.user.avatar } : null,
    }));

    res.json(mapped);
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to fetch experiences" });
  }
};

export const createExperience = async (req, res) => {
  try {
    const { companyName, role, difficulty, verdict, content } = req.body;
    if (!companyName || !role || !content) {
      return res.status(400).json({ message: "Company name, role, and details are required" });
    }

    const id = crypto.randomUUID();
    const { data: experience, error } = await supabase
      .from("company_experiences")
      .insert({
        id,
        company_name: companyName,
        role,
        difficulty: difficulty || "Medium",
        verdict: verdict || "Pending",
        content,
        user_id: req.user.id,
      })
      .select("*, user:users(name, email, avatar)")
      .single();

    if (error) throw error;

    const mapped = {
      ...experience,
      _id: experience.id,
      companyName: experience.company_name,
      userId: experience.user_id,
      user: experience.user ? { _id: experience.user_id, name: experience.user.name, email: experience.user.email, avatar: experience.user.avatar } : null,
    };

    res.status(201).json(mapped);
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to save experience" });
  }
};
