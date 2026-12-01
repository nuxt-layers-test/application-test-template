<script setup lang="ts">
const { data, error, refresh } = useFetch('/api/utc-evidence', { server: false, cache: 'no-store' })
const assured = useFetch('/api/utc-now', { server: false, cache: 'no-store' })
const { data: qualified, error: qualificationError, status: qualificationStatus } = assured
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => { timer = setInterval(() => { void refresh(); void assured.refresh() }, 5000) })
onBeforeUnmount(() => { if (timer !== undefined) clearInterval(timer) })
</script>

<template>
  <aside class="mx-auto mb-step-lg max-w-[88rem] rounded-panel border border-edge-base-default bg-fill-base-default p-step-md text-pen-base-default" aria-label="Infrastructure UTC evidence">
    <h2 class="text-heading font-semibold">Infrastructure UTC evidence</h2>
    <p class="text-caption">Infrastructure owns synchronisation. The separate required-provider UTC reading qualifies only against the published desktop policy; it does not authorise business operations.</p>
    <div class="my-step-sm" role="status">
      <p><strong>Required UTC reading:</strong> {{ qualificationStatus === 'pending' ? 'Checking' : qualificationError || data?.status !== 'publisher-reports-trusted' ? 'Unavailable — no fallback' : qualified?.instant ?? 'Waiting' }}</p>
      <p v-if="!qualificationError && qualificationStatus === 'success' && data?.status === 'publisher-reports-trusted' && qualified">Qualified against {{ qualified.policyRevision }} at the time of the reading. Evidence expiry: {{ qualified.validUntil }}.</p>
    </div>
    <p><strong>Publisher status:</strong> {{ error ? 'unavailable' : data?.status ?? 'waiting' }}</p>
    <dl v-if="!error && data?.evidence" class="grid grid-cols-1 gap-step-sm sm:grid-cols-2 lg:grid-cols-3">
      <div><dt>State</dt><dd>{{ data.evidence.state }}</dd></div>
      <div><dt>Applied source</dt><dd>{{ data.evidence.appliedSource ?? 'Unknown' }}</dd></div>
      <div><dt>NTS witness</dt><dd>{{ data.evidence.witnessSource ?? 'Unknown' }} · {{ data.evidence.witnessAuthentication }}</dd></div>
      <div><dt>Host offset (ms)</dt><dd>{{ data.evidence.offsetMilliseconds ?? 'Unknown' }}</dd></div>
      <div><dt>Container offset (ms)</dt><dd>{{ data.evidence.containerOffsetMilliseconds ?? 'Unknown' }}</dd></div>
      <div><dt>Uncertainty (ms)</dt><dd>{{ data.evidence.uncertaintyMilliseconds ?? 'Unknown' }}</dd></div>
      <div><dt>Observed at</dt><dd class="break-all">{{ data.evidence.observedAt }}</dd></div>
      <div><dt>Valid until</dt><dd class="break-all">{{ data.evidence.validUntil ?? 'Unknown' }}</dd></div>
    </dl>
  </aside>
</template>
