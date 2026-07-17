import supabase from "../config/supabase.js";

export const getStats = async (req, res) => {
  try {
    const [jobsCountRes, companiesCountRes, usersCountRes, appsCountRes, acceptedCountRes] =
      await Promise.all([
        supabase.from("jobs").select("id", { count: "exact", head: true }).eq("status", "active"),
        supabase.from("companies").select("id", { count: "exact", head: true }).eq("status", "verified"),
        supabase.from("users").select("id", { count: "exact", head: true }),
        supabase.from("applications").select("id", { count: "exact", head: true }),
        supabase.from("applications").select("id", { count: "exact", head: true }).eq("status", "accepted"),
      ]);

    if (jobsCountRes.error) throw jobsCountRes.error;
    if (companiesCountRes.error) throw companiesCountRes.error;
    if (usersCountRes.error) throw usersCountRes.error;
    if (appsCountRes.error) throw appsCountRes.error;
    if (acceptedCountRes.error) throw acceptedCountRes.error;

    const totalJobs = jobsCountRes.count || 0;
    const totalCompanies = companiesCountRes.count || 0;
    const totalUsers = usersCountRes.count || 0;
    const totalApplications = appsCountRes.count || 0;
    const acceptedApplications = acceptedCountRes.count || 0;

    // satisfactionRate = percentage of accepted applications out of total
    // Fall back to 98 if there is not enough data yet (< 10 applications)
    const satisfactionRate =
      totalApplications >= 10
        ? Math.min(99, Math.round((acceptedApplications / totalApplications) * 100))
        : 98;

    res.status(200).json({
      success: true,
      totalJobs,
      totalCompanies,
      totalUsers,
      satisfactionRate,
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch stats",
      // Graceful fallback values
      totalJobs: 0,
      totalCompanies: 0,
      totalUsers: 0,
      satisfactionRate: 98,
    });
  }
};
