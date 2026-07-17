-- ==========================================
-- SUPABASE POSTGRESQL SCHEMA FOR JOB PORTAL
-- ==========================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing tables if they exist to allow clean runs
-- CASCADE automatically drops triggers, indexes, and constraints associated with these tables
DROP TABLE IF EXISTS public.service_orders CASCADE;
DROP TABLE IF EXISTS public.services CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;
DROP TABLE IF EXISTS public.otps CASCADE;
DROP TABLE IF EXISTS public.interviews CASCADE;
DROP TABLE IF EXISTS public.interview_questions CASCADE;
DROP TABLE IF EXISTS public.assessment_results CASCADE;
DROP TABLE IF EXISTS public.assessment_questions CASCADE;
DROP TABLE IF EXISTS public.results CASCADE;
DROP TABLE IF EXISTS public.questions CASCADE;
DROP TABLE IF EXISTS public.tests CASCADE;
DROP TABLE IF EXISTS public.certificates CASCADE;
DROP TABLE IF EXISTS public.resumes CASCADE;
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.saved_jobs CASCADE;
DROP TABLE IF EXISTS public.applications CASCADE;
DROP TABLE IF EXISTS public.jobs CASCADE;
DROP TABLE IF EXISTS public.company_experiences CASCADE;
DROP TABLE IF EXISTS public.companies CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;

DROP FUNCTION IF EXISTS public.update_updated_at_column CASCADE;
DROP FUNCTION IF EXISTS public.interview_questions_search_vector_trigger CASCADE;

-- --------------------------------------------------
-- 1. Table: users (Mongoose model: User)
-- --------------------------------------------------
CREATE TABLE public.users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'employer', 'admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  avatar TEXT,
  resume TEXT,
  skills TEXT[] NOT NULL DEFAULT '{}',
  phone TEXT,
  location TEXT,
  auth_provider TEXT NOT NULL DEFAULT 'local' CHECK (auth_provider IN ('local', 'google')),
  profile_photo TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 2. Table: companies (Mongoose model: Company)
-- --------------------------------------------------
CREATE TABLE public.companies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  website TEXT,
  location TEXT,
  logo TEXT,
  owner UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 3. Table: company_experiences (Mongoose model: CompanyExperience)
-- --------------------------------------------------
CREATE TABLE public.company_experiences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_name TEXT NOT NULL,
  role TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'Medium' CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  verdict TEXT NOT NULL DEFAULT 'Pending' CHECK (verdict IN ('Selected', 'Rejected', 'Landed next round', 'Pending')),
  content TEXT NOT NULL,
  user_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 4. Table: jobs (Mongoose model: Job)
-- --------------------------------------------------
CREATE TABLE public.jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  salary TEXT,
  location TEXT,
  experience TEXT,
  open_positions INTEGER NOT NULL DEFAULT 1,
  skills TEXT[] NOT NULL DEFAULT '{}',
  type TEXT NOT NULL DEFAULT 'Full-time',
  company_id UUID NOT NULL,
  employer_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'paused', 'rejected')),
  featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 5. Table: applications (Mongoose model: Application)
-- --------------------------------------------------
CREATE TABLE public.applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id UUID NOT NULL,
  student_id UUID NOT NULL,
  employer_id UUID,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  resume TEXT,
  portfolio_link TEXT,
  cover_note TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'shortlisted', 'interview_scheduled', 'on_hold', 'accepted', 'rejected', 'withdrawn')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_job_student UNIQUE (job_id, student_id)
);

-- --------------------------------------------------
-- 6. Table: saved_jobs (Mongoose model: SavedJob)
-- --------------------------------------------------
CREATE TABLE public.saved_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  job_id UUID NOT NULL,
  saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_user_job UNIQUE (user_id, job_id)
);

