<script setup lang="ts">
defineProps<{ name: 'commerce' | 'marketing' | 'logistics' | 'organisations' | 'profile' | 'settings' | 'dashboard' | 'appearance' | 'monitoring' | 'configuration' | 'clock' | 'development' | 'sign-in' | 'sign-out' | 'switch' | 'chevron' | 'security' | 'accounts' | 'components' | 'page-builder' | 'logging' | 'audit' | 'observability' | 'temporal' | 'message-queue' }>()
</script>

<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" width="20" height="20" class="shrink-0" :data-navigation-icon="name">
    <g v-if="name === 'commerce'"><path d="M3 5h2l2.4 11h12l2-8H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></g>
    <g v-else-if="name === 'marketing'"><path d="M3 10v4h5l11 5V5L8 10H3Z"/><path d="m8 14 2 6h3l-2-4.5M22 9v6"/></g>
    <g v-else-if="name === 'logistics'"><path d="M3 5h12v13H3zM15 9h4l3 4v5h-7"/><circle cx="7" cy="18" r="2" fill="currentColor"/><circle cx="18" cy="18" r="2" fill="currentColor"/></g>
    <g v-else-if="name === 'organisations'"><rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/></g>
    <g v-else-if="name === 'settings'"><circle cx="12" cy="12" r="3"/><path d="m12 2 2 3 3 1 3 2-1 4 1 4-3 2-3 1-2 3-2-3-3-1-3-2 1-4-1-4 3-2 3-1z"/></g>
    <g v-else-if="name === 'dashboard'"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/></g>
    <g v-else-if="name === 'appearance'"><path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.4-3.4 1.6 1.6 0 0 1 1.1-2.7h2a3 3 0 0 0 3-3c0-5-4-9-9-9Z"/><circle cx="7.5" cy="11" r=".8"/><circle cx="10" cy="6.8" r=".8"/><circle cx="15" cy="7" r=".8"/><circle cx="18" cy="10.5" r=".8"/></g>
    <g v-else-if="name === 'monitoring'"><path d="M3 12h4l3-7 4 14 3-7h4"/></g>
    <g v-else-if="name === 'configuration'"><path d="M3 6h7m4 0h7M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="12" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></g>
    <g v-else-if="name === 'clock'"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></g>
    <g v-else-if="name === 'development'"><path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-14-4 16"/></g>
    <g v-else-if="name === 'sign-in'"><path d="M14 4h6v16h-6M3 12h12m-4-4 4 4-4 4"/></g>
    <g v-else-if="name === 'sign-out'"><path d="M10 4H4v16h6m-1-8h12m-4-4 4 4-4 4"/></g>
    <g v-else-if="name === 'switch'"><path d="M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4"/></g>
    <g v-else-if="name === 'chevron'"><path d="m9 5 7 7-7 7"/></g>
    <g v-else-if="name === 'security'"><path d="M12 3 4 6v6c0 4.6 3.3 7.5 8 9 4.7-1.5 8-4.4 8-9V6l-8-3Z"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M10 11V9a2 2 0 0 1 4 0v2"/></g>
    <g v-else-if="name === 'accounts'"><path d="M20 7V5H6a3 3 0 0 0 0 6h14a1 1 0 0 1 1 1v6a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V8"/><path d="M21 14h-5a1.5 1.5 0 0 0 0 3h5"/></g>
    <g v-else-if="name === 'components'"><path d="m12 3 4 4-4 4-4-4 4-4ZM5 10l4 4-4 4-4-4 4-4Zm14 0 4 4-4 4-4-4 4-4Zm-7 7 4 4h-8l4-4Z"/></g>
    <g v-else-if="name === 'page-builder'"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11m4-6h4m-2-2v4"/></g>
    <g v-else-if="name === 'logging'"><path d="M6 3h12v18H6zM9 7h6M9 11h6M9 15h4"/></g>
    <g v-else-if="name === 'audit'"><path d="M12 3 4 6v6c0 4.6 3.3 7.5 8 9 4.7-1.5 8-4.4 8-9V6l-8-3Z"/><path d="m8 12 3 3 5-6"/></g>
    <g v-else-if="name === 'message-queue'"><rect x="3" y="4" width="7" height="5" rx="1"/><rect x="14" y="15" width="7" height="5" rx="1"/><path d="M10 6.5h5a3 3 0 0 1 3 3V12m-3-3 3 3 3-3M3 15h7m-7 4h7"/></g>
    <g v-else-if="name === 'temporal'"><rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h.01M7 17.5h.01M11 6.5h6M11 17.5h6"/></g>
    <g v-else-if="name === 'observability'"><path d="M3 3v18h18M7 15l4-6 4 4 5-7"/><circle cx="11" cy="9" r=".7"/><circle cx="15" cy="13" r=".7"/></g>
    <g v-else><circle cx="12" cy="8" r="3.5"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/></g>
  </svg>
</template>
