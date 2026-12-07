/** Members (README.md, Members): the signed-in member of this request into `event.context.member` (server/utils/members.ts). */
import { readMember } from '../utils/members';

const SKIP = ['/_nuxt/', '/__nuxt', '/_ipx/'];

export default defineEventHandler(async (event) => {
  const { pathname } = getRequestURL(event);
  event.context.member = SKIP.some((p) => pathname.startsWith(p)) ? null : await readMember(event);
});
