import { useEffect, useMemo, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { Building2, Globe, MapPin, Star, Link2 } from "lucide-react";
import toast from "react-hot-toast";
import JobCard from "../../components/JobCard/JobCard";
import { Badge, Button, Container } from "../../components/ui";
import { companiesApi, jobsApi } from "../../services/api";

import "./CompanyDetails.css";
const parseCompanyData = (company) => {
  if (!company) return {};
  const descText = company.description || "";
  
  const indMatch = descText.match(/\[Industry:\s*([^\]]+)\]/);
  const sizeMatch = descText.match(/\[Size:\s*([^\]]+)\]/);
  const liMatch = descText.match(/\[LinkedIn:\s*([^\]]+)\]/);
  const twMatch = descText.match(/\[Twitter:\s*([^\]]+)\]/);
  const fbMatch = descText.match(/\[Facebook:\s*([^\]]+)\]/);
  const igMatch = descText.match(/\[Instagram:\s*([^\]]+)\]/);
  const fdMatch = descText.match(/\[Founded:\s*([^\]]+)\]/);
  const bnMatch = descText.match(/\[Banner:\s*([^\]]+)\]/);

  const industry = indMatch ? indMatch[1] : (company.industry || company.category || "IT & Software");
  const size = sizeMatch ? sizeMatch[1] : (company.company_size || company.size || "10-50 employees");
  const linkedin = liMatch ? liMatch[1] : "";
  const twitter = twMatch ? twMatch[1] : "";
  const facebook = fbMatch ? fbMatch[1] : "";
  const instagram = igMatch ? igMatch[1] : "";
  const founded = fdMatch ? fdMatch[1] : "";
  const banner = bnMatch ? bnMatch[1] : "";

  const cleanDescription = descText
    .replace(/\[Industry:\s*[^\]]+\]/g, "")
    .replace(/\[Size:\s*[^\]]+\]/g, "")
    .replace(/\[LinkedIn:\s*[^\]]+\]/g, "")
    .replace(/\[Twitter:\s*[^\]]+\]/g, "")
    .replace(/\[Facebook:\s*[^\]]+\]/g, "")
    .replace(/\[Instagram:\s*[^\]]+\]/g, "")
    .replace(/\[Founded:\s*[^\]]+\]/g, "")
    .replace(/\[Banner:\s*[^\]]+\]/g, "")
    .trim();

  return {
    ...company,
    industry,
    companySize: size,
    linkedin,
    twitter,
    facebook,
    instagram,
    founded,
    banner,
    cleanDescription: cleanDescription || "Explore company details, open roles, and hiring activity.",
  };
};

const getLogoUrl = (company) => {
  if (!company) return "";
  const logo = company.logo;
  if (!logo) return "";
  if (logo.startsWith("http://") || logo.startsWith("https://") || logo.startsWith("data:") || logo.startsWith("blob:")) {
    return logo;
  }
  return `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/${logo}`;
};

