import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Bookmark, Building2, CheckCircle2, MapPin } from "lucide-react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import JobCard from "../../components/JobCard/JobCard";
import { jobs } from "../../data/mockData";
import { Badge, Button, Container } from "../../components/ui";
import { jobsApi, resumesApi, savedJobsApi, applicationsApi, authApi } from "../../services/api";

import "./JobDetails.css";
const isMongoId = (value) => 
  /^[a-f\d]{24}$/i.test(value || "") || 
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value || "");
const getCompanyName = (job) => (typeof job.company === "object" ? job.company?.name : job.company) || "Company";
const getCompanyLogo = (job) => job.logo || getCompanyName(job).slice(0, 2).toUpperCase();

const JobDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const [job, setJob] = useState(() => jobs.find((item) => item.id === id));
  const [loading, setLoading] = useState(isMongoId(id));
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [hasApplied, setHasApplied] = useState(false);
  const [isReplacingResume, setIsReplacingResume] = useState(false);
  const [applicationForm, setApplicationForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    coverLetter: "",
    portfolioLink: "",
    resume: null,
  });

  useEffect(() => {
    const loadJob = async () => {
      if (!isMongoId(id)) {
        setJob(jobs.find((item) => item.id === id) || jobs[0]);
        setLoading(false);
        return;
      }

      try {
        const { data } = await jobsApi.get(id);
        setJob(data);

        // If user is a student, fetch their applications to check if they already applied
        if (user && user.role === "student") {
          try {
            const { data: apps } = await applicationsApi.mine();
            const alreadyApplied = apps.some(
              (app) => app.job_id === id || app.job?.id === id || app.job?._id === id
            );
            setHasApplied(alreadyApplied);
          } catch (appErr) {
            console.error("Error loading application status:", appErr);
          }
        }
      } catch (error) {
        toast.error(error.response?.data?.message || "Job not found");
      } finally {
        setLoading(false);
      }
    };

    loadJob();
  }, [id, user]);

  const similar = useMemo(() => {
    const currentId = job?._id || job?.id;
    return jobs.filter((item) => item.id !== currentId && item.category === job?.category).slice(0, 2);
  }, [job]);

  const handleApply = async () => {
    if (!user) {
      toast.error("Please login to apply");
      navigate("/login");
      return;
    }
    if (user.role !== "student") {
      toast.error("Only students can apply for jobs");
      return;
    }
    if (!isMongoId(id)) {
      toast.error("This job is not in the database. Browse real jobs to apply.");
      return;
    }

    // Auto-fetch the student's full profile from Supabase
    setProfileLoading(true);
    setIsReplacingResume(false);
    try {
      const meResponse = await authApi.me();
      const latestUser = meResponse.data?.user || meResponse.data || user;

      const userId = latestUser.id || latestUser._id;
      const { data } = await resumesApi.list(userId);
      const resumes = data.resumes || [];
      let primary = resumes.find((r) => r.isPrimary) || resumes[0] || null;

      const resumeData = primary?.data || {};
      const personal = resumeData.personalDetails || {};
      const education = resumeData.education || [];
      const skills = resumeData.skills || latestUser.skills || [];
      const experience = resumeData.experience || [];
      const resumeUrl = primary?.pdfUrl || latestUser.resume || "";
      const profilePhoto = personal.avatar || latestUser.profilePhoto || latestUser.avatar || "";

      // Resolve profile fields – prefer resume profile data, fall back to user record
      const fullName = personal.fullName || latestUser.name || "";
      const email = personal.email || latestUser.email || "";
      const phone = personal.phone || latestUser.phone || "";
      const location = personal.location || latestUser.location || "";

      // Validate that essential profile info is present
      if (!fullName || !email) {
        toast.error("Please complete your profile before applying.");
        navigate("/profile");
        return;
      }

      // Store fetched profile data for display in modal
      setProfileData({
        education,
        skills,
        experience,
        resumeUrl,
        profilePhoto,
        location,
        primaryResume: primary,
      });

      // Auto-fill the application form
      setApplicationForm({
        fullName,
        email,
        phone,
        coverLetter: "",
        portfolioLink: "",
        resume: null,
      });

      setShowApplyModal(true);
    } catch (error) {
      console.error("Error fetching profile for application:", error);
      toast.error("Could not load your profile. Please try again.");
    } finally {
      setProfileLoading(false);
    }
  };

  const submitApplication = async (event) => {
    event.preventDefault();

    if (isReplacingResume && !applicationForm.resume) {
      toast.error("Please upload a replacement resume file, or click 'Keep profile resume'.");
      return;
    }

    if (!profileData?.resumeUrl && !applicationForm.resume) {
      toast.error("Resume is mandatory before submitting. Please upload a resume file.");
      return;
    }

    try {
      const payload = new FormData();
      payload.append("fullName", applicationForm.fullName);
      payload.append("email", applicationForm.email);
      payload.append("phone", applicationForm.phone);
      payload.append("coverLetter", applicationForm.coverLetter);

      if (isReplacingResume && applicationForm.resume) {
        payload.append("resume", applicationForm.resume);
      } else if (profileData?.resumeUrl) {
        payload.append("resumeUrl", profileData.resumeUrl);
      }

      await jobsApi.apply(id, payload);
      toast.success("Application submitted successfully.");
      setShowApplyModal(false);
      setIsReplacingResume(false);
      setHasApplied(true);
      navigate("/applied-jobs");
    } catch (error) {
      const status = error.response?.status;
      const message = error.response?.data?.message || "Could not apply for this job";
      if (status === 409 || message.toLowerCase().includes("already")) {
        toast.error("You have already applied for this job.");
        setHasApplied(true);
        setShowApplyModal(false);
      } else {
        toast.error(message);
      }
    }
  };

  const handleSave = async () => {
    if (!user) {
      toast.error("Please login to save jobs");
      navigate("/login");
      return;
    }
    if (!isMongoId(id)) {
      toast.error("This job is not in the database. Browse real jobs to save.");
      return;
    }

    try {
      await savedJobsApi.save(id, user.id || user._id);
      toast.success("Job saved");
    } catch (error) {
      const message = error.response?.data?.message || "Could not save job";
      message.toLowerCase().includes("already") ? toast("This job is already saved") : toast.error(message);
    }
  };

  if (loading) {
    return (
      <section className="section-pad">
        <Container>
          <div className="glass rounded-3xl p-8 text-center">Loading job details...</div>
        </Container>
      </section>
    );
  }

  if (!job) {
    return (
      <section className="section-pad">
        <Container>
          <div className="glass rounded-3xl p-8 text-center">
            <h1 className="text-2xl font-bold text-slate-950 dark:text-white">Job not found</h1>
            <Button to="/jobs" className="mt-4">Browse jobs</Button>
          </div>
        </Container>
      </section>
    );
  }

  let resumeFilename = "";
  if (profileData?.resumeUrl) {
    if (profileData.resumeUrl.startsWith("data:")) {
      resumeFilename = profileData.primaryResume?.title ? `${profileData.primaryResume.title}.pdf` : "Profile Resume.pdf";
    } else {
      resumeFilename = profileData.resumeUrl.split(/[/\\]/).pop();
      if (/^\d{13}-/.test(resumeFilename)) {
        resumeFilename = resumeFilename.replace(/^\d{13}-/, "");
      }
    }
  }

  return (
    <section className="section-pad">
      <Container>
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <article className="glass rounded-3xl p-6 sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-950 text-white dark:bg-white dark:text-slate-950">{getCompanyLogo(job)}</div>
                <div>
                  <Badge>{job.type}</Badge>
                  <h1 className="mt-3 text-3xl font-extrabold text-slate-950 dark:text-white sm:text-5xl">{job.title}</h1>
                  <p className="mt-3 text-slate-600 dark:text-slate-300">{getCompanyName(job)} - {job.location} - {job.mode || job.type}</p>
                </div>
              </div>
              <button onClick={handleSave} className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-600 shadow dark:bg-white/10 dark:text-slate-200" aria-label="Save job">
                <Bookmark size={18} />
              </button>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-white p-4 dark:bg-white/10"><p className="text-sm text-slate-500">Salary</p><p className="font-bold">{job.salary}</p></div>
              <div className="rounded-2xl bg-white p-4 dark:bg-white/10"><p className="text-sm text-slate-500">Experience</p><p className="font-bold">{job.experience}</p></div>
              <div className="rounded-2xl bg-white p-4 dark:bg-white/10"><p className="text-sm text-slate-500">Openings</p><p className="font-bold">{job.openPositions || job.applicants || 1}</p></div>
            </div>

            <div className="mt-8">
              <h2 className="text-2xl font-bold text-slate-950 dark:text-white">Job description</h2>
              <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">{job.description}</p>
            </div>

            <div className="mt-8">
              <h2 className="text-2xl font-bold text-slate-950 dark:text-white">Requirements</h2>
              <ul className="mt-4 space-y-3">
                {(job.requirements || ["Relevant experience for this role", "Strong communication skills", "Ability to collaborate with teams"]).map((item) => (
                  <li key={item} className="flex gap-3 text-slate-600 dark:text-slate-300"><CheckCircle2 className="mt-1 text-teal-700" size={18} /> {item}</li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap gap-2">
              {(job.skills || []).map((skill) => <Badge key={skill} tone="slate">{skill}</Badge>)}
            </div>
          </article>

          <aside className="space-y-5">
            <div className="glass rounded-3xl p-6">
              {hasApplied ? (
                <Button disabled variant="secondary" className="w-full cursor-not-allowed">Applied</Button>
              ) : (
                <Button onClick={handleApply} className="w-full">Apply now</Button>
              )}
              <Button onClick={handleSave} variant="secondary" className="mt-3 w-full">Save job</Button>
            </div>
            <div className="glass rounded-3xl p-6">
              <h3 className="font-bold text-slate-950 dark:text-white">Company info</h3>
              <p className="mt-4 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><Building2 size={17} /> {getCompanyName(job)}</p>
              <p className="mt-3 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><MapPin size={17} /> {job.location}</p>
            </div>
          </aside>
        </div>

        <div className="mt-10">
          <h2 className="mb-5 text-2xl font-bold text-slate-950 dark:text-white">Similar jobs</h2>
          <div className="grid gap-5 md:grid-cols-2">
            {(similar.length ? similar : jobs.slice(0, 2)).map((item) => <JobCard key={item.id} job={item} compact />)}
          </div>
        </div>
      </Container>

      {profileLoading ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900 text-center">
            <p className="text-lg font-semibold text-slate-950 dark:text-white">Loading your profile...</p>
          </div>
        </div>
      ) : null}

      {showApplyModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4" role="dialog" aria-modal="true">
          <form onSubmit={submitApplication} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-center gap-4">
              {profileData?.profilePhoto ? (
                <img src={profileData.profilePhoto} alt="Profile" className="h-14 w-14 rounded-full object-cover border-2 border-teal-500" />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-white font-bold text-lg">
                  {applicationForm.fullName ? applicationForm.fullName.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2) : "ME"}
                </div>
              )}
              <div>
                <h2 className="text-2xl font-bold text-slate-950 dark:text-white">Apply for {job.title}</h2>
                {profileData?.location ? <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{profileData.location}</p> : null}
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label>
                <span className="text-sm font-semibold">Full Name</span>
                <input 
                  value={applicationForm.fullName} 
                  readOnly 
                  className="mt-2 min-h-11 w-full rounded-xl bg-slate-100 dark:bg-white/10 px-4 text-sm outline-none text-slate-500 cursor-not-allowed" 
                />
              </label>
              <label>
                <span className="text-sm font-semibold">Email</span>
                <input 
                  type="email" 
                  value={applicationForm.email} 
                  readOnly 
                  className="mt-2 min-h-11 w-full rounded-xl bg-slate-100 dark:bg-white/10 px-4 text-sm outline-none text-slate-500 cursor-not-allowed" 
                />
              </label>
              <label className="sm:col-span-2">
                <span className="text-sm font-semibold">Phone</span>
                <input 
                  value={applicationForm.phone || "No phone number added"} 
                  readOnly 
                  className="mt-2 min-h-11 w-full rounded-xl bg-slate-100 dark:bg-white/10 px-4 text-sm outline-none text-slate-500 cursor-not-allowed" 
                />
              </label>

              {/* Resume Selection */}
              <div className="sm:col-span-2">
                <span className="text-sm font-semibold">Resume</span>
                {profileData?.resumeUrl && !isReplacingResume ? (
                  <div className="mt-2 p-4 rounded-xl border border-teal-200 bg-teal-50/50 dark:border-teal-500/20 dark:bg-teal-950/20">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">Current Resume</span>
                    <div className="flex items-center gap-2 text-teal-800 dark:text-teal-200 font-semibold text-sm">
                      <CheckCircle2 size={16} className="text-teal-600 dark:text-teal-400" />
                      <span>✔ {resumeFilename}</span>
                    </div>
                    <div className="mt-3 flex gap-3">
                      <a 
                        href={profileData.resumeUrl.startsWith("data:") ? profileData.resumeUrl : `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/${profileData.resumeUrl}`} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-white hover:bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700 transition-all dark:border-teal-500/30 dark:bg-slate-900 dark:text-teal-300 dark:hover:bg-slate-800"
                      >
                        View Resume
                      </a>
                      <button 
                        type="button" 
                        onClick={() => setIsReplacingResume(true)} 
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition-all dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Replace Resume
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-2">
                    <input 
                      type="file" 
                      accept=".pdf,.doc,.docx" 
                      required={!profileData?.resumeUrl}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        setApplicationForm({ ...applicationForm, resume: file });
                      }} 
                      className="min-h-11 w-full rounded-xl bg-slate-100 px-4 py-2 text-sm dark:bg-white/10" 
                    />
                    {profileData?.resumeUrl && (
                      <button 
                        type="button" 
                        onClick={() => {
                          setIsReplacingResume(false);
                          setApplicationForm({ ...applicationForm, resume: null });
                        }} 
                        className="mt-2 text-xs text-slate-500 hover:text-slate-850 dark:hover:text-slate-200 underline font-semibold"
                      >
                        Keep profile resume
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Education summary from profile */}
              {profileData?.education?.length > 0 ? (
                <div className="sm:col-span-2 rounded-xl bg-slate-50 dark:bg-white/5 p-3">
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Education</span>
                  <div className="mt-1 space-y-1">
                    {profileData.education.map((edu, idx) => (
                      <p key={idx} className="text-sm text-slate-600 dark:text-slate-400">
                        {edu.degree && <span className="font-medium">{edu.degree}</span>}
                        {edu.branch ? ` in ${edu.branch}` : ""}
                        {edu.collegeName || edu.school ? ` — ${edu.collegeName || edu.school}` : ""}
                      </p>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Skills from profile */}
              {profileData?.skills?.length > 0 ? (
                <div className="sm:col-span-2 rounded-xl bg-slate-50 dark:bg-white/5 p-3">
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Skills</span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {profileData.skills.map((skill) => (
                      <Badge key={skill} tone="teal">{skill}</Badge>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Experience from profile */}
              {profileData?.experience?.length > 0 ? (
                <div className="sm:col-span-2 rounded-xl bg-slate-50 dark:bg-white/5 p-3">
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Experience</span>
                  <div className="mt-1 space-y-1">
                    {profileData.experience.map((exp, idx) => (
                      <p key={idx} className="text-sm text-slate-600 dark:text-slate-400">
                        <span className="font-medium">{exp.title}</span> at {exp.company}{exp.duration ? ` (${exp.duration})` : ""}
                      </p>
                    ))}
                  </div>
                </div>
              ) : null}

              <label className="sm:col-span-2">
                <span className="text-sm font-semibold">Cover Letter</span>
                <textarea value={applicationForm.coverLetter} onChange={(event) => setApplicationForm({ ...applicationForm, coverLetter: event.target.value })} rows={4} placeholder="Write a brief cover letter for this application (optional)" className="mt-2 w-full rounded-xl bg-slate-100 px-4 py-3 text-sm outline-none dark:bg-white/10" />
              </label>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button type="submit" className="flex-1">Submit application</Button>
              <Button type="button" onClick={() => setShowApplyModal(false)} variant="secondary" className="flex-1">Cancel</Button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
};

export default JobDetails;