-- --------------------------------------------------
-- 7. Table: notifications (Mongoose model: Notification)
-- --------------------------------------------------
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('application_submitted', 'application_status', 'application_accepted', 'application_rejected', 'interview_scheduled', 'job_posted', 'message')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  related_id UUID,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 8. Table: resumes (Mongoose model: Resume)
-- --------------------------------------------------
CREATE TABLE public.resumes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  resume_url TEXT,
  pdf_url TEXT,
  cloudinary_id TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  template TEXT NOT NULL DEFAULT 'classic',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 9. Table: tests (Mongoose model: Test)
-- --------------------------------------------------
CREATE TABLE public.tests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('hr', 'technical', 'aptitude')),
  description TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'Medium',
  duration INTEGER NOT NULL DEFAULT 30, -- minutes
  total_questions INTEGER NOT NULL DEFAULT 20,
  passing_marks INTEGER NOT NULL DEFAULT 12,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 10. Table: certificates (Mongoose model: Certificate)
-- --------------------------------------------------
CREATE TABLE public.certificates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  test_id UUID NOT NULL,
  certificate_id TEXT NOT NULL UNIQUE,
  score NUMERIC NOT NULL,
  percentage NUMERIC NOT NULL,
  certificate_url TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 11. Table: questions (Mongoose model: Question)
-- --------------------------------------------------
CREATE TABLE public.questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_id UUID,
  category TEXT NOT NULL CHECK (category IN ('hr', 'technical', 'aptitude')),
  question TEXT NOT NULL,
  options TEXT[] NOT NULL,
  correct_answer TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'Medium',
  marks INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 12. Table: results (Mongoose model: Result)
-- --------------------------------------------------
CREATE TABLE public.results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  test_id UUID NOT NULL,
  score NUMERIC NOT NULL,
  correct_answers INTEGER NOT NULL,
  wrong_answers INTEGER NOT NULL,
  percentage NUMERIC NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PASSED', 'FAILED')),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 13. Table: assessment_questions (Mongoose model: AssessmentQuestion)
-- --------------------------------------------------
CREATE TABLE public.assessment_questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category TEXT NOT NULL CHECK (category IN ('hr', 'technical', 'aptitude')),
  question TEXT NOT NULL,
  options TEXT[] NOT NULL CONSTRAINT chk_options_length CHECK (array_length(options, 1) = 4),
  correct_index INTEGER NOT NULL CHECK (correct_index >= 0 AND correct_index <= 3),
  difficulty TEXT NOT NULL DEFAULT 'Medium' CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  explanation TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 14. Table: assessment_results (Mongoose model: AssessmentResult)
-- --------------------------------------------------
CREATE TABLE public.assessment_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('hr', 'technical', 'aptitude')),
  assessment_name TEXT NOT NULL,
  total_questions INTEGER NOT NULL,
  attempted INTEGER NOT NULL DEFAULT 0,
  correct INTEGER NOT NULL DEFAULT 0,
  wrong INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  percentage NUMERIC NOT NULL DEFAULT 0,
  passed BOOLEAN NOT NULL DEFAULT false,
  time_taken_seconds INTEGER NOT NULL DEFAULT 0,
  question_ids UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 15. Table: interview_questions (Mongoose model: InterviewQuestion)
-- --------------------------------------------------
CREATE TABLE public.interview_questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category TEXT NOT NULL CHECK (category IN ('hr', 'technical', 'aptitude', 'experience')),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'Medium' CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  tags TEXT[] DEFAULT '{}',
  company TEXT DEFAULT '',
  role TEXT DEFAULT '',
  search_vector tsvector,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 16. Table: interviews (Mongoose model: Interview)
-- --------------------------------------------------
CREATE TABLE public.interviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  application_id UUID NOT NULL,
  user_id UUID NOT NULL,
  job_id UUID NOT NULL,
  company_id UUID NOT NULL,
  scheduled_date TIMESTAMPTZ NOT NULL,
  type TEXT NOT NULL DEFAULT 'video' CHECK (type IN ('phone', 'video', 'in-person')),
  meeting_link TEXT,
  round INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no-show')),
  feedback TEXT,
  rating NUMERIC,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 17. Table: otps (Mongoose model: OTP)
