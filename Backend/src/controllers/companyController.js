import crypto from "crypto";
import fs from "fs";
import supabase from "../config/supabase.js";
import { uploadFile, getPublicUrl } from "../services/supabaseStorageService.js";

export const listCompanies = async (req, res) => {
  try {
    const { data: companies, error } = await supabase
      .from("companies")
      .select("*, owner:users(id, name, email)")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const mapped = companies.map((c) => {
      const descText = c.description || "";
      const bnMatch = descText.match(/\[Banner:\s*([^\]]+)\]/);
      const bannerUrl = bnMatch ? bnMatch[1] : null;
      return {
        ...c,
        _id: c.id,
        logo_url: c.logo,
        banner_url: bannerUrl,
        owner: c.owner ? { _id: c.owner.id, name: c.owner.name, email: c.owner.email } : null,
      };
    });

    res.json(mapped);
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to list companies" });
  }
};

export const createCompany = async (req, res) => {
  try {
    const id = crypto.randomUUID();
    let logoUrl = null;

    if (req.file) {
      const fileBuffer = fs.readFileSync(req.file.path);
      const fileExt = req.file.originalname.split(".").pop() || "png";
      const fileName = `logo-${id}-${Date.now()}.${fileExt}`;
      
      const uploadResult = await uploadFile("company-logos", fileName, fileBuffer, {
        contentType: req.file.mimetype,
      });

      if (uploadResult.success) {
        const publicUrlResult = getPublicUrl("company-logos", fileName);
        if (publicUrlResult.success) {
          logoUrl = publicUrlResult.publicUrl;
        }
      }

      // Cleanup local temp file
      try {
        fs.unlinkSync(req.file.path);
      } catch (err) {
        console.warn("Could not delete local file:", err.message);
      }
    }

    const { data: company, error } = await supabase
      .from("companies")
      .insert({
        id,
        name: req.body.name,
        description: req.body.description,
        website: req.body.website,
        location: req.body.location,
        logo: logoUrl,
        owner: req.user.id,
        status: req.body.status || "pending",
      })
      .select()
      .single();

    if (error) throw error;

    const descText = company.description || "";
    const bnMatch = descText.match(/\[Banner:\s*([^\]]+)\]/);
    const bannerUrl = bnMatch ? bnMatch[1] : null;

    res.status(201).json({
      ...company,
      _id: company.id,
      logo_url: company.logo,
      banner_url: bannerUrl,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to create company" });
  }
};

export const updateCompany = async (req, res) => {
  try {
    const updateData = {};
    if (req.body.name !== undefined) updateData.name = req.body.name;
    if (req.body.description !== undefined) updateData.description = req.body.description;
    if (req.body.website !== undefined) updateData.website = req.body.website;
    if (req.body.location !== undefined) updateData.location = req.body.location;
    if (req.body.status !== undefined) updateData.status = req.body.status;

    if (req.file) {
      const fileBuffer = fs.readFileSync(req.file.path);
      const fileExt = req.file.originalname.split(".").pop() || "png";
      const fileName = `logo-${req.params.id}-${Date.now()}.${fileExt}`;

      const uploadResult = await uploadFile("company-logos", fileName, fileBuffer, {
        contentType: req.file.mimetype,
      });

      if (uploadResult.success) {
        const publicUrlResult = getPublicUrl("company-logos", fileName);
        if (publicUrlResult.success) {
          updateData.logo = publicUrlResult.publicUrl;
        }
      }

      // Cleanup local temp file
      try {
        fs.unlinkSync(req.file.path);
      } catch (err) {
        console.warn("Could not delete local file:", err.message);
      }
    }

    const { data: company, error } = await supabase
      .from("companies")
      .update(updateData)
      .eq("id", req.params.id)
      .select()
      .maybeSingle();

    if (error) throw error;
    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }

    const descText = company.description || "";
    const bnMatch = descText.match(/\[Banner:\s*([^\]]+)\]/);
    const bannerUrl = bnMatch ? bnMatch[1] : null;

    res.json({
      ...company,
      _id: company.id,
      logo_url: company.logo,
      banner_url: bannerUrl,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || "Failed to update company" });
  }
};
