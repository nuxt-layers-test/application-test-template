import { provideLogging, closeLogging } from '@nuxt-layers/logging/nuxt/server'
import { createPostgresDiagnosticStore } from '@nuxt-layers/logging/postgres'
import { loggingPool } from '../utils/logging-database'
import { loggingCaller, loggingProducer, loggingDecision } from '../utils/host-logging'
import { loggingClock } from '../utils/logging-clock'
import { hostErrorCatalogue } from '../utils/host-error-normalisation'
import { loggingSource } from '../../shared/logging-scope'

export default defineNitroPlugin(async app => {
  if (process.env.NODE_ENV !== 'development') throw new Error('Local Logging composition is development-only.')
  const pool = loggingPool()
  pool.on('error', () => console.error('Logging database connection lost'))
  try {
    const store = await createPostgresDiagnosticStore(pool)
    const service = provideLogging(app, {
      diagnosticStore: store, resolveCaller: loggingCaller, resolveProducer: loggingProducer,
      decide: loggingDecision, now: loggingClock,
      // Local destination acknowledges only read-back of the already committed diagnostic.
      // No extra copy, external sink or independent evidence custody is claimed.
      localSink: { async write(record) {
        const persisted = await store.retentionRecord({ tenantId: record.tenantId, source: record.source, id: record.id })
        return persisted?.id === record.id ? 'delivered' : 'refused'
      } },
      rules: hostErrorCatalogue.definitions.map(definition => ({ source: loggingSource, code: definition.code, attributes: [], purpose: 'technical-diagnostics' })),
      policyRevision: 'application-test-logging-v1', retentionMs: 86400000, capacity: 10000, // Same bounded shared development store as logging-test.
      // No simulated legal, Privacy, Audit, policy-change or recovery authority.
    })
    app.hooks.hook('close', async () => { try { await service.shutdown() } finally { closeLogging(app); await pool.end() } })
  } catch (error) { await pool.end(); throw error }
})
