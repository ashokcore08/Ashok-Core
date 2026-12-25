import { DEFAULT_CATEGORIES } from '@/constants/categories';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { getTodayIST, isJobExpired, slugifyJobTitle } from '@/lib/utils';
import { jobFormSchema } from '@/lib/validation';
import type {
  Job,
  JobCategory,
  JobFormInput,
  JobStatus,
  PublicStats,
} from '@/types/database';

export interface JobQueryOptions {
  search?: string;
  categorySlug?: string;
  sector?: 'Government' | 'Private' | '';
  itFilter?: 'it' | 'non-it' | '';
  experienceLevel?: 'Freshers' | 'Experienced' | '';
  qualification?: string;
  location?: string;
  salaryQuery?: string;
  jobType?: string;
  deadlineFilter?: 'active' | 'closing_soon' | 'expired' | 'all';
  featuredOnly?: boolean;
  sort?: 'latest' | 'oldest' | 'closing_soon';
  page?: number;
  pageSize?: number;
}

export interface PaginatedJobsResult {
  jobs: Job[];
  total: number;
  hasMore: boolean;
}

const EMPTY_STATS: PublicStats = {
  total_published: 0,
  active_jobs: 0,
  government_jobs: 0,
  private_jobs: 0,
  category_counts: {},
};

export async function fetchPublicCategories(): Promise<JobCategory[]> {
  if (!isSupabaseConfigured || !supabase) {
    return DEFAULT_CATEGORIES.map((c, idx) => ({ ...c, id: `cat-${idx + 1}` }));
  }

  const { data, error } = await supabase
    .from('job_categories')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (error || !data || data.length === 0) {
    return DEFAULT_CATEGORIES.map((c, idx) => ({ ...c, id: `cat-${idx + 1}` }));
  }

  return (data as JobCategory[]).filter((c) => c.slug !== 'results-admit-cards');
}

export async function fetchPublicStats(): Promise<PublicStats> {
  if (!isSupabaseConfigured || !supabase) {
    return EMPTY_STATS;
  }

  const { data, error } = await supabase.rpc('get_public_stats');
  if (error || !data) {
    return EMPTY_STATS;
  }

  return data as PublicStats;
}

export async function fetchPublicJobs(options: JobQueryOptions = {}): Promise<PaginatedJobsResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { jobs: [], total: 0, hasMore: false };
  }

  const {
    search = '',
    categorySlug = '',
    sector = '',
    itFilter = '',
    experienceLevel = '',
    qualification = '',
    location = '',
    salaryQuery = '',
    jobType = '',
    deadlineFilter = 'all',
    featuredOnly = false,
    sort = 'latest',
    page = 1,
    pageSize = 12,
  } = options;

  let query = supabase
    .from('jobs')
    .select('*', { count: 'exact' })
    .eq('status', 'published');

  if (categorySlug) {
    if (categorySlug === 'freshers-jobs') {
      query = query.or('category_slug.eq.freshers-jobs,experience_level.eq.Freshers');
    } else if (categorySlug === 'experienced-jobs') {
      query = query.or('category_slug.eq.experienced-jobs,experience_level.eq.Experienced');
    } else if (categorySlug === 'it-software-jobs') {
      query = query.or('category_slug.eq.it-software-jobs,is_it.eq.true');
    } else {
      query = query.eq('category_slug', categorySlug);
    }
  }

  if (sector) {
    query = query.eq('sector', sector);
  }

  if (itFilter === 'it') {
    query = query.eq('is_it', true);
  } else if (itFilter === 'non-it') {
    query = query.eq('is_it', false);
  }

  if (experienceLevel) {
    query = query.in('experience_level', [experienceLevel, 'Both']);
  }

  if (qualification) {
    query = query.ilike('qualification', `%${qualification}%`);
  }

  if (location) {
    query = query.ilike('location', `%${location}%`);
  }

  if (salaryQuery) {
    query = query.ilike('salary', `%${salaryQuery}%`);
  }

  if (jobType) {
    query = query.eq('job_type', jobType);
  }

  if (featuredOnly) {
    query = query.eq('is_featured', true);
  }

  const today = getTodayIST();
  if (deadlineFilter === 'active') {
    query = query.or(`last_date.is.null,last_date.gte.${today}`);
  } else if (deadlineFilter === 'expired') {
    query = query.lt('last_date', today);
  } else if (deadlineFilter === 'closing_soon') {
    const plusFive = new Date();
    plusFive.setDate(plusFive.getDate() + 5);
    const maxDate = plusFive.toISOString().slice(0, 10);
    query = query.gte('last_date', today).lte('last_date', maxDate);
  }

  const trimmedSearch = search.trim();
  if (trimmedSearch) {
    const safe = trimmedSearch.replace(/[,%()]/g, ' ').trim();
    if (safe) {
      query = query.or(
        `title.ilike.%${safe}%,organization.ilike.%${safe}%,qualification.ilike.%${safe}%,location.ilike.%${safe}%,category_name.ilike.%${safe}%`
      );
    }
  }

  if (sort === 'oldest') {
    query = query.order('published_at', { ascending: true, nullsFirst: false });
  } else if (sort === 'closing_soon') {
    query = query
      .order('last_date', { ascending: true, nullsFirst: false })
      .order('published_at', { ascending: false });
  } else {
    query = query.order('published_at', { ascending: false, nullsFirst: false });
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;
  if (error) {
    throw new Error(error.message);
  }

  const jobs = (data ?? []) as Job[];
  const total = count ?? jobs.length;

  return {
    jobs,
    total,
    hasMore: from + jobs.length < total,
  };
}

