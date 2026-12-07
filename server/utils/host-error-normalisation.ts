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
} as const satisfies Record<string, ErrorPolicy>

export type HostErrorCode = keyof typeof policies
export const hostErrorCatalogue: Catalogue = {
  schemaVersion: 1, source: 'application-test-template', revision: '2',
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
