import crypto from "crypto";
import supabase from "../config/supabase.js";
import { uploadFile, getPublicUrl } from "../services/supabaseStorageService.js";

const buildResumeDownloadUrl = (resume) => {
  const payload = encodeURIComponent(
    JSON.stringify({
      title: resume.title,
      template: resume.template,
      data: resume.data,
    })
  );
  return `data:application/json;charset=utf-8,${payload}`;
};

const handleProfilePhotoAndSync = async (req) => {
  if (!req.body.data) return;

  const personalDetails = req.body.data.personalDetails;
  if (!personalDetails) return;

  console.log("[Profile Sync] Started profile sync for user ID:", req.user.id);
  console.log("[Profile Sync] Received personal details:", {
    fullName: personalDetails.fullName,
    email: personalDetails.email,
    phone: personalDetails.phone,
    location: personalDetails.location,
    avatarLength: personalDetails.avatar ? personalDetails.avatar.length : 0,
  });

  let avatarUrl = personalDetails.avatar;

  // Check if avatar is base64 string
  if (avatarUrl && avatarUrl.startsWith("data:image/")) {
    console.log("[Profile Photo Save] Detected base64 image data. Processing upload...");
    const mimeTypeMatch = avatarUrl.match(/^data:([^;]+);base64,/);
    if (mimeTypeMatch) {
      const mimeType = mimeTypeMatch[1];
      const extension = mimeType.split("/")[1] || "png";
      const base64Content = avatarUrl.replace(/^data:[^;]+;base64,/, "");
      const buffer = Buffer.from(base64Content, "base64");

      const fileName = `profile-${req.user.id}-${Date.now()}.${extension}`;
      const bucket = "profile-images";

      console.log(`[Profile Photo Save] Uploading file '${fileName}' to bucket '${bucket}'`);
      const uploadResult = await uploadFile(bucket, fileName, buffer, {
        contentType: mimeType,
        upsert: true,
      });

      console.log("[Profile Photo Save] Supabase upload response:", uploadResult);
      if (uploadResult.success) {
        const publicUrlResult = getPublicUrl(bucket, fileName);
        console.log("[Profile Photo Save] Public URL retrieval response:", publicUrlResult);
        if (publicUrlResult.success) {
          avatarUrl = publicUrlResult.publicUrl;
          personalDetails.avatar = avatarUrl;
        } else {
          console.error("[Profile Photo Save] Failed to get public URL:", publicUrlResult.error);
        }
      } else {
        console.error("[Profile Photo Save] Failed to upload image:", uploadResult.error);
        throw new Error("Profile photo not saved");
      }
    }
  }

  // Update User document in Supabase
  const { data: user } = await supabase
    .from("users")
    .select("*")
    .eq("id", req.user.id)
    .maybeSingle();

  if (user) {
    const updateFields = {};
    if (personalDetails.fullName && personalDetails.fullName !== user.name) {
      updateFields.name = personalDetails.fullName;
    }
    if (personalDetails.phone && personalDetails.phone !== user.phone) {
      updateFields.phone = personalDetails.phone;
    }
    if (personalDetails.location && personalDetails.location !== user.location) {
      updateFields.location = personalDetails.location;
    }
    if (avatarUrl && avatarUrl !== user.avatar) {
      updateFields.avatar = avatarUrl;
      updateFields.profile_photo = avatarUrl;
    }

    if (Object.keys(updateFields).length > 0) {
      const { error: updateErr } = await supabase
        .from("users")
        .update(updateFields)
        .eq("id", req.user.id);

      if (updateErr) {
        console.error("[Profile Sync Error]:", updateErr.message);
      } else {
        console.log("[Profile Sync] Database update completed successfully:", updateFields);
      }
    }
  }
};

export const createResume = async (req, res) => {
  try {
    console.log("[createResume] request body:", req.body);
    await handleProfilePhotoAndSync(req);

    const id = crypto.randomUUID();
    const resumeData = {
      id,
      user_id: req.user.id,
      title: req.body.title || "Untitled Resume",
      template: req.body.template || "classic",
      data: req.body.data || {},
    };
    resumeData.resume_url = buildResumeDownloadUrl(resumeData);
    resumeData.pdf_url = resumeData.resume_url;

    const { data: resume, error } = await supabase
      .from("resumes")
      .insert(resumeData)
      .select()
      .single();

    if (error) throw error;

    const mapped = {
      ...resume,
      _id: resume.id,
      userId: resume.user_id,
      resumeUrl: resume.resume_url,
      pdfUrl: resume.pdf_url,
      uploadedAt: resume.uploaded_at,
    };

    console.log("[createResume] Returning success response.");
    res.status(201).json({ success: true, message: "Resume draft saved", resume: mapped });
  } catch (error) {
    console.error("[createResume] Error occurred:", error);
    if (error.message === "Profile photo not saved") {
      res.status(400).json({ success: false, message: "Profile photo not saved" });
    } else {
      res.status(500).json({ success: false, message: error.message || "Failed to create resume" });
    }
  }
};

