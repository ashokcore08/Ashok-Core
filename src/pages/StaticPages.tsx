import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, Send, ShieldCheck } from 'lucide-react';
import { InstagramIcon } from '@/components/common/InstagramIcon';
import { SeoHead } from '@/components/common/SeoHead';
import { SITE_CONFIG, SITE_NAME } from '@/constants/categories';

function InfoShell({
  title,
  description,
  path,
  children,
}: {
  title: string;
  description: string;
  path: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <SeoHead title={title} description={description} canonicalPath={path} />
      <section className="relative overflow-hidden border-b border-slate-200 bg-travel-gradient py-10 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
          <p className="mt-2 text-sm text-slate-300">{description}</p>
        </div>
      </section>
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-card sm:p-8">
          {children}
        </div>
      </section>
    </>
  );
}

export function AboutPage() {
  return (
    <InfoShell
      title="About Us"
      description={`Learn about ${SITE_NAME}, an All-India career & recruitment notification platform.`}
      path="/about"
    >
      <p>
        <strong>{SITE_NAME}</strong> is an All-India career discovery and recruitment notification
        portal created to help students, freshers, graduates, and experienced professionals find
        verified job opportunities quickly—especially visitors coming from our Instagram community.
      </p>
      <p>
        We cover Central Government, State Government, PSU, Banking, Railway, Defence, Teaching,
        IT &amp; Software, Work From Home, Internships, Apprenticeships, Walk-in Interviews, Exam
        Notifications, and Results across all states and union territories of India.
      </p>
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
        <p className="flex items-center gap-2 font-bold">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          Zero Account Requirement
        </p>
        <p className="mt-1 text-xs">
          Public visitors never need to sign up, log in, or pay any fee to view notifications or
          access official application links.
        </p>
      </div>
    </InfoShell>
  );
}

export function ContactPage() {
  return (
    <InfoShell
      title="Contact Us"
      description={`Reach out to the ${SITE_NAME} team for corrections, feedback, or partnership inquiries.`}
      path="/contact"
    >
      <p>
        Have a question about a job notification, noticed a broken official link, or want to share
        an official recruitment drive? Reach us directly through any of our official channels:
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <a
          href={`mailto:${SITE_CONFIG.contactEmail}`}
          className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-surface-50 p-4 hover:border-royal-300"
        >
          <Mail className="h-5 w-5 text-royal-600" />
          <span className="font-bold text-navy-900">Email Support</span>
          <span className="text-xs text-slate-600 break-all">{SITE_CONFIG.contactEmail}</span>
        </a>
        <a
          href={SITE_CONFIG.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-surface-50 p-4 hover:border-pink-300"
        >
          <InstagramIcon className="h-5 w-5" />
          <span className="font-bold text-navy-900">Instagram</span>
          <span className="text-xs text-slate-600">{SITE_CONFIG.instagramHandle}</span>
        </a>
        <a
          href={SITE_CONFIG.telegramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-surface-50 p-4 hover:border-royal-300"
        >
          <Send className="h-5 w-5 text-royal-600" />
          <span className="font-bold text-navy-900">Telegram Channel</span>
          <span className="text-xs text-slate-600">Instant Job Alerts</span>
        </a>
      </div>
    </InfoShell>
  );
}

export function PrivacyPolicyPage() {
  return (
    <InfoShell
      title="Privacy Policy"
      description={`How ${SITE_NAME} handles anonymous analytics and protects visitor privacy.`}
      path="/privacy-policy"
    >
      <p>
        {SITE_NAME} respects your privacy. Public visitors can browse every job listing and click
        official application links without creating an account or submitting personal details.
      </p>
      <h2 className="text-base font-bold text-navy-900">Information We Collect</h2>
      <p>
        We record anonymous, non-personally identifiable page views and outbound button clicks
        (such as Apply Now or Share clicks) using a random browser session identifier so we can
        measure popular job categories and improve mobile performance.
      </p>
      <h2 className="text-base font-bold text-navy-900">External Links</h2>
      <p>
        Job notifications link directly to official government, PSU, or corporate recruitment
        portals. Once you leave our website, their respective privacy policies apply.
      </p>
    </InfoShell>
  );
}

export function DisclaimerPage() {
  return (
    <InfoShell
      title="Disclaimer"
      description="Important notice regarding recruitment notifications and official application portals."
      path="/disclaimer"
    >
      <p>
        {SITE_NAME} is an informational career-update portal. While we strive to publish accurate
        and timely recruitment information from official notifications and verified company portals,
        we are not affiliated with any government agency unless explicitly stated.
      </p>
      <p>
        Candidates are strongly advised to read the official recruitment notification PDF and verify
        dates, eligibility criteria, and fees on the official organization website before applying.
        {SITE_NAME} never requests money, OTPs, or bank details from job seekers.
      </p>
    </InfoShell>
  );
}

export function TermsPage() {
  return (
    <InfoShell
      title="Terms and Conditions"
      description={`Terms governing the use of ${SITE_NAME}.`}
      path="/terms"
    >
      <p>
        By accessing {SITE_NAME}, you agree to use this platform strictly for lawful career search
        and informational purposes. Automated scraping, spamming analytics endpoints, or attempting
        unauthorized access to administrative routes is prohibited.
      </p>
      <p>
        All trademarks, organization names, and official recruitment logos belong to their
        respective owners and are used solely for informational reference.
      </p>
    </InfoShell>
  );
}

export function NotFoundPage() {
  return (
    <>
      <SeoHead
        title="404 – Page Not Found"
        description="The page you requested could not be found."
        canonicalPath="/404"
        noIndex
      />
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="text-sm font-extrabold uppercase tracking-widest text-royal-600">404 Error</p>
        <h1 className="mt-2 text-3xl font-extrabold text-navy-900 sm:text-4xl">
          Page Not Found
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          The career page or notification you are looking for does not exist or may have moved.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-navy-900 px-5 text-sm font-bold text-white hover:bg-navy-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <Link
            to="/jobs"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-bold text-navy-900 hover:bg-slate-50"
          >
            Explore All Jobs
          </Link>
        </div>
      </div>
    </>
  );
}
