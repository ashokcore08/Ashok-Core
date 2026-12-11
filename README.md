# ASHOKCORE JOB UPDATES

**All-India Mobile-First Career & Job Notification Portal** built with React, Vite, TypeScript, Tailwind CSS, Framer Motion, and Supabase (PostgreSQL, Auth, Storage, RLS).

- **100% Open Public Access**: Visitors from Instagram can browse all 16 All-India categories, search, filter, and apply via official links without registration or login.
- **Single Authorized Admin Login**: Protected `/admin/login` enforced by Supabase Auth + `public.admin_users` singleton database constraint + strict Row Level Security.

---

## 1. Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

### Frontend Variables (Safe for browser bundle)
- `VITE_SUPABASE_URL` — Your Supabase Project URL
- `VITE_SUPABASE_ANON_KEY` — Your Supabase Project Anon Key
- `VITE_SITE_URL` — Production website URL (e.g. `https://ashokcorejobupdates.com`)
- `VITE_INSTAGRAM_URL` — Influencer Instagram profile URL
- `VITE_INSTAGRAM_HANDLE` — Display handle (e.g. `@ashokcorejobupdates`)
- `VITE_TELEGRAM_URL` — Telegram channel URL
- `VITE_CONTACT_EMAIL` — Official support email

### Server-Only Variables (NEVER prefix with `VITE_`)
- `SUPABASE_SERVICE_ROLE_KEY` — Used **only** locally by `npm run setup:admin`
- `ADMIN_EMAIL` — Single administrator login email
- `ADMIN_PASSWORD` — Strong password (minimum 10 characters)
- `ADMIN_NAME` — Administrator display name

---

## 2. Supabase SQL Migrations & RLS Setup

Run the three SQL migration files in order in your **Supabase Dashboard -> SQL Editor**:

1. `supabase/migrations/001_initial_schema.sql` — Tables (`admin_users`, `job_categories`, `jobs`, `announcements`, `job_clicks`, `page_views`), triggers, automatic IST expiry helper, and `get_public_stats()` RPC.
2. `supabase/migrations/002_rls_policies.sql` — Row Level Security policies and Storage buckets (`job-notifications` for PDFs, `job-thumbnails` for images).
3. `supabase/migrations/003_seed_categories.sql` — Seeds all 16 All-India job categories.

---

## 3. Create the Single Authorized Admin Account

In Supabase Authentication settings, **disable public signups** (Authentication -> Providers -> Email -> Turn OFF "Allow new users to sign up", or keep invites disabled).

Then run the setup script once from your terminal:

```bash
npm run setup:admin
```

This creates the single Supabase Auth user and inserts the single locked row into `public.admin_users` (protected by `singleton_guard`).

---

## 4. Local Development & Testing

```bash
npm install
npm run dev
npm test
npm run build
```

---

## 5. Deployment Instructions

### Option A: Firebase Hosting (Recommended)
1. Ensure `.env` exists locally with your production `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_*` variables (Vite embeds `VITE_*` values during `npm run build`).
2. Install Firebase CLI (if not already installed):
   ```bash
   npm install -g firebase-tools
   ```
3. Sign in and link your Firebase project (select **Use an existing project** or create one; `firebase.json` is already configured):
   ```bash
   firebase login
   firebase use --add
   ```
4. Build and deploy:
   ```bash
   npm run build
   firebase deploy --only hosting
   ```

### Option B: Vercel / Netlify / Cloudflare Pages
1. Push the repository to GitHub.
2. Import the project in **Vercel** (includes dynamic `/sitemap.xml` via `api/sitemap.xml.ts` and `vercel.json` SPA rewrites).
3. Add only the `VITE_*` environment variables in Vercel Project Settings (do **not** add `SUPABASE_SERVICE_ROLE_KEY` to frontend hosting unless needed by a server script).
4. Build Command: `npm run build` | Output Directory: `dist`.
5. Configure your custom domain and update `VITE_SITE_URL` and `public/robots.txt`.