-- --------------------------------------------------
CREATE TABLE public.otps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT NOT NULL,
  otp TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('registration', 'password-reset', 'login')),
  expires_at TIMESTAMPTZ NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 18. Table: services (Mongoose model: Service)
-- --------------------------------------------------
CREATE TABLE public.services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price NUMERIC NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('resume', 'interview', 'job-search', 'premium', 'other')),
  features TEXT[] DEFAULT '{}',
  icon TEXT,
  badge TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 19. Table: orders (Mongoose model: Order)
-- --------------------------------------------------
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  service_id UUID NOT NULL,
  amount NUMERIC NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
  payment_id TEXT,
  transaction_id TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------
-- 20. Table: service_orders (Mongoose model: ServiceOrder)
-- --------------------------------------------------
CREATE TABLE public.service_orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL,
  service_id UUID NOT NULL,
  amount NUMERIC NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'upi' CHECK (payment_method IN ('upi', 'other')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed', 'failed', 'cancelled')),
  transaction_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==================================================
-- ADD FOREIGN KEY CONSTRAINTS (ALTER TABLE)
-- ==================================================
ALTER TABLE public.companies
  ADD CONSTRAINT fk_companies_owner FOREIGN KEY (owner) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE public.company_experiences
  ADD CONSTRAINT fk_company_experiences_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE public.jobs
  ADD CONSTRAINT fk_jobs_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_jobs_employer FOREIGN KEY (employer_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE public.applications
  ADD CONSTRAINT fk_applications_job FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_applications_student FOREIGN KEY (student_id) REFERENCES public.users(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_applications_employer FOREIGN KEY (employer_id) REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.saved_jobs
  ADD CONSTRAINT fk_saved_jobs_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_saved_jobs_job FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE;

ALTER TABLE public.notifications
  ADD CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE public.resumes
  ADD CONSTRAINT fk_resumes_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE public.certificates
  ADD CONSTRAINT fk_certificates_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_certificates_test FOREIGN KEY (test_id) REFERENCES public.tests(id) ON DELETE CASCADE;

ALTER TABLE public.questions
  ADD CONSTRAINT fk_questions_test FOREIGN KEY (test_id) REFERENCES public.tests(id) ON DELETE CASCADE;

ALTER TABLE public.results
  ADD CONSTRAINT fk_results_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_results_test FOREIGN KEY (test_id) REFERENCES public.tests(id) ON DELETE CASCADE;

ALTER TABLE public.assessment_results
  ADD CONSTRAINT fk_assessment_results_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE public.interviews
  ADD CONSTRAINT fk_interviews_application FOREIGN KEY (application_id) REFERENCES public.applications(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_interviews_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_interviews_job FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_interviews_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;

ALTER TABLE public.orders
  ADD CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_orders_service FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE CASCADE;

ALTER TABLE public.service_orders
  ADD CONSTRAINT fk_service_orders_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_service_orders_service FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE CASCADE;

-- ==================================================
-- AUTOMATED TIMESTAMPS: TRIGGER & FUNCTION
-- ==================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_company_experiences_updated_at BEFORE UPDATE ON public.company_experiences FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_jobs_updated_at BEFORE UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_saved_jobs_updated_at BEFORE UPDATE ON public.saved_jobs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_resumes_updated_at BEFORE UPDATE ON public.resumes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_certificates_updated_at BEFORE UPDATE ON public.certificates FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_tests_updated_at BEFORE UPDATE ON public.tests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_questions_updated_at BEFORE UPDATE ON public.questions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_results_updated_at BEFORE UPDATE ON public.results FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_assessment_questions_updated_at BEFORE UPDATE ON public.assessment_questions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_assessment_results_updated_at BEFORE UPDATE ON public.assessment_results FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_interview_questions_updated_at BEFORE UPDATE ON public.interview_questions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_interviews_updated_at BEFORE UPDATE ON public.interviews FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_otps_updated_at BEFORE UPDATE ON public.otps FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_service_orders_updated_at BEFORE UPDATE ON public.service_orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==================================================
-- INDEXES FOR PERFORMANCE & RELATIONSHIPS
-- ==================================================
CREATE INDEX idx_companies_owner ON public.companies(owner);
CREATE INDEX idx_company_experiences_user ON public.company_experiences(user_id);
CREATE INDEX idx_jobs_company ON public.jobs(company_id);
CREATE INDEX idx_jobs_employer ON public.jobs(employer_id);
CREATE INDEX idx_jobs_status ON public.jobs(status);
CREATE INDEX idx_applications_job ON public.applications(job_id);
CREATE INDEX idx_applications_student ON public.applications(student_id);
CREATE INDEX idx_applications_employer ON public.applications(employer_id);
CREATE INDEX idx_applications_status ON public.applications(status);
CREATE INDEX idx_saved_jobs_user ON public.saved_jobs(user_id);
CREATE INDEX idx_saved_jobs_job ON public.saved_jobs(job_id);
CREATE INDEX idx_notifications_user ON public.notifications(user_id);
CREATE INDEX idx_notifications_type ON public.notifications(type);
CREATE INDEX idx_notifications_is_read ON public.notifications(is_read);
CREATE INDEX idx_resumes_user ON public.resumes(user_id);
CREATE INDEX idx_certificates_user ON public.certificates(user_id);
CREATE INDEX idx_certificates_test ON public.certificates(test_id);
CREATE INDEX idx_questions_test ON public.questions(test_id);
CREATE INDEX idx_questions_category ON public.questions(category);
CREATE INDEX idx_results_user ON public.results(user_id);
CREATE INDEX idx_results_test ON public.results(test_id);
CREATE INDEX idx_assessment_questions_category ON public.assessment_questions(category);
CREATE INDEX idx_assessment_results_user ON public.assessment_results(user_id);
CREATE INDEX idx_assessment_results_category ON public.assessment_results(category);
CREATE INDEX idx_interview_questions_category ON public.interview_questions(category);
CREATE INDEX idx_interviews_application ON public.interviews(application_id);
CREATE INDEX idx_interviews_user ON public.interviews(user_id);
CREATE INDEX idx_interviews_job ON public.interviews(job_id);
CREATE INDEX idx_interviews_company ON public.interviews(company_id);
CREATE INDEX idx_otps_email ON public.otps(email);
CREATE INDEX idx_otps_expires_at ON public.otps(expires_at);
CREATE INDEX idx_orders_user ON public.orders(user_id);
CREATE INDEX idx_orders_service ON public.orders(service_id);
CREATE INDEX idx_services_category ON public.services(category);
CREATE INDEX idx_services_is_active ON public.services(is_active);
CREATE INDEX idx_service_orders_user ON public.service_orders(user_id);
CREATE INDEX idx_service_orders_service ON public.service_orders(service_id);

-- ==================================================
-- FULL-TEXT SEARCH: POPULATE, TRIGGER & INDEX
-- ==================================================
-- Populate the search_vector column for any existing rows
UPDATE public.interview_questions SET search_vector = to_tsvector('english', 
  coalesce(question, '') || ' ' || 
  coalesce(answer, '') || ' ' || 
  coalesce(array_to_string(tags, ' '), '') || ' ' || 
  coalesce(company, '') || ' ' || 
  coalesce(role, '')
);

-- Create the trigger function to maintain search_vector on INSERT/UPDATE
CREATE OR REPLACE FUNCTION public.interview_questions_search_vector_trigger()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := to_tsvector('english', 
    coalesce(NEW.question, '') || ' ' || 
    coalesce(NEW.answer, '') || ' ' || 
    coalesce(array_to_string(NEW.tags, ' '), '') || ' ' || 
    coalesce(NEW.company, '') || ' ' || 
    coalesce(NEW.role, '')
  );
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER tgr_interview_questions_search_vector
BEFORE INSERT OR UPDATE ON public.interview_questions
FOR EACH ROW
EXECUTE FUNCTION public.interview_questions_search_vector_trigger();

-- Create the GIN index for search performance
CREATE INDEX IF NOT EXISTS idx_interview_questions_search ON public.interview_questions USING GIN (search_vector);

-- ==================================================
-- STORAGE BUCKETS CREATION
-- ==================================================
INSERT INTO storage.buckets (id, name, public) VALUES 
  ('avatars', 'avatars', true),
  ('resumes', 'resumes', true),
  ('logos', 'logos', true),
  ('certificates', 'certificates', true)
ON CONFLICT (id) DO NOTHING;

-- ==================================================
-- STORAGE ROW LEVEL SECURITY & POLICIES
-- ==================================================
-- Enable RLS on storage.objects if not already enabled (managed by Supabase system but good to have)
-- Storage Policies for 'avatars'
CREATE POLICY "Public Read Avatars" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Auth Upload Avatars" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars');
CREATE POLICY "Auth Update/Delete Avatars" ON storage.objects FOR ALL TO authenticated USING (bucket_id = 'avatars');

-- Storage Policies for 'resumes'
CREATE POLICY "Public Read Resumes" ON storage.objects FOR SELECT USING (bucket_id = 'resumes');
CREATE POLICY "Auth Upload Resumes" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'resumes');
CREATE POLICY "Auth Update/Delete Resumes" ON storage.objects FOR ALL TO authenticated USING (bucket_id = 'resumes');

-- Storage Policies for 'logos'
CREATE POLICY "Public Read Logos" ON storage.objects FOR SELECT USING (bucket_id = 'logos');
CREATE POLICY "Auth Upload Logos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'logos');
CREATE POLICY "Auth Update/Delete Logos" ON storage.objects FOR ALL TO authenticated USING (bucket_id = 'logos');

-- Storage Policies for 'certificates'
CREATE POLICY "Public Read Certificates" ON storage.objects FOR SELECT USING (bucket_id = 'certificates');
CREATE POLICY "Auth Upload Certificates" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'certificates');
CREATE POLICY "Auth Update/Delete Certificates" ON storage.objects FOR ALL TO authenticated USING (bucket_id = 'certificates');

-- ==================================================
-- ROW LEVEL SECURITY (RLS) FOR TABLES
-- ==================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.otps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_orders ENABLE ROW LEVEL SECURITY;

-- ==================================================
-- POLICIES FOR TABLES
-- ==================================================

-- 1. users Policies
CREATE POLICY "Allow public read of profiles" ON public.users FOR SELECT USING (true);
CREATE POLICY "Allow update of own profile" ON public.users FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Allow insertion of own profile" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);

-- 2. companies Policies
CREATE POLICY "Allow public read of companies" ON public.companies FOR SELECT USING (true);
CREATE POLICY "Allow employer insert company" ON public.companies FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner);
CREATE POLICY "Allow owner update company" ON public.companies FOR UPDATE USING (auth.uid() = owner) WITH CHECK (auth.uid() = owner);
CREATE POLICY "Allow owner delete company" ON public.companies FOR DELETE USING (auth.uid() = owner);

-- 3. company_experiences Policies
CREATE POLICY "Allow public read of experiences" ON public.company_experiences FOR SELECT USING (true);
CREATE POLICY "Allow authenticated insert experience" ON public.company_experiences FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow author update experience" ON public.company_experiences FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Allow author delete experience" ON public.company_experiences FOR DELETE USING (auth.uid() = user_id);

-- 4. jobs Policies
CREATE POLICY "Allow public read of jobs" ON public.jobs FOR SELECT USING (true);
CREATE POLICY "Allow employer insert job" ON public.jobs FOR INSERT TO authenticated WITH CHECK (auth.uid() = employer_id);
CREATE POLICY "Allow employer update job" ON public.jobs FOR UPDATE USING (auth.uid() = employer_id) WITH CHECK (auth.uid() = employer_id);
CREATE POLICY "Allow employer delete job" ON public.jobs FOR DELETE USING (auth.uid() = employer_id);

-- 5. applications Policies
CREATE POLICY "Allow candidates or employers to read applications" ON public.applications FOR SELECT USING (auth.uid() = student_id OR auth.uid() = employer_id);
CREATE POLICY "Allow candidates to submit applications" ON public.applications FOR INSERT TO authenticated WITH CHECK (auth.uid() = student_id);
CREATE POLICY "Allow candidates or employers to update applications" ON public.applications FOR UPDATE USING (auth.uid() = student_id OR auth.uid() = employer_id) WITH CHECK (auth.uid() = student_id OR auth.uid() = employer_id);
CREATE POLICY "Allow candidates to delete/withdraw applications" ON public.applications FOR DELETE USING (auth.uid() = student_id);

-- 6. saved_jobs Policies
CREATE POLICY "Allow user to manage saved_jobs" ON public.saved_jobs FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 7. notifications Policies
CREATE POLICY "Allow user to manage notifications" ON public.notifications FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 8. resumes Policies
CREATE POLICY "Allow user to manage resumes" ON public.resumes FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 9. certificates Policies
CREATE POLICY "Allow public read of certificates" ON public.certificates FOR SELECT USING (true);
CREATE POLICY "Allow user to manage certificates" ON public.certificates FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 10. tests Policies
CREATE POLICY "Allow read tests" ON public.tests FOR SELECT USING (true);
CREATE POLICY "Admin manage tests" ON public.tests FOR ALL USING (false);

-- 11. questions Policies
CREATE POLICY "Allow read questions" ON public.questions FOR SELECT USING (true);
CREATE POLICY "Admin manage questions" ON public.questions FOR ALL USING (false);

-- 12. results Policies
CREATE POLICY "Allow user to manage results" ON public.results FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 13. assessment_questions Policies
CREATE POLICY "Allow read assessment questions" ON public.assessment_questions FOR SELECT USING (true);
CREATE POLICY "Admin manage assessment questions" ON public.assessment_questions FOR ALL USING (false);

-- 14. assessment_results Policies
CREATE POLICY "Allow user to manage assessment results" ON public.assessment_results FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 15. interview_questions Policies
CREATE POLICY "Allow read interview questions" ON public.interview_questions FOR SELECT USING (true);
CREATE POLICY "Admin manage interview questions" ON public.interview_questions FOR ALL USING (false);

-- 16. interviews Policies
CREATE POLICY "Allow participants to view interviews" ON public.interviews FOR SELECT USING (
  auth.uid() = user_id OR auth.uid() = (SELECT employer_id FROM public.applications WHERE id = application_id)
);
CREATE POLICY "Allow participants to manage interviews" ON public.interviews FOR ALL USING (
  auth.uid() = user_id OR auth.uid() = (SELECT employer_id FROM public.applications WHERE id = application_id)
) WITH CHECK (
  auth.uid() = user_id OR auth.uid() = (SELECT employer_id FROM public.applications WHERE id = application_id)
);

-- 17. otps Policies
CREATE POLICY "Admin manage otps" ON public.otps FOR ALL USING (false);

-- 18. services Policies
CREATE POLICY "Allow read services" ON public.services FOR SELECT USING (true);
CREATE POLICY "Admin manage services" ON public.services FOR ALL USING (false);

-- 19. orders Policies
CREATE POLICY "Allow user to manage orders" ON public.orders FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 20. service_orders Policies
CREATE POLICY "Allow user to manage service_orders" ON public.service_orders FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
