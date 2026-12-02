<template>
  <section aria-label="Clock diagnostics">
    <NuxtLink v-if="canManagePreferences" :to="{ path: '/configuration', query: configurationTarget }" class="inline-block rounded-control border border-edge-primary-default bg-fill-primary-default px-step-sm py-step-xs text-pen-primary-default focus-visible:outline-focus focus-visible:outline-edge-primary-focus">Edit persisted presentation defaults in Configuration</NuxtLink>
    <ClockDiagnostics endpoint="/api/clock-sample">
      <template #infrastructure-assurance>
        <TestUtcEvidence v-if="isInstallationAdmin" />
        <p v-else class="text-caption">Infrastructure assurance diagnostics are reserved for the Installation Administrator. Ordinary time functions remain available to every visitor.</p>
      </template>
    </ClockDiagnostics>
  </section>
</template>

<script setup lang="ts">
const configurationTarget = useTestConfigurationTarget()
const { data: session } = useTestLocalSession()
const isInstallationAdmin = computed(() => session.value?.actor === 'admin')
const canManagePreferences = computed(() => ['admin', 'alice', 'bob', 'outsider'].includes(session.value?.actor ?? ''))
</script>
