import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ScrollProgressBar } from '@/components/common/ScrollProgressBar';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { trackPageView } from '@/services/analyticsService';

export function PublicLayout() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (!location.pathname.startsWith('/jobs/')) {
      const categoryMatch = location.pathname.match(/^\/category\/([^/]+)/);
      trackPageView({
        path: location.pathname,
        categorySlug: categoryMatch ? categoryMatch[1] : null,
      });
    }
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-travel-page text-navy-900 overflow-x-hidden">
      <ScrollProgressBar />
      <Navbar />
      <motion.main
        key={location.pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="flex-1"
      >
        <Outlet />
      </motion.main>
      <Footer />
    </div>
  );
}
