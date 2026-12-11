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

-- ----------------------------------------------------------------------------
-- 8. Explicit Table & Function Privileges (enforced by RLS above)
-- ----------------------------------------------------------------------------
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
