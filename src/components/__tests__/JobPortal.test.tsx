import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { JobCard } from '@/components/jobs/JobCard';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { AdminLoginPage } from '@/pages/admin/AdminLoginPage';
import { HomePage } from '@/pages/HomePage';
import { JobsListingPage } from '@/pages/JobsListingPage';
import { AboutPage, DisclaimerPage, NotFoundPage } from '@/pages/StaticPages';
import { DEFAULT_CATEGORIES } from '@/constants/categories';
import type { Job } from '@/types/database';

function renderWithProviders(ui: React.ReactElement, initialEntries = ['/']) {
  return render(
    <AuthProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

const SAMPLE_JOB: Job = {
  id: 'job-1',
  slug: 'software-developer-freshers',
  title: 'Software Developer (Freshers)',
  organization: 'Acme Tech India',
  category_id: null,
  category_name: 'IT & Software Jobs',
  category_slug: 'it-software-jobs',
  sector: 'Private',
  is_it: true,
  experience_level: 'Freshers',
  job_type: 'Full Time',
  location: 'All India / Bengaluru',
  overview: 'Great opportunity for 2026 graduates',
  description: 'Build scalable web apps in React and TypeScript.',
  qualification: 'B.Tech / MCA',
  eligible_degrees: 'B.Tech, BE, MCA',
  age_limit: null,
  experience: 'Freshers',
  salary: '6.5 LPA',
  vacancies: 25,
  application_fee: 'Free',
  selection_process: 'Online Test + Interview',
  required_documents: 'Resume',
  how_to_apply: 'Apply online via careers portal.',
  start_date: '2026-12-01',
  last_date: '2020-01-01', // Expired date for testing expiry UI
  official_notification_url: 'https://example.com/notif',
  official_apply_url: 'https://example.com/apply',
  additional_info: null,
  notification_pdf_url: null,
  thumbnail_url: null,
  is_featured: true,
  status: 'published',
  views_count: 10,
  apply_clicks_count: 2,
  published_at: '2026-12-10T10:00:00Z',
  created_at: '2026-12-10T10:00:00Z',
  updated_at: '2026-12-10T10:00:00Z',
};

describe('Public & Admin Portal Component Verification', () => {
  it('renders homepage hero, categories, and zero public registration prompts', async () => {
    renderWithProviders(<HomePage />);

    expect(
      screen.getByRole('heading', { name: /Discover Your Next Career Opportunity/i })
    ).toBeInTheDocument();

    for (const cat of DEFAULT_CATEGORIES) {
      const matches = await screen.findAllByText(cat.name);
      expect(matches.length).toBeGreaterThanOrEqual(1);
    }

    expect(screen.queryByText(/Results & Admit Cards/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/sign up/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/register/i)).not.toBeInTheDocument();
  });

  it('renders Navbar without Results and Footer with Admin Login link', () => {
    const navRender = renderWithProviders(<Navbar />);
    expect(screen.queryByRole('link', { name: /^Results$/i })).not.toBeInTheDocument();
    navRender.unmount();

    renderWithProviders(<Footer />);
    const adminLink = screen.getByRole('link', { name: /Admin Login/i });
    expect(adminLink).toHaveAttribute('href', '/admin/login');
  });

  it('disables Apply Now and shows EXPIRED badge when job deadline has passed', () => {
    renderWithProviders(<JobCard job={SAMPLE_JOB} />);

    expect(screen.getByText('EXPIRED')).toBeInTheDocument();
    const closedBtn = screen.getByRole('button', { name: /Closed/i });
    expect(closedBtn).toBeDisabled();
  });

  it('enables Apply Now link when job deadline is in the future', () => {
    const activeJob: Job = { ...SAMPLE_JOB, last_date: '2099-12-31' };
    renderWithProviders(<JobCard job={activeJob} />);

    expect(screen.queryByText('EXPIRED')).not.toBeInTheDocument();
    const applyLink = screen.getByRole('link', { name: /Apply Now/i });
    expect(applyLink).toHaveAttribute('href', 'https://example.com/apply');
    expect(applyLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders AdminLoginPage with single-admin notice and no signup option', () => {
    renderWithProviders(<AdminLoginPage />, ['/admin/login']);

    expect(
      screen.getByText(/Single Authorized Administrator Access Only/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Create account/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Sign up/i)).not.toBeInTheDocument();
  });

  it('redirects unauthenticated visitors away from protected admin routes', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/admin/login" element={<div>Admin Login Gate</div>} />
        <Route element={<AdminGuard />}>
          <Route path="/admin/dashboard" element={<div>Secret Admin Dashboard</div>} />
        </Route>
      </Routes>,
      ['/admin/dashboard']
    );

    expect(await screen.findByText('Admin Login Gate')).toBeInTheDocument();
    expect(screen.queryByText('Secret Admin Dashboard')).not.toBeInTheDocument();
  });

  it('renders category listing page, legal pages, and custom 404 page cleanly', async () => {
    const { unmount } = renderWithProviders(
      <Routes>
        <Route path="/category/:slug" element={<JobsListingPage />} />
      </Routes>,
      ['/category/central-government-jobs']
    );
    expect(
      await screen.findByRole('heading', { name: /Central Government Jobs/i })
    ).toBeInTheDocument();
    unmount();

    const aboutRender = renderWithProviders(<AboutPage />);
    expect(screen.getByText(/Zero Account Requirement/i)).toBeInTheDocument();
    aboutRender.unmount();

    const discRender = renderWithProviders(<DisclaimerPage />);
    expect(screen.getByRole('heading', { name: /Disclaimer/i })).toBeInTheDocument();
    discRender.unmount();

    renderWithProviders(<NotFoundPage />);
    expect(screen.getByRole('heading', { name: /Page Not Found/i })).toBeInTheDocument();
  });
});
