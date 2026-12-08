import { reportHostDiagnostic } from '../utils/host-error-normalisation'
import { installationGroup, directory, tenants, governance, access } from '../utils/acceptance-fixtures'
import { ownerPool } from '../utils/owner-connection'
import { requireLocalTestToken, resolveLocalTestSubject } from '../utils/local-test-subject'
import { declarations } from '../../shared/clock-preferences'
import { messageQueueDeclarations } from '../../shared/message-queue-policy'

export default defineNitroPlugin(async nitro => {
  requireLocalTestToken()
  const { pool, schema, role } = ownerPool('runtime')
  pool.on('error', () => {
    console.error('Application test database connection lost')
    void reportHostDiagnostic(null, 'configuration.database.unavailable', undefined, nitro).catch(() => {})
  })
  try {
    await composeConfiguration({ database: { dialect: 'postgres', pool, schema, runtimeRole: role },
      directory, tenants, governance, access, platformGroupId: installationGroup, catalogue: [...declarations, ...messageQueueDeclarations],
      deployment: { 'site.name': 'Nuxt Layers Test' }, subjectResolver: { resolve: resolveLocalTestSubject } })
  } catch (error) { await pool.end(); throw error }
  nitro.hooks.hook('close', () => pool.end())
})
