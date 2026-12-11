import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { HomePage } from '@/pages/HomePage';
import { JobDetailsPage } from '@/pages/JobDetailsPage';
import { JobsListingPage } from '@/pages/JobsListingPage';
import {
  AboutPage,
  ContactPage,
  DisclaimerPage,
  NotFoundPage,
  PrivacyPolicyPage,
  TermsPage,
} from '@/pages/StaticPages';

// Lazy-load admin portal chunks so public Instagram mobile visitors have minimal bundle size
const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminJobsListPage = lazy(() =>
  import('@/pages/admin/AdminJobsListPage').then((m) => ({ default: m.AdminJobsListPage }))
);
const AdminJobFormPage = lazy(() =>
  import('@/pages/admin/AdminJobFormPage').then((m) => ({ default: m.AdminJobFormPage }))
);
const AdminAnnouncementsPage = lazy(() =>
  import('@/pages/admin/AdminAnnouncementsPage').then((m) => ({
    default: m.AdminAnnouncementsPage,
  }))
);
const AdminAnalyticsPage = lazy(() =>
  import('@/pages/admin/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage }))
);

function RouteLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center p-6">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-royal-600 border-t-transparent" />
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <Suspense fallback={<RouteLoader />}>
                <Routes>
                  {/* Public Routes (100% Open Access - No Public Login/Signup) */}
                  <Route element={<PublicLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/jobs" element={<JobsListingPage />} />
                    <Route path="/category/:slug" element={<JobsListingPage />} />
                    <Route path="/jobs/:slug" element={<JobDetailsPage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                    <Route path="/disclaimer" element={<DisclaimerPage />} />
                    <Route path="/terms" element={<TermsPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>

                  {/* Single Authorized Admin Authentication */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

                  {/* Protected Admin Routes */}
                  <Route element={<AdminGuard />}>
                    <Route element={<AdminLayout />}>
                      <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                      <Route path="/admin/jobs" element={<AdminJobsListPage />} />
                      <Route path="/admin/jobs/new" element={<AdminJobFormPage />} />
                      <Route path="/admin/jobs/:id/edit" element={<AdminJobFormPage />} />
                      <Route path="/admin/announcements" element={<AdminAnnouncementsPage />} />
                      <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
                    </Route>
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default App;
