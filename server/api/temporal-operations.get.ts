import { join } from 'node:path'
import { desktopProvider } from '@nuxt-layers/temporal-gateway/temporal'
import { requireLocalInstallationAdministrator } from '../utils/local-test-subject'
import { readDesktopUtc } from '../utils/desktop-utc'
import { qualifiedDesktopUtcReading } from '../utils/desktop-utc-reading'
import type { TemporalOperations } from '../../shared/temporal-operations'

const owner = 'application-test-template'
const queue = 'application-test-template-operations'
const revision = '3a17e296e98c961bd0155031f148dcb6e7cec029'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  await requireLocalInstallationAdministrator(event)
  const response: TemporalOperations = {
    state: 'not-configured', namespace: 'nl-' + owner, adapterRevision: revision,
    observedAt: null, source: 'temporal-provider',
    queue: { name: queue, state: 'unknown' },
    inventory: { state: 'unknown', executions: null, schedules: null, coverage: 'unavailable' },
  }
  if (process.platform !== 'win32' || !process.env.LOCALAPPDATA) return response
  const provider = desktopProvider({
    owner, role: 'Reader', timeoutMs: 5000,
    directory: join(process.env.LOCALAPPDATA, 'NuxtLayers/development/temporal-security/consumers', owner + '-reader'),
  })
  try {
    await provider.readiness()
    const [pollers, inventory] = await Promise.all([provider.inspectQueue(queue), provider.inventory()])
    response.queue = { name: queue, ...pollers }
    response.inventory = inventory
    response.state = pollers.state === 'observed' && inventory.state === 'observed' ? 'ready' : 'degraded'
  } catch { response.state = 'degraded' }
  finally { await provider.close() }
  response.observedAt = qualifiedDesktopUtcReading(await readDesktopUtc())?.instant ?? null
  return response
})
