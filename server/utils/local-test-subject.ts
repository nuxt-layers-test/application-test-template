import { randomBytes, timingSafeEqual } from 'node:crypto'
import { hostHttpError } from './host-error-normalisation'
import { actors, isInstallationAdministrator, tenantForIdentity } from './acceptance-fixtures'

type RequestEvent = Parameters<typeof getRequestHeader>[0]
type Actor = keyof typeof actors
type Session = { actor: Actor, authenticatedAt: string, expiresAt: number }

const origin = 'http://localhost:3000'
const cookieName = 'nuxt-layers-application-test-session'
const lifetime = 8 * 60 * 60
const sessions = new Map<string, Session>()

export function requireLocalTestToken() {
  const token = process.env.APPLICATION_TEST_TOKEN
  if (!token || !/^[a-f0-9]{64}$/.test(token)) throw new Error('Explicit APPLICATION_TEST_TOKEN required.')
  return token
}

function isActor(value: unknown): value is Actor {
  return typeof value === 'string' && Object.hasOwn(actors, value)
}

// Never trust forwarded host or address headers. Nitro dev transport can omit
// the socket address; the listener itself must remain bound to loopback.
function isLocalDevelopment(event: RequestEvent) {
  if (process.env.NODE_ENV !== 'development' || getRequestHeader(event, 'host') !== new URL(origin).host) return false
  const peer = getRequestIP(event, { xForwardedFor: false })
  return !peer || ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(peer)
}

function sameOrigin(event: RequestEvent) {
  const site = getRequestHeader(event, 'sec-fetch-site')
  return getRequestHeader(event, 'origin') === origin && (!site || site === 'same-origin')
}

function cookieSession(event: RequestEvent) {
  const id = getCookie(event, cookieName)
  if (!id || !/^[a-f0-9]{64}$/.test(id)) return null
  const session = sessions.get(id)
  if (!session) return null
  if (Date.now() >= session.expiresAt) {
    sessions.delete(id)
    return null
  }
  return { id, session }
}

export function resolveLocalTestSession(event: RequestEvent): Session | null {
  if (!isLocalDevelopment(event)) return null
  const token = getRequestHeader(event, 'x-configuration-test-token')
  const actor = getRequestHeader(event, 'x-configuration-test-actor')
  // Preserve the existing acceptance harness. Explicit invalid credentials must
  // never fall through to a valid cookie session.
  if (token !== undefined || actor !== undefined) {
    if (!token || !/^[a-f0-9]{64}$/.test(token) || !timingSafeEqual(Buffer.from(token), Buffer.from(requireLocalTestToken())) || !isActor(actor)) return null
    return { actor, authenticatedAt: new Date().toISOString(), expiresAt: Date.now() }
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(getMethod(event)) && !sameOrigin(event)) return null
  return cookieSession(event)?.session ?? null
}

export function requireLocalSessionMutation(event: RequestEvent) {
  if (!isLocalDevelopment(event) || !sameOrigin(event)) {
    throw hostHttpError('session.origin-forbidden')
  }
}

export function createLocalTestSession(event: RequestEvent, actor: unknown) {
  requireLocalSessionMutation(event)
  const token = getRequestHeader(event, 'x-configuration-test-token')
  if (!token || !/^[a-f0-9]{64}$/.test(token) || !timingSafeEqual(Buffer.from(token), Buffer.from(requireLocalTestToken()))) {
    throw hostHttpError('session.invalid-credentials')
  }
  if (!isActor(actor)) throw hostHttpError('session.invalid-identity')
  const now = Date.now()
  for (const [id, session] of sessions) if (session.expiresAt <= now) sessions.delete(id)
  const previous = cookieSession(event)
  if (previous) sessions.delete(previous.id)
  if (sessions.size >= 256) throw hostHttpError('session.capacity')
  const id = randomBytes(32).toString('hex')
  sessions.set(id, { actor, authenticatedAt: new Date(now).toISOString(), expiresAt: now + lifetime * 1000 })
  // HTTP only because this development listener is loopback HTTP.
  // No Domain attribute; never expose the opaque credential to client JS.
  setCookie(event, cookieName, id, { httpOnly: true, sameSite: 'strict', path: '/', maxAge: lifetime })
  return { actor, synthetic: true as const }
}

export function endLocalTestSession(event: RequestEvent) {
  requireLocalSessionMutation(event)
  const current = cookieSession(event)
  if (current) sessions.delete(current.id)
  deleteCookie(event, cookieName, { httpOnly: true, sameSite: 'strict', path: '/' })
}

export async function resolveLocalTestSubject(event: unknown) {
  const session = resolveLocalTestSession(event as RequestEvent)
  if (!session) return null
  // Synthetic assurance only; the real IAM integration must replace this host adapter.
  return { identityId: actors[session.actor], kind: 'person' as const, assurance: { level: 'aal2' as const, phishingResistant: true, authenticatedAt: session.authenticatedAt } }
}

/** Common synthetic scoped caller provider, shared by independent public contracts. */
export async function resolveLocalScopedCaller(event: RequestEvent) {
  const session = resolveLocalTestSession(event)
  const subjectId = session ? actors[session.actor] : null
  const tenantId = tenantForIdentity(subjectId)
  return session && subjectId && tenantId ? { tenantId, subjectId, assurance: { synthetic: true, authenticatedAt: session.authenticatedAt } } : null
}

/** Explicit host-operation authority for future local capability integrations. */
export async function requireLocalInstallationAdministrator(event: unknown) {
  const subject = await resolveLocalTestSubject(event)
  if (!subject) throw hostHttpError('session.required')
  if (!isInstallationAdministrator(subject.identityId)) throw hostHttpError('session.administrator-required')
  return subject
}

/** Public ordinary-time requests still respect the local-only test host boundary. */
export async function resolveLocalClockViewer(event: RequestEvent) {
  if (!isLocalDevelopment(event)) throw hostHttpError('session.local-required')
  const subject = await resolveLocalTestSubject(event)
  if (!subject && (getRequestHeader(event, 'x-configuration-test-token') !== undefined || getRequestHeader(event, 'x-configuration-test-actor') !== undefined)) {
    throw hostHttpError('session.invalid-credentials')
  }
  return subject
}
