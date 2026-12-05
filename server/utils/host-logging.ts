import { getLogging } from '@nuxt-layers/logging/nuxt/server'
import type { Caller, Producer, AccessResource } from '@nuxt-layers/logging'
import { actors } from './acceptance-fixtures'
import { resolveLocalTestSession } from './local-test-subject'
import { hostErrorProjection, type HostErrorCode } from './host-error-normalisation'
import { loggingSource, loggingTenant } from '../../shared/logging-scope'

type Event = Parameters<typeof getRequestHeader>[0]
const producers = new WeakMap<Event, Producer>()
export async function loggingCaller(event: Event): Promise<Caller | null> {
  const session = resolveLocalTestSession(event)
  if (!session) return null
  const tenantId = loggingTenant(session.actor)
  return tenantId ? { tenantId, subjectId: actors[session.actor], assurance: { synthetic: true, authenticatedAt: session.authenticatedAt } } : null
}
export async function loggingProducer(event: Event) { return producers.get(event) ?? null }

export async function loggingDecision(caller: Caller, action: string, resource: AccessResource) {
  const actor = Object.keys(actors).find(key => actors[key as keyof typeof actors] === caller.subjectId)
  const scoped = !!actor && loggingTenant(actor) === caller.tenantId && resource.tenantId === caller.tenantId && resource.source === loggingSource
  const read = ['logging.read', 'logging.delivery.read', 'logging.health.read', 'logging.health.scope.read', 'logging.policy.read'].includes(action)
  const allowed = scoped && (action === 'logging.submit' || (read && (actor !== 'reader' || action === 'logging.read')))
  return { allowed, reason: allowed ? 'synthetic-scoped-access' : 'denied' }
}

/** Explicit source-owned error boundary; browser input cannot register a producer.
 * Failure of diagnostics never changes the original HTTP outcome. */
export async function loggedHostHttpError(event: Event, code: HostErrorCode, raw?: unknown) {
  const { error, diagnostic } = hostErrorProjection(code, raw)
  try {
    const caller = await loggingCaller(event)
    const service = getLogging(useNitroApp())
    if (caller && service) {
      producers.set(event, { ...caller, source: loggingSource })
      try { await service.submitNormalised(event, diagnostic, new Date().toISOString()) }
      finally { producers.delete(event) }
    }
  } catch { /* no recursive Logging or raw exception output */ }
  return error
}
