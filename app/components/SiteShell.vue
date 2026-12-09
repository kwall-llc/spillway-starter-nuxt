<script setup lang="ts">
/**
 * The shell around every page: the site name, the main and footer menus, the language switcher, the preview bar and, with
 * members set up (README.md, Members), Sign in or the member's name and Sign out. With static output, Sign in and Account go
 * to the Spillway site's own account pages, when the site has accounts on. Brand → Header and footer → Layout (site.frame)
 * arranges them: data-layout on the header and the footer, the top bar of utility links, the header's button and the
 * footer's call-to-action band (docs: theming.md, Layouts).
 */
import { frameMenuDisclosures } from '@spillway-cms/client';
import type { Shell } from '#shared/spillway';

defineProps<{ shell: Shell }>();
const route = useRoute();
// The main menu's sub-menus close on Escape and a click outside, one open at a time (they work without this too).
const mainNav = ref<HTMLElement | null>(null);
let stop = () => {};
onMounted(() => {
  if (mainNav.value) stop = frameMenuDisclosures(mainNav.value);
});
onBeforeUnmount(() => stop());
</script>

<template>
  <a class="skip-link" href="#main">Skip to content</a>
  <div v-if="shell.preview" class="preview-bar" role="status">
    <span>Preview: you are seeing unpublished content.</span>
    <form method="post" action="/api/preview/exit"><button type="submit">Exit preview</button></form>
  </div>
  <nav v-if="shell.topBar.length" class="site-topbar" aria-label="Utility">
    <ul>
      <li v-for="i in shell.topBar" :key="`${i.href}:${i.label}`">
        <a :href="i.href" :target="i.newTab ? '_blank' : undefined" :rel="i.newTab ? 'noopener' : undefined">{{ i.label }}</a>
      </li>
    </ul>
  </nav>
  <header class="site-header" :data-layout="shell.layout.header">
    <a class="site-name" :href="shell.home">{{ shell.siteName }}</a>
    <nav ref="mainNav" class="site-nav" aria-label="Main"><SpillwayMenu :items="shell.main" disclosure /></nav>
    <nav v-if="shell.languages.length" class="language-switcher" aria-label="Language">
      <ul>
        <li v-for="l in shell.languages" :key="l.locale">
          <a :href="l.href" :hreflang="l.locale" :lang="l.locale" :aria-current="l.current ? 'true' : undefined">{{ l.label }}</a>
        </li>
      </ul>
    </nav>
    <nav v-if="shell.siteAccount" class="member-links" aria-label="Account">
      <a class="member-link" :href="shell.siteAccount.signIn">Sign in</a>
      <a class="member-link" :href="shell.siteAccount.account">Account</a>
    </nav>
    <template v-else-if="shell.members">
      <form v-if="shell.member" class="member-links" method="post" action="/auth/logout">
        <span class="member-name">{{ shell.member.name || shell.member.email || 'Signed in' }}</span>
        <button type="submit">Sign out</button>
      </form>
      <a v-else class="member-link" :href="`/auth/login?returnTo=${encodeURIComponent(route.fullPath)}`">Sign in</a>
    </template>
    <a v-if="shell.layout.cta" :class="`site-cta site-cta--${shell.layout.cta.style}`" :href="shell.layout.cta.href" :target="shell.layout.cta.newTab ? '_blank' : undefined" :rel="shell.layout.cta.newTab ? 'noopener' : undefined">{{ shell.layout.cta.label }}</a>
  </header>
  <main id="main"><slot /></main>
  <footer class="site-footer" :data-layout="shell.layout.footer">
    <div v-if="shell.layout.band" class="site-band">
      <div>
        <h2 class="site-band__heading">{{ shell.layout.band.heading }}</h2>
        <p v-if="shell.layout.band.text">{{ shell.layout.band.text }}</p>
      </div>
      <a :class="`site-cta site-cta--${shell.layout.band.cta.style}`" :href="shell.layout.band.cta.href" :target="shell.layout.band.cta.newTab ? '_blank' : undefined" :rel="shell.layout.band.cta.newTab ? 'noopener' : undefined">{{ shell.layout.band.cta.label }}</a>
    </div>
    <nav class="site-nav" aria-label="Footer"><SpillwayMenu :items="shell.footer" /></nav>
    <p v-for="(line, i) in shell.footerNote" :key="i">{{ line }}</p>
  </footer>
</template>
