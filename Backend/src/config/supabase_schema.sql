-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. USERS
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  role text default 'student' check (role in ('student', 'employer', 'admin')),
  status text default 'active' check (status in ('active', 'suspended')),
  avatar text,
  resume text,
  skills text[] default '{}'::text[],
  phone text,
  location text,
  auth_provider text default 'local' check (auth_provider in ('local', 'google')),
  profile_photo text,
  is_verified boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.users enable row level security;

create policy "Users can read own profile" on public.users
  for select using (auth.uid() = id);

create policy "Users can update own profile" on public.users
  for update using (auth.uid() = id);

create policy "Admins can manage all profiles" on public.users
  for all using (
    (select role from public.users where id = auth.uid()) = 'admin'
  );

-- 2. COMPANIES
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null,
  website text,
  location text,
  logo text,
  owner uuid not null references public.users(id) on delete cascade,
  status text default 'pending' check (status in ('pending', 'verified', 'rejected')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.companies enable row level security;

create policy "Anyone can read companies" on public.companies
  for select using (true);

create policy "Owners can manage own company" on public.companies
  for all using (auth.uid() = owner);

-- 3. JOBS
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  salary text,
  location text,
  experience text,
  open_positions integer default 1,
  skills text[] default '{}'::text[],
  type text default 'Full-time',
  company_id uuid not null references public.companies(id) on delete cascade,
  employer_id uuid not null references public.users(id) on delete cascade,
  status text default 'pending' check (status in ('pending', 'active', 'paused', 'rejected')),
  featured boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.jobs enable row level security;

create policy "Anyone can read jobs" on public.jobs
  for select using (true);

create policy "Employers can manage own jobs" on public.jobs
  for all using (auth.uid() = employer_id);

-- 4. APPLICATIONS
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  student_id uuid not null references public.users(id) on delete cascade,
  employer_id uuid references public.users(id) on delete set null,
  full_name text,
  email text,
  phone text,
  resume text,
  portfolio_link text,
  cover_note text,
  status text default 'pending' check (status in ('pending', 'reviewing', 'shortlisted', 'interview_scheduled', 'on_hold', 'accepted', 'rejected', 'withdrawn')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint unique_job_student unique(job_id, student_id)
);

alter table public.applications enable row level security;

create policy "Students can view own applications" on public.applications
  for select using (auth.uid() = student_id);

create policy "Students can insert own applications" on public.applications
  for insert with check (auth.uid() = student_id);

create policy "Employers can view applications for own jobs" on public.applications
  for select using (
    auth.uid() = employer_id or 
    auth.uid() = (select employer_id from public.jobs where id = job_id)
  );

create policy "Employers can update application statuses for own jobs" on public.applications
  for update using (
    auth.uid() = employer_id or 
    auth.uid() = (select employer_id from public.jobs where id = job_id)
  );

-- 5. SAVED JOBS
create table if not exists public.saved_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  saved_at timestamp with time zone default timezone('utc'::text, now()) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint unique_user_job unique(user_id, job_id)
);

alter table public.saved_jobs enable row level security;

create policy "Users can manage own saved jobs" on public.saved_jobs
  for all using (auth.uid() = user_id);

-- 6. NOTIFICATIONS
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  type text not null check (type in ('application_submitted', 'application_status', 'application_accepted', 'application_rejected', 'interview_scheduled', 'job_posted', 'message')),
  title text not null,
  message text not null,
  related_id uuid,
  is_read boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.notifications enable row level security;

create policy "Users can manage own notifications" on public.notifications
  for all using (auth.uid() = user_id);

-- 7. RESUMES
create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  resume_url text,
  pdf_url text,
  cloudinary_id text,
  is_primary boolean default false,
  template text default 'classic',
  data jsonb default '{}'::jsonb,
  uploaded_at timestamp with time zone default timezone('utc'::text, now()) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.resumes enable row level security;

create policy "Users can manage own resumes" on public.resumes
  for all using (auth.uid() = user_id);

-- 8. CERTIFICATES
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  test_id uuid not null, -- references tests(id), declared later
  certificate_id text not null unique,
  score numeric not null,
  percentage numeric not null,
  certificate_url text not null,
  issued_at timestamp with time zone default timezone('utc'::text, now()) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.certificates enable row level security;

create policy "Users can view own certificates" on public.certificates
  for select using (auth.uid() = user_id);

