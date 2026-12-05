import type { APIRoute } from 'astro';
import { supabase } from '../lib/supabase';
import { site } from '../lib/site.js';

export const GET: APIRoute = async () => {
  const { data: posts } = await supabase
    .from('posts')
    .select('slug, published_at')
    .eq('published', true)
    .order('published_at', { ascending: false });

  const pages = ['/', '/books', '/blog', '/about', '/contact'];
  const urls = [
    ...pages.map((p) => `<url><loc>${new URL(p, site.url).href}</loc></url>`),
    ...(posts ?? []).map(
      (p) =>
        `<url><loc>${new URL(`/blog/${p.slug}`, site.url).href}</loc><lastmod>${new Date(p.published_at).toISOString()}</lastmod></url>`
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=3600' },
  });
};