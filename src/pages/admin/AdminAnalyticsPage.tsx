import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Download,
  Eye,
  Monitor,
  MousePointerClick,
  Share2,
  Smartphone,
  Tablet,
  Users,
} from 'lucide-react';
import { AnimatedCounter } from '@/components/common/AnimatedCounter';
import { fetchAdminAnalytics, type AdminAnalyticsSummary } from '@/services/analyticsService';
import { fetchAdminJobs } from '@/services/jobsService';

export function AdminAnalyticsPage() {
  const [data, setData] = useState<AdminAnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetchAdminJobs()
      .then((jobs) => fetchAdminAnalytics(jobs))
      .then((summary) => {
        if (mounted) setData(summary);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-48 rounded-xl bg-slate-200" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  const totalDeviceViews =
    data.deviceBreakdown.mobile + data.deviceBreakdown.tablet + data.deviceBreakdown.desktop;

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Real-Time Traffic &amp; Click Analytics</h1>
        <p className="text-sm text-slate-600">
          Metrics computed directly from recorded <code className="font-mono">page_views</code> and{' '}
          <code className="font-mono">job_clicks</code> events.
        </p>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total Visitors', value: data.totalVisitors, icon: Users },
          { label: 'Daily Visitors', value: data.dailyVisitors, icon: Users },
          { label: 'Monthly Visitors', value: data.monthlyVisitors, icon: BarChart3 },
          { label: 'Total Page Views', value: data.totalPageViews, icon: Eye },
          { label: 'Apply Clicks', value: data.totalApplyClicks, icon: MousePointerClick },
          { label: 'Share / PDF Clicks', value: data.totalShareClicks + data.totalPdfClicks, icon: Share2 },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>{kpi.label}</span>
                <Icon className="h-4 w-4 text-royal-600" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-navy-900">
                <AnimatedCounter value={kpi.value} />
              </p>
            </div>
          );
        })}
      </div>

      {/* 14-day Trend + Device Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card lg:col-span-2">
          <h2 className="text-base font-extrabold text-navy-900">
            Last 14 Days — Views &amp; Apply Clicks
          </h2>
          <div className="mt-4 flex h-48 items-end gap-1.5 overflow-x-auto pt-4">
            {data.dailySeries.map((d) => {
              const maxV = Math.max(...data.dailySeries.map((x) => x.views), 1);
              const hPct = Math.max(6, Math.round((d.views / maxV) * 100));
              return (
                <div key={d.date} className="flex min-w-[26px] flex-1 flex-col items-center gap-1.5">
                  <span className="text-[10px] font-bold text-navy-900">{d.views}</span>
                  <div className="flex h-28 w-full items-end rounded-lg bg-surface-100 p-0.5">
                    <div
                      className="w-full rounded bg-royal-600"
                      style={{ height: `${hPct}%` }}
                      title={`${d.date}: ${d.views} views, ${d.clicks} apply clicks`}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500">{d.date.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-4">
          <h2 className="text-base font-extrabold text-navy-900">Device Breakdown</h2>
          {[
            { label: 'Mobile (Instagram Traffic)', count: data.deviceBreakdown.mobile, icon: Smartphone, color: 'bg-royal-600' },
            { label: 'Desktop', count: data.deviceBreakdown.desktop, icon: Monitor, color: 'bg-navy-900' },
            { label: 'Tablet', count: data.deviceBreakdown.tablet, icon: Tablet, color: 'bg-emerald-600' },
          ].map((dev) => {
            const Icon = dev.icon;
            const pct = totalDeviceViews ? Math.round((dev.count / totalDeviceViews) * 100) : 0;
            return (
              <div key={dev.label}>
                <div className="mb-1 flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-navy-900">
                    <Icon className="h-4 w-4 text-royal-600" />
                    {dev.label}
                  </span>
                  <span className="text-slate-600">
                    {dev.count} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-100">
                  <div className={`h-full rounded-full ${dev.color}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
          <div className="rounded-xl bg-surface-50 p-3 text-xs text-slate-600 flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-semibold">
              <Download className="h-4 w-4 text-emerald-600" />
              Notification PDF Downloads
            </span>
            <strong className="text-navy-900">{data.totalPdfClicks}</strong>
          </div>
        </div>
      </div>

      {/* Most Viewed & Most Clicked Jobs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="mb-4 text-base font-extrabold text-navy-900">Most Viewed Jobs</h2>
          {data.topViewedJobs.length === 0 ? (
            <p className="text-xs text-slate-500">No job view data recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.topViewedJobs.map((j, idx) => (
                <div
                  key={j.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-surface-50 p-3"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/admin/jobs/${j.id}/edit`}
                      className="block truncate text-xs font-bold text-navy-900 hover:text-royal-600"
                    >
                      {idx + 1}. {j.title}
                    </Link>
                    <p className="text-[11px] text-slate-500">{j.organization}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-navy-900 ring-1 ring-slate-200">
                    {j.views_count} views
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="mb-4 text-base font-extrabold text-navy-900">Most Clicked Jobs (Apply)</h2>
          {data.topClickedJobs.length === 0 ? (
            <p className="text-xs text-slate-500">No apply click data recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.topClickedJobs.map((j, idx) => (
                <div
                  key={j.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-surface-50 p-3"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/admin/jobs/${j.id}/edit`}
                      className="block truncate text-xs font-bold text-navy-900 hover:text-royal-600"
                    >
                      {idx + 1}. {j.title}
                    </Link>
                    <p className="text-[11px] text-slate-500">{j.organization}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-emerald-700 ring-1 ring-emerald-200">
                    {j.apply_clicks_count} clicks
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Category-wise Traffic Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <h2 className="mb-4 text-base font-extrabold text-navy-900">Category-wise Traffic &amp; Clicks</h2>
        {data.categoryTraffic.length === 0 ? (
          <p className="text-xs text-slate-500">No category traffic data yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase">
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 px-3">Jobs</th>
                  <th className="py-2.5 px-3">Views</th>
                  <th className="py-2.5 pl-3">Apply Clicks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.categoryTraffic.map((row) => (
                  <tr key={row.categorySlug}>
                    <td className="py-3 pr-4 font-bold text-navy-900">{row.categoryName}</td>
                    <td className="py-3 px-3">{row.jobsCount}</td>
                    <td className="py-3 px-3">{row.views}</td>
                    <td className="py-3 pl-3 font-bold text-emerald-700">{row.clicks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
