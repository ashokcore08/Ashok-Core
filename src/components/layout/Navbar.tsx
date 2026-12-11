import React, { useId, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, Menu, Search, X } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { InstagramIcon } from '@/components/common/InstagramIcon';
import { SITE_CONFIG } from '@/constants/categories';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Latest Jobs', to: '/jobs' },
  { label: 'Government Jobs', to: '/category/central-government-jobs' },
  { label: 'Private Jobs', to: '/category/private-jobs' },
  { label: 'IT Jobs', to: '/category/it-software-jobs' },
  { label: 'Internships', to: '/category/internships' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const navId = useId();

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(q ? `/jobs?search=${encodeURIComponent(q)}` : '/jobs');
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/85 shadow-nav backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <BrandLogo />

        {/* Desktop navigation with smooth Framer Motion sliding active pill */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((item) => {
            const isActive =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={`relative rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                  isActive ? 'text-royal-700' : 'text-slate-700 hover:text-navy-900'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId={`nav-pill-${navId}`}
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-r from-royal-50 via-sky-50 to-emerald-50 ring-1 ring-royal-200/70"
                  />
                )}
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Toggle Search"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/90 bg-surface-50 text-navy-900 transition hover:border-royal-300 hover:bg-royal-50 hover:text-royal-700"
          >
            {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </motion.button>

          <motion.a
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            href={SITE_CONFIG.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105 sm:inline-flex"
          >
            <InstagramIcon variant="mono" className="h-3.5 w-3.5 text-white" />
            Follow
          </motion.a>

          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }}>
            <Link
              to="/admin/login"
              title="Authorized Administrator Login"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-bold text-navy-900 shadow-sm transition hover:border-royal-300 hover:bg-royal-50 hover:text-royal-700"
            >
              <Lock className="h-3.5 w-3.5 text-royal-600" />
              <span>Admin</span>
            </Link>
          </motion.div>

          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-navy-900 transition hover:bg-slate-100 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </motion.button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="overflow-hidden border-t border-slate-100 bg-surface-50/95 backdrop-blur-md"
          >
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3 sm:px-6"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by job title, organization, qualification, location..."
                  autoFocus
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-navy-900 placeholder:text-slate-400 focus:border-royal-500 focus:outline-none focus:ring-2 focus:ring-royal-500/20"
                />
              </div>
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="submit"
                className="inline-flex h-11 items-center justify-center rounded-xl bg-royal-600 px-5 text-sm font-bold text-white transition hover:bg-royal-700"
              >
                Search
              </motion.button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-slate-100 bg-white/95 backdrop-blur-xl lg:hidden"
          >
            <nav aria-label="Mobile Navigation" className="space-y-1 px-4 py-4">
              {NAV_LINKS.map((item, idx) => (
                <motion.div
                  key={item.to}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03 }}
                >
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center rounded-xl px-4 text-sm font-semibold transition ${
                        isActive
                          ? 'bg-gradient-to-r from-royal-50 to-emerald-50 text-royal-700'
                          : 'text-navy-900 hover:bg-slate-50'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </motion.div>
              ))}

              <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
                <Link
                  to="/jobs"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center justify-center rounded-xl bg-royal-600 px-4 text-sm font-bold text-white"
                >
                  Browse All Categories
                </Link>
                <a
                  href={SITE_CONFIG.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF] px-4 text-sm font-bold text-white shadow-sm"
                >
                  <InstagramIcon variant="mono" className="h-4 w-4 text-white" />
                  Follow {SITE_CONFIG.instagramHandle}
                </a>
                <Link
                  to="/admin/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-surface-50 px-4 text-sm font-bold text-navy-900"
                >
                  <Lock className="h-4 w-4 text-royal-600" />
                  Admin Login
                </Link>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
