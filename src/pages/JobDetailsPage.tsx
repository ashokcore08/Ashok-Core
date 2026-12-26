import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Briefcase,
  Building2,
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  FileText,
  GraduationCap,
  IndianRupee,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { InstagramIcon } from '@/components/common/InstagramIcon';
import { SeoHead } from '@/components/common/SeoHead';
import { JobCard } from '@/components/jobs/JobCard';
import { SITE_CONFIG, SITE_NAME } from '@/constants/categories';
import { useToast } from '@/contexts/ToastContext';
import {
  formatDateDisplay,
  getDaysRemaining,
  getJobShareText,
  isJobExpired,
  isJobUrgent,
  sanitizeExternalUrl,
} from '@/lib/utils';
import { trackJobClick, trackPageView } from '@/services/analyticsService';
import { fetchJobBySlug } from '@/services/jobsService';
import type { Job } from '@/types/database';

export function JobDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const { showToast } = useToast();
  const [job, setJob] = useState<Job | null>(null);
  const [relatedJobs, setRelatedJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let mounted = true;
    setLoading(true);

    fetchJobBySlug(slug)
      .then((res) => {
        if (!mounted) return;
        setJob(res.job);
        setRelatedJobs(res.relatedJobs);
        if (res.job) {
          trackPageView({
            path: `/jobs/${res.job.slug}`,
            jobId: res.job.id,
            categorySlug: res.job.category_slug,
          });
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-3/4 rounded-xl bg-slate-200" />
          <div className="h-40 rounded-2xl bg-slate-200" />
          <div className="h-64 rounded-2xl bg-slate-100" />
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <>
        <SeoHead
          title="Job Notification Not Found"
          description="The requested job notification may have been removed or unpublished."
          canonicalPath={`/jobs/${slug || ''}`}
          noIndex
        />
        <div className="mx-auto max-w-2xl px-4 py-16 text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-slate-400" />
          <h1 className="mt-4 text-2xl font-extrabold text-navy-900">
            Job Notification Not Found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            This notification may have been removed or the URL may be incorrect.
          </p>
          <Link
            to="/jobs"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-royal-600 px-6 text-sm font-bold text-white hover:bg-royal-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Browse Active Jobs
          </Link>
        </div>
      </>
    );
  }

  const expired = isJobExpired(job.last_date);
  const urgent = !expired && isJobUrgent(job.last_date);
  const daysLeft = getDaysRemaining(job.last_date);

  const applyUrl = sanitizeExternalUrl(job.official_apply_url);
  const notificationUrl =
    sanitizeExternalUrl(job.notification_pdf_url) ||
    sanitizeExternalUrl(job.official_notification_url);

  const pageUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/jobs/${job.slug}`
      : `${SITE_CONFIG.siteUrl}/jobs/${job.slug}`;
  const shareText = getJobShareText(
    job,
    typeof window !== 'undefined' ? window.location.origin : SITE_CONFIG.siteUrl
  );

  const jsonLd = {
    '@context': 'https://schema.org/',
    '@type': 'JobPosting',
    title: job.title,
    description: job.overview || job.description,
    datePosted: (job.published_at || job.created_at).slice(0, 10),
    validThrough: job.last_date ? `${job.last_date.slice(0, 10)}T23:59:59+05:30` : undefined,
    employmentType: job.job_type.toUpperCase().replace(/\s+/g, '_'),
    hiringOrganization: {
      '@type': 'Organization',
      name: job.organization,
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: job.location,
        addressCountry: 'IN',
      },
    },
  };

  async function handleCopyLink() {
    if (!job) return;
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
      trackJobClick(job.id, 'copy_link');
      showToast('Job link copied!', { description: 'Share it anywhere with your network.' });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Failed to copy link', { variant: 'error' });
    }
  }

  return (
    <>
      <SeoHead
        title={`${job.title} – ${job.organization}`}
        description={
          job.overview ||
          `${job.title} at ${job.organization}. Qualification: ${job.qualification}. Location: ${job.location}. Last Date: ${formatDateDisplay(job.last_date)}.`
        }
        canonicalPath={`/jobs/${job.slug}`}
        ogImage={job.thumbnail_url}
        ogType="article"
        jsonLd={jsonLd}
      />

      {/* Top Breadcrumb & Title Header */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-travel-gradient py-8 text-white sm:py-10">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to All Jobs
          </Link>

          <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/category/${job.category_slug}`}
                  className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-emerald-300 hover:bg-white/25"
                >
                  {job.category_name}
                </Link>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200">
                  {job.sector} Sector
                </span>
                {expired ? (
                  <span className="rounded-full bg-red-500/20 px-3 py-1 text-xs font-bold text-red-200 ring-1 ring-red-400/40">
                    EXPIRED
                  </span>
                ) : urgent ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-200 ring-1 ring-amber-400/40">
                    <Clock className="h-3.5 w-3.5" />
                    {daysLeft === 0 ? 'Closing Today' : `Closing in ${daysLeft} days`}
                  </span>
                ) : null}
              </div>

              <h1 className="mt-3 text-2xl font-extrabold leading-tight sm:text-3xl">
                {job.title}
              </h1>
              <p className="mt-2 flex items-center gap-2 text-sm font-medium text-slate-200 sm:text-base">
                <Building2 className="h-4 w-4 text-emerald-400 shrink-0" />
                {job.organization}
              </p>
            </div>

            {job.thumbnail_url && (
              <img
                src={job.thumbnail_url}
                alt={job.organization}
                className="h-20 w-20 shrink-0 rounded-2xl border border-white/15 bg-white object-cover shadow-md"
              />
            )}
          </div>
        </div>
      </section>

      {/* Main Details Content */}
      <section className="mx-auto max-w-5xl px-4 py-8 pb-24 sm:px-6 sm:pb-12 lg:px-8">
        {expired && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <h2 className="text-sm font-extrabold">Application Deadline Closed (EXPIRED)</h2>
              <p className="mt-0.5 text-xs text-red-800">
                The last date to apply was {formatDateDisplay(job.last_date)}. This notification is
                kept in the archive for reference, and the Apply Now link has been disabled.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left Column: Detailed Sections */}
          <div className="space-y-6 lg:col-span-2">
            {/* Quick Summary Grid */}
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-3 sm:p-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Location
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-navy-900">
                  <MapPin className="h-4 w-4 text-royal-600 shrink-0" />
                  <span>{job.location}</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Qualification
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-navy-900">
                  <GraduationCap className="h-4 w-4 text-royal-600 shrink-0" />
                  <span>{job.qualification}</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Experience
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-navy-900">
                  <Briefcase className="h-4 w-4 text-royal-600 shrink-0" />
                  <span>{job.experience}</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Salary / Package
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-emerald-700">
                  <IndianRupee className="h-4 w-4 shrink-0" />
                  <span>{job.salary || 'As per norms'}</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Vacancies
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-navy-900">
                  <Users className="h-4 w-4 text-royal-600 shrink-0" />
                  <span>
                    {job.vacancies != null ? job.vacancies.toLocaleString('en-IN') : 'Not Specified'}
                  </span>
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Job Type
                </p>
                <p className="mt-1 text-sm font-bold text-navy-900">{job.job_type}</p>
              </div>
            </div>

            {/* Job Overview & Description */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6 space-y-5">
              {job.overview && (
                <div>
                  <h2 className="text-lg font-extrabold text-navy-900">Job Overview</h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {job.overview}
                  </p>
                </div>
              )}

              <div>
                <h2 className="text-lg font-extrabold text-navy-900">Job Description</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {job.description}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Educational Qualification
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-navy-900">{job.qualification}</p>
                </div>
                {job.eligible_degrees && (
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Eligible Degrees / Streams
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-navy-900">
                      {job.eligible_degrees}
                    </p>
                  </div>
                )}
                {job.age_limit && (
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Age Limit
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-navy-900">{job.age_limit}</p>
                  </div>
                )}
                {job.application_fee && (
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Application Fee
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-navy-900">{job.application_fee}</p>
                  </div>
                )}
              </div>

              {job.selection_process && (
                <div className="border-t border-slate-100 pt-5">
                  <h2 className="text-base font-extrabold text-navy-900">Selection Process</h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {job.selection_process}
                  </p>
                </div>
              )}

              {job.required_documents && (
                <div className="border-t border-slate-100 pt-5">
                  <h2 className="text-base font-extrabold text-navy-900">Required Documents</h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {job.required_documents}
                  </p>
                </div>
              )}

              {job.how_to_apply && (
                <div className="border-t border-slate-100 pt-5">
                  <h2 className="text-base font-extrabold text-navy-900">How to Apply</h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {job.how_to_apply}
                  </p>
                </div>
              )}

              {job.additional_info && (
                <div className="border-t border-slate-100 pt-5">
                  <h2 className="text-base font-extrabold text-navy-900">Additional Information</h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {job.additional_info}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Important Dates, Official Links & Sharing */}
          <aside className="space-y-5">
            {/* Important Dates */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
                <Calendar className="h-4 w-4 text-royal-600" />
                Important Dates
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">Published On</dt>
                  <dd className="font-bold text-navy-900">
                    {formatDateDisplay(job.published_at || job.created_at)}
                  </dd>
                </div>
                {job.start_date && (
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <dt className="text-slate-500">Application Start</dt>
                    <dd className="font-bold text-navy-900">{formatDateDisplay(job.start_date)}</dd>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">
                    {job.last_date ? 'Last Date' : 'Application Status'}
                  </dt>
                  <dd className={`font-extrabold ${expired ? 'text-red-600' : 'text-emerald-700'}`}>
                    {job.last_date ? formatDateDisplay(job.last_date) : 'Open / Ongoing'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Official Action Buttons */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-3">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Official Recruitment Links
              </h2>

              {expired || !applyUrl ? (
                <button
                  type="button"
                  disabled
                  className="flex min-h-[48px] w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-slate-200 px-4 text-sm font-bold text-slate-500"
                >
                  {expired ? 'Application Closed (Expired)' : 'Official Apply Link Not Provided'}
                </button>
              ) : (
                <motion.a
                  whileTap={{ scale: 0.98 }}
                  href={applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackJobClick(job.id, 'apply')}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-royal-600 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-royal-700"
                >
                  Apply Now (Official Portal)
                  <ArrowUpRight className="h-4 w-4" />
                </motion.a>
              )}

              {notificationUrl ? (
                <a
                  href={notificationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackJobClick(job.id, 'notification_pdf')}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-navy-900/15 bg-surface-50 px-4 text-sm font-bold text-navy-900 transition hover:bg-navy-900 hover:text-white"
                >
                  <Download className="h-4 w-4" />
                  Download Notification
                </a>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-surface-50 px-3 py-2.5 text-xs text-slate-500">
                  <FileText className="h-4 w-4 shrink-0" />
                  No separate notification PDF attached
                </div>
              )}

              <p className="text-[11px] leading-relaxed text-slate-500">
                Note: Always verify details on the official organization website before submitting
                your application. {SITE_NAME} never charges candidates.
              </p>
            </div>

            {/* Social Share Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-2.5">
              <h2 className="text-sm font-extrabold text-navy-900">Share This Job</h2>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackJobClick(job.id, 'share_whatsapp')}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white transition hover:bg-emerald-700"
              >
                Share on WhatsApp
              </a>
              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(
                  `${job.title} - ${job.organization}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackJobClick(job.id, 'share_telegram')}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-bold text-white transition hover:bg-sky-700"
              >
                Share on Telegram
              </a>
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-surface-50 px-4 text-sm font-bold text-navy-900 transition hover:bg-slate-100"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Job Link Copied!' : 'Copy Job Link'}
              </button>
              <a
                href={SITE_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF] px-4 text-xs font-bold text-white shadow-sm transition hover:brightness-105"
              >
                <InstagramIcon variant="mono" className="h-4 w-4 text-white" />
                Follow {SITE_CONFIG.instagramHandle}
              </a>
            </div>
          </aside>
        </div>

        {/* Related Jobs */}
        {relatedJobs.length > 0 && (
          <div className="mt-12 border-t border-slate-200 pt-8">
            <h2 className="text-xl font-extrabold text-navy-900">Related Career Opportunities</h2>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {relatedJobs.map((rj, idx) => (
                <JobCard key={rj.id} job={rj} index={idx} />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Mobile Sticky Bottom Apply Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyLink}
            aria-label="Copy job link"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-surface-50 text-navy-900"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
          </button>
          {expired || !applyUrl ? (
            <button
              type="button"
              disabled
              className="flex h-11 flex-1 cursor-not-allowed items-center justify-center rounded-xl bg-slate-200 text-sm font-bold text-slate-500"
            >
              {expired ? 'Deadline Expired' : 'Official Link Unavailable'}
            </button>
          ) : (
            <a
              href={applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackJobClick(job.id, 'apply')}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-royal-600 text-sm font-extrabold text-white shadow-sm"
            >
              Apply Now
              <ArrowUpRight className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    </>
  );
}
