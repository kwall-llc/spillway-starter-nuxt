/** GET /auth/callback: the code from the Spillway site becomes the member's session cookie (README.md, Members). */
import { MEMBER_SESSION_MAX_AGE, MemberAuthError } from '@spillway-cms/client/members';
import { cookieOptions, members, SESSION_COOKIE, FLOW_COOKIE, secureCookies } from '../../utils/members';
import { SITE_URL } from '../../utils/spillway';

export default defineEventHandler(async (event) => {
  if (!members) throw createError({ statusCode: 404, statusMessage: 'Members are not set up on this site' });
  setResponseHeader(event, 'cache-control', 'no-store');
  try {
    const { sessionCookie, returnTo } = await members.callback(new URL(event.path, SITE_URL), getCookie(event, FLOW_COOKIE));
    setCookie(event, SESSION_COOKIE, sessionCookie, cookieOptions(MEMBER_SESSION_MAX_AGE));
    deleteCookie(event, FLOW_COOKIE, { path: '/', secure: secureCookies });
    return sendRedirect(event, returnTo, 303);
  } catch (err) {
    const message = err instanceof MemberAuthError ? err.message : 'Signing in did not work. Try again.';
    setResponseStatus(event, 400);
    setResponseHeader(event, 'content-type', 'text/html; charset=utf-8');
    return `<!doctype html><title>Sign in</title><p>${message.replace(/[<&]/g, '')}</p><p><a href="/auth/login">Sign in again</a></p>`;
  }
});
