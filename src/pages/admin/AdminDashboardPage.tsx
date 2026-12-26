import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  FileEdit,
  Megaphone,
  MousePointerClick,
  PlusCircle,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import { AnimatedCounter } from '@/components/common/AnimatedCounter';
import { DEFAULT_CATEGORIES } from '@/constants/categories';
import { useToast } from '@/contexts/ToastContext';
import { formatDateDisplay, getDaysRemaining, getTodayIST, isJobExpired } from '@/lib/utils';
import { fetchAdminAnalytics, type AdminAnalyticsSummary } from '@/services/analyticsService';
import { createJob, fetchAdminJobs } from '@/services/jobsService';
import type { Job } from '@/types/database';

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [analytics, setAnalytics] = useState<AdminAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // Instant quick upload on Dashboard (Job Name + Apply Link + Deadline Date)
  const [quickTitle, setQuickTitle] = useState('');
  const [quickApplyUrl, setQuickApplyUrl] = useState('');
  const [quickLastDate, setQuickLastDate] = useState('');
  const [quickPosting, setQuickPosting] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const allJobs = await fetchAdminJobs();
        const summary = await fetchAdminAnalytics(allJobs);
        if (!mounted) return;
        setJobs(allJobs);
        setAnalytics(summary);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleQuickPost(e: React.FormEvent) {
    e.preventDefault();
    if (quickPosting) return;
    setQuickPosting(true);
    try {
      const created = await createJob({
        title: quickTitle,
        organization: '',
        category_slug: DEFAULT_CATEGORIES[0].slug,
        sector: 'Private',
        is_it: false,
        experience_level: 'Freshers',
        job_type: 'Full Time',
        location: 'All India',
        overview: '',
        description: '',
        qualification: 'Any Graduate',
        eligible_degrees: '',
        age_limit: '',
        experience: 'Freshers',
        salary: '',
        vacancies: '',
        application_fee: '',
        selection_process: '',
        required_documents: '',
        how_to_apply: '',
        start_date: getTodayIST(),
        last_date: quickLastDate,
        official_notification_url: '',
        official_apply_url: quickApplyUrl,
        additional_info: '',
        notification_pdf_url: '',
        thumbnail_url: '',
        is_featured: false,
        status: 'published',
      });
      setJobs((prev) => [created, ...prev]);
      setQuickTitle('');
      setQuickApplyUrl('');
      setQuickLastDate('');
      showToast('Job published live!', {
        description: `${created.title} is now visible on the main page.`,
      });
    } catch (err) {
      showToast('Could not publish job', {
        description: err instanceof Error ? err.message : 'Check Job Name and Apply URL.',
        variant: 'error',
      });
    } finally {
      setQuickPosting(false);
    }
  }

  const stats = useMemo(() => {
    const published = jobs.filter((j) => j.status === 'published');
    const drafts = jobs.filter((j) => j.status === 'draft');
    const expired = published.filter((j) => isJobExpired(j.last_date));
    const featured = published.filter((j) => j.is_featured && !isJobExpired(j.last_date));
    return {
      total: jobs.length,
      published: published.length,
      drafts: drafts.length,
      expired: expired.length,
      featured: featured.length,
      totalVisitors: analytics?.totalVisitors ?? 0,
      totalApplyClicks: analytics?.totalApplyClicks ?? 0,
    };
  }, [jobs, analytics]);

  const recentlyPublished = useMemo(
    () =>
      jobs
        .filter((j) => j.status === 'published')
        .sort(
          (a, b) =>
            new Date(b.published_at || b.created_at).getTime() -
            new Date(a.published_at || a.created_at).getTime()
        )
        .slice(0, 5),
    [jobs]
  );

  const recentlyUpdated = useMemo(
    () =>
      [...jobs]
        .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
        .slice(0, 5),
    [jobs]
  );

  const expiringSoon = useMemo(
    () =>
      jobs
        .filter((j) => {
          if (j.status !== 'published' || !j.last_date) return false;
          const days = getDaysRemaining(j.last_date);
          return days !== null && days >= 0 && days <= 7;
        })
        .sort((a, b) => (a.last_date || '').localeCompare(b.last_date || ''))
        .slice(0, 5),
    [jobs]
  );

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-56 rounded-xl bg-slate-200" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Header + Quick Actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Administrator Dashboard</h1>
          <p className="text-sm text-slate-600">
            Manage daily All-India job notifications, deadlines, and traffic insights.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/jobs/new"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-royal-600 px-4 text-sm font-bold text-white shadow-sm hover:bg-royal-700"
          >
            <PlusCircle className="h-4 w-4" />
            Add New Job
          </Link>
          <Link
            to="/admin/announcements"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-navy-900 hover:bg-slate-50"
          >
            <Megaphone className="h-4 w-4 text-royal-600" />
            Post Announcement
          </Link>
        </div>
      </div>

      {/* Instant Job Upload (Job Name + Apply Link + Deadline) */}
      <form
        onSubmit={handleQuickPost}
        className="rounded-2xl border border-royal-200 bg-gradient-to-r from-white via-royal-50/40 to-emerald-50/40 p-5 shadow-card"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-navy-900">
              Instant Post Job (Job Name + Apply Link + Deadline)
            </h2>
            <p className="text-xs text-slate-600">
              Enter Job Name, Official Apply Link, and Last Date to publish directly to the homepage.
            </p>
          </div>
          <Link to="/admin/jobs/new" className="text-xs font-bold text-royal-600 hover:underline">
            Choose category / more options &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-4">
            <label className="mb-1 block text-xs font-bold text-slate-600">Job Name *</label>
            <input
              type="text"
              required
              minLength={3}
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="e.g. Wipro Associate Hiring 2026"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-navy-900 focus:border-royal-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="mb-1 block text-xs font-bold text-slate-600">Apply Link *</label>
            <input
              type="url"
              required
              value={quickApplyUrl}
              onChange={(e) => setQuickApplyUrl(e.target.value)}
              placeholder="https://official-apply-link.com"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-navy-900 focus:border-royal-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-slate-600">Deadline Date *</label>
            <input
              type="date"
              required
              value={quickLastDate}
              onChange={(e) => setQuickLastDate(e.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-navy-900 focus:border-royal-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={quickPosting}
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-royal-600 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-royal-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {quickPosting ? 'Posting...' : 'Post Job'}
            </button>
          </div>
        </div>
      </form>

      {/* 7 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {[
          { label: 'Total Jobs', value: stats.total, icon: Briefcase, color: 'text-navy-900' },
          { label: 'Published', value: stats.published, icon: CheckCircle2, color: 'text-emerald-600' },
          { label: 'Drafts', value: stats.drafts, icon: FileEdit, color: 'text-slate-600' },
          { label: 'Expired', value: stats.expired, icon: AlertCircle, color: 'text-red-600' },
          { label: 'Featured', value: stats.featured, icon: Sparkles, color: 'text-royal-600' },
          { label: 'Visitors', value: stats.totalVisitors, icon: Users, color: 'text-navy-900' },
          { label: 'Apply Clicks', value: stats.totalApplyClicks, icon: MousePointerClick, color: 'text-emerald-600' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">{card.label}</span>
                <Icon className={`h-4 w-4 ${card.color}`} />
              </div>
              <p className={`mt-2 text-2xl font-extrabold ${card.color}`}>
                <AnimatedCounter value={card.value} />
              </p>
            </div>
          );
        })}
      </div>

      {/* Quick Actions Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          to="/admin/jobs/new"
          className="flex items-center gap-3 rounded-2xl border border-royal-200 bg-royal-50/70 p-4 text-sm font-bold text-navy-900 transition hover:bg-royal-100/70"
        >
          <PlusCircle className="h-5 w-5 text-royal-600 shrink-0" />
          <span>Publish Job</span>
        </Link>
        <Link
          to="/admin/jobs"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm font-bold text-navy-900 transition hover:bg-slate-50"
        >
          <Edit3 className="h-5 w-5 text-royal-600 shrink-0" />
          <span>Update Apply URL</span>
        </Link>
        <Link
          to="/admin/announcements"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm font-bold text-navy-900 transition hover:bg-slate-50"
        >
          <Megaphone className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>Manage Alerts</span>
        </Link>
        <Link
          to="/admin/analytics"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm font-bold text-navy-900 transition hover:bg-slate-50"
        >
          <BarChart3 className="h-5 w-5 text-navy-900 shrink-0" />
          <span>Full Analytics</span>
        </Link>
      </div>

      {/* Jobs Expiring Soon + Recently Published + Recently Updated */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Expiring Soon */}
        <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
              <Clock className="h-4 w-4 text-amber-600" />
              Jobs Expiring Soon
            </h2>
            <Link to="/admin/jobs" className="text-xs font-bold text-royal-600">
              Manage
            </Link>
          </div>
          {expiringSoon.length === 0 ? (
            <p className="text-xs text-slate-500">No published jobs closing within 7 days.</p>
          ) : (
            <ul className="space-y-3">
              {expiringSoon.map((j) => (
                <li
                  key={j.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-surface-50 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-navy-900">{j.title}</p>
                    <p className="text-[11px] font-semibold text-amber-700">
                      Ends: {formatDateDisplay(j.last_date)}
                    </p>
                  </div>
                  <Link
                    to={`/admin/jobs/${j.id}/edit`}
                    className="shrink-0 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-royal-600 ring-1 ring-slate-200"
                  >
                    Extend
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recently Published */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="mb-4 text-base font-extrabold text-navy-900">Recently Published</h2>
          {recentlyPublished.length === 0 ? (
            <p className="text-xs text-slate-500">No published jobs yet.</p>
          ) : (
            <ul className="space-y-3">
              {recentlyPublished.map((j) => (
                <li
                  key={j.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-surface-50 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-navy-900">{j.title}</p>
                    <p className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span>{j.organization}</span>
                      <span>&bull;</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Eye className="h-3 w-3" /> {j.views_count}
                      </span>
                    </p>
                  </div>
                  <Link
                    to={`/admin/jobs/${j.id}/edit`}
                    className="shrink-0 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-navy-900 ring-1 ring-slate-200"
                  >
                    Edit
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recently Updated / Activity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="mb-4 text-base font-extrabold text-navy-900">Recent Activity</h2>
          {recentlyUpdated.length === 0 ? (
            <p className="text-xs text-slate-500">No recent updates recorded.</p>
          ) : (
            <ul className="space-y-3">
              {recentlyUpdated.map((j) => (
                <li
                  key={j.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-surface-50 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-navy-900">{j.title}</p>
                    <p className="text-[11px] text-slate-500">
                      Status: <strong className="uppercase">{j.status}</strong> &bull; Updated{' '}
                      {formatDateDisplay(j.updated_at)}
                    </p>
                  </div>
                  <Link
                    to={`/admin/jobs/${j.id}/edit`}
                    className="shrink-0 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-navy-900 ring-1 ring-slate-200"
                  >
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Category-wise & Monthly Publishing Statistics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="mb-4 text-base font-extrabold text-navy-900">Category-wise Statistics</h2>
          {!analytics || analytics.categoryTraffic.length === 0 ? (
            <p className="text-xs text-slate-500">Publish jobs to see category distribution.</p>
          ) : (
            <div className="space-y-3">
              {analytics.categoryTraffic.slice(0, 8).map((cat) => {
                const maxJobs = Math.max(
                  ...analytics.categoryTraffic.map((c) => c.jobsCount),
                  1
                );
                const widthPct = Math.round((cat.jobsCount / maxJobs) * 100);
                return (
                  <div key={cat.categorySlug}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-bold text-navy-900 truncate">{cat.categoryName}</span>
                      <span className="text-slate-600 shrink-0">
                        {cat.jobsCount} jobs &bull; {cat.views} views
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-100">
                      <div
                        className="h-full rounded-full bg-royal-600"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="mb-4 text-base font-extrabold text-navy-900">
            Monthly Publishing Statistics
          </h2>
          {!analytics || analytics.monthlyPublishingSeries.length === 0 ? (
            <p className="text-xs text-slate-500">No monthly publishing history yet.</p>
          ) : (
            <div className="flex h-48 items-end gap-3 pt-4">
              {analytics.monthlyPublishingSeries.map((item) => {
                const maxVal = Math.max(
                  ...analytics.monthlyPublishingSeries.map((m) => m.count),
                  1
                );
                const heightPct = Math.max(8, Math.round((item.count / maxVal) * 100));
                return (
                  <div key={item.month} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-xs font-extrabold text-navy-900">{item.count}</span>
                    <div className="flex h-28 w-full items-end rounded-xl bg-surface-100 p-1">
                      <div
                        className="w-full rounded-lg bg-gradient-to-t from-navy-900 to-royal-600 transition-all"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500">{item.month}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
