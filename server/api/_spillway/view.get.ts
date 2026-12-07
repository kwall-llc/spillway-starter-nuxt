/**
 * GET /api/_spillway/view?_path=/about&...: what the page at `_path` shows (server/utils/spillway.ts, `resolveView`).
 * app/pages/[...slug].vue reads it while it renders on the server; the preview cookie comes along with the request.
 */
import { resolveView } from '../../utils/spillway';

export default defineEventHandler(async (event) => {
  const { _path, ...rest } = getQuery(event);
  const query: Record<string, string> = {};
  for (const [key, value] of Object.entries(rest)) if (typeof value === 'string') query[key] = value;
  const path = typeof _path === 'string' && _path.startsWith('/') ? _path : '/';
  setResponseHeader(event, 'cache-control', 'private, no-store');
  // event.context.member: the signed-in member (server/middleware/members.ts), whose pages are read with their own token.
  return resolveView(path, query, toWebRequest(event), event.context.member ?? null);
});
