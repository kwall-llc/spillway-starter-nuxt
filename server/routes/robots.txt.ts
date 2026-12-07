import { SITE_URL } from '../utils/spillway';

/** /robots.txt: everything may be crawled except the API routes; the sitemap is on this front end's address. */
export default defineEventHandler((event) => {
  setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8');
  return `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE_URL}/sitemap.xml\n`;
});
