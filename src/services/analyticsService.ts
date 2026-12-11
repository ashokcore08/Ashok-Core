import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { detectDeviceType, getOrCreateVisitorId } from '@/lib/utils';
import type { ClickType, Job, JobClickRecord, PageViewRecord } from '@/types/database';

const trackedSessionPaths = new Set<string>();

export async function trackPageView(params: {
  path: string;
  jobId?: string | null;
  categorySlug?: string | null;
}): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  if (params.path.startsWith('/admin')) return;

  const dedupeKey = `${params.path}:${params.jobId ?? ''}`;
  if (trackedSessionPaths.has(dedupeKey)) return;
  trackedSessionPaths.add(dedupeKey);

  try {
    const searchParams =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const utmSource = searchParams?.get('utm_source') || null;
    const referrer = typeof document !== 'undefined' && document.referrer ? document.referrer : null;

    await supabase.from('page_views').insert({
      path: params.path,
      job_id: params.jobId ?? null,
      category_slug: params.categorySlug ?? null,
      visitor_id: getOrCreateVisitorId(),
      referrer,
      utm_source: utmSource,
      device_type: detectDeviceType(),
    });
  } catch {
    // Non-blocking analytics
  }
}

export async function trackJobClick(jobId: string, clickType: ClickType): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    await supabase.from('job_clicks').insert({
      job_id: jobId,
      click_type: clickType,
      referrer: typeof document !== 'undefined' && document.referrer ? document.referrer : null,
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 220) : null,
    });
  } catch {
    // Non-blocking analytics
  }
}

export interface AdminAnalyticsSummary {
  totalVisitors: number;
  dailyVisitors: number;
  monthlyVisitors: number;
  totalPageViews: number;
  totalApplyClicks: number;
  totalShareClicks: number;
  totalPdfClicks: number;
  deviceBreakdown: { mobile: number; tablet: number; desktop: number };
  topViewedJobs: Job[];
  topClickedJobs: Job[];
  categoryTraffic: Array<{
    categoryName: string;
    categorySlug: string;
    jobsCount: number;
    views: number;
    clicks: number;
  }>;
  dailySeries: Array<{
    date: string;
    views: number;
    clicks: number;
  }>;
  monthlyPublishingSeries: Array<{
    month: string;
    count: number;
  }>;
}

export async function fetchAdminAnalytics(jobs: Job[]): Promise<AdminAnalyticsSummary> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      totalVisitors: 0,
      dailyVisitors: 0,
      monthlyVisitors: 0,
      totalPageViews: 0,
      totalApplyClicks: 0,
      totalShareClicks: 0,
      totalPdfClicks: 0,
      deviceBreakdown: { mobile: 0, tablet: 0, desktop: 0 },
      topViewedJobs: [],
      topClickedJobs: [],
      categoryTraffic: [],
      dailySeries: [],
      monthlyPublishingSeries: [],
    };
  }

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [viewsRes, clicksRes] = await Promise.all([
    supabase
      .from('page_views')
      .select('id, path, job_id, category_slug, visitor_id, device_type, created_at')
      .order('created_at', { ascending: false })
      .limit(5000),
    supabase
      .from('job_clicks')
      .select('id, job_id, click_type, created_at')
      .order('created_at', { ascending: false })
      .limit(5000),
  ]);

  const views = (viewsRes.data ?? []) as PageViewRecord[];
  const clicks = (clicksRes.data ?? []) as JobClickRecord[];

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const monthPrefix = now.toISOString().slice(0, 7);

  const uniqueAll = new Set<string>();
  const uniqueDaily = new Set<string>();
  const uniqueMonthly = new Set<string>();
  const deviceBreakdown = { mobile: 0, tablet: 0, desktop: 0 };

  const dailyMap = new Map<string, { views: number; clicks: number }>();
  for (let i = 13; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    dailyMap.set(d.toISOString().slice(0, 10), { views: 0, clicks: 0 });
  }

  for (const v of views) {
    uniqueAll.add(v.visitor_id);
    const dStr = v.created_at.slice(0, 10);
    if (dStr === todayStr) uniqueDaily.add(v.visitor_id);
    if (v.created_at.slice(0, 7) === monthPrefix) uniqueMonthly.add(v.visitor_id);
    if (v.device_type === 'mobile') deviceBreakdown.mobile += 1;
    else if (v.device_type === 'tablet') deviceBreakdown.tablet += 1;
    else deviceBreakdown.desktop += 1;

    const bucket = dailyMap.get(dStr);
    if (bucket) bucket.views += 1;
  }

  let totalApplyClicks = 0;
  let totalShareClicks = 0;
  let totalPdfClicks = 0;

  for (const c of clicks) {
    if (c.click_type === 'apply') totalApplyClicks += 1;
    else if (c.click_type === 'notification_pdf') totalPdfClicks += 1;
    else totalShareClicks += 1;

    const dStr = c.created_at.slice(0, 10);
    const bucket = dailyMap.get(dStr);
    if (bucket && c.click_type === 'apply') bucket.clicks += 1;
  }

  const categoryMap = new Map<
    string,
    { categoryName: string; categorySlug: string; jobsCount: number; views: number; clicks: number }
  >();

  for (const j of jobs) {
    const existing = categoryMap.get(j.category_slug) ?? {
      categoryName: j.category_name,
      categorySlug: j.category_slug,
      jobsCount: 0,
      views: 0,
      clicks: 0,
    };
    existing.jobsCount += 1;
    existing.views += j.views_count || 0;
    existing.clicks += j.apply_clicks_count || 0;
    categoryMap.set(j.category_slug, existing);
  }

  const monthlyPubMap = new Map<string, number>();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthlyPubMap.set(key, 0);
  }
  for (const j of jobs) {
    const key = (j.published_at || j.created_at).slice(0, 7);
    if (monthlyPubMap.has(key)) {
      monthlyPubMap.set(key, (monthlyPubMap.get(key) ?? 0) + 1);
    }
  }

  const topViewedJobs = [...jobs]
    .sort((a, b) => (b.views_count || 0) - (a.views_count || 0))
    .slice(0, 6);

  const topClickedJobs = [...jobs]
    .sort((a, b) => (b.apply_clicks_count || 0) - (a.apply_clicks_count || 0))
    .slice(0, 6);

  return {
    totalVisitors: uniqueAll.size,
    dailyVisitors: uniqueDaily.size,
    monthlyVisitors: uniqueMonthly.size,
    totalPageViews: views.length,
    totalApplyClicks: Math.max(
      totalApplyClicks,
      jobs.reduce((sum, j) => sum + (j.apply_clicks_count || 0), 0)
    ),
    totalShareClicks,
    totalPdfClicks,
    deviceBreakdown,
    topViewedJobs,
    topClickedJobs,
    categoryTraffic: Array.from(categoryMap.values()).sort((a, b) => b.views - a.views),
    dailySeries: Array.from(dailyMap.entries()).map(([date, val]) => ({
      date,
      views: val.views,
      clicks: val.clicks,
    })),
    monthlyPublishingSeries: Array.from(monthlyPubMap.entries()).map(([month, count]) => ({
      month,
      count,
    })),
  };
}
