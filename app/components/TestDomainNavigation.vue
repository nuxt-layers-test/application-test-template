<script setup lang="ts">
const route = useRoute()
const domains = [
  { path: '/', name: 'Public' },
  { path: '/portal', name: 'User portal' },
  { path: '/admin', name: 'Administration' },
] as const

// The default layout remains the administration workspace for existing capability routes.
const activeDomain = computed(() => {
  if (route.path === '/') return '/'
  if (route.path === '/portal' || route.path.startsWith('/portal/')) return '/portal'
  return '/admin'
})
</script>

<template>
  <nav aria-label="Application environments" class="flex flex-wrap items-center gap-step-xs">
    <NuxtLink
      v-for="domain in domains"
      :key="domain.path"
      :to="domain.path"
      :aria-current="activeDomain === domain.path ? (route.path === domain.path ? 'page' : 'location') : undefined"
      class="inline-flex rounded-control border px-step-sm py-step-xs text-body font-medium no-underline focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-base-focus"
      :class="activeDomain === domain.path
        ? 'border-edge-primary-selected bg-fill-primary-selected text-pen-primary-selected'
        : 'border-edge-base-default bg-fill-base-default text-pen-base-default hover:border-edge-base-hover hover:bg-fill-base-hover hover:text-pen-base-hover'"
    >
      {{ domain.name }}
    </NuxtLink>
  </nav>
</template>
