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
