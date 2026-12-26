import { describe, expect, it } from 'vitest';
import { DEFAULT_CATEGORIES } from '@/constants/categories';
import {
  getDaysRemaining,
  isJobExpired,
  isJobUrgent,
  sanitizeExternalUrl,
  slugifyJobTitle,
} from '@/lib/utils';
import { announcementFormSchema, jobFormSchema } from '@/lib/validation';

describe('ASHOKCORE JOB UPDATES - Core Utilities & Security Validation', () => {
  it('provides all 15 All-India job categories without regional restrictions', () => {
    expect(DEFAULT_CATEGORIES).toHaveLength(15);
    const serialized = JSON.stringify(DEFAULT_CATEGORIES).toLowerCase();
    expect(serialized).not.toContain('telangana');
  });

  it('accurately detects expired and urgent jobs against reference IST date', () => {
    expect(isJobExpired('2026-12-10', '2026-12-11')).toBe(true);
    expect(isJobExpired('2026-12-11', '2026-12-11')).toBe(false);
    expect(isJobExpired(null, '2026-12-11')).toBe(false);

    expect(getDaysRemaining('2026-12-14', '2026-12-11')).toBe(3);
    expect(isJobUrgent('2026-12-14', '2026-12-11')).toBe(true);
    expect(isJobUrgent('2026-12-25', '2026-12-11')).toBe(false);
    expect(isJobUrgent('2026-12-10', '2026-12-11')).toBe(false);
  });

  it('sanitizes external URLs to prevent javascript: or data: injection', () => {
    expect(sanitizeExternalUrl('https://ssc.gov.in/apply')).toBe('https://ssc.gov.in/apply');
    expect(sanitizeExternalUrl('http://example.com/job')).toBe('http://example.com/job');
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeExternalUrl('')).toBeNull();
  });

  it('generates clean SEO-friendly slugs', () => {
    expect(slugifyJobTitle('Software Developer (Freshers)', 'Infosys India')).toBe(
      'software-developer-freshers-infosys-india'
    );
  });

  it('validates job and announcement payloads strictly', () => {
    const validJob = jobFormSchema.safeParse({
      title: 'Software Engineer Trainee',
      organization: 'National Informatics Centre',
      category_slug: 'it-software-jobs',
      sector: 'Government',
      is_it: true,
      experience_level: 'Freshers',
      job_type: 'Full Time',
      location: 'All India',
      overview: 'Entry level role',
      description: 'Full stack engineering opportunity across India.',
      qualification: 'B.Tech / MCA',
      eligible_degrees: 'B.Tech CSE/IT',
      age_limit: '18-28 Years',
      experience: 'Freshers',
      salary: '₹56,100',
      vacancies: '40',
      application_fee: 'Nil',
      selection_process: 'Written + Interview',
      required_documents: 'Degree, ID',
      how_to_apply: 'Apply via official NIC portal.',
      start_date: '2026-12-01',
      last_date: '2026-12-30',
      official_notification_url: 'https://nic.in/notif.pdf',
      official_apply_url: 'https://nic.in/apply',
      additional_info: '',
      notification_pdf_url: '',
      thumbnail_url: '',
      is_featured: true,
      status: 'published',
    });
    expect(validJob.success).toBe(true);

    const invalidUrlJob = jobFormSchema.safeParse({
      ...(validJob.success ? validJob.data : {}),
      vacancies: '40',
      official_apply_url: 'javascript:evil()',
    });
    expect(invalidUrlJob.success).toBe(false);

    const minimalQuickUploadJob = jobFormSchema.safeParse({
      ...(validJob.success ? validJob.data : {}),
      organization: '',
      description: '',
      location: '',
      qualification: '',
      vacancies: '',
      last_date: '2026-12-30',
    });
    expect(minimalQuickUploadJob.success).toBe(true);

    const missingDeadlineJob = jobFormSchema.safeParse({
      ...(validJob.success ? validJob.data : {}),
      organization: '',
      description: '',
      vacancies: '',
      last_date: '',
    });
    expect(missingDeadlineJob.success).toBe(false);

    const validAnn = announcementFormSchema.safeParse({
      title: 'SSC CGL Tier-1 Admit Card Out',
      message: 'Download your hall ticket from the official SSC regional portal.',
      announcement_type: 'Admit Card Update',
      link_url: 'https://ssc.gov.in',
      is_active: true,
      priority: 10,
      expires_at: '',
    });
    expect(validAnn.success).toBe(true);
  });
});
