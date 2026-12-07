import { safeRedirectUrl } from '@spillway-cms/client';
import { previewCookie } from '../../utils/preview';

/**
 * /api/preview/exit: ends the preview and goes back to the live home page. The preview bar posts to it: Nuxt lets
 * browsers prerender links on hover (speculation rules), and a link here would end the preview before anyone clicked.
 */
export default defineEventHandler((event) => {
  const url = getRequestURL(event);
  const headers = new Headers({ location: safeRedirectUrl('/', url.origin).href, 'cache-control': 'no-store' });
  headers.append('set-cookie', previewCookie('', url.protocol === 'https:', 0));
  return new Response(null, { status: 303, headers });
});
