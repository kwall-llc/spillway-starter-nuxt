/**
 * Runs after members.ts (middleware runs in the order of the file names), which says who is signed in.
 * Spillway's redirects (Marketing → Redirects) answered before any page, as on a Spillway-rendered site: 301 or 302 to
 * the target, with the query string kept. The list is cached and purged by the redirects.updated webhook. A signed-in member's
 * own redirects are looked up once there is no page (server/utils/spillway.ts, resolveView).
 */
import { redirectFor } from '../utils/spillway';
import { STATIC } from '../../shared/output';

const SKIP = ['/api/', '/_nuxt/', '/__nuxt', '/_ipx/'];

export default defineEventHandler(async (event) => {
  // Static output writes each redirect as a page that sends the browser on (server/utils/spillway.ts, resolveView).
  if (STATIC || (event.method !== 'GET' && event.method !== 'HEAD')) return;
  const { pathname, search } = getRequestURL(event);
  if (SKIP.some((p) => pathname.startsWith(p))) return;
  const hit = await redirectFor(pathname);
  if (!hit) return;
  setResponseHeader(event, 'cache-control', 'no-store');
  return sendRedirect(event, search && !hit.to.includes('?') ? `${hit.to}${search}` : hit.to, hit.status);
});
