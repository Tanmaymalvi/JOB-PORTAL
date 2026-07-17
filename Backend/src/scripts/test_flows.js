import dotenv from "dotenv";
dotenv.config();

import supabase from "../config/supabase.js";
import crypto from "crypto";

const runTests = async () => {
  console.log("=== STARTING AUTOMATED FLOW VERIFICATION ===");
  let testStudentId = crypto.randomUUID();
  let testEmployerId = crypto.randomUUID();
  let testCompanyId = crypto.randomUUID();
  let testJobId = crypto.randomUUID();
  let testAppId = crypto.randomUUID();

  try {
    // 1. User/Student Registration Flow
    console.log("\n[1/6] Verifying Student Flow...");
    const studentEmail = `student_${Date.now()}@careernest-test.com`;
    const { data: student, error: studentErr } = await supabase
      .from("users")
      .insert({
        id: testStudentId,
        name: "Test Student",
        email: studentEmail,
        role: "student",
        status: "active",
        skills: ["React", "Node", "Postgres"],
      })
      .select()
      .single();

    if (studentErr) throw studentErr;
    console.log("✔ Student registered successfully:", student.email);

    // 2. User/Employer Registration Flow & Company Creation Flow
    console.log("\n[2/6] Verifying Employer & Company Flow...");
    const employerEmail = `employer_${Date.now()}@careernest-test.com`;
    const { data: employer, error: employerErr } = await supabase
      .from("users")
      .insert({
        id: testEmployerId,
        name: "Test Employer",
        email: employerEmail,
        role: "employer",
        status: "active",
      })
      .select()
      .single();

    if (employerErr) throw employerErr;
    console.log("✔ Employer registered successfully:", employer.email);

    const { data: company, error: companyErr } = await supabase
      .from("companies")
      .insert({
        id: testCompanyId,
        name: "Test Company Inc.",
        description: "Innovative Tech Solutions",
        owner: testEmployerId,
        status: "verified",
      })
      .select()
      .single();

    if (companyErr) throw companyErr;
    console.log("✔ Company created successfully:", company.name);

    // 3. Job Creation Flow & List/Search/Filter Flow
    console.log("\n[3/6] Verifying Job Flow...");
    const { data: job, error: jobErr } = await supabase
      .from("jobs")
      .insert({
        id: testJobId,
        title: "Staff Software Engineer",
        description: "We are looking for a backend specialist.",
        company_id: testCompanyId,
        employer_id: testEmployerId,
        salary: "150000",
        location: "Bengaluru, India",
        skills: ["Node", "Postgres"],
        status: "active",
      })
      .select()
      .single();

    if (jobErr) throw jobErr;
    console.log("✔ Job created successfully:", job.title);

    const { data: searchedJobs, error: searchErr } = await supabase
      .from("jobs")
      .select("*, company:companies(name)")
      .ilike("title", "%Staff%")
      .eq("status", "active");

    if (searchErr) throw searchErr;
    console.log(`✔ Job search/filters verified. Found ${searchedJobs.length} active jobs.`);

    // 4. Job Application & Status Flow
    console.log("\n[4/6] Verifying Application Flow...");
    const { data: application, error: appErr } = await supabase
      .from("applications")
      .insert({
        id: testAppId,
        job_id: testJobId,
        student_id: testStudentId,
        employer_id: testEmployerId,
        full_name: "Test Student Candidate",
        email: studentEmail,
        phone: "1234567890",
        cover_note: "Excited to apply!",
        status: "pending",
      })
      .select()
      .single();

    if (appErr) throw appErr;
    console.log("✔ Job application submitted successfully:", application.id);

    const { data: updatedApp, error: statusErr } = await supabase
      .from("applications")
      .update({ status: "interview_scheduled" })
      .eq("id", testAppId)
      .select()
      .single();

    if (statusErr) throw statusErr;
    console.log("✔ Application status update verified. New status:", updatedApp.status);

    // 5. Notifications Flow
    console.log("\n[5/6] Verifying Notifications Flow...");
    const { data: notification, error: notifErr } = await supabase
      .from("notifications")
      .insert({
        id: crypto.randomUUID(),
        user_id: testStudentId,
        type: "interview_scheduled",
        title: "Interview Scheduled",
        message: "Your interview has been scheduled.",
        related_id: testAppId,
        is_read: false,
      })
      .select()
      .single();

    if (notifErr) throw notifErr;
    console.log("✔ Notification creation verified:", notification.title);

    const { data: fetchNotif, error: listNotifErr } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", testStudentId);

    if (listNotifErr) throw listNotifErr;
    console.log(`✔ Notification list verified. Found ${fetchNotif.length} notifications.`);

    // 6. Dashboard Flow
    console.log("\n[6/6] Verifying Dashboard Flow...");
    const [jobsCountRes, companiesCountRes, usersCountRes] = await Promise.all([
      supabase.from("jobs").select("id", { count: "exact", head: true }).eq("status", "active"),
      supabase.from("companies").select("id", { count: "exact", head: true }).eq("status", "verified"),
      supabase.from("users").select("id", { count: "exact", head: true }),
    ]);

    if (jobsCountRes.error) throw jobsCountRes.error;
    if (companiesCountRes.error) throw companiesCountRes.error;
    if (usersCountRes.error) throw usersCountRes.error;

    console.log("✔ Dashboard metrics verified successfully.");
    console.log(`- Active Jobs count: ${jobsCountRes.count}`);
    console.log(`- Verified Companies count: ${companiesCountRes.count}`);
    console.log(`- Total Users count: ${usersCountRes.count}`);

    console.log("\n=== ALL FLOWS VERIFIED SUCCESSFULLY ===");
  } catch (err) {
    console.error("\n❌ FLOW VERIFICATION FAILED:", err.message || err);
    process.exitCode = 1;
  } finally {
    console.log("\nCleaning up test records from database...");
    await supabase.from("notifications").delete().eq("user_id", testStudentId);
    await supabase.from("applications").delete().eq("id", testAppId);
    await supabase.from("jobs").delete().eq("id", testJobId);
    await supabase.from("companies").delete().eq("id", testCompanyId);
    await supabase.from("users").delete().in("id", [testStudentId, testEmployerId]);
    console.log("✔ Database cleanup completed.");
  }
};

runTests();
