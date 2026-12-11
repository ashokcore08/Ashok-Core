import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarPlus,
  Copy,
  Edit3,
  ExternalLink,
  Link2,
  PlusCircle,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_CATEGORIES } from '@/constants/categories';
import { useToast } from '@/contexts/ToastContext';
import { formatDateDisplay, isJobExpired } from '@/lib/utils';
import {
  deleteJob,
  duplicateJob,
  extendJobDeadline,
  fetchAdminJobs,
  toggleJobFeatured,
  updateJob,
  updateJobStatus,
} from '@/services/jobsService';
import type { Job, JobStatus } from '@/types/database';

export function AdminJobsListPage() {
  const { showToast } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Quick-update modal (for daily mobile updates of Apply URL, Deadline & Description)
  const [quickEditJob, setQuickEditJob] = useState<Job | null>(null);
  const [quickApplyUrl, setQuickApplyUrl] = useState('');
  const [quickNotificationUrl, setQuickNotificationUrl] = useState('');
  const [quickLastDate, setQuickLastDate] = useState('');
  const [quickDescription, setQuickDescription] = useState('');
  const [quickSaving, setQuickSaving] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<Job | null>(null);
  const [confirmDeleteExpiredOpen, setConfirmDeleteExpiredOpen] = useState(false);
  const [deletingExpired, setDeletingExpired] = useState(false);

  const expiredJobs = useMemo(
    () => jobs.filter((job) => isJobExpired(job.last_date)),
    [jobs]
  );

  async function loadJobs() {
    setLoading(true);
    try {
      const data = await fetchAdminJobs();
      setJobs(data);
    } catch (err) {
      showToast('Failed to load jobs', {
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadJobs();
  }, []);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((job) => {
      const expired = isJobExpired(job.last_date);
      if (statusFilter === 'published' && (job.status !== 'published' || expired)) return false;
      if (statusFilter === 'draft' && job.status !== 'draft') return false;
      if (statusFilter === 'unpublished' && job.status !== 'unpublished') return false;
      if (statusFilter === 'expired' && !expired) return false;
      if (statusFilter === 'featured' && !job.is_featured) return false;
      if (categoryFilter && job.category_slug !== categoryFilter) return false;

      if (q) {
        const hay = `${job.title} ${job.organization} ${job.location} ${job.category_name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [jobs, search, statusFilter, categoryFilter]);

  function openQuickEdit(job: Job) {
    setQuickEditJob(job);
    setQuickApplyUrl(job.official_apply_url || '');
    setQuickNotificationUrl(job.official_notification_url || '');
    setQuickLastDate(job.last_date ? job.last_date.slice(0, 10) : '');
    setQuickDescription(job.description);
  }

  async function handleQuickSave(e: React.FormEvent) {
    e.preventDefault();
    if (!quickEditJob) return;
    setQuickSaving(true);
    try {
      const updated = await updateJob(quickEditJob.id, {
        title: quickEditJob.title,
        organization: quickEditJob.organization,
        category_slug: quickEditJob.category_slug,
        sector: quickEditJob.sector,
        is_it: quickEditJob.is_it,
        experience_level: quickEditJob.experience_level,
        job_type: quickEditJob.job_type,
        location: quickEditJob.location,
        overview: quickEditJob.overview || '',
        description: quickDescription,
        qualification: quickEditJob.qualification,
        eligible_degrees: quickEditJob.eligible_degrees || '',
        age_limit: quickEditJob.age_limit || '',
        experience: quickEditJob.experience,
        salary: quickEditJob.salary || '',
        vacancies: quickEditJob.vacancies != null ? String(quickEditJob.vacancies) : '',
        application_fee: quickEditJob.application_fee || '',
        selection_process: quickEditJob.selection_process || '',
        required_documents: quickEditJob.required_documents || '',
        how_to_apply: quickEditJob.how_to_apply || '',
        start_date: quickEditJob.start_date ? quickEditJob.start_date.slice(0, 10) : '',
        last_date: quickLastDate,
        official_notification_url: quickNotificationUrl,
        official_apply_url: quickApplyUrl,
        additional_info: quickEditJob.additional_info || '',
        notification_pdf_url: quickEditJob.notification_pdf_url || '',
        thumbnail_url: quickEditJob.thumbnail_url || '',
        is_featured: quickEditJob.is_featured,
        status: quickEditJob.status,
      });
      setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
      showToast('Job updated successfully', {
        description: 'Changes are live on the public portal.',
      });
      setQuickEditJob(null);
    } catch (err) {
      showToast('Update failed', {
        description: err instanceof Error ? err.message : 'Check URL formats and description.',
        variant: 'error',
      });
    } finally {
      setQuickSaving(false);
    }
  }

  async function handleStatusChange(job: Job, nextStatus: JobStatus) {
    setBusyId(job.id);
    try {
      const updated = await updateJobStatus(job.id, nextStatus);
      setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
      showToast(`Job marked as ${nextStatus}`);
    } catch (err) {
      showToast('Status update failed', {
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleFeatured(job: Job) {
    setBusyId(job.id);
    try {
      const updated = await toggleJobFeatured(job.id, !job.is_featured);
      setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
      showToast(updated.is_featured ? 'Added to Featured Jobs' : 'Removed from Featured Jobs');
    } catch (err) {
      showToast('Could not update featured status', {
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDuplicate(job: Job) {
    setBusyId(job.id);
    try {
      const copy = await duplicateJob(job);
      setJobs((prev) => [copy, ...prev]);
      showToast('Job duplicated as Draft', { description: copy.title });
    } catch (err) {
      showToast('Duplicate failed', {
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleReactivatePlus15Days(job: Job) {
    setBusyId(job.id);
    try {
      const future = new Date();
      future.setDate(future.getDate() + 15);
      const nextDate = future.toISOString().slice(0, 10);
      const updated = await extendJobDeadline(job.id, nextDate, true);
      setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
      showToast('Deadline extended & job reactivated', {
        description: `New last date: ${formatDateDisplay(nextDate)}`,
      });
    } catch (err) {
      showToast('Extend failed', {
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteJob(deleteTarget.id);
      setJobs((prev) => prev.filter((j) => j.id !== deleteTarget.id));
      showToast('Job deleted permanently');
      setDeleteTarget(null);
    } catch (err) {
      showToast('Delete failed', {
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDeleteAllExpired() {
    if (expiredJobs.length === 0) return;
    setDeletingExpired(true);
    try {
      await Promise.all(expiredJobs.map((j) => deleteJob(j.id)));
      const deletedIds = new Set(expiredJobs.map((j) => j.id));
      setJobs((prev) => prev.filter((j) => !deletedIds.has(j.id)));
      showToast(`Deleted ${expiredJobs.length} expired job(s)`);
      setConfirmDeleteExpiredOpen(false);
    } catch (err) {
      showToast('Failed to delete all expired jobs', {
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setDeletingExpired(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Manage Job Notifications</h1>
          <p className="text-sm text-slate-600">
            Search, quick-edit apply links, extend deadlines, or delete expired notifications from any device.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {expiredJobs.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmDeleteExpiredOpen(true)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-bold text-red-700 hover:bg-red-100"
            >
              <Trash2 className="h-4 w-4" />
              Delete All Expired ({expiredJobs.length})
            </button>
          )}
          <Link
            to="/admin/jobs/new"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-royal-600 px-5 text-sm font-bold text-white shadow-sm hover:bg-royal-700"
          >
            <PlusCircle className="h-4 w-4" />
            Add New Job
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, company, location..."
            className="h-11 w-full rounded-xl border border-slate-200 bg-surface-50 pl-10 pr-3 text-sm text-navy-900 focus:border-royal-500 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-11 rounded-xl border border-slate-200 bg-surface-50 px-3 text-sm font-semibold text-navy-900"
        >
          <option value="all">All Statuses ({jobs.length})</option>
          <option value="published">Active Published</option>
          <option value="draft">Drafts</option>
          <option value="unpublished">Unpublished</option>
          <option value="expired">Expired</option>
          <option value="featured">Featured</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-11 rounded-xl border border-slate-200 bg-surface-50 px-3 text-sm font-semibold text-navy-900"
        >
          <option value="">All Categories</option>
          {DEFAULT_CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Job Records */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-bold text-navy-900">No job records match your filter.</p>
          <Link
            to="/admin/jobs/new"
            className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-royal-600 px-5 text-sm font-bold text-white"
          >
            <PlusCircle className="h-4 w-4" />
            Create First Job
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredJobs.map((job) => {
            const expired = isJobExpired(job.last_date);
            const disabled = busyId === job.id;
            return (
              <div
                key={job.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card transition hover:border-slate-300"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          job.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700'
                            : job.status === 'draft'
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {job.status}
                      </span>
                      {expired && (
                        <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
                          EXPIRED
                        </span>
                      )}
                      {job.is_featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-royal-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                          <Sparkles className="h-3 w-3" />
                          Featured
                        </span>
                      )}
                      <span className="rounded-full bg-surface-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                        {job.category_name}
                      </span>
                    </div>

                    <h2 className="mt-2 text-base font-extrabold text-navy-900">{job.title}</h2>
                    <p className="text-xs font-medium text-slate-600">
                      {job.organization} &bull; {job.location} &bull; Last Date:{' '}
                      <strong className={expired ? 'text-red-600' : 'text-navy-900'}>
                        {formatDateDisplay(job.last_date)}
                      </strong>
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Views: {job.views_count} &bull; Apply Clicks: {job.apply_clicks_count}
                    </p>
                  </div>

                  {/* Mobile-Friendly Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openQuickEdit(job)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-royal-50 px-3 text-xs font-bold text-royal-700 hover:bg-royal-100"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      Quick Edit Link
                    </button>

                    <Link
                      to={`/admin/jobs/${job.id}/edit`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-navy-900 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Full Edit
                    </Link>

                    {job.status === 'published' ? (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => handleStatusChange(job, 'unpublished')}
                        className="inline-flex min-h-[38px] items-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        Unpublish
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => handleStatusChange(job, 'published')}
                        className="inline-flex min-h-[38px] items-center rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        Publish
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleToggleFeatured(job)}
                      className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-3 text-xs font-bold ${
                        job.is_featured
                          ? 'border-royal-300 bg-royal-600 text-white'
                          : 'border-slate-200 bg-white text-navy-900 hover:bg-slate-50'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {job.is_featured ? 'Unfeature' : 'Feature'}
                    </button>

                    {expired && (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => handleReactivatePlus15Days(job)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-amber-500 px-3 text-xs font-bold text-white hover:bg-amber-600"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        +15d &amp; Reactivate
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleDuplicate(job)}
                      title="Duplicate job"
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicate
                    </button>

                    {job.status === 'published' && (
                      <Link
                        to={`/jobs/${job.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-slate-200 bg-white px-2.5 text-slate-600 hover:bg-slate-50"
                        title="Preview Public Page"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    )}

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => setDeleteTarget(job)}
                      aria-label={`Delete ${job.title}`}
                      className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Edit Modal (Mobile Daily Updates) */}
      <AnimatePresence>
        {quickEditJob && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 12 }}
              className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-navy-900">Quick Daily Update</h2>
                  <p className="text-xs text-slate-500">{quickEditJob.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickEditJob(null)}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleQuickSave} className="mt-4 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Official Apply URL
                  </label>
                  <input
                    type="url"
                    value={quickApplyUrl}
                    onChange={(e) => setQuickApplyUrl(e.target.value)}
                    placeholder="https://..."
                    className="h-11 w-full rounded-xl border border-slate-200 bg-surface-50 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Official Notification URL
                  </label>
                  <input
                    type="url"
                    value={quickNotificationUrl}
                    onChange={(e) => setQuickNotificationUrl(e.target.value)}
                    placeholder="https://..."
                    className="h-11 w-full rounded-xl border border-slate-200 bg-surface-50 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Application Last Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={quickLastDate}
                    onChange={(e) => setQuickLastDate(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-surface-50 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Description
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={quickDescription}
                    onChange={(e) => setQuickDescription(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-surface-50 p-3 text-sm"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setQuickEditJob(null)}
                    className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={quickSaving}
                    className="min-h-[42px] rounded-xl bg-royal-600 px-5 text-xs font-bold text-white hover:bg-royal-700 disabled:opacity-60"
                  >
                    {quickSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 12 }}
              className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
            >
              <h2 className="text-lg font-extrabold text-navy-900">Delete Job Notification?</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Are you sure you want to permanently delete <strong>{deleteTarget.title}</strong>?
                This action cannot be undone.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="min-h-[40px] rounded-xl bg-red-600 px-4 text-xs font-bold text-white hover:bg-red-700"
                >
                  Delete Permanently
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bulk Delete Expired Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteExpiredOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 12 }}
              className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
            >
              <h2 className="text-lg font-extrabold text-navy-900">
                Delete All Expired Jobs?
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                This will permanently remove all <strong>{expiredJobs.length}</strong> job(s) whose
                application deadline has ended. This action cannot be undone.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={deletingExpired}
                  onClick={() => setConfirmDeleteExpiredOpen(false)}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingExpired}
                  onClick={confirmDeleteAllExpired}
                  className="min-h-[40px] rounded-xl bg-red-600 px-4 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {deletingExpired ? 'Deleting...' : `Delete ${expiredJobs.length} Expired`}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
