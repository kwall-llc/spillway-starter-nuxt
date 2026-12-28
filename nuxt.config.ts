// https://nuxt.com/docs/api/configuration/nuxt-config
//
// .env holds SPILLWAY_URL, SPILLWAY_TOKEN and the secrets (create-spillway wrote it; .env.example explains each). The
// server code reads them from process.env when it runs, so they are never written into the build: `nuxt dev` loads .env,
// `npm start` does too, and a host sets them itself.
//
// Server output (the default) is a Nuxt server. Static output (SPILLWAY_OUTPUT=static, README.md, Static output): `npm run
// build` prerenders every published path, every redirect (a page that sends the browser on), each language's search page,
// the sitemap, robots.txt and a 404 page into .output/public, under SPILLWAY_BASE_PATH, then copies the media the pages use
// into it. No server runs afterwards, so the server routes (the webhook, previews, suggestions, sign-in) are not part of it.
import type { Nitro } from 'nitropack';
import { createClient, isStaticRoute, localizedPath, siteLocales } from '@spillway-cms/client';
import { localizeStaticMedia, staticMediaOptionsFromEnv } from '@spillway-cms/client/static-media';
import { BASE_PATH, LOCK_HEADERS, SPILLWAY_URL, STATIC } from './shared/output';

try {
  process.loadEnvFile('.env');
} catch {
  // no .env: the environment provides the values
}

/** The route the not-found page is prerendered at, written as 404.html. */
const NOT_FOUND_ROUTE = '/__spillway-not-found';

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  devServer: { port: 3002 },
  // The shell around Spillway's blocks. The brand goes inline in every page, ahead of Spillway's CSS (app/pages/[...slug].vue).
  css: ['~/assets/site.css'],
  routeRules: {
    // Pages are rendered on the server without Nuxt's client scripts: Spillway's HTML brings the few scripts its blocks
    // need, links load the next page as a whole, and a page carries no second copy of itself as a payload. Remove this
    // rule when you add Vue components that need to run in the browser; see README.md.
    '/**': { noScripts: true },
  },
  ...(STATIC
    ? {
        app: { baseURL: BASE_PATH ? `${BASE_PATH}/` : '/' },
        experimental: { payloadExtraction: false },
        nitro: { preset: 'static', static: true, prerender: { crawlLinks: false, failOnError: true, autoSubfolderIndex: false, routes: [] } },
        hooks: { 'nitro:init': staticHooks },
      }
    : {}),
});

/** Static output: the routes to write, the 404 page, and the media copied in once everything is written. */
function staticHooks(nitro: Nitro): void {
  nitro.hooks.hook('prerender:routes', async (routes) => {
    for (const route of await staticRoutes()) routes.add(route);
  });
  nitro.hooks.hook('prerender:generate', (route) => {
    // Nuxt's own app shells (an empty page without its client scripts): the not-found page is written from Spillway instead.
    if (route.route === '/200.html' || route.route === '/404.html') route.skip = true;
    if (route.route === NOT_FOUND_ROUTE) route.fileName = '404.html';
  });
  nitro.hooks.hook('prerender:done', async ({ failedRoutes }) => {
    if (failedRoutes.length) return; // the build fails (failOnError); nothing to copy into
    const options = staticMediaOptionsFromEnv(nitro.options.output.publicDir);
    if (options) await localizeStaticMedia(options);
    else console.log('[spillway] static media: SPILLWAY_STATIC_MEDIA=remote, so the pages load media from Spillway');
  });
}

/**
 * Every path a static build writes, read from Spillway: the published paths, the redirects, each language's search page, the
 * sitemap, robots.txt and the 404 page. A build that cannot read them stops with the reason, rather than writing a site
 * without pages; it names the settings only a server uses.
 */
async function staticRoutes(): Promise<string[]> {
  if (process.env.SPILLWAY_SITE) {
    throw new Error("Static output: SPILLWAY_SITE needs SPILLWAY_TOKEN, which a static build does not use. Set SPILLWAY_URL to the site's own address instead.");
  }
  if (process.env.SPILLWAY_TOKEN) console.warn('[spillway] static output: SPILLWAY_TOKEN is not used. The build reads what Spillway shows a visitor; previews need server output.');
  if (process.env.SPILLWAY_MEMBERS_CLIENT_ID) console.warn('[spillway] static output: SPILLWAY_MEMBERS_CLIENT_ID is not used. Members sign in on the Spillway site; signing in here needs server output.');
  // A locked site's host gives the build a short-lived lock pass in SPILLWAY_LOCK_PASS; every read sends it.
  const client = createClient({ baseUrl: SPILLWAY_URL, headers: LOCK_HEADERS, requestInit: { signal: AbortSignal.timeout(15_000) } });
  let paths: string[];
  let searches: string[];
  try {
    const res = await fetch(`${SPILLWAY_URL}/api/public/site`, { headers: { accept: 'application/json', ...LOCK_HEADERS }, signal: AbortSignal.timeout(15_000) });
    if (res.status === 401) throw new Error(`it answered 401: the site is locked (Site settings → Site lock)${LOCK_HEADERS ? ' and the lock pass was refused' : '; a static build of a locked site needs a lock pass in SPILLWAY_LOCK_PASS'}`);
    if (!res.ok) throw new Error(`it answered ${res.status}`);
    const site = await client.site();
    paths = (await client.paths({ hidden: true })).map((p) => p.path);
    searches = siteLocales(site).map((locale) => localizedPath(site, locale, '/search'));
  } catch (err) {
    throw new Error(`Static output: the build reads every page from Spillway, and ${SPILLWAY_URL} could not be read (${err instanceof Error ? err.message : String(err)}). Check SPILLWAY_URL.`);
  }
  const redirects = await client.redirects().catch(() => []);
  const all = new Set([...paths, ...redirects.map((r) => r.from), ...searches]);
  // Only plain page paths: never `..`, a backslash or a control character, nor the framework's or Spillway's own folders.
  return [...[...all].filter((p) => isStaticRoute(p)), '/sitemap.xml', '/robots.txt', NOT_FOUND_ROUTE];
}