export const getResumeById = async (req, res) => {
  try {
    const { data: resume, error } = await supabase
      .from("resumes")
      .select("*")
      .eq("id", req.params.resumeId)
      .maybeSingle();

    if (error) throw error;
    if (!resume) return res.status(404).json({ message: "Resume not found" });

    const mapped = {
      ...resume,
      _id: resume.id,
      userId: resume.user_id,
      resumeUrl: resume.resume_url,
      pdfUrl: resume.pdf_url,
      uploadedAt: resume.uploaded_at,
    };

    res.status(200).json({ resume: mapped });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch resume" });
  }
};

export const updateResume = async (req, res) => {
  try {
    console.log("[updateResume] request body:", req.body);
    await handleProfilePhotoAndSync(req);

    const resumeData = {
      title: req.body.title,
      template: req.body.template,
      data: req.body.data,
      uploaded_at: new Date().toISOString(),
    };
    resumeData.resume_url = buildResumeDownloadUrl({
      title: req.body.title,
      template: req.body.template,
      data: req.body.data,
    });
    resumeData.pdf_url = resumeData.resume_url;

    const { data: resume, error } = await supabase
      .from("resumes")
      .update(resumeData)
      .eq("id", req.params.resumeId)
      .eq("user_id", req.user.id)
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!resume) return res.status(404).json({ success: false, message: "Resume not found" });

    const mapped = {
      ...resume,
      _id: resume.id,
      userId: resume.user_id,
      resumeUrl: resume.resume_url,
      pdfUrl: resume.pdf_url,
      uploadedAt: resume.uploaded_at,
    };

    console.log("[updateResume] Returning success response.");
    res.status(200).json({ success: true, message: "Resume updated", resume: mapped });
  } catch (error) {
    console.error("[updateResume] Error occurred:", error);
    if (error.message === "Profile photo not saved") {
      res.status(400).json({ success: false, message: "Profile photo not saved" });
    } else {
      res.status(500).json({ success: false, message: error.message || "Failed to update resume" });
    }
  }
};

export const uploadResume = async (req, res) => {
  try {
    const { userId } = req.body;
    const resumeFile = req.file;

    if (!resumeFile || !userId) {
      return res.status(400).json({ message: "Resume file and userId are required" });
    }

    const id = crypto.randomUUID();
    const { data: resume, error } = await supabase
      .from("resumes")
      .insert({
        id,
        user_id: userId,
        title: req.body.title || "My Resume",
        resume_url: resumeFile.path,
        pdf_url: resumeFile.path,
        cloudinary_id: resumeFile.filename,
      })
      .select()
      .single();

    if (error) throw error;

    const mapped = {
      ...resume,
      _id: resume.id,
      userId: resume.user_id,
      resumeUrl: resume.resume_url,
      pdfUrl: resume.pdf_url,
      uploadedAt: resume.uploaded_at,
    };

    res.status(201).json({ message: "Resume uploaded successfully", resume: mapped });
  } catch (error) {
    console.error("Error uploading resume:", error);
    res.status(500).json({ message: "Failed to upload resume" });
  }
};

export const getResumes = async (req, res) => {
  try {
    const { userId } = req.params;

    const { data: resumes, error } = await supabase
      .from("resumes")
      .select("*")
      .eq("user_id", userId)
      .order("uploaded_at", { ascending: false });

    if (error) throw error;

    const mapped = resumes.map((resume) => ({
      ...resume,
      _id: resume.id,
      userId: resume.user_id,
      resumeUrl: resume.resume_url,
      pdfUrl: resume.pdf_url,
      uploadedAt: resume.uploaded_at,
    }));

    res.status(200).json({ resumes: mapped });
  } catch (error) {
    console.error("Error fetching resumes:", error);
    res.status(500).json({ message: "Failed to fetch resumes" });
  }
};

export const deleteResume = async (req, res) => {
  try {
    const { resumeId } = req.params;

    const { data: resume, error } = await supabase
      .from("resumes")
      .delete()
      .eq("id", resumeId)
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!resume) {
      return res.status(404).json({ message: "Resume not found" });
    }

    res.status(200).json({ message: "Resume deleted successfully" });
  } catch (error) {
    console.error("Error deleting resume:", error);
    res.status(500).json({ message: "Failed to delete resume" });
  }
};

export const setPrimaryResume = async (req, res) => {
  try {
    const { resumeId, userId } = req.body;

    const { error: clearError } = await supabase
      .from("resumes")
      .update({ is_primary: false })
      .eq("user_id", userId);

    if (clearError) throw clearError;

    const { data: resume, error: setErr } = await supabase
      .from("resumes")
      .update({ is_primary: true })
      .eq("id", resumeId)
      .select()
      .single();

    if (setErr) throw setErr;

    const mapped = {
      ...resume,
      _id: resume.id,
      userId: resume.user_id,
      resumeUrl: resume.resume_url,
      pdfUrl: resume.pdf_url,
      uploadedAt: resume.uploaded_at,
    };

    res.status(200).json({ message: "Primary resume updated", resume: mapped });
  } catch (error) {
    console.error("Error setting primary resume:", error);
    res.status(500).json({ message: "Failed to set primary resume" });
  }
};
