-- ============================================================================
-- ASHOKCORE JOB UPDATES - Migration 001: Initial Schema, Functions & Triggers
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Single Authorized Admin Users Table
-- The singleton_guard constraint strictly enforces ONLY ONE admin record.
CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL DEFAULT 'Administrator',
  is_active boolean NOT NULL DEFAULT true,
  singleton_guard boolean NOT NULL DEFAULT true UNIQUE CHECK (singleton_guard = true),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Job Categories Table
CREATE TABLE IF NOT EXISTS public.job_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  icon text NOT NULL DEFAULT 'Briefcase',
  sector text NOT NULL DEFAULT 'General' CHECK (sector IN ('Government', 'Private', 'IT', 'Internship', 'Exam', 'General')),
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Jobs Table
CREATE TABLE IF NOT EXISTS public.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  organization text NOT NULL CHECK (char_length(trim(organization)) >= 2),
  category_id uuid REFERENCES public.job_categories(id) ON DELETE SET NULL,
  category_name text NOT NULL,
  category_slug text NOT NULL,
  sector text NOT NULL DEFAULT 'Private' CHECK (sector IN ('Government', 'Private')),
  is_it boolean NOT NULL DEFAULT false,
  experience_level text NOT NULL DEFAULT 'Freshers' CHECK (experience_level IN ('Freshers', 'Experienced', 'Both')),
  job_type text NOT NULL DEFAULT 'Full Time',
  location text NOT NULL DEFAULT 'All India',
  overview text,
  description text NOT NULL CHECK (char_length(trim(description)) >= 10),
  qualification text NOT NULL DEFAULT 'Any Graduate',
  eligible_degrees text,
  age_limit text,
  experience text NOT NULL DEFAULT 'Freshers / 0-2 Years',
  salary text,
  vacancies integer CHECK (vacancies IS NULL OR vacancies >= 0),
  application_fee text,
  selection_process text,
  required_documents text,
  how_to_apply text,
  start_date date,
  last_date date,
  official_notification_url text,
  official_apply_url text,
  additional_info text,
  notification_pdf_url text,
  thumbnail_url text,
  is_featured boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'unpublished')),
  views_count integer NOT NULL DEFAULT 0,
  apply_clicks_count integer NOT NULL DEFAULT 0,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Announcements Table
CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  message text NOT NULL CHECK (char_length(trim(message)) >= 5),
  announcement_type text NOT NULL CHECK (
    announcement_type IN (
      'Important Recruitment Update',
      'New Vacancy Announcement',
      'Last Date Reminder',
      'Exam Notification',
      'Admit Card Update',
      'Result',
      'Interview Announcement'
    )
  ),
  link_url text,
  is_active boolean NOT NULL DEFAULT true,
  priority integer NOT NULL DEFAULT 0,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Job Clicks Analytics Table
CREATE TABLE IF NOT EXISTS public.job_clicks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  click_type text NOT NULL DEFAULT 'apply' CHECK (
    click_type IN ('apply', 'notification_pdf', 'share_whatsapp', 'share_telegram', 'copy_link')
  ),
  referrer text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Page Views Analytics Table
