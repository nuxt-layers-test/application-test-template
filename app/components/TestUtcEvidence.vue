<script setup lang="ts">
const { data, error, status, refresh } = useFetch('/api/utc-evidence', { server: false, immediate: false, cache: 'no-store', dedupe: 'defer' })
const checking = computed(() => !error.value && (status.value === 'idle' || status.value === 'pending') && !data.value)
const displayClock = ref<number | null>(null)
const reading = computed(() => {
  const value = data.value?.reading
  if (error.value || !value || data.value?.status !== 'publisher-reports-trusted') return null
  // The browser may suppress expired presentation only; it never qualifies UTC.
  if (displayClock.value !== null && (!value.validUntil || displayClock.value >= Date.parse(value.validUntil))) return null
  return value
})
const assuranceState = computed(() => {
  if (checking.value) return 'checking'
  if (reading.value) return 'qualified'
  if (error.value || data.value?.status === 'unavailable' || data.value?.status === 'not-configured' || data.value?.evidence?.state === 'unavailable') return 'unavailable'
  if (data.value?.evidence?.state === 'degraded') return 'degraded'
  return 'uncertain'
})
const assuranceTone = computed(() => assuranceState.value === 'qualified' ? 'success' : assuranceState.value === 'unavailable' ? 'error' : assuranceState.value === 'checking' ? 'info' : 'warning')
const assuranceTitle = computed(() => ({
  checking: 'Checking infrastructure evidence…',
  qualified: 'Policy-qualified UTC — at last successful check',
  unavailable: 'Required UTC unavailable — no fallback',
  degraded: 'Degraded synchronisation — required UTC unavailable',
  uncertain: 'Uncertain or expired evidence — required UTC unavailable',
})[assuranceState.value])
const guidance = computed(() => {
  if (error.value) return 'Check the local test sign-in and host connection.'
  if (data.value?.status === 'not-configured') return 'The protected Desktop UTC consumer path is not configured on this host.'
  if (!data.value?.evidence) return 'Check the Infrastructure UTC publisher, its consumer file and read access.'
  if (data.value.evidence.validUntil && displayClock.value !== null && displayClock.value >= Date.parse(data.value.evidence.validUntil)) return 'The displayed evidence has expired. Check that the Infrastructure UTC publisher is refreshing its record.'
  return 'Check the Windows Time service, authenticated witness and publisher quality or freshness. No ordinary or browser clock is substituted.'
})
let timer: ReturnType<typeof setInterval> | undefined
let displayTimer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  // Keep SSR and initial hydration identical; begin client-only polling after mount.
  displayClock.value = Date.now()
  void refresh()
  timer = setInterval(() => { void refresh() }, 5000)
  displayTimer = setInterval(() => { displayClock.value = Date.now() }, 1000)
})
onBeforeUnmount(() => {
  if (timer !== undefined) clearInterval(timer)
  if (displayTimer !== undefined) clearInterval(displayTimer)
})
</script>

<template>
  <UiSurface class="space-y-step-sm min-w-0" aria-label="Infrastructure UTC evidence">
    <h3 class="text-heading font-semibold">Infrastructure UTC assurance</h3>
    <UiBadge :tone="assuranceTone">{{ assuranceState }}</UiBadge>
    <UiAlert :tone="assuranceTone" :title="assuranceTitle">
      <template v-if="reading">
        <time class="block wrap-anywhere tabular-nums" :datetime="reading.instant">{{ reading.instant }}</time>
        <p class="text-caption">Qualified against {{ reading.policyRevision }}. This is a separate reading, not certification of the ordinary Clock sample or authorisation of business operations.</p>
      </template>
      <p v-else-if="!checking" class="text-caption">{{ guidance }}</p>
    </UiAlert>
    <p v-if="data?.checkedAt && !error" class="text-caption wrap-anywhere">Last server check: {{ data.checkedAt }}</p>
    <p class="text-caption">Consumer status: {{ error ? 'unavailable' : data?.status ?? 'waiting' }}</p>
    <dl v-if="!error && data?.evidence" class="divide-y divide-edge-base-default text-body">
      <div class="grid grid-cols-1 gap-step-xs py-step-xs @min-[36rem]/clock:grid-cols-2"><dt>Publisher state</dt><dd>{{ data.evidence.state }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs @min-[36rem]/clock:grid-cols-2"><dt>Policy</dt><dd>{{ data.evidence.appliedPolicyRevision ?? 'Unknown' }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs @min-[36rem]/clock:grid-cols-2"><dt>Native time source</dt><dd class="wrap-anywhere">{{ data.evidence.appliedSource ?? 'Unknown' }} · {{ data.evidence.nativeAuthentication }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs @min-[36rem]/clock:grid-cols-2"><dt>NTS witness</dt><dd class="wrap-anywhere">{{ data.evidence.witnessSource ?? 'Unknown' }} · {{ data.evidence.witnessAuthentication }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs @min-[36rem]/clock:grid-cols-2"><dt>Host offset (ms)</dt><dd>{{ data.evidence.offsetMilliseconds?.toFixed(3) ?? 'Unknown' }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs @min-[36rem]/clock:grid-cols-2"><dt>Container offset (ms)</dt><dd>{{ data.evidence.containerOffsetMilliseconds?.toFixed(3) ?? 'Unknown' }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs @min-[36rem]/clock:grid-cols-2"><dt>Uncertainty (ms)</dt><dd>{{ data.evidence.uncertaintyMilliseconds?.toFixed(3) ?? 'Unknown' }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs @min-[36rem]/clock:grid-cols-2"><dt>Observed at</dt><dd class="wrap-anywhere">{{ data.evidence.observedAt }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs @min-[36rem]/clock:grid-cols-2"><dt>Valid until</dt><dd class="wrap-anywhere">{{ data.evidence.validUntil ?? 'Unknown' }}</dd></div>
      <div v-if="!reading" class="grid grid-cols-1 gap-step-xs py-step-xs @min-[36rem]/clock:grid-cols-2"><dt>Publisher reason</dt><dd class="wrap-anywhere">{{ data.evidence.reason }}</dd></div>
    </dl>
    <UiButton variant="secondary" touch-target :busy="status === 'pending'" @click="refresh()">Refresh assurance</UiButton>
  </UiSurface>
</template>
