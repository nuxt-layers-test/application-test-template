<script setup lang="ts">
import type { TemporalOperations } from '../../shared/temporal-operations'
definePageMeta({ path: '/admin/infrastructure/temporal' })
useHead({ title: 'Temporal operations · Administration' })
const { data: session, status: sessionStatus } = useTestLocalSession()
const admin = computed(() => session.value?.actor === 'admin')
const evidence = shallowRef<TemporalOperations | null>(null)
const pending = ref(false)
const failed = ref(false)
let request = 0
async function refresh() {
  if (!admin.value) return
  const id = ++request
  pending.value = true
  failed.value = false
  evidence.value = null
  try {
    const result = await $fetch<TemporalOperations>('/api/temporal-operations', { cache: 'no-store' })
    if (id === request && admin.value) evidence.value = result
  } catch { if (id === request) failed.value = true }
  finally { if (id === request) pending.value = false }
}
watch(admin, permitted => {
  ++request
  evidence.value = null
  pending.value = false
  failed.value = false
  if (permitted) void refresh()
}, { immediate: true })
onBeforeUnmount(() => { ++request })
const failures = computed(() => evidence.value?.inventory.executions?.filter(e => ['FAILED','TIMED_OUT','TERMINATED','UNKNOWN'].includes(e.status)) ?? null)
const card = 'rounded-card border border-edge-base-default bg-fill-base-default p-step-md space-y-step-sm'
const button = 'rounded-control border border-edge-base-default px-step-md py-step-xs text-body font-medium hover:bg-fill-base-hover focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-edge-base-focus disabled:opacity-60'
</script>

<template>
  <section class="mx-auto max-w-5xl space-y-step-lg" aria-labelledby="temporal-title">
    <header class="flex flex-wrap items-start justify-between gap-step-md">
      <div class="space-y-step-xs">
        <p class="text-caption font-semibold text-pen-muted-default">INFRASTRUCTURE / OPERATIONS</p>
        <h1 id="temporal-title" class="flex items-center gap-step-sm text-title font-bold"><TestNavigationIcon name="temporal" />Temporal</h1>
        <p class="text-body text-pen-muted-default">Read-only technical observations. Provider completion does not establish a business outcome.</p>
      </div>
      <button v-if="admin" type="button" :class="button" :disabled="pending" @click="refresh">Refresh observations</button>
    </header>
    <p v-if="sessionStatus === 'pending' || sessionStatus === 'idle'" role="status">Checking local session…</p>
    <p v-else-if="!admin" role="alert">Installation administrator access is required.</p>
    <template v-else>
      <p v-if="pending" role="status">Reading secured provider observations…</p>
      <p v-else-if="failed" role="alert">The observation request failed. No cached provider evidence is displayed.</p>
      <template v-if="evidence">
        <section :class="card" aria-labelledby="temporal-overview">
          <h2 id="temporal-overview" class="text-heading font-semibold">Overview</h2>
          <p role="status" class="text-heading font-semibold">{{ evidence.state === 'ready' ? 'Ready' : evidence.state === 'degraded' ? 'Degraded or unavailable' : 'Not configured' }}</p>
          <dl class="grid gap-step-sm md:grid-cols-2">
            <div><dt class="text-caption text-pen-muted-default">Scoped namespace</dt><dd class="break-all">{{ evidence.namespace }}</dd></div>
            <div><dt class="text-caption text-pen-muted-default">Source</dt><dd>Temporal provider · Reader</dd></div>
            <div><dt class="text-caption text-pen-muted-default">Qualified observation time</dt><dd>{{ evidence.observedAt ?? 'Not qualified' }}</dd></div>
            <div><dt class="text-caption text-pen-muted-default">Gateway revision</dt><dd class="break-all">{{ evidence.adapterRevision.slice(0, 12) }}</dd></div>
          </dl>
        </section>
        <section :class="card" aria-labelledby="temporal-workers">
          <h2 id="temporal-workers" class="text-heading font-semibold">Workers</h2>
          <p class="break-all text-caption text-pen-muted-default">{{ evidence.queue.name }}</p>
          <dl v-if="evidence.queue.state === 'observed'" class="grid grid-cols-2 gap-step-sm">
            <div><dt>Workflow pollers</dt><dd class="text-title font-semibold">{{ evidence.queue.workflowPollers }}</dd></div>
            <div><dt>Activity pollers</dt><dd class="text-title font-semibold">{{ evidence.queue.activityPollers }}</dd></div>
          </dl>
          <p v-else>Queue observations unavailable.</p>
          <p class="text-caption text-pen-muted-default">Recent provider pollers are not proof of live workers. This host does not own a worker deployment; worker build and drain state are not available.</p>
        </section>
        <section :class="card" aria-labelledby="temporal-executions">
          <h2 id="temporal-executions" class="text-heading font-semibold">Executions and schedules</h2>
          <p class="text-caption text-pen-muted-default">First provider page only, up to 50 records of each kind. Gateway references only; not a complete history or unique execution count.</p>
          <div v-for="group in [{ label: 'Executions', entries: evidence.inventory.executions }, { label: 'Schedules', entries: evidence.inventory.schedules }]" :key="group.label" class="space-y-step-xs">
            <h3 class="font-semibold">{{ group.label }}</h3>
            <p v-if="group.entries === null">Unavailable — not an empty result.</p>
            <p v-else-if="!group.entries.length">No matching Gateway references on this page.</p>
            <ul v-else class="divide-y divide-edge-base-default">
              <li v-for="(entry, index) in group.entries" :key="entry.reference + '-' + index" class="flex flex-wrap items-start justify-between gap-step-sm py-step-xs">
                <span class="min-w-0 break-all text-caption">{{ entry.reference }}</span><span class="font-medium">{{ entry.status }}</span>
              </li>
            </ul>
          </div>
        </section>
        <section :class="card" aria-labelledby="temporal-failures">
          <h2 id="temporal-failures" class="text-heading font-semibold">Failures and reconciliation</h2>
          <p v-if="failures === null">Failure observations unavailable.</p>
          <p v-else>{{ failures.length }} technical failure or unknown status records in the displayed execution page.</p>
          <p class="text-body">Uncertain operation receipts and business reconciliation remain with the originating capability. This dashboard cannot infer or resolve them.</p>
          <p class="text-caption text-pen-muted-default">No retry, cancel, drain or force-success controls are exposed.</p>
        </section>
      </template>
    </template>
  </section>
</template>
