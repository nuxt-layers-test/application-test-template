<template>
  <section aria-label="Clock diagnostics">
    <NuxtLink :to="{ path: '/configuration', query: configurationTarget }" class="inline-block rounded-control border border-edge-primary-default bg-fill-primary-default px-step-sm py-step-xs text-pen-primary-default focus-visible:outline-focus focus-visible:outline-edge-primary-focus">Edit persisted presentation defaults in Configuration</NuxtLink>
    <ClockDiagnostics endpoint="/api/clock-sample">
      <template #infrastructure-assurance><TestUtcEvidence /></template>
    </ClockDiagnostics>
  </section>
</template>

<script setup lang="ts">
const configurationTarget = useTestConfigurationTarget()
</script>
