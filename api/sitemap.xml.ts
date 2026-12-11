import { createClient } from '@supabase/supabase-js';

export const config = {
  runtime: 'edge',
};

const STATIC_PATHS = [
  '/',
  '/jobs',
  '/category/central-government-jobs',
  '/category/state-government-jobs',
  '/category/private-jobs',
  '/category/it-software-jobs',
  '/category/work-from-home',
  '/category/internships',
  '/category/apprenticeships',
  '/category/walk-in-interviews',
  '/category/banking-jobs',
  '/category/railway-jobs',
  '/category/defence-jobs',
  '/category/teaching-jobs',
  '/category/freshers-jobs',
  '/category/experienced-jobs',
  '/category/results-admit-cards',
  '/category/exam-notifications',
  '/about',
  '/contact',
  '/privacy-policy',
  '/disclaimer',
  '/terms',
];

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const siteUrl = process.env.VITE_SITE_URL || `${url.protocol}//${url.host}`;
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

  let jobUrls: Array<{ slug: string; updated_at: string }> = [];

  if (supabaseUrl && supabaseAnonKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseAnonKey);
      const { data } = await supabase
        .from('jobs')
        .select('slug, updated_at')
        .eq('status', 'published')
        .order('updated_at', { ascending: false })
        .limit(500);
      if (data) {
        jobUrls = data as Array<{ slug: string; updated_at: string }>;
      }
    } catch {
      // Fallback to static routes
    }
  }

  const urlsXml = [
    ...STATIC_PATHS.map(
      (p) => `  <url>
    <loc>${siteUrl}${p}</loc>
    <changefreq>daily</changefreq>
    <priority>${p === '/' ? '1.0' : '0.8'}</priority>
  </url>`
    ),
    ...jobUrls.map(
      (j) => `  <url>
    <loc>${siteUrl}/jobs/${j.slug}</loc>
    <lastmod>${j.updated_at.slice(0, 10)}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>`
    ),
  ].join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
