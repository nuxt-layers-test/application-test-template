<script setup lang="ts">
import { normaliseError, type Catalogue, type Context } from '@nuxt-layers/error-normalisation'

if (!import.meta.dev) throw createError({ statusCode: 404, statusMessage: 'Not found' })

const orders: Catalogue = {
  schemaVersion: 1, source: 'synthetic.orders', revision: '1',
  definitions: [
    { inputCode: 'INVALID', code: 'order.invalid', category: 'invalid', messageKey: 'order.invalid', field: 'quantity', severity: 'warning', retry: 'no' },
    { inputCode: 'MISSING', code: 'order.missing', category: 'not_found', messageKey: 'order.missing', retry: 'no' },
  ],
}
const payments: Catalogue = {
  schemaVersion: 1, source: 'synthetic.payments', revision: '1',
  definitions: [{ inputCode: 'TIMEOUT', code: 'payment.timeout', category: 'unavailable', messageKey: 'payment.timeout', severity: 'error', retry: 'yes' }],
}
type Fixture = { id: string; label: string; code: string; catalogue: Catalogue; context: Context }
const fixtures: Fixture[] = [
  { id: 'validation', label: 'Order validation failure', code: 'INVALID', catalogue: orders, context: { outcome: 'rejected' } },
  { id: 'protected', label: 'Protected resource existence', code: 'MISSING', catalogue: orders, context: { outcome: 'rejected' } },
  { id: 'timeout', label: 'Payment provider timeout', code: 'TIMEOUT', catalogue: payments, context: { outcome: 'uncertain', retrySafe: true } },
  { id: 'unknown', label: 'Unknown provider code', code: 'UNKNOWN', catalogue: payments, context: { outcome: 'unknown' } },
  { id: 'incompatible', label: 'Incompatible catalogue version', code: 'TIMEOUT', catalogue: { ...payments, schemaVersion: 2 } as unknown as Catalogue, context: { outcome: 'uncertain' } },
]
const selected = ref('validation')
const publicCode = ref(false)
const publicField = ref(false)
const diagnostic = ref(false)
const correlation = ref(false)
const fixture = computed(() => fixtures.find(item => item.id === selected.value) ?? fixtures[0]!)
const rawExample = 'Synthetic provider text: DEMO_PRIVATE_MARKER'
const result = computed(() => normaliseError(new Error(rawExample), fixture.value.code, fixture.value.catalogue,
  { ...fixture.value.context, correlation: 'synthetic-trace-01', cause: 'synthetic-cause-01' },
  { publicCode: publicCode.value && fixture.value.id !== 'protected', publicField: publicField.value, diagnostic: diagnostic.value, correlation: correlation.value },
))
watch(selected, () => {
  publicCode.value = false
  publicField.value = false
  diagnostic.value = false
  correlation.value = false
})
const control = 'rounded-control border border-edge-base-default bg-fill-base-default px-step-sm py-step-xs text-pen-base-default focus-visible:outline-focus focus-visible:outline-edge-base-focus'
</script>

<template>
  <section aria-labelledby="error-normalisation-title" class="mx-auto max-w-5xl space-y-step-lg">
    <header class="space-y-step-xs">
      <p class="text-caption font-semibold text-pen-muted-default">TEST AND DEVELOPMENT · STATELESS LIBRARY</p>
      <h1 id="error-normalisation-title" class="flex items-center gap-step-sm text-title font-bold"><TestNavigationIcon name="error-normalisation" />Error Normalisation</h1>
      <p class="text-body text-pen-muted-default">Explore deterministic, source-owned error mappings and independently controlled disclosure. Synthetic fixtures only; no real errors, credentials, tenant data or provider calls.</p>
    </header>
    <div class="space-y-step-md rounded-card border border-edge-base-default bg-fill-base-default p-step-md">
      <div class="space-y-step-xs">
        <label for="error-fixture" class="block font-semibold">Synthetic error scenario</label>
        <select id="error-fixture" v-model="selected" :class="control" class="w-full">
          <option v-for="item in fixtures" :key="item.id" :value="item.id">{{ item.label }}</option>
        </select>
      </div>
      <dl class="grid gap-step-sm sm:grid-cols-2">
        <div><dt class="text-caption text-pen-muted-default">Source code</dt><dd class="font-mono">{{ fixture.code }}</dd></div>
        <div><dt class="text-caption text-pen-muted-default">Source-observed outcome</dt><dd>{{ fixture.context.outcome }}</dd></div>
        <div><dt class="text-caption text-pen-muted-default">Catalogue schema version</dt><dd>{{ fixture.catalogue.schemaVersion }}</dd></div>
        <div><dt class="text-caption text-pen-muted-default">Raw synthetic error</dt><dd class="break-all">{{ rawExample }}</dd></div>
      </dl>
      <fieldset class="space-y-step-xs">
        <legend class="mb-step-xs font-semibold">Caller-authorised disclosure</legend>
        <label class="flex items-center gap-step-xs"><input v-model="publicCode" type="checkbox" :disabled="selected === 'protected'" /> Reveal mapped public code and message key</label>
        <p v-if="selected === 'protected'" class="text-caption text-pen-muted-default">The source's disclosure policy conceals protected resource existence.</p>
        <label class="flex items-center gap-step-xs"><input v-model="publicField" type="checkbox" :disabled="!publicCode || selected === 'protected'" /> Reveal approved public field hint</label>
        <label class="flex items-center gap-step-xs"><input v-model="diagnostic" type="checkbox" /> Reveal technical diagnostic mapping</label>
        <label class="flex items-center gap-step-xs"><input v-model="correlation" type="checkbox" :disabled="!diagnostic" /> Reveal approved synthetic correlation</label>
      </fieldset>
    </div>
    <p role="status" class="text-body font-medium">Resolution: {{ result.resolution }} · Advisory retry: {{ result.public.retry }}</p>
    <div class="grid min-w-0 gap-step-md lg:grid-cols-2">
      <section aria-labelledby="public-projection" class="min-w-0 rounded-card border border-edge-base-default bg-fill-base-default p-step-md">
        <h2 id="public-projection" class="mb-step-sm text-heading font-semibold">Public projection</h2>
        <pre data-testid="public-projection" class="whitespace-pre-wrap break-all text-caption">{{ JSON.stringify(result.public, null, 2) }}</pre>
      </section>
      <section aria-labelledby="diagnostic-projection" class="min-w-0 rounded-card border border-edge-base-default bg-fill-base-default p-step-md">
        <h2 id="diagnostic-projection" class="mb-step-sm text-heading font-semibold">Synthetic technical projection</h2>
        <pre data-testid="diagnostic-projection" class="whitespace-pre-wrap break-all text-caption">{{ JSON.stringify(result.diagnostic, null, 2) }}</pre>
      </section>
    </div>
    <p class="text-caption text-pen-muted-default">Retry advice is not authorisation to retry. The originating capability alone owns commitment, recovery, idempotency and independent logging or audit submissions.</p>
  </section>
</template>
