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
  ('Freshers Jobs', 'freshers-jobs', 'Entry-level opportunities tailored for 2024–2026 graduates & freshers.', 'Sparkles', 'General', 13, true),
  ('Experienced Jobs', 'experienced-jobs', 'Mid-level and senior roles for working professionals across industries.', 'Award', 'General', 14, true),
  ('Results & Admit Cards', 'results-admit-cards', 'Official exam results, merit lists, scorecards & hall ticket download links.', 'FileCheck2', 'Exam', 15, true),
  ('Exam Notifications', 'exam-notifications', 'Upcoming competitive exam schedules, calendars, syllabi & notifications.', 'BellRing', 'Exam', 16, true)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  icon = EXCLUDED.icon,
  sector = EXCLUDED.sector,
  display_order = EXCLUDED.display_order,
  is_active = EXCLUDED.is_active;
