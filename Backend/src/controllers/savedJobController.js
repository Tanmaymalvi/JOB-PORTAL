import crypto from "crypto";
import supabase from "../config/supabase.js";

export const saveJob = async (req, res) => {
  try {
    const { userId, jobId } = req.body;

    // Check if already saved
    const { data: existingSave } = await supabase
      .from("saved_jobs")
      .select("id")
      .eq("user_id", userId)
      .eq("job_id", jobId)
      .maybeSingle();

    if (existingSave) {
      return res.status(400).json({ message: "Job already saved" });
    }

    const id = crypto.randomUUID();
    const { data: savedJob, error } = await supabase
      .from("saved_jobs")
      .insert({
        id,
        user_id: userId,
        job_id: jobId,
      })
      .select()
      .single();

    if (error) throw error;

    const mapped = {
      ...savedJob,
      _id: savedJob.id,
      userId: savedJob.user_id,
      jobId: savedJob.job_id,
      savedAt: savedJob.saved_at,
    };

    res.status(201).json({ message: "Job saved successfully", savedJob: mapped });
  } catch (error) {
    console.error("Error saving job:", error);
    res.status(500).json({ message: "Failed to save job" });
  }
};

export const getSavedJobs = async (req, res) => {
  try {
    const { userId } = req.params;

    const { data: savedJobs, error } = await supabase
      .from("saved_jobs")
      .select("*, jobId:jobs(*)")
      .eq("user_id", userId)
      .order("saved_at", { ascending: false });

    if (error) throw error;

    const mapped = savedJobs.map((sj) => ({
      ...sj,
      _id: sj.id,
      userId: sj.user_id,
      jobId: sj.jobId ? { ...sj.jobId, _id: sj.jobId.id } : null,
      savedAt: sj.saved_at,
    }));

    res.status(200).json({ savedJobs: mapped });
  } catch (error) {
    console.error("Error fetching saved jobs:", error);
    res.status(500).json({ message: "Failed to fetch saved jobs" });
  }
};

export const unsaveJob = async (req, res) => {
  try {
    const { userId, jobId } = req.params;

    const { error } = await supabase
      .from("saved_jobs")
      .delete()
      .eq("user_id", userId)
      .eq("job_id", jobId);

    if (error) throw error;

    res.status(200).json({ message: "Job unsaved successfully" });
  } catch (error) {
    console.error("Error unsaving job:", error);
    res.status(500).json({ message: "Failed to unsave job" });
  }
};

export const checkIfSaved = async (req, res) => {
  try {
    const { userId, jobId } = req.query;

    const { data: savedJob, error } = await supabase
      .from("saved_jobs")
      .select("id")
      .eq("user_id", userId)
      .eq("job_id", jobId)
      .maybeSingle();

    if (error) throw error;

    res.status(200).json({ isSaved: !!savedJob });
  } catch (error) {
    console.error("Error checking saved status:", error);
    res.status(500).json({ message: "Failed to check saved status" });
  }
};
