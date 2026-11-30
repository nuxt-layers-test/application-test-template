import { timingSafeEqual } from 'node:crypto'
import { actors } from './acceptance-fixtures'

export function requireLocalTestToken() {
  const token = process.env.APPLICATION_TEST_TOKEN
  if (!token || !/^[a-f0-9]{64}$/.test(token)) throw new Error('Explicit APPLICATION_TEST_TOKEN required.')
  return token
}

export async function resolveLocalTestSubject(event: unknown) {
  const request = event as Parameters<typeof getRequestHeader>[0]
  const token = getRequestHeader(request, 'x-configuration-test-token')
  const actor = getRequestHeader(request, 'x-configuration-test-actor')
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(getRequestIP(request, { xForwardedFor: false }) ?? '')) return null
  if (!token || !/^[a-f0-9]{64}$/.test(token) || !timingSafeEqual(Buffer.from(token), Buffer.from(requireLocalTestToken()))) return null
  if (!actor || !Object.hasOwn(actors, actor)) return null
  // Synthetic assurance only, in this explicitly token-gated loopback test host.
  return { identityId: actors[actor as keyof typeof actors], kind: 'person' as const, assurance: { level: 'aal2' as const, phishingResistant: true, authenticatedAt: new Date().toISOString() } }
}
