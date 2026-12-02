<script setup lang="ts">
const businessAreas = useTestBusinessAreas()
</script>

<template>
  <section class="mx-auto max-w-5xl space-y-step-lg" aria-labelledby="dashboard-title">
    <header>
      <p class="text-caption font-semibold text-pen-muted-default">APPLICATION WORKSPACE</p>
      <h1 id="dashboard-title" class="flex items-center gap-step-sm text-title font-bold text-pen-base-default"><TestNavigationIcon name="dashboard" />Dashboard</h1>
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
  </section>
</template>
