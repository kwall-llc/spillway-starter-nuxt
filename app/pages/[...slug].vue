<script setup lang="ts">
/**
 * Every path: a Spillway page with its block area as Spillway renders it, the search page (/search, /es/search), or a
 * 404. server/utils/spillway.ts works out which and reads everything from Spillway; this page sets the head and lays it out.
 */
import type { View } from '#shared/spillway';
// The brand as the last build wrote it (scripts/brand.mjs, before every build): the --sw-* variables and fonts.
import builtBrandCss from '~/assets/spillway-brand.css?raw';

const route = useRoute();
const { data, error } = await useFetch<View>('/api/_spillway/view', { query: { ...route.query, _path: route.path } });
if (!data.value) throw createError({ statusCode: 502, statusMessage: `Spillway did not answer: ${error.value?.message ?? 'no response'}`, fatal: true });
const view = data.value;

if (view.kind === 'redirect' && view.status) await navigateTo(view.to, { redirectCode: view.status, external: true });

const event = useRequestEvent();
// Static output writes the not-found page as 404.html (nuxt.config.ts), which the static host answers with its 404 itself.
if (event && view.kind === 'not-found' && !view.shell.static) setResponseStatus(event, 404, 'Page not found');
if (event && view.kind === 'members-only') setResponseStatus(event, view.forbidden ? 403 : 401, view.forbidden ? 'Not available' : 'Members only');
// A preview, and anything rendered for a signed-in member, is private.
if (view.shell.preview || view.shell.member) useResponseHeader('cache-control').value = 'private, no-store';

const { head, shell } = view;
useHead({
  htmlAttrs: { lang: shell.lang, ...(head.motion ? { 'data-sw-motion': head.motion } : {}) },
  title: head.title,
  meta: [
    ...(head.description ? [{ name: 'description', content: head.description }, { property: 'og:description', content: head.description }] : []),
    { property: 'og:title', content: head.title },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: shell.siteName },
    ...(head.canonical ? [{ property: 'og:url', content: head.canonical }] : []),
    ...(head.ogImage ? [{ property: 'og:image', content: head.ogImage }] : []),
    ...(head.noindex ? [{ name: 'robots', content: 'noindex, nofollow' }] : []),
    // Static output: a redirect in Spillway is a page that sends the browser on.
    ...(view.kind === 'redirect' ? [{ 'http-equiv': 'refresh' as const, content: `0; url=${view.to}` }] : []),
  ],
  link: [...(view.kind === 'redirect' ? [{ rel: 'canonical' as const, href: view.to }] : []), ...(head.canonical ? [{ rel: 'canonical' as const, href: head.canonical }] : []), ...head.alternates.map((a) => ({ rel: 'alternate' as const, hreflang: a.hreflang, href: a.href }))],
  // The brand (one published since the last build arrives with the brand.published webhook and wins until the next
  // build writes it), then Spillway's CSS for the page.
  style: [shell.brandCss ?? builtBrandCss, ...head.css].filter(Boolean).map((innerHTML) => ({ innerHTML })),
  script: [
    ...head.jsonLd.map((innerHTML) => ({ type: 'application/ld+json' as const, innerHTML })),
    // The main menu's sub-menus close on Escape and a click outside, one open at a time (public/spillway-menus.js).
    { src: `${shell.static?.basePath ?? ''}/spillway-menus.js`, defer: true },
    // Search suggestions; with static output they are read in the browser from Spillway's public suggest endpoint.
    ...(shell.suggestions ? [shell.static ? { src: `${shell.static.basePath}/spillway-suggest.js`, defer: true, 'data-sw-endpoint': `${shell.static.spillwayUrl}/api/search/suggest`, 'data-sw-base': shell.static.basePath } : { src: '/spillway-suggest.js', defer: true }] : []),
    // The scripts the page's blocks need (the motion and media players), after the body.
    ...(view.kind === 'page' ? view.scripts.map((innerHTML) => ({ innerHTML, tagPosition: 'bodyClose' as const })) : []),
  ],
});
</script>

<template>
  <SiteShell :shell="shell">
    <div v-if="view.kind === 'page'" class="spillway-page" v-html="view.body" />
    <SearchPage v-else-if="view.kind === 'search'" :search="view.search" :shell="shell" />
    <p v-else-if="view.kind === 'redirect'" class="redirect">This page has moved to <a :href="view.to">{{ view.to }}</a>.</p>
    <section v-else-if="view.kind === 'members-only'" class="members-only">
      <h1>{{ view.forbidden ? 'Not available' : 'Members only' }}</h1>
      <p v-if="view.forbidden">This page is for other members of the site.</p>
      <p v-else-if="shell.members">This page is for members of the site. <a :href="`/auth/login?returnTo=${encodeURIComponent(view.path)}`">Sign in</a> to see it.</p>
      <p v-else>This page is for members of the site.</p>
    </section>
    <section v-else class="not-found">
      <h1>Page not found</h1>
      <p>There is no published page at this address. <a :href="shell.home">Go to the home page</a>.</p>
    </section>
  </SiteShell>
</template>
