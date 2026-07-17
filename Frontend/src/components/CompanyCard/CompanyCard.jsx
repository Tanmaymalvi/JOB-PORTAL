import { useState } from "react";
import { motion } from "framer-motion";
import { Clock, MapPin, Star } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "../ui";
import { getCompanyLogo } from "../../utils/logos";
import "./CompanyCard.css";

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

const CompanyCard = ({ company, index }) => {
  const [isSaved, setIsSaved] = useState(false);
  const [showFullDesc, setShowFullDesc] = useState(false);

  const parsed = company.cleanDescription ? company : parseCompanyData(company);
  const companyId = parsed._id || parsed.id;
  const category = parsed.industry;
  const logoUrl = getCompanyLogo(parsed.name) || getLogoUrl(parsed);

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      viewport={{ once: true }}
      className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-lg transition-all duration-300 hover:border-teal-300 hover:shadow-xl dark:border-white/10 dark:bg-slate-900 dark:hover:border-teal-500/50"
    >
      <div className="mb-4 flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white border border-slate-100 dark:bg-white/10 dark:border-white/5 overflow-hidden p-2 shadow-sm shrink-0">
            {logoUrl ? (
              <img 
                src={logoUrl} 
                alt={parsed.name} 
                className="h-full w-full object-contain" 
                onError={(e) => { 
                  e.target.style.display = 'none'; 
                  if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex'; 
                }} 
              />
            ) : null}
            <span className="text-teal-850 font-extrabold text-lg dark:text-teal-200 uppercase" style={{ display: logoUrl ? 'none' : 'flex' }}>
              {parsed.name?.slice(0, 2)}
            </span>
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">{parsed.name}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">{category}</p>
          </div>
        </div>
        <button
          onClick={() => {
            setIsSaved(!isSaved);
            toast.success(isSaved ? "Company removed from follows" : "Company followed");
          }}
          className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-all ${
            isSaved
              ? "border-yellow-400 bg-yellow-50 text-yellow-500 dark:border-yellow-500/30 dark:bg-yellow-500/10"
              : "border-slate-200 bg-white text-slate-400 hover:border-yellow-400 dark:border-white/10 dark:bg-white/10 dark:text-slate-500"
          }`}
          aria-label="Follow company"
        >
          <Star size={18} fill={isSaved ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="mb-4 text-sm text-slate-600 dark:text-slate-400">
        {showFullDesc ? (
          <p>{parsed.cleanDescription}</p>
        ) : (
          <p className="line-clamp-3">{parsed.cleanDescription}</p>
        )}
        {parsed.cleanDescription && parsed.cleanDescription.length > 120 && (
          <button 
            type="button" 
            onClick={() => setShowFullDesc(!showFullDesc)} 
            className="mt-1 text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline"
          >
            {showFullDesc ? "Read Less" : "Read More"}
          </button>
        )}
      </div>

      <div className="mb-4 grid grid-cols-3 gap-3 rounded-lg bg-slate-50 p-3 dark:bg-white/5">
        <div className="text-center">
          <div className="text-sm font-semibold">{parsed.rating || "4.5"}</div>
          <p className="text-xs text-slate-600 dark:text-slate-400">Rating</p>
        </div>
        <div className="text-center">
          <div className="text-sm font-semibold">{parsed.openJobs || 0}</div>
          <p className="text-xs text-slate-600 dark:text-slate-400">Open Jobs</p>
        </div>
        <div className="text-center">
          <div className="text-sm font-semibold truncate" title={parsed.companySize}>{parsed.companySize}</div>
          <p className="text-xs text-slate-600 dark:text-slate-400">Size</p>
        </div>
      </div>
      <div className="mb-4 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400"><MapPin size={16} />{parsed.location || "India"}</div>
      <div className="mb-4 flex items-center gap-2 text-xs text-slate-500"><Clock size={14} />Recently active</div>
      <div className="flex gap-2">
        <Button to={`/companies/${companyId}`} className="flex-1 bg-teal-50 text-teal-700 hover:bg-teal-100 dark:bg-teal-500/10 dark:text-teal-400 dark:hover:bg-teal-500/20">View Jobs</Button>
        <Button onClick={() => toast.success("Company followed")} className="flex-1 bg-gradient-to-r from-teal-500 to-cyan-500 text-white hover:shadow-lg">Follow</Button>
      </div>
    </motion.article>
  );
};

export default CompanyCard;
