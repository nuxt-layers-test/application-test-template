<script setup lang="ts">
defineProps<{ name: 'commerce' | 'marketing' | 'logistics' | 'organisations' | 'profile' | 'settings' }>()
</script>

<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" class="size-6 shrink-0">
    <g v-if="name === 'commerce'"><path d="M3 5h2l2.4 11h12l2-8H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></g>
    <g v-else-if="name === 'marketing'"><path d="M3 10v4h5l11 5V5L8 10H3Z"/><path d="m8 14 2 6h3l-2-4.5M22 9v6"/></g>
    <g v-else-if="name === 'logistics'"><path d="M3 5h12v13H3zM15 9h4l3 4v5h-7"/><circle cx="7" cy="18" r="2" fill="currentColor"/><circle cx="18" cy="18" r="2" fill="currentColor"/></g>
    <g v-else-if="name === 'organisations'"><rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/></g>
    <g v-else-if="name === 'settings'"><circle cx="12" cy="12" r="3"/><path d="m12 2 2 3 3 1 3 2-1 4 1 4-3 2-3 1-2 3-2-3-3-1-3-2 1-4-1-4 3-2 3-1z"/></g>
    <g v-else><circle cx="12" cy="8" r="3.5"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/></g>
  </svg>
</template>
