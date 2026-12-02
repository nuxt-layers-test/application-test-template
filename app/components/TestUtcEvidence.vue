<script setup lang="ts">
const { data, error, status, refresh } = useFetch('/api/utc-evidence', { server: false, cache: 'no-store', dedupe: 'defer' })
const checking = computed(() => !error.value && (status.value === 'idle' || status.value === 'pending') && !data.value)
const displayClock = ref<number | null>(null)
const reading = computed(() => {
  const value = data.value?.reading
  if (error.value || !value || data.value?.status !== 'publisher-reports-trusted') return null
  // The browser may suppress expired presentation only; it never qualifies UTC.
  if (displayClock.value !== null && (!value.validUntil || displayClock.value >= Date.parse(value.validUntil))) return null
  return value
})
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
  displayClock.value = Date.now()
  timer = setInterval(() => { void refresh() }, 5000)
  displayTimer = setInterval(() => { displayClock.value = Date.now() }, 1000)
})
onBeforeUnmount(() => {
  if (timer !== undefined) clearInterval(timer)
  if (displayTimer !== undefined) clearInterval(displayTimer)
})
</script>

<template>
  <section class="space-y-step-sm rounded-panel border border-edge-base-default bg-fill-base-default p-step-sm" aria-label="Infrastructure UTC evidence">
    <h3 class="text-lg font-semibold">Infrastructure UTC assurance</h3>
    <div class="rounded-control border p-step-sm" :class="checking || reading ? 'border-edge-base-default bg-fill-base-default text-pen-base-default' : 'border-edge-warning-default bg-fill-warning-default text-pen-warning-default'" role="status">
      <p class="font-semibold">{{ checking ? 'Checking infrastructure evidence…' : reading ? 'Policy-qualified UTC — at last successful check' : 'Required UTC unavailable — no fallback' }}</p>
      <template v-if="reading">
        <time class="block break-all tabular-nums" :datetime="reading.instant">{{ reading.instant }}</time>
        <p class="text-caption">Qualified against {{ reading.policyRevision }}. This is a separate reading, not certification of the ordinary Clock sample or authorisation of business operations.</p>
      </template>
      <p v-else-if="!checking" class="text-caption">{{ guidance }}</p>
    </div>
    <p v-if="data?.checkedAt && !error" class="text-caption break-all">Last server check: {{ data.checkedAt }}</p>
    <p class="text-caption">Consumer status: {{ error ? 'unavailable' : data?.status ?? 'waiting' }}</p>
    <dl v-if="!error && data?.evidence" class="divide-y divide-edge-base-default text-body">
      <div class="grid grid-cols-1 gap-step-xs py-step-xs sm:grid-cols-2"><dt>Publisher state</dt><dd>{{ data.evidence.state }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs sm:grid-cols-2"><dt>Policy</dt><dd>{{ data.evidence.appliedPolicyRevision ?? 'Unknown' }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs sm:grid-cols-2"><dt>Native time source</dt><dd class="break-all">{{ data.evidence.appliedSource ?? 'Unknown' }} · {{ data.evidence.nativeAuthentication }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs sm:grid-cols-2"><dt>NTS witness</dt><dd class="break-all">{{ data.evidence.witnessSource ?? 'Unknown' }} · {{ data.evidence.witnessAuthentication }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs sm:grid-cols-2"><dt>Host offset (ms)</dt><dd>{{ data.evidence.offsetMilliseconds?.toFixed(3) ?? 'Unknown' }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs sm:grid-cols-2"><dt>Container offset (ms)</dt><dd>{{ data.evidence.containerOffsetMilliseconds?.toFixed(3) ?? 'Unknown' }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs sm:grid-cols-2"><dt>Uncertainty (ms)</dt><dd>{{ data.evidence.uncertaintyMilliseconds?.toFixed(3) ?? 'Unknown' }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs sm:grid-cols-2"><dt>Observed at</dt><dd class="break-all">{{ data.evidence.observedAt }}</dd></div>
      <div class="grid grid-cols-1 gap-step-xs py-step-xs sm:grid-cols-2"><dt>Valid until</dt><dd class="break-all">{{ data.evidence.validUntil ?? 'Unknown' }}</dd></div>
      <div v-if="!reading" class="grid grid-cols-1 gap-step-xs py-step-xs sm:grid-cols-2"><dt>Publisher reason</dt><dd class="break-all">{{ data.evidence.reason }}</dd></div>
    </dl>
    <button type="button" class="rounded-control border border-edge-secondary-default bg-fill-secondary-default px-step-sm py-step-xs text-pen-secondary-default focus-visible:outline-focus focus-visible:outline-edge-base-active" :disabled="status === 'pending'" @click="refresh()">Refresh assurance</button>
  </section>
</template>
