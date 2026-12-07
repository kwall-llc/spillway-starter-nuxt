/** GET /auth/login?returnTo=/path: off to the Spillway site's sign-in, coming back to /auth/callback (README.md, Members). */
import { MEMBER_FLOW_MAX_AGE } from '@spillway-cms/client/members';
import { cookieOptions, members, FLOW_COOKIE } from '../../utils/members';

export default defineEventHandler(async (event) => {
  if (!members) throw createError({ statusCode: 404, statusMessage: 'Members are not set up on this site' });
  const returnTo = getQuery(event).returnTo;
  const { url, flowCookie } = await members.signIn({ returnTo: typeof returnTo === 'string' ? returnTo : '/' });
  setCookie(event, FLOW_COOKIE, flowCookie, cookieOptions(MEMBER_FLOW_MAX_AGE));
  setResponseHeader(event, 'cache-control', 'no-store');
  return sendRedirect(event, url, 302);
});