export async function fetchHomepageData(): Promise<{
  latestJobs: Job[];
  featuredJobs: Job[];
  urgentJobs: Job[];
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { latestJobs: [], featuredJobs: [], urgentJobs: [] };
  }

  const today = getTodayIST();

  const [latestRes, featuredRes, urgentRes] = await Promise.all([
    supabase
      .from('jobs')
      .select('*')
      .eq('status', 'published')
      .or(`last_date.is.null,last_date.gte.${today}`)
      .order('published_at', { ascending: false })
      .limit(200),
    supabase
      .from('jobs')
      .select('*')
      .eq('status', 'published')
      .eq('is_featured', true)
      .or(`last_date.is.null,last_date.gte.${today}`)
      .order('published_at', { ascending: false })
      .limit(6),
    supabase
      .from('jobs')
      .select('*')
      .eq('status', 'published')
      .gte('last_date', today)
      .order('last_date', { ascending: true })
      .limit(6),
  ]);

  return {
    latestJobs: (latestRes.data ?? []) as Job[],
    featuredJobs: (featuredRes.data ?? []) as Job[],
    urgentJobs: ((urgentRes.data ?? []) as Job[]).filter((j) => !isJobExpired(j.last_date)),
  };
}

export async function fetchJobBySlug(slug: string): Promise<{
  job: Job | null;
  relatedJobs: Job[];
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { job: null, relatedJobs: [] };
  }

  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (error || !data) {
    return { job: null, relatedJobs: [] };
  }

  const job = data as Job;
  const today = getTodayIST();

  const { data: related } = await supabase
    .from('jobs')
    .select('*')
    .eq('status', 'published')
    .neq('id', job.id)
    .or(`category_slug.eq.${job.category_slug},sector.eq.${job.sector}`)
    .or(`last_date.is.null,last_date.gte.${today}`)
    .order('published_at', { ascending: false })
    .limit(4);

  return {
    job,
    relatedJobs: (related ?? []) as Job[],
  };
}

// ============================================================================
// ADMIN CRUD OPERATIONS
// ============================================================================

export async function fetchAdminJobs(): Promise<Job[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Job[];
}

export async function fetchAdminJobById(id: string): Promise<Job | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as Job | null) ?? null;
}

async function resolveCategoryInfo(categorySlug: string): Promise<{ id: string | null; name: string }> {
  const fallback = DEFAULT_CATEGORIES.find((c) => c.slug === categorySlug);
  if (!supabase) {
    return { id: null, name: fallback?.name ?? categorySlug };
  }

  const { data } = await supabase
    .from('job_categories')
    .select('id, name')
    .eq('slug', categorySlug)
    .maybeSingle();

  if (data) {
    return { id: data.id as string, name: data.name as string };
  }
  return { id: null, name: fallback?.name ?? categorySlug };
}

async function ensureUniqueSlug(baseSlug: string, excludeId?: string): Promise<string> {
  if (!supabase) return baseSlug;
  let candidate = baseSlug;
  for (let i = 0; i < 6; i += 1) {
    let query = supabase.from('jobs').select('id').eq('slug', candidate);
    if (excludeId) query = query.neq('id', excludeId);
    const { data } = await query.maybeSingle();
    if (!data) return candidate;
    candidate = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
  }
  return `${baseSlug}-${Date.now().toString(36)}`;
}

