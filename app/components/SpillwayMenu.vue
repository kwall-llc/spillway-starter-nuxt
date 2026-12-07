<script setup lang="ts">
/** A Spillway menu (Structure → Menus) as a nested list; the item for the current page is marked. */
import type { PublicMenuItem } from '@spillway-cms/client';

defineProps<{ items: PublicMenuItem[] }>();
</script>

<template>
  <ul v-if="items.length">
    <li v-for="item in items" :key="`${item.href}:${item.label}`" :class="item.current ? 'is-current' : undefined">
      <a :href="item.href" :aria-current="item.current ? 'page' : undefined" :target="item.newTab ? '_blank' : undefined" :rel="item.newTab ? 'noopener' : undefined">{{ item.label }}</a>
      <SpillwayMenu v-if="item.children?.length" :items="item.children" />
    </li>
  </ul>
</template>
