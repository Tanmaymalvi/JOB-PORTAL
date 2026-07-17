import supabase from "../config/supabase.js";

export const analytics = async (req, res) => {
  try {
    const [usersCount, companiesCount, jobsCount, appsCount] = await Promise.all([
      supabase.from("users").select("id", { count: "exact", head: true }),
      supabase.from("companies").select("id", { count: "exact", head: true }),
      supabase.from("jobs").select("id", { count: "exact", head: true }),
      supabase.from("applications").select("id", { count: "exact", head: true }),
    ]);

    if (usersCount.error) throw usersCount.error;
    if (companiesCount.error) throw companiesCount.error;
    if (jobsCount.error) throw jobsCount.error;
    if (appsCount.error) throw appsCount.error;

    res.json({
      users: usersCount.count || 0,
      companies: companiesCount.count || 0,
      jobs: jobsCount.count || 0,
      applications: appsCount.count || 0,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to fetch analytics" });
  }
};

export const listUsers = async (req, res) => {
  try {
    const { data: users, error } = await supabase
      .from("users")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const mapped = users.map(({ password, ...rest }) => ({
      ...rest,
      _id: rest.id,
    }));

    res.json(mapped);
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to list users" });
  }
};

export const toggleUserStatus = async (req, res) => {
  try {
    const { data: user, error: fetchErr } = await supabase
      .from("users")
      .select("*")
      .eq("id", req.params.id)
      .maybeSingle();

    if (fetchErr || !user) {
      return res.status(404).json({ message: "User not found" });
    }

    const newStatus = user.status === "active" ? "suspended" : "active";

    const { data: updated, error: updateErr } = await supabase
      .from("users")
      .update({ status: newStatus })
      .eq("id", req.params.id)
      .select()
      .single();

    if (updateErr) throw updateErr;

    res.json({
      ...updated,
      _id: updated.id,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to toggle user status" });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { data: user, error } = await supabase
      .from("users")
      .delete()
      .eq("id", req.params.id)
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to delete user" });
  }
};

export const deleteCompany = async (req, res) => {
  try {
    const { data: company, error } = await supabase
      .from("companies")
      .delete()
      .eq("id", req.params.id)
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }
    res.json({ message: "Company deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to delete company" });
  }
};
