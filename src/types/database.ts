export type JobSector = 'Government' | 'Private';
export type ExperienceLevel = 'Freshers' | 'Experienced' | 'Both';
export type JobStatus = 'draft' | 'published' | 'unpublished';

export type AnnouncementType =
  | 'Important Recruitment Update'
  | 'New Vacancy Announcement'
  | 'Last Date Reminder'
  | 'Exam Notification'
  | 'Admit Card Update'
  | 'Result'
  | 'Interview Announcement';

export type ClickType =
  | 'apply'
  | 'notification_pdf'
  | 'share_whatsapp'
  | 'share_telegram'
  | 'copy_link';

export interface JobCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  sector: 'Government' | 'Private' | 'IT' | 'Internship' | 'Exam' | 'General';
  display_order: number;
  is_active: boolean;
  created_at?: string;
}

export interface Job {
  id: string;
  slug: string;
  title: string;
  organization: string;
  category_id: string | null;
  category_name: string;
  category_slug: string;
  sector: JobSector;
  is_it: boolean;
  experience_level: ExperienceLevel;
  job_type: string;
  location: string;
  overview: string | null;
  description: string;
  qualification: string;
  eligible_degrees: string | null;
  age_limit: string | null;
  experience: string;
  salary: string | null;
  vacancies: number | null;
  application_fee: string | null;
  selection_process: string | null;
  required_documents: string | null;
  how_to_apply: string | null;
  start_date: string | null;
  last_date: string | null;
  official_notification_url: string | null;
  official_apply_url: string | null;
  additional_info: string | null;
  notification_pdf_url: string | null;
  thumbnail_url: string | null;
  is_featured: boolean;
  status: JobStatus;
  views_count: number;
  apply_clicks_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  announcement_type: AnnouncementType;
  link_url: string | null;
  is_active: boolean;
  priority: number;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicStats {
  total_published: number;
  active_jobs: number;
  government_jobs: number;
  private_jobs: number;
  category_counts: Record<
    string,
    {
      total: number;
      active: number;
      views: number;
    }
  >;
}

export interface JobClickRecord {
  id: string;
  job_id: string;
  click_type: ClickType;
  referrer: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface PageViewRecord {
  id: string;
  path: string;
  job_id: string | null;
  category_slug: string | null;
  visitor_id: string;
  referrer: string | null;
  utm_source: string | null;
  device_type: 'mobile' | 'tablet' | 'desktop';
  created_at: string;
}

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface JobFormInput {
  title: string;
  organization: string;
  category_slug: string;
  sector: JobSector;
  is_it: boolean;
  experience_level: ExperienceLevel;
  job_type: string;
  location: string;
  overview: string;
  description: string;
  qualification: string;
  eligible_degrees: string;
  age_limit: string;
  experience: string;
  salary: string;
  vacancies: string;
  application_fee: string;
  selection_process: string;
  required_documents: string;
  how_to_apply: string;
  start_date: string;
  last_date: string;
  official_notification_url: string;
  official_apply_url: string;
  additional_info: string;
  notification_pdf_url: string;
  thumbnail_url: string;
  is_featured: boolean;
  status: JobStatus;
}
