import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Send, Trash2 } from 'lucide-react';
import { DEFAULT_CATEGORIES } from '@/constants/categories';
import { useToast } from '@/contexts/ToastContext';
import { getTodayIST } from '@/lib/utils';
import {
  createJob,
  deleteJob,
  fetchAdminJobById,
  updateJob,
} from '@/services/jobsService';
import type { JobFormInput } from '@/types/database';

function getDatePlusDays(days: number): string {
  const [y, m, d] = getTodayIST().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

const getInitialForm = (): JobFormInput => ({
  title: '',
  organization: '',
  category_slug: DEFAULT_CATEGORIES[0].slug,
  sector: 'Government',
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
  last_date: '',
  official_notification_url: '',
  official_apply_url: '',
  additional_info: '',
  notification_pdf_url: '',
  thumbnail_url: '',
  is_featured: false,
  status: 'published',
});

export function AdminJobFormPage() {
  const { id } = useParams<{ id?: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState<JobFormInput>(getInitialForm);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    setLoading(true);
    fetchAdminJobById(id)
      .then((job) => {
        if (!mounted || !job) return;
        setForm({
          title: job.title,
          organization: job.organization,
          category_slug: job.category_slug,
          sector: job.sector,
          is_it: job.is_it,
          experience_level: job.experience_level,
          job_type: job.job_type,
          location: job.location,
          overview: job.overview || '',
          description: job.description,
          qualification: job.qualification,
          eligible_degrees: job.eligible_degrees || '',
          age_limit: job.age_limit || '',
          experience: job.experience,
          salary: job.salary || '',
          vacancies: job.vacancies != null ? String(job.vacancies) : '',
          application_fee: job.application_fee || '',
          selection_process: job.selection_process || '',
          required_documents: job.required_documents || '',
          how_to_apply: job.how_to_apply || '',
          start_date: job.start_date ? job.start_date.slice(0, 10) : '',
          last_date: job.last_date ? job.last_date.slice(0, 10) : '',
          official_notification_url: job.official_notification_url || '',
          official_apply_url: job.official_apply_url || '',
          additional_info: job.additional_info || '',
          notification_pdf_url: job.notification_pdf_url || '',
          thumbnail_url: job.thumbnail_url || '',
          is_featured: job.is_featured,
          status: job.status,
        });
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [id]);

  function setField<K extends keyof JobFormInput>(key: K, value: JobFormInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleCategoryChange(slug: string) {
    const cat = DEFAULT_CATEGORIES.find((c) => c.slug === slug);
    setForm((prev) => ({
      ...prev,
      category_slug: slug,
      sector:
        cat?.sector === 'Government'
          ? 'Government'
          : cat?.sector === 'Private'
          ? 'Private'
          : prev.sector,
      is_it: slug === 'it-software-jobs' ? true : prev.is_it,
    }));
  }

  async function handleSubmit(e: React.FormEvent, overrideStatus?: 'draft' | 'published') {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const payload: JobFormInput = overrideStatus ? { ...form, status: overrideStatus } : form;

    try {
      if (isEditing && id) {
        await updateJob(id, payload);
        showToast('Job notification updated!', {
          description: 'Public website reflects the updated details immediately.',
        });
      } else {
        await createJob(payload);
        showToast(
          payload.status === 'published' ? 'Job published successfully!' : 'Job saved as draft!'
        );
      }
      navigate('/admin/jobs');
    } catch (err) {
      showToast('Validation or save error', {
        description: err instanceof Error ? err.message : 'Please check required fields.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteJob() {
    if (!id || deleting) return;
    setDeleting(true);
    try {
      await deleteJob(id);
      showToast('Job deleted permanently');
      navigate('/admin/jobs');
    } catch (err) {
      showToast('Delete failed', {
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-52 rounded-xl bg-slate-200" />
        <div className="h-72 rounded-2xl bg-slate-200" />
      </div>
    );
  }

  const inputClass =
    'h-11 w-full rounded-xl border border-slate-200 bg-surface-50 px-3.5 text-sm text-navy-900 focus:border-royal-500 focus:bg-white focus:outline-none';
  const labelClass = 'mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600';

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to="/admin/jobs"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-navy-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Manage Jobs
        </Link>
        <h1 className="mt-1 text-2xl font-extrabold text-navy-900">
          {isEditing ? 'Edit Job Notification' : 'Post New Job'}
        </h1>
      </div>

      <form onSubmit={(e) => handleSubmit(e)} className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-4 sm:p-6">
          <div>
            <label className={labelClass}>Job Name (Title) *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
              placeholder="e.g. Wipro Associate Hiring 2026 / SSC CGL"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Official Apply Link (URL) *</label>
            <input
              type="url"
              required
              value={form.official_apply_url}
              onChange={(e) => setField('official_apply_url', e.target.value)}
              placeholder="https://official-website.com/apply"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Job Category</label>
              <select
                value={form.category_slug}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className={inputClass}
              >
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Last Date to Apply (Optional)</label>
              <input
                type="date"
                value={form.last_date}
                onChange={(e) => setField('last_date', e.target.value)}
                className={inputClass}
              />
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {[7, 15, 30].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setField('last_date', getDatePlusDays(days))}
                    className="rounded-lg border border-slate-200 bg-surface-50 px-2.5 py-1 text-[11px] font-bold text-navy-900 hover:border-royal-300 hover:bg-royal-50 hover:text-royal-700"
                  >
                    +{days} Days
                  </button>
                ))}
                {form.last_date && (
                  <button
                    type="button"
                    onClick={() => setField('last_date', '')}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                  >
                    No Deadline
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 sm:items-center">
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-surface-50 p-3.5">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setField('is_featured', e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-royal-600"
              />
              <div>
                <p className="text-sm font-bold text-navy-900">Featured Job</p>
                <p className="text-xs text-slate-500">Highlight on homepage</p>
              </div>
            </label>

            <div>
              <label className={labelClass}>Publication Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setField('status', e.target.value as 'draft' | 'published' | 'unpublished')
                }
                className={inputClass}
              >
                <option value="published">Published (Live on Website)</option>
                <option value="draft">Draft (Admin Only)</option>
                <option value="unpublished">Unpublished (Hidden)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {isEditing && id && (
                <button
                  type="button"
                  disabled={saving || deleting}
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 text-sm font-bold text-red-700 hover:bg-red-100 sm:w-auto"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Job
                </button>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <button
                type="button"
                disabled={saving}
                onClick={(e) => handleSubmit(e, 'draft')}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-bold text-navy-900 hover:bg-slate-50"
              >
                <Save className="h-4 w-4" />
                Save as Draft
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-royal-600 px-6 text-sm font-extrabold text-white shadow-sm hover:bg-royal-700 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {saving ? 'Saving...' : isEditing ? 'Update Job' : 'Save & Publish'}
              </button>
            </div>
          </div>
        </div>
      </form>

      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-extrabold text-navy-900">Delete This Job?</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Are you sure you want to permanently delete <strong>{form.title}</strong>? This action
              cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteOpen(false)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteJob}
                className="min-h-[40px] rounded-xl bg-red-600 px-4 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
