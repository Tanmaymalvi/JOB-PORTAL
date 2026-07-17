import crypto from "crypto";
import supabase from "../config/supabase.js";

export const scheduleInterview = async (req, res) => {
  try {
    const { applicationId, userId, jobId, companyId, scheduledDate, type, meetingLink } = req.body;
    const id = crypto.randomUUID();

    const { data: interview, error } = await supabase
      .from("interviews")
      .insert({
        id,
        application_id: applicationId,
        user_id: userId,
        job_id: jobId,
        company_id: companyId,
        scheduled_date: scheduledDate,
        type: type || "video",
        meeting_link: meetingLink,
        status: "scheduled",
      })
      .select()
      .single();

    if (error) throw error;

    const mapped = {
      ...interview,
      applicationId: interview.application_id,
      userId: interview.user_id,
      jobId: interview.job_id,
      companyId: interview.company_id,
      scheduledDate: interview.scheduled_date,
      meetingLink: interview.meeting_link,
      createdAt: interview.created_at,
      updatedAt: interview.updated_at,
    };

    res.status(201).json({ message: "Interview scheduled", interview: mapped });
  } catch (error) {
    console.error("Error scheduling interview:", error);
    res.status(500).json({ message: "Failed to schedule interview" });
  }
};

export const getInterviews = async (req, res) => {
  try {
    const { userId } = req.params;

    const { data: interviews, error } = await supabase
      .from("interviews")
      .select("*, jobId:jobs(*), companyId:companies(*)")
      .eq("user_id", userId)
      .order("scheduled_date", { ascending: false });

    if (error) throw error;

    const mapped = interviews.map((i) => ({
      ...i,
      applicationId: i.application_id,
      userId: i.user_id,
      jobId: i.jobId,
      companyId: i.companyId,
      scheduledDate: i.scheduled_date,
      meetingLink: i.meeting_link,
      createdAt: i.created_at,
      updatedAt: i.updated_at,
    }));

    res.status(200).json({ interviews: mapped });
  } catch (error) {
    console.error("Error fetching interviews:", error);
    res.status(500).json({ message: "Failed to fetch interviews" });
  }
};

export const updateInterviewStatus = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const { status, feedback, rating } = req.body;

    const { data: interview, error } = await supabase
      .from("interviews")
      .update({ status, feedback, rating })
      .eq("id", interviewId)
      .select()
      .single();

    if (error) throw error;

    const mapped = {
      ...interview,
      applicationId: interview.application_id,
      userId: interview.user_id,
      jobId: interview.job_id,
      companyId: interview.company_id,
      scheduledDate: interview.scheduled_date,
      meetingLink: interview.meeting_link,
      createdAt: interview.created_at,
      updatedAt: interview.updated_at,
    };

    res.status(200).json({ message: "Interview status updated", interview: mapped });
  } catch (error) {
    console.error("Error updating interview:", error);
    res.status(500).json({ message: "Failed to update interview" });
  }
};

export const cancelInterview = async (req, res) => {
  try {
    const { interviewId } = req.params;

    const { data: interview, error } = await supabase
      .from("interviews")
      .update({ status: "cancelled" })
      .eq("id", interviewId)
      .select()
      .single();

    if (error) throw error;

    const mapped = {
      ...interview,
      applicationId: interview.application_id,
      userId: interview.user_id,
      jobId: interview.job_id,
      companyId: interview.company_id,
      scheduledDate: interview.scheduled_date,
      meetingLink: interview.meeting_link,
      createdAt: interview.created_at,
      updatedAt: interview.updated_at,
    };

    res.status(200).json({ message: "Interview cancelled", interview: mapped });
  } catch (error) {
    console.error("Error cancelling interview:", error);
    res.status(500).json({ message: "Failed to cancel interview" });
  }
};
