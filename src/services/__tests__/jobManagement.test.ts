import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Announcement, Job } from '@/types/database';

// In-memory simulated Supabase database to test full CRUD, query filters, and click/view flows
const db = vi.hoisted(() => ({
  jobs: [] as Job[],
  announcements: [] as Announcement[],
  categories: [
    { id: 'cat-1', name: 'Central Government Jobs', slug: 'central-government-jobs', is_active: true },
    { id: 'cat-4', name: 'IT & Software Jobs', slug: 'it-software-jobs', is_active: true },
  ],
  pageViews: [] as Array<Record<string, unknown>>,
  jobClicks: [] as Array<Record<string, unknown>>,
}));

function makeQueryBuilder(table: string) {
  let filters: Array<(row: Record<string, unknown>) => boolean> = [];
  let orderBy: { col: string; asc: boolean } | null = null;
  let rangeBounds: [number, number] | null = null;
  let pendingInsert: Record<string, unknown> | null = null;
  let pendingUpdate: Record<string, unknown> | null = null;
  let isDelete = false;
  let isSingle = false;
  let isMaybeSingle = false;

  const execute = async () => {
    const nowIso = new Date().toISOString();

    if (table === 'jobs') {
      if (pendingInsert) {
        const created: Job = {
          id: `job-${db.jobs.length + 1}`,
          views_count: 0,
          apply_clicks_count: 0,
          created_at: nowIso,
          updated_at: nowIso,
          ...(pendingInsert as Partial<Job>),
        } as Job;
        db.jobs.push(created);
        return { data: isSingle || isMaybeSingle ? created : [created], error: null };
      }

      if (pendingUpdate) {
        const matched = db.jobs.filter((row) => filters.every((fn) => fn(row as unknown as Record<string, unknown>)));
        matched.forEach((row) => {
          Object.assign(row, pendingUpdate, { updated_at: nowIso });
        });
        const first = matched[0] ?? null;
        return { data: isSingle || isMaybeSingle ? first : matched, error: first ? null : { message: 'Not found' } };
      }

      if (isDelete) {
        db.jobs = db.jobs.filter((row) => !filters.every((fn) => fn(row as unknown as Record<string, unknown>)));
        return { data: null, error: null };
      }

      let rows = db.jobs.filter((row) => filters.every((fn) => fn(row as unknown as Record<string, unknown>)));
      if (orderBy) {
        const { col, asc } = orderBy;
        rows = [...rows].sort((a, b) => {
          const av = String((a as unknown as Record<string, unknown>)[col] ?? '');
          const bv = String((b as unknown as Record<string, unknown>)[col] ?? '');
          return asc ? av.localeCompare(bv) : bv.localeCompare(av);
        });
      }
      const totalCount = rows.length;
      if (rangeBounds) {
        rows = rows.slice(rangeBounds[0], rangeBounds[1] + 1);
      }
      if (isSingle || isMaybeSingle) {
        return { data: rows[0] ?? null, error: null, count: totalCount };
      }
      return { data: rows, error: null, count: totalCount };
    }

    if (table === 'job_categories') {
      const rows = db.categories.filter((row) => filters.every((fn) => fn(row as unknown as Record<string, unknown>)));
      return { data: isMaybeSingle ? rows[0] ?? null : rows, error: null };
    }

    if (table === 'announcements') {
      if (pendingInsert) {
        const created: Announcement = {
          id: `ann-${db.announcements.length + 1}`,
          created_at: nowIso,
          updated_at: nowIso,
          ...(pendingInsert as Partial<Announcement>),
        } as Announcement;
        db.announcements.push(created);
        return { data: created, error: null };
      }
      if (pendingUpdate) {
        const matched = db.announcements.filter((r) => filters.every((fn) => fn(r as unknown as Record<string, unknown>)));
        matched.forEach((r) => Object.assign(r, pendingUpdate, { updated_at: nowIso }));
        return { data: matched[0] ?? null, error: null };
      }
      if (isDelete) {
        db.announcements = db.announcements.filter((r) => !filters.every((fn) => fn(r as unknown as Record<string, unknown>)));
        return { data: null, error: null };
      }
      const rows = db.announcements.filter((r) => filters.every((fn) => fn(r as unknown as Record<string, unknown>)));
      return { data: rows, error: null };
    }

    if (table === 'page_views') {
      if (pendingInsert) {
        db.pageViews.push({ id: `pv-${db.pageViews.length + 1}`, created_at: nowIso, ...pendingInsert });
        if (pendingInsert.job_id) {
          const j = db.jobs.find((x) => x.id === pendingInsert!.job_id);
          if (j) j.views_count += 1;
        }
        return { data: pendingInsert, error: null };
      }
      return { data: db.pageViews, error: null };
    }

    if (table === 'job_clicks') {
      if (pendingInsert) {
        db.jobClicks.push({ id: `jc-${db.jobClicks.length + 1}`, created_at: nowIso, ...pendingInsert });
        if (pendingInsert.click_type === 'apply') {
          const j = db.jobs.find((x) => x.id === pendingInsert!.job_id);
          if (j) j.apply_clicks_count += 1;
        }
        return { data: pendingInsert, error: null };
      }
      return { data: db.jobClicks, error: null };
    }

    return { data: [], error: null };
  };

  const builder: Record<string, unknown> = {
    select: () => builder,
    insert: (payload: Record<string, unknown>) => {
      pendingInsert = payload;
      return builder;
    },
    update: (payload: Record<string, unknown>) => {
      pendingUpdate = payload;
      return builder;
    },
    delete: () => {
      isDelete = true;
      return builder;
    },
    eq: (col: string, val: unknown) => {
      filters.push((r) => r[col] === val);
      return builder;
    },
    neq: (col: string, val: unknown) => {
      filters.push((r) => r[col] !== val);
      return builder;
    },
    in: (col: string, vals: unknown[]) => {
      filters.push((r) => vals.includes(r[col]));
      return builder;
    },
    ilike: (col: string, pattern: string) => {
      const needle = pattern.replace(/%/g, '').toLowerCase();
      filters.push((r) => String(r[col] ?? '').toLowerCase().includes(needle));
      return builder;
    },
    gte: (col: string, val: string) => {
      filters.push((r) => String(r[col] ?? '') >= val);
      return builder;
    },
    lte: (col: string, val: string) => {
      filters.push((r) => String(r[col] ?? '') <= val);
      return builder;
    },
    lt: (col: string, val: string) => {
      filters.push((r) => Boolean(r[col]) && String(r[col]) < val);
      return builder;
    },
    or: (expr: string) => {
      // Minimal OR evaluator for our query patterns
      const clauses = expr.split(',');
      filters.push((r) =>
        clauses.some((clause) => {
          if (clause.includes('.is.null')) {
            const col = clause.split('.')[0];
            return r[col] === null || r[col] === undefined;
          }
          if (clause.includes('.gte.')) {
            const [col, val] = clause.split('.gte.');
            return String(r[col] ?? '') >= val;
          }
          if (clause.includes('.eq.')) {
            const [col, val] = clause.split('.eq.');
            return String(r[col]) === val;
          }
          if (clause.includes('.ilike.')) {
            const [col, pat] = clause.split('.ilike.');
            const needle = pat.replace(/%/g, '').toLowerCase();
            return String(r[col] ?? '').toLowerCase().includes(needle);
          }
          return true;
        })
      );
      return builder;
    },
    order: (col: string, opts?: { ascending?: boolean }) => {
      orderBy = { col, asc: opts?.ascending ?? true };
      return builder;
    },
    range: (from: number, to: number) => {
      rangeBounds = [from, to];
      return builder;
    },
    limit: (n: number) => {
      rangeBounds = [0, n - 1];
      return builder;
    },
    single: () => {
      isSingle = true;
      return execute();
    },
    maybeSingle: () => {
      isMaybeSingle = true;
      return execute();
    },
    then: (resolve: (val: unknown) => void, reject?: (err: unknown) => void) =>
      execute().then(resolve, reject),
  };

  return builder;
}

