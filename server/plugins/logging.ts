import { composePostgresLogging } from '@nuxt-layers/logging/nuxt/server'
import { ownerPool } from '../utils/owner-connection'
import { loggingDecision, loggingProducer } from '../utils/host-logging'
import { resolveLocalScopedCaller } from '../utils/local-test-subject'
import { technicalClock } from '../utils/desktop-utc-reading'
import { hostErrorCatalogue, provideHostDiagnosticPublisher } from '../utils/host-error-normalisation'

export default defineNitroPlugin(async app => {
  if (process.env.NODE_ENV !== 'development') throw new Error('Local Logging composition is development-only.')
  const { pool } = ownerPool('runtime', 'logging')
  pool.on('error', () => console.error('Logging database connection lost'))
  const service = await composePostgresLogging(app, pool, {
    resolveCaller: resolveLocalScopedCaller, resolveProducer: async () => null, decide: loggingDecision, now: technicalClock,
    rules: hostErrorCatalogue.definitions.map(definition => ({ source: hostErrorCatalogue.source, code: definition.code, attributes: [], purpose: 'technical-diagnostics' })),
    policyRevision: 'application-test-logging-v1', retentionMs: 86400000, capacity: 10000,
  }, () => pool.end())
  provideHostDiagnosticPublisher(app, service.bindProducer(hostErrorCatalogue.source, loggingProducer).submitNormalised)
})
