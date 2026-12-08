import type { Caller, Producer, AccessResource } from '@nuxt-layers/logging'
import { actors, installationTenant, tenantForIdentity } from './acceptance-fixtures'
import { resolveLocalScopedCaller } from './local-test-subject'
import { hostErrorCatalogue } from './host-error-normalisation'

type Event = Parameters<typeof getRequestHeader>[0]
const source = hostErrorCatalogue.source
const installationProducer: Producer = Object.freeze({ tenantId: installationTenant, subjectId: null, assurance: null, source })
export async function loggingProducer(event: Event | null): Promise<Producer> {
  const origin = event && getRequestHeader(event, 'origin')
  const caller = !event || origin && origin !== 'http://localhost:3000' ? null : await resolveLocalScopedCaller(event)
  return caller ? { ...caller, source } : installationProducer
}
export async function loggingDecision(caller: Caller, action: string, resource: AccessResource) {
  const scoped = resource.source === source && resource.tenantId === caller.tenantId
  const read = ['logging.read', 'logging.delivery.read', 'logging.health.read', 'logging.health.scope.read', 'logging.policy.read'].includes(action)
  const allowed = scoped && (caller === installationProducer
    ? caller.tenantId === installationTenant && action === 'logging.submit'
    : tenantForIdentity(caller.subjectId) === caller.tenantId && (action === 'logging.submit' || (read && (caller.subjectId !== actors.reader || action === 'logging.read'))))
  return { allowed, reason: allowed ? 'synthetic-scoped-access' : 'denied' }
}