vi.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    from: (table: string) => makeQueryBuilder(table),
    rpc: async () => ({
      data: {
        total_published: db.jobs.filter((j) => j.status === 'published').length,
        active_jobs: db.jobs.filter((j) => j.status === 'published').length,
        government_jobs: db.jobs.filter((j) => j.status === 'published' && j.sector === 'Government').length,
        private_jobs: db.jobs.filter((j) => j.status === 'published' && j.sector === 'Private').length,
        category_counts: {},
      },
      error: null,
    }),
  },
}));

import {
  createJob,
  deleteJob,
  duplicateJob,
  extendJobDeadline,
  fetchHomepageData,
  fetchJobBySlug,
  fetchPublicJobs,
  toggleJobFeatured,
  updateJob,
  updateJobStatus,
} from '@/services/jobsService';
import {
  createAnnouncement,
  deleteAnnouncement,
  fetchActiveAnnouncements,
  toggleAnnouncementActive,
} from '@/services/announcementsService';
import { fetchAdminAnalytics, trackJobClick, trackPageView } from '@/services/analyticsService';
import type { JobFormInput } from '@/types/database';

const BASE_JOB_INPUT: JobFormInput = {
  title: 'Junior Software Developer',
  organization: 'National Tech Corp',
  category_slug: 'it-software-jobs',
  sector: 'Private',
  is_it: true,
  experience_level: 'Freshers',
  job_type: 'Full Time',
  location: 'All India / Bengaluru',
  overview: 'Full-stack React & Node opportunity.',
  description: 'Develop modern cloud-native web applications across India.',
  qualification: 'B.Tech / MCA',
  eligible_degrees: 'B.E, B.Tech, MCA',
  age_limit: '21-28 Years',
  experience: 'Freshers',
  salary: '6.5 LPA',
  vacancies: '50',
  application_fee: 'Free',
  selection_process: 'Online Coding Test + Technical Interview',
  required_documents: 'Resume, ID Proof',
  how_to_apply: 'Apply online through the official careers portal.',
  start_date: '2026-12-01',
  last_date: '2099-12-31',
  official_notification_url: 'https://example.com/notification-v1.pdf',
  official_apply_url: 'https://example.com/apply-v1',
  additional_info: 'Remote onboarding supported.',
  notification_pdf_url: '',
  thumbnail_url: '',
  is_featured: false,
  status: 'published',
};

