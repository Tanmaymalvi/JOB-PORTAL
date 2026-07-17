import crypto from "crypto";
import supabase from "../config/supabase.js";

const defaultServices = [
  { name: "Resume Builder", description: "Create professional resumes with templates and downloads.", price: 0, category: "resume", features: ["ATS-ready sections", "Multiple templates", "Download support"], icon: "FileText", badge: "Free" },
  { name: "Resume Review", description: "Get expert feedback on structure, keywords, and presentation.", price: 1999, category: "resume", features: ["Expert comments", "Improvement checklist", "24-hour turnaround"], icon: "Award", badge: "Popular" },
  { name: "Resume Writing", description: "Work with a specialist to create an ATS-friendly resume.", price: 2499, category: "resume", features: ["Professional writer", "ATS optimization", "Two revisions"], icon: "FileText", badge: "Premium" },
  { name: "AI Mock Interview", description: "Practice role-specific interviews with instant feedback.", price: 999, category: "interview", features: ["Role-based questions", "Feedback report", "Readiness score"], icon: "Brain", badge: "Smart" },
  { name: "Priority Applicant", description: "Move your applications higher in recruiter review queues.", price: 699, category: "job-search", features: ["Priority tag", "Faster review", "30-day validity"], icon: "Zap", badge: "Best Value" },
  { name: "Resume Display", description: "Show your profile prominently to active recruiters.", price: 499, category: "premium", features: ["Higher visibility", "Premium badge", "Recruiter reach"], icon: "Eye", badge: "Popular" },
  { name: "Recruiter Connection", description: "Get direct recruiter outreach for matching roles.", price: 4999, category: "premium", features: ["Dedicated recruiter", "Custom matches", "Priority support"], icon: "Users", badge: "Exclusive" },
  { name: "Career Coaching", description: "Plan your next move with a dedicated career coach.", price: 2999, category: "other", features: ["One-on-one session", "Career roadmap", "Action plan"], icon: "Award", badge: "Guided" },
  { name: "Interview Preparation", description: "Prepare for technical and HR interview rounds.", price: 1499, category: "interview", features: ["Question bank", "Practice plan", "Feedback checklist"], icon: "Brain", badge: "Focused" },
];

export const getAllServices = async (req, res) => {
  try {
    let { data: services, error } = await supabase
      .from("services")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (!services || !services.length) {
      console.log("Seeding default services into Supabase...");
      const seeded = defaultServices.map((s) => ({
        id: crypto.randomUUID(),
        name: s.name,
        description: s.description,
        price: s.price,
        category: s.category,
        features: s.features || [],
        icon: s.icon,
        badge: s.badge,
        is_active: true,
      }));

      const { data: newServices, error: seedError } = await supabase
        .from("services")
        .insert(seeded)
        .select();

      if (seedError) throw seedError;
      services = newServices;
    }

    const mapped = services.map((s) => ({
      ...s,
      _id: s.id,
      isActive: s.is_active,
      createdAt: s.created_at,
      updatedAt: s.updated_at,
    }));

    res.status(200).json({ services: mapped });
  } catch (error) {
    console.error("Error fetching services:", error);
    res.status(500).json({ message: "Failed to fetch services" });
  }
};

export const getServiceById = async (req, res) => {
  try {
    const { serviceId } = req.params;
    const { data: service, error } = await supabase
      .from("services")
      .select("*")
      .eq("id", serviceId)
      .maybeSingle();

    if (error) throw error;
    if (!service) {
      return res.status(404).json({ message: "Service not found" });
    }

    const mapped = {
      ...service,
      _id: service.id,
      isActive: service.is_active,
      createdAt: service.created_at,
      updatedAt: service.updated_at,
    };

    res.status(200).json({ service: mapped });
  } catch (error) {
    console.error("Error fetching service:", error);
    res.status(500).json({ message: "Failed to fetch service" });
  }
};

export const createService = async (req, res) => {
  try {
    const { name, description, price, category, features, icon, badge } = req.body;
    const id = crypto.randomUUID();

    const { data: service, error } = await supabase
      .from("services")
      .insert({
        id,
        name,
        description,
        price,
        category,
        features: features || [],
        icon,
        badge,
        is_active: true,
      })
      .select()
      .single();

    if (error) throw error;

    const mapped = {
      ...service,
      _id: service.id,
      isActive: service.is_active,
      createdAt: service.created_at,
      updatedAt: service.updated_at,
    };

    res.status(201).json({ message: "Service created successfully", service: mapped });
  } catch (error) {
    console.error("Error creating service:", error);
    res.status(500).json({ message: "Failed to create service" });
  }
};

export const purchaseService = async (req, res) => {
  try {
    const { serviceId } = req.body;
    const userId = req.user.id;

    const { data: service, error } = await supabase
      .from("services")
      .select("*")
      .eq("id", serviceId)
      .maybeSingle();

    if (error || !service) {
      return res.status(404).json({ message: "Service not found" });
    }

    // Create order in Supabase
    const orderId = crypto.randomUUID();
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        id: orderId,
        user_id: userId,
        service_id: serviceId,
        amount: service.price,
        status: "pending",
      })
      .select()
      .single();

    if (orderError) throw orderError;

    const mapped = {
      ...order,
      userId: order.user_id,
      serviceId: order.service_id,
      createdAt: order.created_at,
      updatedAt: order.updated_at,
      _id: order.id,
    };

    res.status(201).json({
      message: "Order created successfully",
      order: mapped,
      paymentUrl: `/api/services/payment/${order.id}`,
    });
  } catch (error) {
    console.error("Error purchasing service:", error);
    res.status(500).json({ message: "Failed to purchase service" });
  }
};
