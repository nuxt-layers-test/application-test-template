import { composePostgresLogging } from '@nuxt-layers/logging/nuxt/server'
import { ownerPool } from '../utils/owner-connection'
import { loggingCaller, loggingDecision, loggingProducer } from '../utils/host-logging'
import { loggingClock } from '../utils/logging-clock'
import { hostErrorCatalogue, provideHostDiagnosticPublisher } from '../utils/host-error-normalisation'
import { loggingSource } from '../../shared/logging-scope'

export default defineNitroPlugin(async app => {
  if (process.env.NODE_ENV !== 'development') throw new Error('Local Logging composition is development-only.')
  const { pool } = ownerPool('runtime', 'logging')
  pool.on('error', () => console.error('Logging database connection lost'))
  const service = await composePostgresLogging(app, pool, {
    resolveCaller: loggingCaller, resolveProducer: async () => null, decide: loggingDecision, now: loggingClock,
    rules: hostErrorCatalogue.definitions.map(definition => ({ source: loggingSource, code: definition.code, attributes: [], purpose: 'technical-diagnostics' })),
    policyRevision: 'application-test-logging-v1', retentionMs: 86400000, capacity: 10000,
  }, () => pool.end())
  provideHostDiagnosticPublisher(app, service.bindProducer(loggingSource, loggingProducer).submitNormalised)
})
