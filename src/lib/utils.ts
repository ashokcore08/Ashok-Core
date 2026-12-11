import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Job } from '@/types/database';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Returns today's date string in YYYY-MM-DD formatted in Asia/Kolkata (IST)
 * so All-India application deadlines match official Indian recruitment dates.
 */
export function getTodayIST(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function isJobExpired(lastDate: string | null | undefined, referenceDate?: string): boolean {
  if (!lastDate) return false;
  const clean = lastDate.slice(0, 10);
  const today = referenceDate ?? getTodayIST();
  return clean < today;
}

export function getDaysRemaining(lastDate: string | null | undefined, referenceDate?: string): number | null {
  if (!lastDate) return null;
  const clean = lastDate.slice(0, 10);
  const today = referenceDate ?? getTodayIST();
  const [ly, lm, ld] = clean.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  if (!ly || !lm || !ld || !ty || !tm || !td) return null;
  const lastMs = Date.UTC(ly, lm - 1, ld);
  const todayMs = Date.UTC(ty, tm - 1, td);
  return Math.round((lastMs - todayMs) / (1000 * 60 * 60 * 24));
}

export function isJobUrgent(lastDate: string | null | undefined, referenceDate?: string): boolean {
  const days = getDaysRemaining(lastDate, referenceDate);
  return days !== null && days >= 0 && days <= 5;
}

export function isJobNew(publishedAt: string | null | undefined, createdAt?: string): boolean {
  const target = publishedAt || createdAt;
  if (!target) return false;
  const diffHours = (Date.now() - new Date(target).getTime()) / (1000 * 60 * 60);
  return diffHours >= 0 && diffHours <= 72;
}

export function formatDateDisplay(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Open / Not Specified';
  const clean = dateStr.slice(0, 10);
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function slugifyJobTitle(title: string, organization?: string): string {
  const base = organization ? `${title} ${organization}` : title;
  const slug = base
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 76);
  return slug || `job-${Date.now()}`;
}

export function sanitizeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function getJobShareText(job: Pick<Job, 'title' | 'organization' | 'location' | 'last_date' | 'qualification' | 'slug'>, origin: string): string {
  const url = `${origin}/jobs/${job.slug}`;
  const lastDate = job.last_date ? formatDateDisplay(job.last_date) : 'Apply Soon';
  return [
    `*${job.title}*`,
    `Organization: ${job.organization}`,
    `Qualification: ${job.qualification}`,
    `Location: ${job.location}`,
    `Last Date: ${lastDate}`,
    ``,
    `Details & Official Apply Link:`,
    url,
    ``,
    `Via ASHOKCORE JOB UPDATES`,
  ].join('\n');
}

export function getOrCreateVisitorId(): string {
  try {
    const key = 'ashokcore_visitor_id';
    let id = localStorage.getItem(key);
    if (!id || id.length < 8) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return `v_${Date.now()}`;
  }
}

export function detectDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 768) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}
