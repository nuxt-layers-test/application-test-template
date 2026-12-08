import type { Caller, Producer, AccessResource } from '@nuxt-layers/logging'
import { actors, installationTenant } from './acceptance-fixtures'
import { resolveLocalTestSession } from './local-test-subject'
import { loggingSource, loggingTenant } from '../../shared/logging-scope'

type Event = Parameters<typeof getRequestHeader>[0]
// An unauthenticated failure has no tenant or subject authority. This private
// source identity may submit only installation-scoped technical diagnostics.
const installationProducer: Producer = Object.freeze({ tenantId: installationTenant, subjectId: null, assurance: null, source: loggingSource })
export async function loggingCaller(event: Event): Promise<Caller | null> {
  const session = resolveLocalTestSession(event)
  if (!session) return null
  const tenantId = loggingTenant(session.actor)
  return tenantId ? { tenantId, subjectId: actors[session.actor], assurance: { synthetic: true, authenticatedAt: session.authenticatedAt } } : null
}
/** Server-owned execution resolution; never accept a tenant or source from a request body. */
export async function loggingProducer(event: Event | null): Promise<Producer> {
  const origin = event && getRequestHeader(event, 'origin')
  const caller = !event || origin && origin !== 'http://localhost:3000' ? null : await loggingCaller(event)
  return caller ? { ...caller, source: loggingSource } : installationProducer
}
export async function loggingDecision(caller: Caller, action: string, resource: AccessResource) {
  if (caller === installationProducer) {
    const allowed = action === 'logging.submit' && resource.tenantId === installationTenant && resource.source === loggingSource
    return { allowed, reason: allowed ? 'trusted-host-source' : 'denied' }
  }
  const actor = Object.keys(actors).find(key => actors[key as keyof typeof actors] === caller.subjectId)
  const scoped = !!actor && loggingTenant(actor) === caller.tenantId && resource.tenantId === caller.tenantId && resource.source === loggingSource
  const read = ['logging.read', 'logging.delivery.read', 'logging.health.read', 'logging.health.scope.read', 'logging.policy.read'].includes(action)
  const allowed = scoped && (action === 'logging.submit' || (read && (actor !== 'reader' || action === 'logging.read')))
  return { allowed, reason: allowed ? 'synthetic-scoped-access' : 'denied' }
}
