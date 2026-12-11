import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Briefcase,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  PlusCircle,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { SeoHead } from '@/components/common/SeoHead';
import { useAuth } from '@/contexts/AuthContext';

const ADMIN_NAV = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Manage Jobs', to: '/admin/jobs', icon: Briefcase },
  { label: 'Add New Job', to: '/admin/jobs/new', icon: PlusCircle },
  { label: 'Announcements', to: '/admin/announcements', icon: Megaphone },
  { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
];

export function AdminLayout() {
  const { adminProfile, signOutAdmin } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  async function handleLogout() {
    await signOutAdmin();
    navigate('/admin/login', { replace: true });
  }

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="px-4 py-5 border-b border-white/10">
          <BrandLogo dark to="/admin/dashboard" />
          <p className="mt-2.5 truncate text-xs text-slate-300">
            {adminProfile?.full_name || 'Administrator'} &bull; {adminProfile?.email}
          </p>
        </div>

        <nav className="space-y-1 p-3">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/admin/jobs'}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-royal-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-white/10 p-3">
        <Link
          to="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[42px] items-center justify-between rounded-xl bg-white/10 px-3.5 text-xs font-bold text-white transition hover:bg-white/20"
        >
          <span>View Public Site</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3.5 text-xs font-bold text-red-300 transition hover:bg-red-500/20 hover:text-red-200"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      <SeoHead
        title="Admin Portal"
        description="ASHOKCORE JOB UPDATES Administrator Portal"
        canonicalPath="/admin/dashboard"
        noIndex
      />
      <div className="flex min-h-screen bg-surface-50 text-navy-900 overflow-x-hidden">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 bg-travel-gradient text-white lg:block">
          <div className="sticky top-0 h-screen">{navContent}</div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile Top Header */}
          <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
            <BrandLogo to="/admin/dashboard" />
            <div className="flex items-center gap-2">
              <Link
                to="/admin/jobs/new"
                className="inline-flex h-9 items-center gap-1 rounded-xl bg-royal-600 px-3 text-xs font-bold text-white"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Add Job
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open admin menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-navy-900"
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 pb-20 sm:p-6 lg:p-8 lg:pb-8">
            <Outlet />
          </main>
        </div>

        {/* Mobile Slide-out Sidebar */}
        <AnimatePresence>
          {drawerOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex bg-navy-950/60 backdrop-blur-sm lg:hidden"
            >
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', damping: 28, stiffness: 280 }}
                className="relative h-full w-72 bg-navy-900 text-white shadow-2xl"
              >
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close admin menu"
                  className="absolute right-3 top-4 rounded-xl p-2 text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
                {navContent}
              </motion.aside>
              <div className="flex-1" onClick={() => setDrawerOpen(false)} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
