<script setup lang="ts">
/**
 * The search page: a GET form, the published pages that match (read as a visitor, so drafts never show) and a pager.
 * With suggestions on in Spillway (Site settings → Search), public/spillway-suggest.js suggests pages while visitors type.
 * With static output the page is a file: public/spillway-search.js reads the results in the browser from Spillway's public
 * search (published pages only), and without JavaScript a link searches on the Spillway site.
 */
import type { SearchView, Shell } from '#shared/spillway';

const props = defineProps<{ search: SearchView; shell: Shell }>();
const pageHref = (n: number) => `${props.shell.searchPath}?q=${encodeURIComponent(props.search.q)}${n > 1 ? `&page=${n}` : ''}`;
</script>

<template>
  <section class="search-page">
    <h1>Search</h1>
    <form class="search-form" role="search" method="get" :action="shell.searchPath">
      <label class="sw-visually-hidden" for="search-q">Search this site</label>
      <input id="search-q" type="search" name="q" :value="search.q" placeholder="Search" enterkeyhint="search" :data-sw-suggest="shell.suggestions ? '' : undefined" :data-sw-locale="shell.suggestions ? shell.lang : undefined" />
      <button type="submit">Search</button>
    </form>
    <!-- Static output: public/spillway-search.js reads the results in the browser from Spillway's public search. -->
    <template v-if="shell.static">
      <div data-sw-search-results="" :data-sw-endpoint="`${shell.static.spillwayUrl}/api/search`" :data-sw-locale="shell.lang" :data-sw-base="shell.static.basePath" />
      <noscript><p>Searching here needs JavaScript. <a :href="shell.static.siteSearch">Search on the site</a> instead.</p></noscript>
      <component :is="'script'" :src="`${shell.static.basePath}/spillway-search.js`" defer />
    </template>
    <p v-else-if="search.error" role="alert">Search is not available right now. Please try again later.</p>
    <template v-else-if="search.q">
      <p role="status">{{ search.total === 1 ? '1 result' : `${search.total} results` }} for “{{ search.q }}”</p>
      <ol v-if="search.results.length" class="search-results">
        <li v-for="r in search.results" :key="r.id">
          <h2><a :href="r.href">{{ r.title }}</a></h2>
          <p v-if="r.snippet.length"><template v-for="(part, i) in r.snippet" :key="i"><mark v-if="part.hit">{{ part.text }}</mark><template v-else>{{ part.text }}</template></template></p>
        </li>
      </ol>
      <nav v-if="search.pages > 1" class="search-pager" aria-label="Result pages">
        <a v-if="search.page > 1" :href="pageHref(search.page - 1)" rel="prev">Previous</a>
        <span>Page {{ search.page }} of {{ search.pages }}</span>
        <a v-if="search.page < search.pages" :href="pageHref(search.page + 1)" rel="next">Next</a>
      </nav>
    </template>
  </section>
</template>
