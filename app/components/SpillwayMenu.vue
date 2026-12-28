<script setup lang="ts">
/**
 * A Spillway menu (Structure → Menus) as a nested list; the item for the current page is marked. With `disclosure` (the main
 * menu), an item with sub-items is a <details> whose summary opens its links, its own link first: it opens from the keyboard
 * and works without script.
 */
import type { PublicMenuItem } from '@spillway-cms/client';

defineProps<{ items: PublicMenuItem[]; disclosure?: boolean }>();
</script>

<template>
  <ul v-if="items.length">
    <li v-for="item in items" :key="`${item.href}:${item.label}`" :class="item.current ? 'is-current' : undefined">
      <details v-if="disclosure && item.children?.length">
        <summary>{{ item.label }}</summary>
        <SpillwayMenu :items="item.href ? [{ ...item, children: undefined }, ...item.children] : item.children" />
      </details>
      <template v-else>
        <a :href="item.href" :aria-current="item.current ? 'page' : undefined" :target="item.newTab ? '_blank' : undefined" :rel="item.newTab ? 'noopener' : undefined">{{ item.label }}</a>
        <SpillwayMenu v-if="item.children?.length" :items="item.children" />
      </template>
    </li>
  </ul>
</template>
