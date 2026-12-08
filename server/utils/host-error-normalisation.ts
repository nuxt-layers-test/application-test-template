import { randomUUID } from 'node:crypto'
import { normaliseError, type Catalogue, type Category, type Retry, type Outcome } from '@nuxt-layers/error-normalisation'

type ErrorPolicy = { status: number; message: string; category: Category; retry: Retry; outcome: Outcome }
const policies = {
  'session.origin-forbidden': { status: 403, message: 'Local same-origin development request required', category: 'forbidden', retry: 'no', outcome: 'rejected' },
  'session.invalid-identity': { status: 400, message: 'Unknown synthetic identity', category: 'invalid', retry: 'no', outcome: 'rejected' },
  'session.capacity': { status: 503, message: 'Local session capacity reached; restart development server', category: 'unavailable', retry: 'conditional', outcome: 'unknown' },
  'session.required': { status: 401, message: 'Local test session required', category: 'unauthenticated', retry: 'conditional', outcome: 'rejected' },
  'session.administrator-required': { status: 403, message: 'Installation administrator required', category: 'forbidden', retry: 'no', outcome: 'rejected' },
  'session.local-required': { status: 403, message: 'Local development request required', category: 'forbidden', retry: 'no', outcome: 'rejected' },
  'session.invalid-credentials': { status: 401, message: 'Invalid local test credentials', category: 'unauthenticated', retry: 'conditional', outcome: 'rejected' },
  'session.json-required': { status: 415, message: 'JSON required', category: 'invalid', retry: 'no', outcome: 'rejected' },
  'session.invalid-body': { status: 400, message: 'Invalid JSON body', category: 'invalid', retry: 'no', outcome: 'rejected' },
  'utc.assurance.unavailable': { status: 503, message: 'Current UTC assurance unavailable', category: 'unavailable', retry: 'conditional', outcome: 'failed' },
  'clock.configuration.unavailable': { status: 503, message: 'Clock configuration unavailable', category: 'unavailable', retry: 'conditional', outcome: 'failed' },
  'clock.sample.unavailable': { status: 503, message: 'Clock sample unavailable', category: 'unavailable', retry: 'conditional', outcome: 'failed' },
  'configuration.database.unavailable': { status: 503, message: 'Configuration database unavailable', category: 'unavailable', retry: 'conditional', outcome: 'unknown' },
  'message-queue.access.required': { status: 401, message: 'Local session required', category: 'unauthenticated', retry: 'conditional', outcome: 'rejected' },
  'message-queue.access.denied': { status: 403, message: 'Message Queue access denied', category: 'forbidden', retry: 'no', outcome: 'rejected' },
  'message-queue.configuration.unavailable': { status: 503, message: 'Message Queue configuration unavailable', category: 'unavailable', retry: 'conditional', outcome: 'failed' },
  'message-queue.provider.unavailable': { status: 503, message: 'Message Queue provider unavailable', category: 'unavailable', retry: 'conditional', outcome: 'unknown' },
  'temporal.provider.unavailable': { status: 503, message: 'Temporal operations unavailable', category: 'unavailable', retry: 'conditional', outcome: 'unknown' },
  'audit.access.required': { status: 401, message: 'Local session required', category: 'unauthenticated', retry: 'conditional', outcome: 'rejected' },
  'audit.provider.unavailable': { status: 503, message: 'Audit operation unavailable', category: 'unavailable', retry: 'conditional', outcome: 'unknown' },
} as const satisfies Record<string, ErrorPolicy>

export type HostErrorCode = keyof typeof policies
export const hostErrorCatalogue: Catalogue = {
  schemaVersion: 1, source: 'application-test-template', revision: '3',
  definitions: Object.entries(policies).map(([code, policy]) => ({
    inputCode: code, code, category: policy.category, messageKey: 'application.error.' + code,
    retry: policy.retry, severity: policy.status >= 500 ? 'error' : 'warning',
  })),
}

/** Only source-owned call sites choose a code. No exception properties cross this boundary. */
const ownedErrors = new WeakMap<object, HostErrorCode>()
export function hostErrorCode(error: unknown): HostErrorCode | undefined {
  return error !== null && typeof error === 'object' ? ownedErrors.get(error) : undefined
}

export function hostErrorProjection(code: HostErrorCode, raw?: unknown, correlation?: string) {
  const policy = policies[code]
  const result = normaliseError(raw, code, hostErrorCatalogue, { outcome: policy.outcome, correlation }, { publicCode: true, diagnostic: true, correlation: true })
  const error = createError({ statusCode: policy.status, statusMessage: policy.message, data: result.public })
  ownedErrors.set(error, code)
  return { diagnostic: result.diagnostic, error }
}

export function hostHttpError(code: HostErrorCode, raw?: unknown) {
  return hostErrorProjection(code, raw).error
}

// Source-owned publication is a structural port: this module knows no Logging implementation.
type RequestEvent = Parameters<typeof getRequestHeader>[0]
type PublishDiagnostic = (context: RequestEvent | null, projection: unknown, occurrenceTime: string) => Promise<unknown>
const publishers = new WeakMap<object, PublishDiagnostic>()
export function provideHostDiagnosticPublisher(app: object, publish: PublishDiagnostic) {
  if (publishers.has(app)) throw new Error('Host diagnostic publisher already composed')
  publishers.set(app, publish)
}

/** Preserve the source-owned public error independently of diagnostic delivery. */
export async function reportHostDiagnostic(event: RequestEvent | null, code: HostErrorCode, raw?: unknown, app?: object) {
  const { error, diagnostic } = hostErrorProjection(code, raw, randomUUID())
  try { await publishers.get(app ?? useNitroApp())?.(event, diagnostic, new Date().toISOString()) }
  catch { /* never recurse or emit raw exception details */ }
  return error
}

export async function reportHostFailure(event: RequestEvent, error: unknown) {
  const code = hostErrorCode(error)
  if (code) await reportHostDiagnostic(event, code)
  return error
}
