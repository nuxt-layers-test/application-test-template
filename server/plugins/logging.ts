import { providePostgresLogging, closeLogging } from '@nuxt-layers/logging/nuxt/server'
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
    const service = await providePostgresLogging(app, pool, { resolveCaller: loggingCaller, resolveProducer: loggingProducer,
      decide: loggingDecision, now: loggingClock,
      rules: hostErrorCatalogue.definitions.map(definition => ({ source: loggingSource, code: definition.code, attributes: [], purpose: 'technical-diagnostics' })),
      policyRevision: 'application-test-logging-v1', retentionMs: 86400000, capacity: 10000, // Same bounded shared development store as logging-test.
      // No simulated legal, Privacy, Audit, policy-change or recovery authority.
    })
    app.hooks.hook('close', async () => { try { await service.shutdown() } finally { closeLogging(app); await pool.end() } })
  } catch (error) { await pool.end(); throw error }
})
