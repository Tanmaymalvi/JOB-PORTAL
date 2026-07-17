import crypto from "crypto";
import supabase from "../config/supabase.js";

export const listJobs = async (req, res) => {
  try {
    const { search, location, status = "active" } = req.query;
    let builder = supabase
      .from("jobs")
      .select("*, company:companies(name, logo, location, status)")
      .order("created_at", { ascending: false });

    if (status !== "all") {
      builder = builder.eq("status", status);
    }
    if (location) {
      builder = builder.ilike("location", `%${location}%`);
    }
    if (search) {
      builder = builder.or(`title.ilike.%${search}%,skills.cs.{${search}}`);
    }

    const { data: jobs, error } = await builder;
    if (error) throw error;

    const mapped = jobs.map((j) => ({
      ...j,
      _id: j.id,
      company: j.company ? { ...j.company, _id: j.company_id } : null,
      employer: j.employer_id,
      openPositions: j.open_positions,
      createdAt: j.created_at,
      updatedAt: j.updated_at,
    }));

    res.json(mapped);
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to fetch jobs" });
  }
};

export const getJob = async (req, res) => {
  try {
    const { data: job, error } = await supabase
      .from("jobs")
      .select("*, company:companies(name, logo, location, website, description)")
      .eq("id", req.params.id)
      .maybeSingle();

    if (error) throw error;
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    const mapped = {
      ...job,
      _id: job.id,
      company: job.company ? { ...job.company, _id: job.company_id } : null,
      employer: job.employer_id,
      openPositions: job.open_positions,
      createdAt: job.created_at,
      updatedAt: job.updated_at,
    };

    res.json(mapped);
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to fetch job" });
  }
};

export const createJob = async (req, res) => {
  try {
    const id = crypto.randomUUID();
    const { data: job, error: insertError } = await supabase
      .from("jobs")
      .insert({
        id,
        title: req.body.title,
        description: req.body.description,
        salary: req.body.salary,
        location: req.body.location,
        experience: req.body.experience,
        open_positions: req.body.openPositions || req.body.open_positions || 1,
        skills: req.body.skills || [],
        type: req.body.type || "Full-time",
        company_id: req.body.company_id || req.body.company,
        employer_id: req.user.id,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    // Send notifications to students
    const { data: students } = await supabase
      .from("users")
      .select("id")
      .eq("role", "student")
      .eq("status", "active")
      .limit(250);

    if (students && students.length) {
      const notifications = students.map((student) => ({
        id: crypto.randomUUID(),
        user_id: student.id,
        type: "job_posted",
        title: "New job posted",
        message: `${job.title} is now open for applications.`,
        related_id: job.id,
      }));

      await supabase.from("notifications").insert(notifications);
    }

    res.status(201).json({
      ...job,
      _id: job.id,
      employer: job.employer_id,
      openPositions: job.open_positions,
      createdAt: job.created_at,
      updatedAt: job.updated_at,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to create job" });
  }
};

export const updateJob = async (req, res) => {
  try {
    const updateData = {};
    if (req.body.title !== undefined) updateData.title = req.body.title;
    if (req.body.description !== undefined) updateData.description = req.body.description;
    if (req.body.salary !== undefined) updateData.salary = req.body.salary;
    if (req.body.location !== undefined) updateData.location = req.body.location;
    if (req.body.experience !== undefined) updateData.experience = req.body.experience;
    if (req.body.openPositions !== undefined) updateData.open_positions = req.body.openPositions;
    else if (req.body.open_positions !== undefined) updateData.open_positions = req.body.open_positions;
    if (req.body.skills !== undefined) updateData.skills = req.body.skills;
    if (req.body.type !== undefined) updateData.type = req.body.type;
    if (req.body.status !== undefined) updateData.status = req.body.status;

    const { data: job, error } = await supabase
      .from("jobs")
      .update(updateData)
      .eq("id", req.params.id)
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }
    res.json({
      ...job,
      _id: job.id,
      employer: job.employer_id,
      openPositions: job.open_positions,
      createdAt: job.created_at,
      updatedAt: job.updated_at,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to update job" });
  }
};

export const deleteJob = async (req, res) => {
  try {
    const { error } = await supabase
      .from("jobs")
      .delete()
      .eq("id", req.params.id);

    if (error) throw error;
    res.json({ message: "Job deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to delete job" });
  }
};
