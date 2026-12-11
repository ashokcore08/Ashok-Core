import { Link } from 'react-router-dom';
import { Lock, Mail, Send, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { InstagramIcon } from '@/components/common/InstagramIcon';
import { SITE_CONFIG, SITE_NAME, SITE_TAGLINE } from '@/constants/categories';

export function Footer() {
  return (
    <footer className="relative bg-travel-gradient text-slate-300">
      <div className="h-[3px] w-full bg-travel-accent" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo dark />
            <p className="text-sm leading-relaxed text-slate-300">
              {SITE_TAGLINE} Verified All-India Government, Private, IT &amp; Internship alerts
              with direct official application links.
            </p>
            <div className="flex items-center gap-3">
              <a
                href={SITE_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105"
              >
                <InstagramIcon variant="mono" className="h-4 w-4 text-white" />
                Instagram Profile
              </a>
              <a
                href={SITE_CONFIG.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-royal-600"
              >
                <Send className="h-4 w-4 text-royal-300" />
                Telegram
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Explore Jobs</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/jobs" className="hover:text-white transition">
                  All Latest Jobs
                </Link>
              </li>
              <li>
                <Link to="/category/central-government-jobs" className="hover:text-white transition">
                  Central Government Jobs
                </Link>
              </li>
              <li>
                <Link to="/category/state-government-jobs" className="hover:text-white transition">
                  State Government Jobs
                </Link>
              </li>
              <li>
                <Link to="/category/it-software-jobs" className="hover:text-white transition">
                  IT &amp; Software Jobs
                </Link>
              </li>
              <li>
                <Link to="/category/internships" className="hover:text-white transition">
                  Internships &amp; Freshers
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">Information</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/about" className="hover:text-white transition">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-white transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/disclaimer" className="hover:text-white transition">
                  Disclaimer
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white transition">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Direct Support
            </h3>
            <div className="mt-4 space-y-3 text-sm">
              <p className="flex items-center gap-2 text-slate-300">
                <Mail className="h-4 w-4 text-emerald-400 shrink-0" />
                <a href={`mailto:${SITE_CONFIG.contactEmail}`} className="hover:text-white truncate">
                  {SITE_CONFIG.contactEmail}
                </a>
              </p>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 text-xs leading-relaxed text-slate-300">
                <p className="flex items-center gap-1.5 font-bold text-emerald-400">
                  <ShieldCheck className="h-4 w-4" />
                  100% Free Public Access
                </p>
                <p className="mt-1">
                  No registration or login required for job seekers. Always apply directly through
                  official recruitment portals.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} {SITE_NAME}. All rights reserved across India.</p>
          <div className="flex flex-wrap items-center gap-4">
            <span>Official career notifications &amp; verified recruitment links.</span>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-royal-400 hover:bg-white/10 hover:text-white"
            >
              <Lock className="h-3 w-3 text-emerald-400" />
              Admin Login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