CREATE TABLE IF NOT EXISTS public.page_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  path text NOT NULL CHECK (char_length(trim(path)) >= 1),
  job_id uuid REFERENCES public.jobs(id) ON DELETE CASCADE,
  category_slug text,
  visitor_id text NOT NULL CHECK (char_length(trim(visitor_id)) >= 4),
  referrer text,
  utm_source text,
  device_type text DEFAULT 'mobile' CHECK (device_type IN ('mobile', 'tablet', 'desktop')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for fast mobile queries & analytics
CREATE INDEX IF NOT EXISTS idx_jobs_status_published ON public.jobs (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_category_slug ON public.jobs (category_slug);
CREATE INDEX IF NOT EXISTS idx_jobs_last_date ON public.jobs (last_date);
CREATE INDEX IF NOT EXISTS idx_jobs_featured ON public.jobs (is_featured) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_jobs_sector ON public.jobs (sector);
CREATE INDEX IF NOT EXISTS idx_announcements_active ON public.announcements (is_active, priority DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_clicks_job_id ON public.job_clicks (job_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_clicks_created ON public.job_clicks (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_page_views_created ON public.page_views (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_page_views_job_id ON public.page_views (job_id) WHERE job_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_page_views_category ON public.page_views (category_slug) WHERE category_slug IS NOT NULL;

-- Automatic updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_admin_users_updated_at ON public.admin_users;
CREATE TRIGGER trg_admin_users_updated_at
  BEFORE UPDATE ON public.admin_users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_jobs_updated_at ON public.jobs;
CREATE TRIGGER trg_jobs_updated_at
  BEFORE UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_announcements_updated_at ON public.announcements;
CREATE TRIGGER trg_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Automatically set published_at when status transitions to 'published'
CREATE OR REPLACE FUNCTION public.handle_job_publish_timestamp()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'published' AND NEW.published_at IS NULL THEN
    NEW.published_at = now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_jobs_publish_ts ON public.jobs;
CREATE TRIGGER trg_jobs_publish_ts
  BEFORE INSERT OR UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.handle_job_publish_timestamp();

-- Server-side IST date expiry helper
CREATE OR REPLACE FUNCTION public.current_ist_date()
RETURNS date
LANGUAGE sql
STABLE
AS $$
  SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date;
$$;

CREATE OR REPLACE FUNCTION public.is_job_expired(p_last_date date)
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT CASE
    WHEN p_last_date IS NULL THEN false
    ELSE p_last_date < public.current_ist_date()
  END;
$$;

-- Atomic counter increment triggers (so public users never need UPDATE on jobs)
CREATE OR REPLACE FUNCTION public.increment_job_click_counter()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.click_type = 'apply' THEN
    UPDATE public.jobs
    SET apply_clicks_count = apply_clicks_count + 1
    WHERE id = NEW.job_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_job_clicks_increment ON public.job_clicks;
CREATE TRIGGER trg_job_clicks_increment
  AFTER INSERT ON public.job_clicks
  FOR EACH ROW EXECUTE FUNCTION public.increment_job_click_counter();

CREATE OR REPLACE FUNCTION public.increment_job_view_counter()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.job_id IS NOT NULL THEN
    UPDATE public.jobs
    SET views_count = views_count + 1
    WHERE id = NEW.job_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_page_views_increment ON public.page_views;
CREATE TRIGGER trg_page_views_increment
  AFTER INSERT ON public.page_views
  FOR EACH ROW EXECUTE FUNCTION public.increment_job_view_counter();

-- Public Statistics RPC (real database counts only)
CREATE OR REPLACE FUNCTION public.get_public_stats()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH today AS (
    SELECT public.current_ist_date() AS d
  ),
  published_jobs AS (
    SELECT j.*, (j.last_date IS NOT NULL AND j.last_date < (SELECT d FROM today)) AS is_expired
    FROM public.jobs j
    WHERE j.status = 'published'
  ),
  category_counts AS (
    SELECT
      c.slug,
      COUNT(p.id) FILTER (WHERE p.id IS NOT NULL) AS total_count,
      COUNT(p.id) FILTER (WHERE p.id IS NOT NULL AND NOT p.is_expired) AS active_count,
      COALESCE(SUM(p.views_count), 0) AS total_views
    FROM public.job_categories c
    LEFT JOIN published_jobs p ON p.category_slug = c.slug
    WHERE c.is_active = true
    GROUP BY c.slug
  )
  SELECT jsonb_build_object(
    'total_published', (SELECT COUNT(*) FROM published_jobs),
    'active_jobs', (SELECT COUNT(*) FROM published_jobs WHERE NOT is_expired),
    'government_jobs', (SELECT COUNT(*) FROM published_jobs WHERE sector = 'Government' AND NOT is_expired),
    'private_jobs', (SELECT COUNT(*) FROM published_jobs WHERE sector = 'Private' AND NOT is_expired),
    'category_counts', COALESCE((
      SELECT jsonb_object_agg(
        slug,
        jsonb_build_object(
          'total', total_count,
          'active', active_count,
          'views', total_views
        )
      )
      FROM category_counts
    ), '{}'::jsonb)
  );
$$;

-- ============================================================================
-- ASHOKCORE JOB UPDATES - Migration 002: Row Level Security & Storage Policies
-- ============================================================================

-- Admin verification helper (Single Authorized Admin only)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users au
    WHERE au.id = auth.uid()
      AND au.is_active = true
  );
$$;

-- Enable RLS on all tables
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 1. admin_users policies
-- Only the authenticated admin can view their own admin record.
-- Public visitors & unauthenticated users have ZERO access.
-- Creation/modification is restricted to service_role (SQL / setup script).
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admin can read own admin record" ON public.admin_users;
CREATE POLICY "Admin can read own admin record"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id AND is_active = true);

-- ----------------------------------------------------------------------------
-- 2. job_categories policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read active categories" ON public.job_categories;
CREATE POLICY "Public can read active categories"
  ON public.job_categories
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Only admin can insert categories" ON public.job_categories;
CREATE POLICY "Only admin can insert categories"
  ON public.job_categories
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admin can update categories" ON public.job_categories;
CREATE POLICY "Only admin can update categories"
  ON public.job_categories
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admin can delete categories" ON public.job_categories;
CREATE POLICY "Only admin can delete categories"
  ON public.job_categories
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 3. jobs policies
-- Public visitors can read ONLY published jobs (including expired archive).
-- Only the single authorized admin can read drafts/unpublished or mutate jobs.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read published jobs" ON public.jobs;
CREATE POLICY "Public can read published jobs"
  ON public.jobs
  FOR SELECT
  TO anon, authenticated
  USING (status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS "Only admin can insert jobs" ON public.jobs;
CREATE POLICY "Only admin can insert jobs"
  ON public.jobs
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admin can update jobs" ON public.jobs;
CREATE POLICY "Only admin can update jobs"
  ON public.jobs
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admin can delete jobs" ON public.jobs;
CREATE POLICY "Only admin can delete jobs"
  ON public.jobs
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. announcements policies
-- Public visitors can read ONLY active, non-expired announcements.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read active announcements" ON public.announcements;
CREATE POLICY "Public can read active announcements"
  ON public.announcements
  FOR SELECT
  TO anon, authenticated
  USING (
    (is_active = true AND (expires_at IS NULL OR expires_at > now()))
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Only admin can insert announcements" ON public.announcements;
CREATE POLICY "Only admin can insert announcements"
  ON public.announcements
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admin can update announcements" ON public.announcements;
CREATE POLICY "Only admin can update announcements"
  ON public.announcements
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admin can delete announcements" ON public.announcements;
CREATE POLICY "Only admin can delete announcements"
  ON public.announcements
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. job_clicks policies
-- Public can record click events on published jobs (apply clicks blocked if expired).
-- Only admin can view or delete click analytics.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can insert valid job clicks" ON public.job_clicks;
CREATE POLICY "Public can insert valid job clicks"
  ON public.job_clicks
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.jobs j
      WHERE j.id = job_id
        AND j.status = 'published'
        AND (
          click_type <> 'apply'
          OR NOT public.is_job_expired(j.last_date)
        )
    )
  );

DROP POLICY IF EXISTS "Only admin can read job clicks" ON public.job_clicks;
CREATE POLICY "Only admin can read job clicks"
  ON public.job_clicks
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Only admin can delete job clicks" ON public.job_clicks;
CREATE POLICY "Only admin can delete job clicks"
  ON public.job_clicks
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. page_views policies
-- Public can record anonymous page views; only admin can read analytics.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can insert page views" ON public.page_views;
CREATE POLICY "Public can insert page views"
  ON public.page_views
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(path)) >= 1
    AND char_length(trim(visitor_id)) >= 4
  );

DROP POLICY IF EXISTS "Only admin can read page views" ON public.page_views;
CREATE POLICY "Only admin can read page views"
  ON public.page_views
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Only admin can delete page views" ON public.page_views;
CREATE POLICY "Only admin can delete page views"
  ON public.page_views
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. Supabase Storage Buckets & Policies
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'job-notifications',
    'job-notifications',
    true,
    15728640, -- 15 MB
    ARRAY['application/pdf']
  ),
  (
    'job-thumbnails',
    'job-thumbnails',
    true,
    5242880, -- 5 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read access for job storage" ON storage.objects;
CREATE POLICY "Public read access for job storage"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id IN ('job-notifications', 'job-thumbnails'));

DROP POLICY IF EXISTS "Only admin can upload job storage" ON storage.objects;
CREATE POLICY "Only admin can upload job storage"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('job-notifications', 'job-thumbnails')
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Only admin can update job storage" ON storage.objects;
CREATE POLICY "Only admin can update job storage"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('job-notifications', 'job-thumbnails')
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id IN ('job-notifications', 'job-thumbnails')
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Only admin can delete job storage" ON storage.objects;
CREATE POLICY "Only admin can delete job storage"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('job-notifications', 'job-thumbnails')
    AND public.is_admin()
  );

