import { join } from 'node:path'
import { desktopProvider } from '@nuxt-layers/temporal-gateway/temporal/client'
import { observeTemporalOperations } from '@nuxt-layers/temporal-gateway/nuxt/server'
import { requireLocalInstallationAdministrator } from '../utils/local-test-subject'
import { qualifiedClock } from '../utils/desktop-utc-reading'

const owner = 'application-test-template'
const queue = 'application-test-template-operations'
const revision = '8bbeb3eff5245452f6758277bd4bad746712f909'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  await requireLocalInstallationAdministrator(event)
  const local = process.platform === 'win32' ? process.env.LOCALAPPDATA : undefined
  return observeTemporalOperations({
    namespace: 'nl-' + owner, queue, adapterRevision: revision, clock: qualifiedClock,
    reader: local ? () => desktopProvider({
      owner, role: 'Reader', timeoutMs: 5000, clock: qualifiedClock,
      directory: join(local, 'NuxtLayers/development/temporal-security/consumers', owner + '-reader'),
    }) : null,
  })
})
