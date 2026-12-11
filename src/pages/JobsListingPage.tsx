import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  Filter,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { JobGridSkeleton } from '@/components/common/LoadingSkeletons';
import { SeoHead } from '@/components/common/SeoHead';
import { JobCard } from '@/components/jobs/JobCard';
import {
  DEFAULT_CATEGORIES,
  INDIA_LOCATIONS,
  JOB_TYPES,
  QUALIFICATION_FILTERS,
} from '@/constants/categories';
import { fetchPublicCategories, fetchPublicJobs } from '@/services/jobsService';
import type { Job, JobCategory } from '@/types/database';

const PAGE_SIZE = 12;

export function JobsListingPage() {
  const { slug: routeCategorySlug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState<JobCategory[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Filter states initialized from URL params
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [categorySlug, setCategorySlug] = useState(
    routeCategorySlug || searchParams.get('category') || ''
  );
  const [sector, setSector] = useState<'Government' | 'Private' | ''>(
    (searchParams.get('sector') as 'Government' | 'Private' | '') || ''
  );
  const [itFilter, setItFilter] = useState<'it' | 'non-it' | ''>(
    (searchParams.get('domain') as 'it' | 'non-it' | '') || ''
  );
  const [experienceLevel, setExperienceLevel] = useState<'Freshers' | 'Experienced' | ''>(
    (searchParams.get('exp') as 'Freshers' | 'Experienced' | '') || ''
  );
  const [qualification, setQualification] = useState(searchParams.get('qualification') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [salaryQuery, setSalaryQuery] = useState(searchParams.get('salary') || '');
  const [jobType, setJobType] = useState(searchParams.get('type') || '');
  const [deadlineFilter, setDeadlineFilter] = useState<
    'active' | 'closing_soon' | 'expired' | 'all'
  >((searchParams.get('deadline') as 'active' | 'closing_soon' | 'expired' | 'all') || 'all');
  const [featuredOnly, setFeaturedOnly] = useState(searchParams.get('featured') === 'true');
  const [sort, setSort] = useState<'latest' | 'oldest' | 'closing_soon'>(
    (searchParams.get('sort') as 'latest' | 'oldest' | 'closing_soon') || 'latest'
  );

  useEffect(() => {
    fetchPublicCategories().then(setCategories);
  }, []);

  useEffect(() => {
    if (routeCategorySlug) {
      setCategorySlug(routeCategorySlug);
    } else {
      setCategorySlug(searchParams.get('category') || '');
    }
    setSearch(searchParams.get('search') || '');
    setFeaturedOnly(searchParams.get('featured') === 'true');
    const dl = searchParams.get('deadline');
    if (dl === 'active' || dl === 'closing_soon' || dl === 'expired' || dl === 'all') {
      setDeadlineFilter(dl);
    }
  }, [routeCategorySlug, searchParams]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setPage(1);

    fetchPublicJobs({
      search,
      categorySlug,
      sector,
      itFilter,
      experienceLevel,
      qualification,
      location,
      salaryQuery,
      jobType,
      deadlineFilter,
      featuredOnly,
      sort,
      page: 1,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        if (!mounted) return;
        setJobs(res.jobs);
        setTotal(res.total);
        setHasMore(res.hasMore);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [
    search,
    categorySlug,
    sector,
    itFilter,
    experienceLevel,
    qualification,
    location,
    salaryQuery,
    jobType,
    deadlineFilter,
    featuredOnly,
    sort,
  ]);

  async function handleLoadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    try {
      const res = await fetchPublicJobs({
        search,
        categorySlug,
        sector,
        itFilter,
        experienceLevel,
        qualification,
        location,
        salaryQuery,
        jobType,
        deadlineFilter,
        featuredOnly,
        sort,
        page: nextPage,
        pageSize: PAGE_SIZE,
      });
      setJobs((prev) => [...prev, ...res.jobs]);
      setTotal(res.total);
      setHasMore(res.hasMore);
      setPage(nextPage);
    } finally {
      setLoadingMore(false);
    }
  }

  function clearFilters() {
    setSearch('');
    if (!routeCategorySlug) setCategorySlug('');
    setSector('');
    setItFilter('');
    setExperienceLevel('');
    setQualification('');
    setLocation('');
    setSalaryQuery('');
    setJobType('');
    setDeadlineFilter('all');
    setFeaturedOnly(false);
    setSort('latest');
    setSearchParams({});
  }

  const activeCategory =
    categories.find((c) => c.slug === categorySlug) ||
    DEFAULT_CATEGORIES.find((c) => c.slug === categorySlug);

  const pageTitle = activeCategory
    ? activeCategory.name
    : featuredOnly
    ? 'Featured Job Notifications'
    : 'All-India Job Notifications';

  const pageDescription = activeCategory
    ? activeCategory.description
    : 'Browse verified Government, Private, IT, Internship & Career notifications across India.';

  const filterBody = (
    <div className="space-y-4">
      {!routeCategorySlug && (
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
            Category
          </label>
          <select
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-navy-900 focus:border-royal-500 focus:outline-none"
          >
            <option value="">All Categories</option>
            {(categories.length > 0 ? categories : DEFAULT_CATEGORIES).map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
          Sector
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {(['', 'Government', 'Private'] as const).map((val) => (
            <button
              key={val || 'all'}
              type="button"
              onClick={() => setSector(val)}
              className={`min-h-[38px] rounded-xl px-2 text-xs font-bold transition ${
                sector === val
                  ? 'bg-navy-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {val || 'All'}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
          IT / Non-IT
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { label: 'All', val: '' as const },
            { label: 'IT', val: 'it' as const },
            { label: 'Non-IT', val: 'non-it' as const },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setItFilter(item.val)}
              className={`min-h-[38px] rounded-xl px-2 text-xs font-bold transition ${
                itFilter === item.val
                  ? 'bg-royal-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
          Experience Level
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {(['', 'Freshers', 'Experienced'] as const).map((val) => (
            <button
              key={val || 'all'}
              type="button"
              onClick={() => setExperienceLevel(val)}
              className={`min-h-[38px] rounded-xl px-2 text-xs font-bold transition ${
                experienceLevel === val
                  ? 'bg-navy-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {val || 'All'}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
          Qualification
        </label>
        <select
          value={qualification}
          onChange={(e) => setQualification(e.target.value)}
          className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-navy-900 focus:border-royal-500 focus:outline-none"
        >
          <option value="">Any Qualification</option>
          {QUALIFICATION_FILTERS.map((q) => (
            <option key={q} value={q}>
              {q}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
          Location
        </label>
        <select
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-navy-900 focus:border-royal-500 focus:outline-none"
        >
          <option value="">All India</option>
          {INDIA_LOCATIONS.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
          Job Type
        </label>
        <select
          value={jobType}
          onChange={(e) => setJobType(e.target.value)}
          className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-navy-900 focus:border-royal-500 focus:outline-none"
        >
          <option value="">All Job Types</option>
          {JOB_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
          Salary / Package Keyword
        </label>
        <input
          type="text"
          value={salaryQuery}
          onChange={(e) => setSalaryQuery(e.target.value)}
          placeholder="e.g. 35,000 or 6 LPA"
          className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-navy-900 placeholder:text-slate-400 focus:border-royal-500 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
          Application Deadline
        </label>
        <select
          value={deadlineFilter}
          onChange={(e) =>
            setDeadlineFilter(
              e.target.value as 'active' | 'closing_soon' | 'expired' | 'all'
            )
          }
          className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-navy-900 focus:border-royal-500 focus:outline-none"
        >
          <option value="all">All (Active + Archive)</option>
          <option value="active">Active Only</option>
          <option value="closing_soon">Closing Soon (5 Days)</option>
          <option value="expired">Expired Archive</option>
        </select>
      </div>

      <button
        type="button"
        onClick={clearFilters}
        className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-surface-50 text-xs font-bold text-navy-900 transition hover:bg-slate-100"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Reset All Filters
      </button>
    </div>
  );

  return (
    <>
      <SeoHead
        title={pageTitle}
        description={pageDescription}
        canonicalPath={routeCategorySlug ? `/category/${routeCategorySlug}` : '/jobs'}
      />

      {/* Page Header */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-travel-gradient py-8 text-white sm:py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <Link to="/" className="hover:text-white">
              Home
            </Link>
            <span>/</span>
            <Link to="/jobs" className="hover:text-white">
              Jobs
            </Link>
            {activeCategory && (
              <>
                <span>/</span>
                <span className="text-emerald-400 font-semibold">{activeCategory.name}</span>
              </>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{pageTitle}</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">{pageDescription}</p>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Search + Sort Bar */}
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-card sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search job title, company, qualification, location, or category..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-surface-50 pl-10 pr-4 text-sm text-navy-900 placeholder:text-slate-400 focus:border-royal-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-surface-50 px-4 text-sm font-bold text-navy-900 lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4 text-royal-600" />
              Filters
            </button>

            <select
              aria-label="Sort jobs"
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as 'latest' | 'oldest' | 'closing_soon')
              }
              className="h-11 flex-1 rounded-xl border border-slate-200 bg-surface-50 px-3 text-sm font-semibold text-navy-900 focus:border-royal-500 focus:outline-none sm:flex-initial"
            >
              <option value="latest">Latest First</option>
              <option value="closing_soon">Closing Soon</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block">
            <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                <Filter className="h-4 w-4 text-royal-600" />
                <h2 className="text-sm font-extrabold text-navy-900">Filter Notifications</h2>
              </div>
              {filterBody}
            </div>
          </aside>

          {/* Job Results */}
          <div className="lg:col-span-3">
            <div className="mb-4 flex items-center justify-between text-xs font-semibold text-slate-600 sm:text-sm">
              <span>
                Showing <strong className="text-navy-900">{jobs.length}</strong> of{' '}
                <strong className="text-navy-900">{total}</strong> notifications
              </span>
            </div>

            {loading ? (
              <JobGridSkeleton count={6} />
            ) : jobs.length > 0 ? (
              <>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {jobs.map((job, idx) => (
                    <JobCard key={job.id} job={job} index={idx} />
                  ))}
                </div>

                {hasMore && (
                  <div className="mt-8 text-center">
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                      className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-navy-900 px-8 text-sm font-bold text-white shadow-sm transition hover:bg-navy-800 disabled:opacity-60"
                    >
                      {loadingMore ? 'Loading more jobs...' : 'Load More Jobs'}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <Briefcase className="mx-auto h-10 w-10 text-slate-400" />
                <h3 className="mt-3 text-base font-bold text-navy-900">
                  No matching job notifications found
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Try clearing some filters or searching with different keywords.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-royal-600 px-5 text-sm font-bold text-white hover:bg-royal-700"
                >
                  <RotateCcw className="h-4 w-4" />
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {mobileFiltersOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-navy-950/60 backdrop-blur-sm lg:hidden"
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="flex h-full w-full max-w-xs flex-col bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <h2 className="text-base font-extrabold text-navy-900">Filter Jobs</h2>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5">{filterBody}</div>
              <div className="border-t border-slate-100 p-4">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="min-h-[46px] w-full rounded-xl bg-royal-600 text-sm font-bold text-white"
                >
                  Show {total} Results
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
