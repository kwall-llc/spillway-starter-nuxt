/**
 * Members (README.md, Members): sign-in through the Spillway site's OpenID Connect provider, with this front end registered
 * under Site settings → Accounts → Front ends. On while SPILLWAY_MEMBERS_CLIENT_ID and MEMBER_SESSION_SECRET are set.
 *
 * The session is one cookie, sealed with MEMBER_SESSION_SECRET and HttpOnly. server/middleware/members.ts reads it into
 * `event.context.member`, refreshing it when its access token is about to expire; `resolveView` then reads Spillway with
 * the member's own access token, never through the shared cache, so members-only pages render for them.
 */
import type { H3Event } from 'h3';
import { MEMBER_SESSION_MAX_AGE, createMemberAuth, memberCookieNames, memberCookieOptions, type MemberAuth, type MemberSession } from '@spillway-cms/client/members';

// Read here rather than from ./spillway, which imports this file.
const SPILLWAY_URL = (process.env.SPILLWAY_URL || 'http://localhost:3000').replace(/\/+$/, '');
const SITE_URL = (process.env.SITE_URL || 'http://localhost:3002').replace(/\/+$/, '');

// Static output signs no one in here: members sign in on the Spillway site (README.md, Static output).
export const members: MemberAuth | null =
  (process.env.SPILLWAY_OUTPUT ?? '').trim().toLowerCase() !== 'static' &&
  process.env.SPILLWAY_MEMBERS_CLIENT_ID && process.env.MEMBER_SESSION_SECRET
    ? createMemberAuth({
        issuer: SPILLWAY_URL,
        clientId: process.env.SPILLWAY_MEMBERS_CLIENT_ID,
        clientSecret: process.env.SPILLWAY_MEMBERS_CLIENT_SECRET || undefined,
        redirectUri: `${SITE_URL}/auth/callback`,
        postLogoutRedirectUri: `${SITE_URL}/`,
        secret: process.env.MEMBER_SESSION_SECRET,
      })
    : null;

export const secureCookies = SITE_URL.startsWith('https://');
/** The cookies' names: `__Host-` prefixed over https, so no other site, not even a sibling subdomain, can plant one. */
export const { session: SESSION_COOKIE, flow: FLOW_COOKIE } = memberCookieNames(secureCookies);
export const cookieOptions = (maxAge: number) => memberCookieOptions(maxAge, secureCookies);

/**
 * The member signed in on this request, or null. A refreshed session goes to the browser and into this request's own
 * cookie header, so the page's call to /api/_spillway/view (which forwards it) sees the new one and does not refresh again.
 */
export async function readMember(event: H3Event): Promise<MemberSession | null> {
  const raw = getCookie(event, SESSION_COOKIE);
  if (!members || !raw) return null;
  const current = await members.session(raw).catch(() => undefined);
  if (current === undefined) return null; // Spillway did not answer: a visitor for now, the cookie stays
  if (!current) {
    deleteCookie(event, SESSION_COOKIE, { path: '/', secure: secureCookies });
    return null;
  }
  if (current.refreshed) {
    setCookie(event, SESSION_COOKIE, current.sessionCookie, cookieOptions(MEMBER_SESSION_MAX_AGE));
    const header = event.node.req.headers.cookie ?? '';
    event.node.req.headers.cookie = header.split(/;\s*/).map((c) => (c.startsWith(`${SESSION_COOKIE}=`) ? `${SESSION_COOKIE}=${current.sessionCookie}` : c)).join('; ');
  }
  return current.session;
}
