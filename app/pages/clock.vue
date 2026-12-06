<template>
  <section aria-label="Clock workspace" class="min-w-0 space-y-step-md">
    <ClockDiagnostics endpoint="/api/clock-sample">
      <template #toolbar>
  <NuxtLink v-if="canManagePreferences" :to="{ path: '/configuration', query: configurationTarget }" class="inline-flex min-h-[44px] items-center rounded-control px-step-sm text-pen-link-default underline focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-link-focus">Edit persisted presentation defaults in Configuration</NuxtLink>
      </template>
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
