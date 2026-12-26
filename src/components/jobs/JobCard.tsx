import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUpRight,
  Briefcase,
  Building2,
  Calendar,
  Check,
  Clock,
  Copy,
  Eye,
  GraduationCap,
  IndianRupee,
  MapPin,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { trackJobClick } from '@/services/analyticsService';
import {
  formatDateDisplay,
  getDaysRemaining,
  getJobShareText,
  isJobExpired,
  isJobNew,
  isJobUrgent,
  sanitizeExternalUrl,
} from '@/lib/utils';
import type { Job } from '@/types/database';

interface JobCardProps {
  job: Job;
  index?: number;
}

export function JobCard({ job, index = 0 }: JobCardProps) {
  const { showToast } = useToast();
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const expired = isJobExpired(job.last_date);
  const urgent = !expired && isJobUrgent(job.last_date);
  const isNew = !expired && isJobNew(job.published_at, job.created_at);
  const daysLeft = getDaysRemaining(job.last_date);
  const applyUrl = sanitizeExternalUrl(job.official_apply_url);

  const jobUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/jobs/${job.slug}` : `/jobs/${job.slug}`;
  const shareText = getJobShareText(
    job,
    typeof window !== 'undefined' ? window.location.origin : ''
  );

  async function handleCopyLink(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(jobUrl);
      setCopied(true);
      trackJobClick(job.id, 'copy_link');
      showToast('Job link copied!', { description: 'Ready to paste on WhatsApp or Instagram.' });
      setTimeout(() => {
        setCopied(false);
        setShareOpen(false);
      }, 1500);
    } catch {
      showToast('Could not copy link', { variant: 'error' });
    }
  }

  function handleApplyClick() {
    if (expired || !applyUrl) return;
    trackJobClick(job.id, 'apply');
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1], delay: Math.min(index * 0.05, 0.25) }}
      whileHover={{ y: -6, scale: 1.01 }}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-white/95 p-4 sm:p-5 shadow-card backdrop-blur-sm transition-all duration-200 hover:shadow-card-hover ${
        expired
          ? 'border-slate-200/80 bg-slate-50/75'
          : 'border-indigo-100/90 hover:border-indigo-300'
      }`}
    >
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1 ${
          expired
            ? 'bg-slate-200'
            : job.is_featured
            ? 'bg-travel-accent'
            : 'bg-travel-accent opacity-65 transition-opacity duration-300 group-hover:opacity-100'
        }`}
      />
      <div>
        {/* Badges row */}
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              job.sector === 'Government'
                ? 'bg-navy-900/10 text-navy-900'
                : 'bg-royal-50 text-royal-700'
            }`}
          >
            {job.category_name}
          </span>

          {isNew && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-600/20">
              NEW
            </span>
          )}

          {urgent && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-amber-600/20">
              <Clock className="h-3 w-3" />
              {daysLeft === 0 ? 'Closes Today' : `${daysLeft}d left`}
            </span>
          )}

          {job.is_featured && !expired && (
            <span className="inline-flex items-center gap-1 rounded-full bg-royal-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
              <Sparkles className="h-3 w-3" />
              Featured
            </span>
          )}

          {expired && (
            <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-700 ring-1 ring-red-600/20">
              EXPIRED
            </span>
          )}
        </div>

        {/* Title & Org */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <Link to={`/jobs/${job.slug}`} className="block focus:outline-none">
              <h3 className="text-base font-bold leading-snug text-navy-900 transition-colors group-hover:text-royal-600 sm:text-[17px] line-clamp-2">
                {job.title}
              </h3>
            </Link>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-600 truncate">
              <Building2 className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="truncate">{job.organization}</span>
            </p>
          </div>

          {job.thumbnail_url ? (
            <img
              src={job.thumbnail_url}
              alt={`${job.organization} logo`}
              loading="lazy"
              className="h-11 w-11 shrink-0 rounded-xl border border-slate-100 object-cover bg-slate-50"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-navy-900 to-royal-700 text-sm font-extrabold text-white shadow-sm">
              {job.organization.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>

        {/* Key Metadata Grid */}
        <div className="mt-4 grid grid-cols-1 gap-2 text-xs text-slate-600 sm:grid-cols-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-royal-600" />
            <span className="truncate">{job.location}</span>
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <GraduationCap className="h-3.5 w-3.5 shrink-0 text-royal-600" />
            <span className="truncate">{job.qualification}</span>
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <Briefcase className="h-3.5 w-3.5 shrink-0 text-royal-600" />
            <span className="truncate">{job.experience}</span>
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <IndianRupee className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span className="truncate font-medium text-navy-900">
              {job.salary || 'As per norms'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">
              {job.vacancies != null ? `${job.vacancies.toLocaleString('en-IN')} Vacancies` : 'Multiple Vacancies'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">
              Posted: {formatDateDisplay(job.published_at || job.created_at)}
            </span>
          </div>
        </div>
      </div>

      {/* Deadline + Actions */}
      <div className="mt-4 border-t border-slate-100 pt-3.5">
        <div className="mb-3 flex items-center justify-between text-xs">
          <span className="text-slate-500">
            {job.last_date ? 'Last Date to Apply' : 'Application Status'}
          </span>
          <span
            className={`font-bold ${
              !job.last_date
                ? 'text-emerald-700'
                : expired
                ? 'text-red-600'
                : urgent
                ? 'text-amber-700'
                : 'text-navy-900'
            }`}
          >
            {job.last_date ? formatDateDisplay(job.last_date) : 'Open / Ongoing'}
          </span>
        </div>

        <div className="relative flex items-center gap-2">
          <Link
            to={`/jobs/${job.slug}`}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-surface-50 px-3 py-2 text-xs font-bold text-navy-900 transition hover:border-royal-300 hover:bg-royal-50 hover:text-royal-700 sm:text-sm"
          >
            <Eye className="h-4 w-4" />
            View Details
          </Link>

          {expired || !applyUrl ? (
            <button
              type="button"
              disabled
              className="inline-flex min-h-[42px] flex-1 cursor-not-allowed items-center justify-center gap-1.5 rounded-xl bg-slate-200 px-3 py-2 text-xs font-bold text-slate-500 sm:text-sm"
            >
              {expired ? 'Closed' : 'See Details'}
            </button>
          ) : (
            <motion.a
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              href={applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleApplyClick}
              className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-travel-btn px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-110 sm:text-sm"
            >
              Apply Now
              <ArrowUpRight className="h-4 w-4" />
            </motion.a>
          )}

          <button
            type="button"
            onClick={() => setShareOpen((prev) => !prev)}
            aria-label="Share job"
            className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-royal-300 hover:bg-royal-50 hover:text-royal-700"
          >
            <Share2 className="h-4 w-4" />
          </button>

          <AnimatePresence>
            {shareOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.95 }}
                transition={{ duration: 0.16 }}
                className="absolute bottom-12 right-0 z-30 w-52 rounded-2xl border border-slate-200 bg-white p-2 shadow-card-hover"
              >
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    trackJobClick(job.id, 'share_whatsapp');
                    setShareOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-emerald-50 hover:text-emerald-700"
                >
                  WhatsApp Share
                </a>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(jobUrl)}&text=${encodeURIComponent(
                    `${job.title} - ${job.organization}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    trackJobClick(job.id, 'share_telegram');
                    setShareOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-royal-50 hover:text-royal-700"
                >
                  Telegram Share
                </a>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-navy-900 hover:bg-slate-100"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied!' : 'Copy Job Link'}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.article>
  );
}