const CompanyDetails = () => {
  const { id } = useParams();
  const [companies, setCompanies] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [companiesRes, jobsRes] = await Promise.all([companiesApi.list(), jobsApi.list({ status: "all" })]);
        setCompanies(Array.isArray(companiesRes.data) ? companiesRes.data : []);
        setJobs(Array.isArray(jobsRes.data) ? jobsRes.data : jobsRes.data.jobs || []);
      } catch {
        toast.error("Failed to load company details. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const rawCompany = companies.find((item) => (item._id || item.id)?.toString() === id);
  const company = useMemo(() => {
    return parseCompanyData(rawCompany);
  }, [rawCompany]);

  const companyJobs = useMemo(() => {
    if (!company || !company.name) return [];
    return jobs.filter((job) => {
      const companyId = typeof job.company === "object" ? job.company?._id : null;
      const companyName = typeof job.company === "object" ? job.company?.name : job.company;
      return companyId === company._id || companyName === company.name;
    });
  }, [company, jobs]);

  if (loading) {
    return <section className="section-pad"><Container><div className="glass rounded-3xl p-8 text-center">Loading company...</div></Container></section>;
  }

  if (!rawCompany) return <Navigate to="/companies" replace />;

  const logoUrl = getCompanyLogo(company.name) || getLogoUrl(company);

  return (
    <section className="section-pad">
      <Container>
        <Button to="/companies" variant="secondary" className="mb-6">Back to companies</Button>
        
        {/* Banner Hero */}
        {company.banner && (
          <div className="relative mb-6 h-48 w-full overflow-hidden rounded-3xl border border-slate-100 dark:border-white/5 shadow-sm">
            <img src={company.banner} alt="Company Banner" className="h-full w-full object-cover" />
          </div>
        )}

        <div className="glass rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-teal-700 text-3xl font-bold text-white shrink-0 overflow-hidden border border-slate-100 dark:border-white/5">
              {logoUrl ? (
                <img 
                  src={logoUrl} 
                  alt="" 
                  className="h-full w-full object-cover" 
                  onError={(e) => { 
                    e.target.style.display = 'none'; 
                    if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex'; 
                  }} 
                />
              ) : null}
              <span className="text-white uppercase" style={{ display: logoUrl ? 'none' : 'flex' }}>
                {company.name?.slice(0, 2)}
              </span>
            </div>
            <div>
              <Badge>{company.industry}</Badge>
              <h1 className="mt-3 text-4xl font-extrabold text-slate-950 dark:text-white">{company.name}</h1>
              <p className="mt-3 leading-7 text-slate-600 dark:text-slate-300">{company.cleanDescription}</p>
              
              {/* Optional Links */}
              <div className="mt-4 flex flex-wrap gap-4">
                {company.website && (
                  <a href={company.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline">
                    <Globe size={16} /> Website
                  </a>
                )}
                {company.linkedin && (
                  <a href={company.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline">
                    <Link2 size={16} /> LinkedIn
                  </a>
                )}
                {company.twitter && (
                  <a href={company.twitter} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline">
                    <Link2 size={16} /> Twitter
                  </a>
                )}
                {company.facebook && (
                  <a href={company.facebook} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline">
                    <Link2 size={16} /> Facebook
                  </a>
                )}
                {company.instagram && (
                  <a href={company.instagram} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline">
                    <Link2 size={16} /> Instagram
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-2xl bg-white p-4 dark:bg-white/10">
              <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Location</span>
              <p className="mt-2 font-semibold text-slate-900 dark:text-white">{company.location || "India"}</p>
            </div>
            <div className="rounded-2xl bg-white p-4 dark:bg-white/10">
              <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Company Size</span>
              <p className="mt-2 font-semibold text-slate-900 dark:text-white">{company.companySize || "10-50 employees"}</p>
            </div>
            {company.founded && (
              <div className="rounded-2xl bg-white p-4 dark:bg-white/10">
                <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Founded</span>
                <p className="mt-2 font-semibold text-slate-900 dark:text-white">{company.founded}</p>
              </div>
            )}
            <div className="rounded-2xl bg-white p-4 dark:bg-white/10">
              <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Open Positions</span>
              <p className="mt-2 font-semibold text-slate-900 dark:text-white">{companyJobs.length} jobs</p>
            </div>
            <div className="rounded-2xl bg-white p-4 dark:bg-white/10">
              <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Rating</span>
              <p className="mt-2 font-semibold text-slate-900 dark:text-white">{company.rating || "4.5"}</p>
            </div>
          </div>
        </div>

        <div className="mt-10">
          <h2 className="mb-5 text-2xl font-bold text-slate-950 dark:text-white">Open roles at {company.name}</h2>
          {companyJobs.length ? (
            <div className="grid gap-5 md:grid-cols-2">
              {companyJobs.map((job) => <JobCard key={job._id || job.id} job={job} compact />)}
            </div>
          ) : (
            <div className="glass rounded-2xl p-8 text-center">
              <p className="text-slate-600 dark:text-slate-300">No active jobs from this company right now.</p>
              <Button to="/jobs" className="mt-5">Browse all jobs</Button>
            </div>
          )}
        </div>
      </Container>
    </section>
  );
};

export default CompanyDetails;