-- 9. INTERVIEWS
create table if not exists public.interviews (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  scheduled_date timestamp with time zone not null,
  type text default 'video' check (type in ('phone', 'video', 'in-person')),
  meeting_link text,
  round integer default 1,
  status text default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled', 'no-show')),
  feedback text,
  rating numeric,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.interviews enable row level security;

create policy "Users can view own interviews" on public.interviews
  for select using (auth.uid() = user_id);

create policy "Employers can manage interviews for their companies" on public.interviews
  for all using (
    auth.uid() = (select owner from public.companies where id = company_id)
  );

-- 10. OTPs
create table if not exists public.otps (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  otp text not null,
  purpose text not null check (purpose in ('registration', 'password-reset', 'login')),
  expires_at timestamp with time zone not null,
  verified boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 11. SERVICES
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null,
  price numeric not null,
  category text not null check (category in ('resume', 'interview', 'job-search', 'premium', 'other')),
  features text[] default '{}'::text[],
  icon text,
  badge text,
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.services enable row level security;

create policy "Anyone can view services" on public.services
  for select using (true);

-- 12. SERVICE ORDERS
create table if not exists public.service_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  amount numeric not null,
  payment_method text default 'upi' check (payment_method in ('upi', 'other')),
  payment_status text default 'pending' check (payment_status in ('pending', 'completed', 'failed', 'cancelled')),
  transaction_id text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.service_orders enable row level security;

create policy "Users can view own service orders" on public.service_orders
  for select using (auth.uid() = user_id);

-- 13. ORDERS (General Orders)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  amount numeric not null,
  status text default 'pending' check (status in ('pending', 'completed', 'failed', 'cancelled')),
  payment_id text,
  transaction_id text,
  expires_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.orders enable row level security;

create policy "Users can view own orders" on public.orders
  for select using (auth.uid() = user_id);

-- 14. TESTS
create table if not exists public.tests (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('hr', 'technical', 'aptitude')),
  description text not null,
  difficulty text default 'Medium',
  duration integer default 30,
  total_questions integer default 20,
  passing_marks integer default 12,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.tests enable row level security;

create policy "Anyone can view tests" on public.tests
  for select using (true);

-- Now add foreign key constraint back to certificates
alter table public.certificates 
  add constraint fk_certificates_test foreign key (test_id) references public.tests(id) on delete cascade;

-- 15. QUESTIONS (Study questions)
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid references public.tests(id) on delete set null,
  category text not null check (category in ('hr', 'technical', 'aptitude')),
  question text not null,
  options text[] not null,
  correct_answer text not null,
  difficulty text default 'Medium',
  marks integer default 1,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.questions enable row level security;

create policy "Anyone can view questions" on public.questions
  for select using (true);

-- 16. RESULTS (Test Results)
create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  test_id uuid not null references public.tests(id) on delete cascade,
  score integer not null,
  correct_answers integer not null,
  wrong_answers integer not null,
  percentage numeric not null,
  status text not null check (status in ('PASSED', 'FAILED')),
  submitted_at timestamp with time zone default timezone('utc'::text, now()) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.results enable row level security;

create policy "Users can view own results" on public.results
  for select using (auth.uid() = user_id);

-- 17. COMPANY EXPERIENCE (Interviewer experiences shared by users)
create table if not exists public.company_experiences (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  role text not null,
  difficulty text default 'Medium' check (difficulty in ('Easy', 'Medium', 'Hard')),
  verdict text default 'Pending' check (verdict in ('Selected', 'Rejected', 'Landed next round', 'Pending')),
  content text not null,
  user_id uuid not null references public.users(id) on delete cascade,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.company_experiences enable row level security;

create policy "Anyone can view company experiences" on public.company_experiences
  for select using (true);

create policy "Users can manage own experiences" on public.company_experiences
  for all using (auth.uid() = user_id);

-- 18. ASSESSMENT QUESTIONS (MCQs for assessments)
create table if not exists public.assessment_questions (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('hr', 'technical', 'aptitude')),
  question text not null,
  options text[] not null,
  correct_index integer not null check (correct_index >= 0 and correct_index <= 3),
  difficulty text default 'Medium' check (difficulty in ('Easy', 'Medium', 'Hard')),
  explanation text default '',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.assessment_questions enable row level security;

create policy "Anyone can view assessment questions" on public.assessment_questions
  for select using (true);

-- 19. ASSESSMENT RESULTS (Results from student dashboards)
create table if not exists public.assessment_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  category text not null check (category in ('hr', 'technical', 'aptitude')),
  assessment_name text not null,
  total_questions integer not null,
  attempted integer default 0,
  correct integer default 0,
  wrong integer default 0,
  score numeric default 0,
  percentage numeric default 0,
  passed boolean default false,
  time_taken_seconds integer default 0,
  question_ids uuid[] default '{}'::uuid[],
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.assessment_results enable row level security;

create policy "Users can view own assessment results" on public.assessment_results
  for select using (auth.uid() = user_id);

-- 20. INTERVIEW QUESTIONS (Prep section interview questions)
create table if not exists public.interview_questions (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('hr', 'technical', 'aptitude', 'experience')),
  question text not null,
  answer text not null,
  difficulty text default 'Medium' check (difficulty in ('Easy', 'Medium', 'Hard')),
  tags text[] default '{}'::text[],
  company text default '',
  role text default '',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.interview_questions enable row level security;

create policy "Anyone can view interview questions" on public.interview_questions
  for select using (true);
