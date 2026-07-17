import crypto from "crypto";
import supabase from "../config/supabase.js";

export const applyToJob = async (req, res) => {
  try {
    const { jobId } = req.params;

    // Find job details
    const { data: job, error: jobError } = await supabase
      .from("jobs")
      .select("*, company:companies(*)")
      .eq("id", jobId)
      .maybeSingle();

    if (jobError || !job) {
      return res.status(404).json({ message: "Job not found" });
    }

    // Check if already applied
    const { data: existing } = await supabase
      .from("applications")
      .select("id")
      .eq("job_id", jobId)
      .eq("student_id", req.user.id)
      .maybeSingle();

    if (existing) {
      return res.status(409).json({ message: "You already applied for this job" });
    }

    // Determine the resume URL/path
    let studentResume = req.file?.path || req.body.resumeUrl;
    if (!studentResume) {
      // Look up primary resume in resumes table
      const { data: primary } = await supabase
        .from("resumes")
        .select("pdf_url")
        .eq("user_id", req.user.id)
        .eq("is_primary", true)
        .maybeSingle();
      studentResume = primary?.pdf_url || req.user.resume;
    }

    // If a new resume is uploaded, synchronize it to the student's profile (resumes and users tables)
    if (req.file) {
      const resumePath = req.file.path;
      
      // Update other resumes to is_primary = false
      await supabase
        .from("resumes")
        .update({ is_primary: false })
        .eq("user_id", req.user.id);
        
      // Insert new primary resume
      await supabase
        .from("resumes")
        .insert({
          id: crypto.randomUUID(),
          user_id: req.user.id,
          title: req.file.originalname || "Uploaded Resume",
          resume_url: resumePath,
          pdf_url: resumePath,
          is_primary: true,
          cloudinary_id: req.file.filename || null,
        });

      // Update users table's resume field
      await supabase
        .from("users")
        .update({ resume: resumePath })
        .eq("id", req.user.id);
    }

    // Create application
    const id = crypto.randomUUID();
    const { data: application, error: createError } = await supabase
      .from("applications")
      .insert({
        id,
        job_id: jobId,
        student_id: req.user.id,
        employer_id: job.employer_id,
        full_name: req.body.fullName || req.user.name,
        email: req.body.email || req.user.email,
        phone: req.body.phone || req.user.phone,
        resume: studentResume,
        cover_note: req.body.coverLetter || req.body.coverNote,
        portfolio_link: null, // Portfolio link removed completely
        status: "pending",
      })
      .select()
      .single();

    if (createError) throw createError;

    // Create notification for the student
    await supabase
      .from("notifications")
      .insert({
        id: crypto.randomUUID(),
        user_id: req.user.id,
        type: "application_submitted",
        title: "Application submitted",
        message: `Your application for ${job.title} was submitted successfully.`,
        related_id: application.id,
      });

    // Map camelCase fields for compatibility with frontend
    const mapped = {
      ...application,
      _id: application.id,
      job: application.job_id,
      student: application.student_id,
      employer: application.employer_id,
      fullName: application.full_name,
      coverNote: application.cover_note,
      portfolioLink: application.portfolio_link,
      createdAt: application.created_at,
      updatedAt: application.updated_at,
    };

    res.status(201).json(mapped);
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to submit application" });
  }
};

export const myApplications = async (req, res) => {
  try {
    const { data: applications, error } = await supabase
      .from("applications")
      .select("*, job:jobs(*, company:companies(name, logo, location))")
      .eq("student_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const mapped = applications.map((app) => ({
      ...app,
      _id: app.id,
      job: app.job
        ? {
            ...app.job,
            _id: app.job.id,
            company: app.job.company ? { ...app.job.company, _id: app.job.company_id } : null,
          }
        : null,
      student: app.student_id,
      employer: app.employer_id,
      fullName: app.full_name,
      coverNote: app.cover_note,
      portfolioLink: app.portfolio_link,
      createdAt: app.created_at,
      updatedAt: app.updated_at,
    }));

    res.json(mapped);
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to fetch applications" });
  }
};

export const employerApplications = async (req, res) => {
  try {
    const { data: applications, error } = await supabase
      .from("applications")
      .select("*, student:users!fk_applications_student(name, email, phone, resume), job:jobs(*, company:companies(name, logo, location))")
      .eq("employer_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const mapped = applications.map((app) => ({
      ...app,
      _id: app.id,
      student: app.student ? { ...app.student, _id: app.student_id } : app.student_id,
      job: app.job
        ? {
            ...app.job,
            _id: app.job.id,
            company: app.job.company ? { ...app.job.company, _id: app.job.company_id } : null,
          }
        : null,
      employer: app.employer_id,
      fullName: app.full_name,
      coverNote: app.cover_note,
      portfolioLink: app.portfolio_link,
      createdAt: app.created_at,
      updatedAt: app.updated_at,
    }));

    res.json(mapped);
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to fetch applications" });
  }
};

export const updateApplicationStatus = async (req, res) => {
  try {
    const { data: application, error: fetchError } = await supabase
      .from("applications")
      .select("*, job:jobs(title)")
      .eq("id", req.params.id)
      .maybeSingle();

    if (fetchError || !application) {
      return res.status(404).json({ message: "Application not found" });
    }

    const statusAliases = {
      "interview scheduled": "interview_scheduled",
      "on hold": "on_hold",
    };
    const nextStatus = statusAliases[req.body.status] || req.body.status;
    const allowedStatuses = ["pending", "reviewing", "shortlisted", "interview_scheduled", "on_hold", "accepted", "rejected", "withdrawn"];

    if (!allowedStatuses.includes(nextStatus)) {
      return res.status(400).json({ message: "Invalid application status" });
    }

    if (req.user.role === "student") {
      if (nextStatus !== "withdrawn" || application.student_id !== req.user.id) {
        return res.status(403).json({ message: "Students can only withdraw their own applications" });
      }
    } else if (application.employer_id !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const { data: updatedApp, error: updateError } = await supabase
      .from("applications")
      .update({ status: nextStatus })
      .eq("id", req.params.id)
      .select()
      .single();

    if (updateError) throw updateError;

    // Create status notification for candidate
    await supabase
      .from("notifications")
      .insert({
        id: crypto.randomUUID(),
        user_id: application.student_id,
        type: nextStatus === "accepted" ? "application_accepted" : nextStatus === "rejected" ? "application_rejected" : nextStatus === "interview_scheduled" ? "interview_scheduled" : "application_status",
        title: "Application status updated",
        message: `Your application status is now ${nextStatus.replace("_", " ")}.`,
        related_id: application.id,
      });

    const mapped = {
      ...updatedApp,
      _id: updatedApp.id,
      job: updatedApp.job_id,
      student: updatedApp.student_id,
      employer: updatedApp.employer_id,
      fullName: updatedApp.full_name,
      coverNote: updatedApp.cover_note,
      portfolioLink: updatedApp.portfolio_link,
      createdAt: updatedApp.created_at,
      updatedAt: updatedApp.updated_at,
    };

    res.json(mapped);
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to update status" });
  }
};