describe('End-to-End Job Management, Apply Link Updates, Announcements & Analytics', () => {
  beforeEach(() => {
    db.jobs = [];
    db.announcements = [];
    db.pageViews = [];
    db.jobClicks = [];
  });

  it('posts a new job, updates its official apply link & deadline without duplicating, and serves the updated link publicly', async () => {
    // 1. Admin creates & publishes a job
    const created = await createJob(BASE_JOB_INPUT);
    expect(created.id).toBe('job-1');
    expect(created.official_apply_url).toBe('https://example.com/apply-v1');
    expect(created.status).toBe('published');
    expect(db.jobs).toHaveLength(1);

    // 2. Public visitor fetches the job by slug
    const initialPublic = await fetchJobBySlug(created.slug);
    expect(initialPublic.job?.official_apply_url).toBe('https://example.com/apply-v1');

    // 3. Admin updates the Apply URL, Notification URL, and Deadline
    const updated = await updateJob(created.id, {
      ...BASE_JOB_INPUT,
      official_apply_url: 'https://example.com/apply-v2-updated',
      official_notification_url: 'https://example.com/notification-v2.pdf',
      last_date: '2099-11-15',
      description: 'Updated description with revised official application portal.',
    });

    // Must NOT create duplicate record
    expect(db.jobs).toHaveLength(1);
    expect(updated.id).toBe(created.id);
    expect(updated.slug).toBe(created.slug);
    expect(updated.official_apply_url).toBe('https://example.com/apply-v2-updated');
    expect(updated.official_notification_url).toBe('https://example.com/notification-v2.pdf');
    expect(updated.last_date).toBe('2099-11-15');

    // 4. Public website immediately gets the updated Apply URL
    const afterUpdatePublic = await fetchJobBySlug(created.slug);
    expect(afterUpdatePublic.job?.official_apply_url).toBe('https://example.com/apply-v2-updated');
    expect(afterUpdatePublic.job?.last_date).toBe('2099-11-15');
  });

  it('supports publish/draft/unpublish, feature toggle, duplicate, deadline extension, and delete', async () => {
    const job = await createJob({ ...BASE_JOB_INPUT, status: 'draft' });
    expect((await fetchPublicJobs()).jobs).toHaveLength(0);

    await updateJobStatus(job.id, 'published');
    expect((await fetchPublicJobs()).jobs).toHaveLength(1);

    const featured = await toggleJobFeatured(job.id, true);
    expect(featured.is_featured).toBe(true);

    const copy = await duplicateJob(featured);
    expect(copy.id).not.toBe(job.id);
    expect(copy.status).toBe('draft');
    expect(copy.title).toContain('(Copy)');
    expect(db.jobs).toHaveLength(2);

    const extended = await extendJobDeadline(job.id, '2099-12-31', true);
    expect(extended.last_date).toBe('2099-12-31');

    await updateJobStatus(job.id, 'unpublished');
    expect((await fetchPublicJobs()).jobs).toHaveLength(0);

    await deleteJob(copy.id);
    expect(db.jobs).toHaveLength(1);
  });

  it('supports public search and filtering across jobs', async () => {
    await createJob(BASE_JOB_INPUT);
    await createJob({
      ...BASE_JOB_INPUT,
      title: 'SSC Junior Engineer',
      organization: 'Staff Selection Commission',
      category_slug: 'central-government-jobs',
      sector: 'Government',
      is_it: false,
      location: 'Delhi NCR',
      qualification: 'Diploma / B.E',
      official_apply_url: 'https://ssc.gov.in/apply',
    });

    const govOnly = await fetchPublicJobs({ sector: 'Government' });
    expect(govOnly.jobs).toHaveLength(1);
    expect(govOnly.jobs[0].organization).toBe('Staff Selection Commission');

    const searchByCity = await fetchPublicJobs({ search: 'Bengaluru' });
    expect(searchByCity.jobs).toHaveLength(1);
    expect(searchByCity.jobs[0].title).toBe('Junior Software Developer');
  });

  it('manages announcements and records real view/click analytics', async () => {
    const job = await createJob(BASE_JOB_INPUT);

    const ann = await createAnnouncement({
      title: 'Application Link Updated',
      message: 'Official portal link has been refreshed for all candidates.',
      announcement_type: 'Important Recruitment Update',
      link_url: 'https://example.com/apply-v2',
      is_active: true,
      priority: 10,
      expires_at: '',
    });
    expect(await fetchActiveAnnouncements()).toHaveLength(1);
    await toggleAnnouncementActive(ann.id, false);
    expect(await fetchActiveAnnouncements()).toHaveLength(0);
    await deleteAnnouncement(ann.id);
    expect(db.announcements).toHaveLength(0);

    await trackPageView({ path: `/jobs/${job.slug}`, jobId: job.id, categorySlug: job.category_slug });
    await trackJobClick(job.id, 'apply');
    await trackJobClick(job.id, 'share_whatsapp');

    const analytics = await fetchAdminAnalytics(db.jobs);
    expect(analytics.totalVisitors).toBe(1);
    expect(analytics.totalPageViews).toBe(1);
    expect(analytics.totalApplyClicks).toBe(1);
    expect(analytics.totalShareClicks).toBe(1);
  });

  it('allows instant 2-field job upload and shows all published jobs on the homepage', async () => {
    for (let i = 1; i <= 10; i += 1) {
      const created = await createJob({
        ...BASE_JOB_INPUT,
        title: `Quick Job ${i}`,
        organization: '',
        description: '',
        location: '',
        qualification: '',
        official_apply_url: `https://example.com/apply-${i}`,
      });
      expect(created.organization).toBe('Official Recruitment');
      expect(created.description.length).toBeGreaterThanOrEqual(10);
    }

    const home = await fetchHomepageData();
    expect(home.latestJobs).toHaveLength(10);
  });
});
