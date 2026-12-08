import { defineHostOperation, observeHostDiagnostic } from '../utils/host-error-normalisation'
import { join } from 'node:path'
import { desktopProvider } from '@nuxt-layers/temporal-gateway/temporal/client'
import { observeTemporalOperations } from '@nuxt-layers/temporal-gateway/nuxt/server'
import { requireLocalInstallationAdministrator } from '../utils/local-test-subject'
import { qualifiedClock } from '../utils/desktop-utc-reading'

const owner = 'application-test-template'
const queue = 'application-test-template-operations'
const revision = 'fc19fa3cc808fc3b104f8ba1e5e9cb2e0d77f7f8'

export default defineHostOperation(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  await requireLocalInstallationAdministrator(event)
  const local = process.platform === 'win32' ? process.env.LOCALAPPDATA : undefined
  const result = await observeTemporalOperations({
    namespace: 'nl-' + owner, queue, adapterRevision: revision, clock: qualifiedClock,
    reader: local ? () => desktopProvider({
      owner, role: 'Reader', timeoutMs: 5000, clock: qualifiedClock,
      directory: join(local, 'NuxtLayers/development/temporal-security/consumers', owner + '-reader'),
    }) : null,
  }).catch(async error=>{await observeHostDiagnostic(event,'temporal.provider.unavailable');throw error})
  if(result.state!=='ready')await observeHostDiagnostic(event,'temporal.provider.unavailable')
  return result
})
