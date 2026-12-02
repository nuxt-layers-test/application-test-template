<script setup lang="ts">
const businessAreas = useTestBusinessAreas()
const capabilities = useTestCapabilities()
</script>

<template>
  <section class="mx-auto max-w-5xl space-y-step-lg" aria-labelledby="dashboard-title">
    <header>
      <p class="text-caption font-semibold text-pen-muted-default">APPLICATION WORKSPACE</p>
      <h1 id="dashboard-title" class="flex items-center gap-step-sm text-title font-bold text-pen-base-default"><img src="/dashboard-logo.svg" alt="" class="size-8 shrink-0" />Dashboard</h1>
      <p class="mt-step-xs text-body text-pen-muted-default">Business operations and application facilities will be composed here as their artefacts become available.</p>
    </header>
    <section aria-labelledby="business-title" class="space-y-step-sm">
      <h2 id="business-title" class="text-heading font-semibold">Business areas</h2>
      <div class="grid gap-step-md md:grid-cols-2">
        <article v-for="area in businessAreas" :key="area.name" class="rounded-card border border-edge-base-default bg-fill-base-default p-step-md">
          <h3 class="flex items-center gap-step-sm text-heading font-semibold"><TestNavigationIcon :name="area.icon" />{{ area.name }}</h3>
          <p class="my-step-sm text-body text-pen-muted-default">{{ area.description }}</p>
          <p class="text-caption text-pen-muted-default">Planned · not yet integrated</p>
        </article>
      </div>
    </section>
    <section class="rounded-card border border-edge-base-default bg-fill-base-default p-step-md" aria-labelledby="facilities-title">
      <h2 id="facilities-title" class="flex items-center gap-step-sm text-heading font-semibold"><img src="/capabilities-logo.svg" alt="" class="size-8 shrink-0" />Capabilities</h2>
      <p class="my-step-sm text-body text-pen-muted-default">{{ capabilities.length }} composed foundational capabilities. Access the directory here or from Account and settings.</p>
      <NuxtLink to="/capabilities" class="inline-block rounded-control border border-edge-primary-default bg-fill-primary-default px-step-sm py-step-xs font-medium text-pen-primary-default hover:bg-fill-primary-hover hover:text-pen-primary-hover focus-visible:outline-focus focus-visible:outline-edge-primary-focus">Open capability directory</NuxtLink>
    </section>
  </section>
</template>
