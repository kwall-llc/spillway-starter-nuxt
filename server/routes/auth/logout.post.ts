/** POST /auth/logout (a form on this site): the sign-in ends at Spillway too, which sends the browser back here. */

import { members, SESSION_COOKIE, secureCookies } from '../../utils/members';
import { SITE_URL } from '../../utils/spillway';

export default defineEventHandler(async (event) => {
  const origin = getRequestHeader(event, 'origin');
  if (origin && origin !== new URL(SITE_URL).origin && origin !== getRequestURL(event).origin) throw createError({ statusCode: 403, statusMessage: 'Not allowed' });
  const to = members ? await members.signOut(event.context.member ?? null) : '/';
  deleteCookie(event, SESSION_COOKIE, { path: '/', secure: secureCookies });
  setResponseHeader(event, 'cache-control', 'no-store');
  return sendRedirect(event, to, 303);
});