function normalizeJobPayload(
  parsed: ReturnType<typeof jobFormSchema.parse>,
  categoryInfo: { id: string | null; name: string }
) {
  const safeOrganization = parsed.organization.trim() || 'Official Recruitment';
  const safeDescription =
    parsed.description.trim().length >= 10
      ? parsed.description.trim()
      : `Official job notification for ${parsed.title}. Click Apply Now to visit the official application portal.`;

  return {
    title: parsed.title,
    organization: safeOrganization,
    category_id: categoryInfo.id,
    category_name: categoryInfo.name,
    category_slug: parsed.category_slug,
    sector: parsed.sector,
    is_it: parsed.is_it,
    experience_level: parsed.experience_level,
    job_type: parsed.job_type,
    location: parsed.location || 'All India',
    overview: parsed.overview || null,
    description: safeDescription,
    qualification: parsed.qualification || 'Any Graduate',
    eligible_degrees: parsed.eligible_degrees || null,
    age_limit: parsed.age_limit || null,
    experience: parsed.experience || 'Freshers',
    salary: parsed.salary || null,
    vacancies: parsed.vacancies ? Number(parsed.vacancies) : null,
    application_fee: parsed.application_fee || null,
    selection_process: parsed.selection_process || null,
    required_documents: parsed.required_documents || null,
    how_to_apply: parsed.how_to_apply || null,
    start_date: parsed.start_date || null,
    last_date: parsed.last_date || null,
    official_notification_url: parsed.official_notification_url || null,
    official_apply_url: parsed.official_apply_url || null,
    additional_info: parsed.additional_info || null,
    notification_pdf_url: parsed.notification_pdf_url || null,
    thumbnail_url: parsed.thumbnail_url || null,
    is_featured: parsed.is_featured,
    status: parsed.status,
  };
}

export async function createJob(input: JobFormInput): Promise<Job> {
  if (!supabase) throw new Error('Supabase is not configured');

  const parsed = jobFormSchema.parse(input);
  const categoryInfo = await resolveCategoryInfo(parsed.category_slug);
  const baseSlug = slugifyJobTitle(parsed.title, parsed.organization);
  const slug = await ensureUniqueSlug(baseSlug);

  const payload = {
    ...normalizeJobPayload(parsed, categoryInfo),
    slug,
    published_at: parsed.status === 'published' ? new Date().toISOString() : null,
  };

  const { data, error } = await supabase.from('jobs').insert(payload).select('*').single();
  if (error) throw new Error(error.message);
  return data as Job;
}

export async function updateJob(id: string, input: JobFormInput): Promise<Job> {
  if (!supabase) throw new Error('Supabase is not configured');

  const parsed = jobFormSchema.parse(input);
  const categoryInfo = await resolveCategoryInfo(parsed.category_slug);
  const payload = normalizeJobPayload(parsed, categoryInfo);

  // Preserve existing slug and existing published_at unless newly published
  const existing = await fetchAdminJobById(id);
  if (!existing) throw new Error('Job record not found');

  const updateFields = {
    ...payload,
    published_at:
      parsed.status === 'published'
        ? existing.published_at || new Date().toISOString()
        : existing.published_at,
  };

  const { data, error } = await supabase
    .from('jobs')
    .update(updateFields)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Job;
}

export async function updateJobStatus(id: string, status: JobStatus): Promise<Job> {
  if (!supabase) throw new Error('Supabase is not configured');

  const updateFields: Partial<Job> = { status };
  if (status === 'published') {
    const existing = await fetchAdminJobById(id);
    if (existing && !existing.published_at) {
      updateFields.published_at = new Date().toISOString();
    }
  }

  const { data, error } = await supabase
    .from('jobs')
    .update(updateFields)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Job;
}

export async function toggleJobFeatured(id: string, isFeatured: boolean): Promise<Job> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase
    .from('jobs')
    .update({ is_featured: isFeatured })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Job;
}

export async function extendJobDeadline(
  id: string,
  newLastDate: string,
  reactivate = true
): Promise<Job> {
  if (!supabase) throw new Error('Supabase is not configured');

  const updateFields: Record<string, unknown> = {
    last_date: newLastDate || null,
  };
  if (reactivate) {
    updateFields.status = 'published';
  }

  const { data, error } = await supabase
    .from('jobs')
    .update(updateFields)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Job;
}

export async function duplicateJob(job: Job): Promise<Job> {
  if (!supabase) throw new Error('Supabase is not configured');

  const slug = await ensureUniqueSlug(`${job.slug}-copy`);
  const {
    id: _id,
    created_at: _created,
    updated_at: _updated,
    views_count: _views,
    apply_clicks_count: _clicks,
    published_at: _pub,
    ...rest
  } = job;

  const { data, error } = await supabase
    .from('jobs')
    .insert({
      ...rest,
      title: `${job.title} (Copy)`,
      slug,
      status: 'draft',
      is_featured: false,
      published_at: null,
      views_count: 0,
      apply_clicks_count: 0,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Job;
}

export async function deleteJob(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase.from('jobs').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
