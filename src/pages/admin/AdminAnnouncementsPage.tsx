import React, { useEffect, useState } from 'react';
import { Edit3, Megaphone, PlusCircle, Power, Trash2, X } from 'lucide-react';
import { ANNOUNCEMENT_TYPES } from '@/constants/categories';
import { useToast } from '@/contexts/ToastContext';
import { formatDateDisplay } from '@/lib/utils';
import {
  createAnnouncement,
  deleteAnnouncement,
  fetchAdminAnnouncements,
  toggleAnnouncementActive,
  updateAnnouncement,
  type AnnouncementInput,
} from '@/services/announcementsService';
import type { Announcement } from '@/types/database';

const EMPTY_ANN: AnnouncementInput = {
  title: '',
  message: '',
  announcement_type: 'Important Recruitment Update',
  link_url: '',
  is_active: true,
  priority: 10,
  expires_at: '',
};

export function AdminAnnouncementsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AnnouncementInput>(EMPTY_ANN);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAdminAnnouncements()
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  function startEdit(ann: Announcement) {
    setEditingId(ann.id);
    setForm({
      title: ann.title,
      message: ann.message,
      announcement_type: ann.announcement_type,
      link_url: ann.link_url || '',
      is_active: ann.is_active,
      priority: ann.priority,
      expires_at: ann.expires_at ? ann.expires_at.slice(0, 10) : '',
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_ANN);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        const updated = await updateAnnouncement(editingId, form);
        setItems((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        showToast('Announcement updated');
      } else {
        const created = await createAnnouncement(form);
        setItems((prev) => [created, ...prev]);
        showToast('Announcement published');
      }
      resetForm();
    } catch (err) {
      showToast('Failed to save announcement', {
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(ann: Announcement) {
    try {
      const updated = await toggleAnnouncementActive(ann.id, !ann.is_active);
      setItems((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      showToast(updated.is_active ? 'Announcement activated' : 'Announcement paused');
    } catch (err) {
      showToast('Update failed', {
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteAnnouncement(id);
      setItems((prev) => prev.filter((a) => a.id !== id));
      showToast('Announcement deleted');
    } catch (err) {
      showToast('Delete failed', {
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Announcement Management</h1>
        <p className="text-sm text-slate-600">
          Publish urgent updates, exam calendars, admit card alerts, results, and interview notices.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card space-y-4 lg:col-span-2 h-fit"
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
              <Megaphone className="h-4 w-4 text-royal-600" />
              {editingId ? 'Edit Announcement' : 'New Announcement'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">Type</label>
            <select
              value={form.announcement_type}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  announcement_type: e.target.value as AnnouncementInput['announcement_type'],
                }))
              }
              className="h-11 w-full rounded-xl border border-slate-200 bg-surface-50 px-3 text-sm"
            >
              {ANNOUNCEMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. SSC GD 2026 Admit Card Released"
              className="h-11 w-full rounded-xl border border-slate-200 bg-surface-50 px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">Message *</label>
            <textarea
              rows={3}
              required
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="Short details shown on the public homepage..."
              className="w-full rounded-xl border border-slate-200 bg-surface-50 p-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Official Link URL (Optional)
            </label>
            <input
              type="url"
              value={form.link_url}
              onChange={(e) => setForm((p) => ({ ...p, link_url: e.target.value }))}
              placeholder="https://..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-surface-50 px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Priority (0–100)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: Number(e.target.value) || 0 }))}
                className="h-11 w-full rounded-xl border border-slate-200 bg-surface-50 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Expires On</label>
              <input
                type="date"
                value={form.expires_at}
                onChange={(e) => setForm((p) => ({ ...p, expires_at: e.target.value }))}
                className="h-11 w-full rounded-xl border border-slate-200 bg-surface-50 px-3 text-sm"
              />
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-navy-900">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-royal-600"
            />
            Show on public homepage immediately
          </label>

          <button
            type="submit"
            disabled={saving}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-royal-600 text-sm font-bold text-white hover:bg-royal-700 disabled:opacity-60"
          >
            <PlusCircle className="h-4 w-4" />
            {saving ? 'Saving...' : editingId ? 'Update Announcement' : 'Publish Announcement'}
          </button>
        </form>

        {/* List */}
        <div className="space-y-3 lg:col-span-3">
          {loading ? (
            <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No announcements created yet.
            </div>
          ) : (
            items.map((ann) => (
              <div
                key={ann.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-royal-50 px-2.5 py-0.5 text-[11px] font-bold text-royal-700">
                        {ann.announcement_type}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          ann.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {ann.is_active ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-extrabold text-navy-900">{ann.title}</h3>
                    <p className="mt-1 text-xs text-slate-600">{ann.message}</p>
                    <p className="mt-2 text-[11px] text-slate-400">
                      Created: {formatDateDisplay(ann.created_at)}
                      {ann.expires_at ? ` • Expires: ${formatDateDisplay(ann.expires_at)}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggle(ann)}
                      title={ann.is_active ? 'Pause' : 'Activate'}
                      className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                    >
                      <Power className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(ann)}
                      title="Edit"
                      className="rounded-xl border border-slate-200 p-2 text-navy-900 hover:bg-slate-50"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(ann.id)}
                      title="Delete"
                      className="rounded-xl border border-red-200 bg-red-50 p-2 text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
