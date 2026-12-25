import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  Flame,
  Landmark,
  Megaphone,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { AnimatedCounter } from '@/components/common/AnimatedCounter';
import { CategoryIcon } from '@/components/common/CategoryIcon';
import { InstagramIcon } from '@/components/common/InstagramIcon';
import { JobGridSkeleton } from '@/components/common/LoadingSkeletons';
import { SeoHead } from '@/components/common/SeoHead';
import { JobCard } from '@/components/jobs/JobCard';
import { SITE_CONFIG, SITE_NAME } from '@/constants/categories';
import { isSupabaseConfigured } from '@/lib/supabase';
import { formatDateDisplay, sanitizeExternalUrl } from '@/lib/utils';
import { fetchActiveAnnouncements } from '@/services/announcementsService';
import {
  fetchHomepageData,
  fetchPublicCategories,
  fetchPublicStats,
} from '@/services/jobsService';
import type { Announcement, Job, JobCategory, PublicStats } from '@/types/database';

export function HomePage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState<JobCategory[]>([]);
  const [stats, setStats] = useState<PublicStats>({
    total_published: 0,
    active_jobs: 0,
    government_jobs: 0,
    private_jobs: 0,
    category_counts: {},
  });
  const [latestJobs, setLatestJobs] = useState<Job[]>([]);
  const [featuredJobs, setFeaturedJobs] = useState<Job[]>([]);
  const [urgentJobs, setUrgentJobs] = useState<Job[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [cats, publicStats, homeJobs, activeAnn] = await Promise.all([
          fetchPublicCategories(),
          fetchPublicStats(),
          fetchHomepageData(),
          fetchActiveAnnouncements(),
        ]);
        if (!mounted) return;
        setCategories(cats);
        setStats(publicStats);
        setLatestJobs(homeJobs.latestJobs);
        setFeaturedJobs(homeJobs.featuredJobs);
        setUrgentJobs(homeJobs.urgentJobs);
        setAnnouncements(activeAnn);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const popularCategories = useMemo(() => {
    return [...categories]
      .map((cat) => {
        const counts = stats.category_counts[cat.slug];
        return {
          ...cat,
          activeCount: counts?.active ?? 0,
          totalViews: counts?.views ?? 0,
          totalCount: counts?.total ?? 0,
        };
      })
      .sort((a, b) => b.totalViews - a.totalViews || b.activeCount - a.activeCount)
      .slice(0, 6);
  }, [categories, stats.category_counts]);

  function handleHeroSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/jobs?search=${encodeURIComponent(q)}` : '/jobs');
  }

  return (
    <>
      <SeoHead
        title={`${SITE_NAME} – All-India Government, Private, IT Jobs & Internships`}
        description="Find the latest Government Jobs, Private Jobs, IT Opportunities, Internships and Career Updates – All in One Place."
        canonicalPath="/"
      />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-travel-gradient text-white">
        {/* Animated aurora orbs + subtle grid */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-500/35 blur-3xl animate-subtle-float" />
          <div className="absolute left-1/3 top-1/4 h-80 w-80 rounded-full bg-cyan-400/25 blur-3xl animate-subtle-float-reverse" />
          <div className="absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-emerald-400/30 blur-3xl animate-subtle-float" />
          <div
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.9) 1px, transparent 0)',
              backgroundSize: '24px 24px',
            }}
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-3xl text-center">
            {/* Latest Updates indicator */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-300/35 bg-white/10 px-4 py-1.5 text-xs font-bold text-cyan-200 shadow-lg backdrop-blur-md"
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </span>
              All-India Daily Career &amp; Job Updates • Open Access
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl leading-[1.15]"
            >
              Discover Your Next{' '}
              <span className="text-travel-shimmer">Career Opportunity</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.14 }}
              className="mt-4 text-sm leading-relaxed text-slate-100/90 sm:text-lg"
            >
              Find the latest Government Jobs, Private Jobs, IT Opportunities, Internships and
              Career Updates – All in One Place.
            </motion.p>

            {/* Hero Search Bar */}
            <motion.form
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45, delay: 0.2 }}
              onSubmit={handleHeroSearch}
              className="mt-7 flex flex-col gap-2.5 rounded-2xl border border-white/25 bg-white/15 p-2 shadow-2xl backdrop-blur-xl sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-500" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search role, company, degree, or city..."
                  aria-label="Search jobs"
                  className="h-12 w-full rounded-xl bg-white px-10 pr-4 text-sm font-medium text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
              </div>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                type="submit"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-travel-btn px-6 text-sm font-bold text-white shadow-md transition hover:brightness-110"
              >
                <Search className="h-4 w-4" />
                Find Jobs
              </motion.button>
            </motion.form>

            {/* Hero CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.26 }}
              className="mt-5 flex flex-wrap items-center justify-center gap-3"
            >
              <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/jobs"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-950/20 transition hover:brightness-110"
                >
                  Explore Jobs
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>
              <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                <a
                  href="#categories"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
                >
                  <Compass className="h-4 w-4 text-cyan-300" />
                  Browse Categories
                </a>
              </motion.div>
            </motion.div>
          </div>

          {/* LIVE DATABASE STATISTICS */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.32 }}
            className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4"
          >
            <motion.div
              whileHover={{ y: -5, scale: 1.02 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="group relative overflow-hidden rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-lg transition hover:border-cyan-300/50 hover:bg-white/15"
            >
              <div className="absolute inset-x-0 top-0 h-[2px] bg-travel-accent opacity-70" />
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                <Briefcase className="h-4 w-4 text-cyan-300" />
                Total Published Jobs
              </div>
              <p className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                <AnimatedCounter value={stats.total_published} />
              </p>
            </motion.div>
            <motion.div
              whileHover={{ y: -5, scale: 1.02 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="group relative overflow-hidden rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-lg transition hover:border-emerald-300/60 hover:bg-white/15"
            >
              <div className="absolute inset-x-0 top-0 h-[2px] bg-travel-accent opacity-70" />
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                Active Jobs
              </div>
              <p className="mt-2 text-2xl font-extrabold text-emerald-300 sm:text-3xl">
                <AnimatedCounter value={stats.active_jobs} />
              </p>
            </motion.div>
            <motion.div
              whileHover={{ y: -5, scale: 1.02 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="group relative overflow-hidden rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-lg transition hover:border-indigo-300/50 hover:bg-white/15"
            >
              <div className="absolute inset-x-0 top-0 h-[2px] bg-travel-accent opacity-70" />
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                <Landmark className="h-4 w-4 text-indigo-300" />
                Government Jobs
              </div>
              <p className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                <AnimatedCounter value={stats.government_jobs} />
              </p>
            </motion.div>
            <motion.div
              whileHover={{ y: -5, scale: 1.02 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="group relative overflow-hidden rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-lg transition hover:border-teal-300/50 hover:bg-white/15"
            >
              <div className="absolute inset-x-0 top-0 h-[2px] bg-travel-accent opacity-70" />
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                <Building2 className="h-4 w-4 text-teal-300" />
                Private Jobs
              </div>
              <p className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
                <AnimatedCounter value={stats.private_jobs} />
              </p>
            </motion.div>
          </motion.div>

          {/* Smooth Traveling Live Category Ribbon */}
          {categories.length > 0 && (
            <div className="mt-7 overflow-hidden rounded-2xl border border-white/15 bg-white/10 py-2.5 backdrop-blur-md">
              <motion.div
                animate={{ x: ['0%', '-50%'] }}
                transition={{ duration: 28, ease: 'linear', repeat: Infinity }}
                className="flex w-max items-center gap-3 px-3"
              >
                {[...categories, ...categories].map((c, idx) => (
                  <Link
                    key={`${c.slug}-${idx}`}
                    to={`/category/${c.slug}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-slate-100 transition hover:bg-white/25 hover:text-white"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    {c.name}
                  </Link>
                ))}
              </motion.div>
            </div>
          )}
        </div>
      </section>

      {/* SUPABASE CONNECTION NOTICE (shown only if env vars are missing) */}
      {!isSupabaseConfigured && (
        <div className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-bold">Connect Supabase to display live job notifications</p>
              <p className="mt-0.5 text-xs text-amber-800">
                Set <code className="font-mono font-semibold">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono font-semibold">VITE_SUPABASE_ANON_KEY</code> in your{' '}
                <code className="font-mono">.env</code> file and run the SQL migrations in{' '}
                <code className="font-mono">supabase/migrations/</code>. No fabricated jobs are
                shown.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ANNOUNCEMENTS BAR / UPDATES */}
      {announcements.length > 0 && (
        <section aria-label="Important Announcements" className="mx-auto mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-royal-200 bg-gradient-to-r from-royal-50 via-white to-emerald-50/70 p-4 shadow-card">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-royal-600 text-white">
                  <Megaphone className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-navy-900 sm:text-base">
                    Official Announcements &amp; Alerts
                  </h2>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {announcements.slice(0, 4).map((ann) => {
                const safeLink = sanitizeExternalUrl(ann.link_url);
                return (
                  <div
                    key={ann.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-3.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-navy-900/5 px-2.5 py-0.5 text-[11px] font-bold text-royal-700">
                          <Bell className="h-3 w-3" />
                          {ann.announcement_type}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatDateDisplay(ann.created_at)}
                        </span>
                      </div>
                      <h3 className="mt-2 text-sm font-bold text-navy-900">{ann.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{ann.message}</p>
                    </div>
                    {safeLink && (
                      <a
                        href={safeLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-royal-600 hover:text-royal-700"
                      >
                        Check Official Update
                        <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ALL PUBLISHED JOBS ON MAIN PAGE */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Updated Daily • Direct Apply
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
              Latest Job Notifications
            </h2>
          </div>
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-royal-600 hover:text-royal-700"
          >
            Search &amp; Filter Jobs
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6">
          {loading ? (
            <JobGridSkeleton count={6} />
          ) : latestJobs.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {latestJobs.map((job, idx) => (
                <JobCard key={job.id} job={job} index={idx} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <Briefcase className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-base font-bold text-navy-900">
                No published job notifications yet
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                New All-India job notifications published by the administrator will appear here
                automatically.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* JOB CATEGORIES GRID */}
      <section id="categories" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-royal-600">
              All-India Opportunities
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
              Browse by Job Category
            </h2>
          </div>
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-royal-600 hover:text-royal-700"
          >
            View All Openings
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
          {categories.map((cat, idx) => {
            const counts = stats.category_counts[cat.slug];
            const activeCount = counts?.active ?? 0;
            const badgeGradient =
              cat.sector === 'Government'
                ? 'from-indigo-600 to-blue-600'
                : cat.sector === 'IT'
                ? 'from-cyan-500 to-blue-600'
                : cat.sector === 'Private'
                ? 'from-emerald-500 to-teal-600'
                : 'from-violet-600 to-indigo-600';

            return (
              <motion.div
                key={cat.slug}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.02 }}
                transition={{
                  duration: 0.3,
                  ease: [0.22, 1, 0.36, 1],
                  delay: Math.min(idx * 0.03, 0.24),
                }}
                whileHover={{ y: -5, scale: 1.015 }}
                whileTap={{ scale: 0.98 }}
              >
                <Link
                  to={`/category/${cat.slug}`}
                  className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-indigo-100/90 bg-white/95 p-4 shadow-card backdrop-blur-sm transition-all hover:border-indigo-300 hover:shadow-card-hover"
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[3px] bg-travel-accent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  />
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${badgeGradient} text-white shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}
                      >
                        <CategoryIcon name={cat.icon} className="h-5 w-5" />
                      </span>
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-900 ring-1 ring-indigo-100">
                        {activeCount} Active
                      </span>
                    </div>
                    <h3 className="mt-3 text-sm font-bold text-navy-900 group-hover:text-indigo-700 sm:text-[15px]">
                      {cat.name}
                    </h3>
                    <p className="mt-1 hidden text-xs leading-relaxed text-slate-500 sm:line-clamp-2 sm:block">
                      {cat.description}
                    </p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* URGENT NOTIFICATIONS */}
      {urgentJobs.length > 0 && (
        <section className="border-y border-amber-200/70 bg-amber-50/40 py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-white">
                  <Flame className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-xl font-extrabold text-navy-900 sm:text-2xl">
                    Urgent Notifications — Closing Soon
                  </h2>
                  <p className="text-xs text-slate-600 sm:text-sm">
                    Apply before the approaching official deadline
                  </p>
                </div>
              </div>
              <Link
                to="/jobs?deadline=closing_soon"
                className="text-xs font-bold text-royal-600 hover:text-royal-700 sm:text-sm"
              >
                See All &rarr;
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {urgentJobs.map((job, idx) => (
                <JobCard key={job.id} job={job} index={idx} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FEATURED JOBS */}
      {featuredJobs.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-royal-600 text-white">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-xl font-extrabold text-navy-900 sm:text-2xl">
                  Featured Career Opportunities
                </h2>
                <p className="text-xs text-slate-600 sm:text-sm">
                  Handpicked top recruitments across India
                </p>
              </div>
            </div>
            <Link
              to="/jobs?featured=true"
              className="text-xs font-bold text-royal-600 hover:text-royal-700 sm:text-sm"
            >
              View Featured &rarr;
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {featuredJobs.map((job, idx) => (
              <JobCard key={job.id} job={job} index={idx} />
            ))}
          </div>
        </section>
      )}

      {/* POPULAR JOB CATEGORIES (Dynamic) */}
      {popularCategories.length > 0 && (
        <section className="border-t border-slate-200 bg-white py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5">
              <TrendingUp className="h-5 w-5 text-royal-600" />
              <h2 className="text-xl font-extrabold text-navy-900 sm:text-2xl">
                Popular Job Categories
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Ranked dynamically by live job records and visitor interest
            </p>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {popularCategories.map((cat) => (
                <Link
                  key={cat.slug}
                  to={`/category/${cat.slug}`}
                  className="flex items-center justify-between rounded-2xl border border-slate-200 bg-surface-50 p-4 transition hover:border-royal-300 hover:bg-royal-50/50"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-royal-600 shadow-sm">
                      <CategoryIcon name={cat.icon} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-navy-900 truncate">{cat.name}</h3>
                      <p className="text-xs text-slate-500">
                        {cat.activeCount} active &bull; {cat.totalViews.toLocaleString('en-IN')} views
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* INSTAGRAM COMMUNITY CTA */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.38 }}
          className="relative overflow-hidden rounded-3xl bg-travel-gradient p-6 text-white shadow-card-hover sm:p-10"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-pink-500/20 blur-3xl animate-subtle-float"
          />
          <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-pink-200">
                <InstagramIcon className="h-4 w-4" />
                Instagram Community
              </span>
              <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                Never Miss a Daily Job Reel or Alert
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-200 sm:text-base">
                Follow {SITE_CONFIG.instagramHandle} on Instagram for daily recruitment summaries,
                walk-in alerts, and instant apply links straight to your phone.
              </p>
            </div>
            <motion.a
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              href={SITE_CONFIG.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] shrink-0 items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF] px-6 py-3 text-sm font-extrabold text-white shadow-lg transition hover:brightness-105"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white p-0.5">
                <InstagramIcon className="h-5 w-5" />
              </span>
              Follow on Instagram
            </motion.a>
          </div>
        </motion.div>
      </section>
    </>
  );
}
