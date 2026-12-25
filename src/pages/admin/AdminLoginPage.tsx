import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { SeoHead } from '@/components/common/SeoHead';
import { useAuth } from '@/contexts/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';

export function AdminLoginPage() {
  const { isAdmin, loading, signInAdmin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!loading && isAdmin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Please enter your administrator email and password.');
      return;
    }

    setSubmitting(true);
    const { error } = await signInAdmin(email, password);
    setSubmitting(false);

    if (error) {
      setErrorMsg(error);
      return;
    }

    navigate('/admin/dashboard', { replace: true });
  }

  return (
    <>
      <SeoHead
        title="Admin Login"
        description="Authorized Administrator Sign In for ASHOKCORE JOB UPDATES"
        canonicalPath="/admin/login"
        noIndex
      />
      <div className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-travel-gradient px-4 py-12 sm:px-6">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-royal-500/25 blur-3xl animate-subtle-float" />
          <div className="absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl animate-subtle-float-reverse" />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mx-auto w-full max-w-md"
        >
          <div className="mb-6 flex justify-center">
            <BrandLogo dark />
          </div>

          <div className="rounded-3xl border border-white/10 bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center gap-2.5 rounded-2xl bg-royal-50 px-3.5 py-2.5 text-xs font-bold text-royal-800">
              <ShieldCheck className="h-4 w-4 shrink-0 text-royal-600" />
              <span>Single Authorized Administrator Access Only</span>
            </div>

            <h1 className="mt-5 text-2xl font-extrabold text-navy-900">Admin Sign In</h1>
            <p className="mt-1 text-xs text-slate-500">
              Manage daily job notifications, application links, and announcements. Public
              registration is disabled.
            </p>

            {!isSupabaseConfigured && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                Supabase is not configured yet. Add <code className="font-mono">VITE_SUPABASE_URL</code>{' '}
                and <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to <code className="font-mono">.env</code>.
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} autoComplete="off" className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  Administrator Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-email"
                    name="admin_email_input"
                    type="email"
                    autoComplete="off"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter administrator email"
                    className="h-12 w-full rounded-xl border border-slate-200 bg-surface-50 pl-10 pr-4 text-sm text-navy-900 focus:border-royal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-royal-500/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="admin-password"
                    name="admin_password_input"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter administrator password"
                    className="h-12 w-full rounded-xl border border-slate-200 bg-surface-50 pl-10 pr-11 text-sm text-navy-900 focus:border-royal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-royal-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-navy-900"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-royal-600 text-sm font-extrabold text-white shadow-sm transition hover:bg-royal-700 disabled:opacity-60"
              >
                {submitting ? 'Signing In...' : 'Sign In to Admin Dashboard'}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-4 text-center">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-navy-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Public Job Portal
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </>
  );
}
