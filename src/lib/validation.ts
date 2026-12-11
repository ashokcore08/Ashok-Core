import { z } from 'zod';

const optionalHttpUrl = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const u = new URL(val);
        return u.protocol === 'http:' || u.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Must be a valid http:// or https:// URL' }
  );

export const jobFormSchema = z.object({
  title: z.string().trim().min(3, 'Job title must be at least 3 characters').max(180),
  organization: z.string().trim().min(2, 'Company / Organization name is required').max(150),
  category_slug: z.string().trim().min(1, 'Please select a job category'),
  sector: z.enum(['Government', 'Private']),
  is_it: z.boolean(),
  experience_level: z.enum(['Freshers', 'Experienced', 'Both']),
  job_type: z.string().trim().min(1, 'Job type is required'),
  location: z.string().trim().min(2, 'Location is required').max(140),
  overview: z.string().trim().max(1000),
  description: z.string().trim().min(10, 'Job description must be at least 10 characters'),
  qualification: z.string().trim().min(2, 'Educational qualification is required').max(200),
  eligible_degrees: z.string().trim().max(300),
  age_limit: z.string().trim().max(160),
  experience: z.string().trim().max(160),
  salary: z.string().trim().max(160),
  vacancies: z
    .string()
    .trim()
    .refine((v) => !v || (/^\d+$/.test(v) && Number(v) >= 0), {
      message: 'Vacancies must be a whole number',
    }),
  application_fee: z.string().trim().max(400),
  selection_process: z.string().trim().max(1200),
  required_documents: z.string().trim().max(1200),
  how_to_apply: z.string().trim().max(2000),
  start_date: z.string().trim(),
  last_date: z.string().trim().min(1, 'Application deadline date is required'),
  official_notification_url: optionalHttpUrl,
  official_apply_url: optionalHttpUrl,
  additional_info: z.string().trim().max(2500),
  notification_pdf_url: optionalHttpUrl,
  thumbnail_url: optionalHttpUrl,
  is_featured: z.boolean(),
  status: z.enum(['draft', 'published', 'unpublished']),
});

export const announcementFormSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(160),
  message: z.string().trim().min(5, 'Message must be at least 5 characters').max(600),
  announcement_type: z.enum([
    'Important Recruitment Update',
    'New Vacancy Announcement',
    'Last Date Reminder',
    'Exam Notification',
    'Admit Card Update',
    'Result',
    'Interview Announcement',
  ]),
  link_url: optionalHttpUrl,
  is_active: z.boolean(),
  priority: z.number().int().min(0).max(100),
  expires_at: z.string().trim(),
});
