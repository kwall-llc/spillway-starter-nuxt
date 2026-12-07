<script setup lang="ts">
/**
 * The shell around every page: the site name, the main and footer menus, the language switcher, the preview bar and, with
 * members set up (README.md, Members), Sign in or the member's name and Sign out. With static output, Sign in and Account go
 * to the Spillway site's own account pages, when the site has accounts on.
 */
import type { Shell } from '#shared/spillway';

defineProps<{ shell: Shell }>();
const route = useRoute();
</script>

<template>
  <a class="skip-link" href="#main">Skip to content</a>
  <div v-if="shell.preview" class="preview-bar" role="status">
    <span>Preview: you are seeing unpublished content.</span>
    <form method="post" action="/api/preview/exit"><button type="submit">Exit preview</button></form>
  </div>
  <header class="site-header">
    <a class="site-name" :href="shell.home">{{ shell.siteName }}</a>
    <nav class="site-nav" aria-label="Main"><SpillwayMenu :items="shell.main" /></nav>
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
  </header>
  <main id="main"><slot /></main>
  <footer class="site-footer">
    <nav class="site-nav" aria-label="Footer"><SpillwayMenu :items="shell.footer" /></nav>
    <p v-for="(line, i) in shell.footerNote" :key="i">{{ line }}</p>
  </footer>
</template>
