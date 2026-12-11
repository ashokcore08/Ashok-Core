import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import { AdminJobsListPage } from '@/pages/admin/AdminJobsListPage';
import { JobDetailsPage } from '@/pages/JobDetailsPage';
import type { Job } from '@/types/database';

const state = vi.hoisted(() => ({
  job: {
    id: 'job-101',
    slug: 'cloud-engineer-india',
    title: 'Cloud Engineer',
    organization: 'Digital India Tech',
    category_id: null,
    category_name: 'IT & Software Jobs',
    category_slug: 'it-software-jobs',
    sector: 'Private',
    is_it: true,
    experience_level: 'Freshers',
    job_type: 'Full Time',
    location: 'All India',
    overview: 'Cloud infrastructure role',
    description: 'Initial job description before admin edit.',
    qualification: 'B.Tech / MCA',
    eligible_degrees: 'B.Tech CSE/IT',
    age_limit: null,
    experience: 'Freshers',
    salary: '8 LPA',
    vacancies: 15,
    application_fee: 'Nil',
    selection_process: 'Technical Interview',
    required_documents: 'Resume',
    how_to_apply: 'Click Apply Now.',
    start_date: '2026-12-01',
    last_date: '2099-12-31',
    official_notification_url: 'https://example.com/notif-old.pdf',
    official_apply_url: 'https://example.com/apply-old',
    additional_info: null,
    notification_pdf_url: null,
    thumbnail_url: null,
    is_featured: false,
    status: 'published',
    views_count: 5,
    apply_clicks_count: 1,
    published_at: '2026-12-10T10:00:00Z',
    created_at: '2026-12-10T10:00:00Z',
    updated_at: '2026-12-10T10:00:00Z',
  } as Job,
}));

vi.mock('@/services/jobsService', () => ({
  fetchAdminJobs: vi.fn(async () => [state.job]),
  fetchJobBySlug: vi.fn(async () => ({ job: state.job, relatedJobs: [] })),
  updateJob: vi.fn(async (_id: string, input: { official_apply_url: string; official_notification_url: string; last_date: string; description: string }) => {
    state.job = {
      ...state.job,
      official_apply_url: input.official_apply_url,
      official_notification_url: input.official_notification_url,
      last_date: input.last_date || null,
      description: input.description,
    };
    return state.job;
  }),
  updateJobStatus: vi.fn(),
  toggleJobFeatured: vi.fn(),
  duplicateJob: vi.fn(),
  extendJobDeadline: vi.fn(),
  deleteJob: vi.fn(),
}));

vi.mock('@/services/analyticsService', () => ({
  trackPageView: vi.fn(async () => {}),
  trackJobClick: vi.fn(async () => {}),
}));

describe('Admin Quick Edit Link UI -> Public Job Details Reflection', () => {
  it('updates official apply link in AdminJobsListPage and renders the updated link on JobDetailsPage', async () => {
    const adminRender = render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/admin/jobs']}>
          <AdminJobsListPage />
        </MemoryRouter>
      </ToastProvider>
    );

    const quickEditBtn = await screen.findByRole('button', { name: /Quick Edit Link/i });
    fireEvent.click(quickEditBtn);

    const urlInputs = screen.getAllByPlaceholderText('https://...');
    fireEvent.change(urlInputs[0], {
      target: { value: 'https://example.com/apply-new-live' },
    });

    const saveBtn = screen.getByRole('button', { name: /Save Changes/i });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(state.job.official_apply_url).toBe('https://example.com/apply-new-live');
    });
    adminRender.unmount();

    // Now render the public JobDetailsPage and verify the updated link is shown
    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/jobs/cloud-engineer-india']}>
          <Routes>
            <Route path="/jobs/:slug" element={<JobDetailsPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    );

    const publicApplyLink = await screen.findByRole('link', {
      name: /Apply Now \(Official Portal\)/i,
    });
    expect(publicApplyLink).toHaveAttribute('href', 'https://example.com/apply-new-live');
  });

  it('allows admin to delete a job from AdminJobsListPage with confirmation', async () => {
    const jobsSvc = await import('@/services/jobsService');
    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/admin/jobs']}>
          <AdminJobsListPage />
        </MemoryRouter>
      </ToastProvider>
    );

    const deleteBtn = await screen.findByRole('button', { name: /Delete Cloud Engineer/i });
    fireEvent.click(deleteBtn);

    const confirmBtn = await screen.findByRole('button', { name: /Delete Permanently/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(jobsSvc.deleteJob).toHaveBeenCalledWith('job-101');
    });
  });
});