-- Explicit Table & Function Privileges (enforced by RLS above)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.admin_users TO authenticated;
GRANT SELECT ON public.job_categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.job_categories TO authenticated;
GRANT SELECT ON public.jobs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jobs TO authenticated;
GRANT SELECT ON public.announcements TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcements TO authenticated;
GRANT INSERT ON public.job_clicks TO anon;
GRANT SELECT, INSERT, DELETE ON public.job_clicks TO authenticated;
GRANT INSERT ON public.page_views TO anon;
GRANT SELECT, INSERT, DELETE ON public.page_views TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_stats() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_job_expired(date) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.current_ist_date() TO anon, authenticated;

-- ============================================================================
-- ASHOKCORE JOB UPDATES - Migration 003: All-India Job Categories Seed
-- ============================================================================

INSERT INTO public.job_categories (name, slug, description, icon, sector, display_order, is_active)
VALUES
  ('Central Government Jobs', 'central-government-jobs', 'UPSC, SSC, Ministries, PSUs & Central department recruitments across India.', 'Landmark', 'Government', 1, true),
  ('State Government Jobs', 'state-government-jobs', 'State PSC, police, revenue, health & state-level public sector vacancies across India.', 'Building2', 'Government', 2, true),
  ('Private Jobs', 'private-jobs', 'Verified corporate, MNC, startup, operations, finance & core sector openings.', 'Briefcase', 'Private', 3, true),
  ('IT & Software Jobs', 'it-software-jobs', 'Software engineering, cloud, QA, data science, cybersecurity & tech roles.', 'Code2', 'IT', 4, true),
  ('Work From Home', 'work-from-home', 'Remote, hybrid & flexible work-from-home opportunities across India.', 'Laptop', 'Private', 5, true),
  ('Internships', 'internships', 'Paid & academic internships for college students and recent graduates.', 'GraduationCap', 'Internship', 6, true),
  ('Apprenticeships', 'apprenticeships', 'NATS, NAPS, PSU & industrial technical apprenticeship programs.', 'Wrench', 'Government', 7, true),
  ('Walk-in Interviews', 'walk-in-interviews', 'Direct walk-in recruitment drives across major Indian cities.', 'CalendarCheck', 'Private', 8, true),
  ('Banking Jobs', 'banking-jobs', 'IBPS, SBI, RBI, NABARD, regional rural banks & private banking careers.', 'Banknote', 'Government', 9, true),
  ('Railway Jobs', 'railway-jobs', 'RRB NTPC, Group D, ALP, Technician & Indian Railways recruitment alerts.', 'Train', 'Government', 10, true),
  ('Defence Jobs', 'defence-jobs', 'Indian Army, Navy, Air Force, Agniveer, NDA, CDS & CAPF vacancies.', 'Shield', 'Government', 11, true),
  ('Teaching Jobs', 'teaching-jobs', 'KVS, NVS, CTET, UGC NET, assistant professor & school educator vacancies.', 'BookOpen', 'Government', 12, true),
  ('Freshers Jobs', 'freshers-jobs', 'Entry-level opportunities tailored for 2024â€“2026 graduates & freshers.', 'Sparkles', 'General', 13, true),
  ('Experienced Jobs', 'experienced-jobs', 'Mid-level and senior roles for working professionals across industries.', 'Award', 'General', 14, true),
  ('Exam Notifications', 'exam-notifications', 'Upcoming competitive exam schedules, calendars, syllabi & notifications.', 'BellRing', 'Exam', 15, true)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  icon = EXCLUDED.icon,
  sector = EXCLUDED.sector,
  display_order = EXCLUDED.display_order,
  is_active = EXCLUDED.is_active;

UPDATE public.job_categories
SET is_active = false
WHERE slug = 'results-admit-cards';

-- ============================================================================
-- 4. Link Single Authorized Administrator (ashokcore08@gmail.com)
-- ============================================================================
INSERT INTO public.admin_users (id, email, full_name, is_active, singleton_guard)
SELECT id, email, 'Ashokcore Admin', true, true
FROM auth.users
WHERE lower(email) = lower('ashokcore08@gmail.com')
ON CONFLICT (singleton_guard) DO UPDATE
SET id = EXCLUDED.id, email = EXCLUDED.email, is_active = true;
