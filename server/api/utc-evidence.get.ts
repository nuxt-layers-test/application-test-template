import { readDesktopUtc } from '../utils/desktop-utc'
import { qualifiedDesktopUtcReading } from '../utils/desktop-utc-reading'
import { resolveLocalTestSubject } from '../utils/local-test-subject'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  if (!await resolveLocalTestSubject(event)) throw createError({ statusCode: 401, statusMessage: 'Local test session required' })
  const snapshot = await readDesktopUtc()
  const { status, evidence } = snapshot
  const reading = qualifiedDesktopUtcReading(snapshot)
  const checkedAt = new Date().toISOString()
  if (!evidence) return { status, evidence: null, reading: null, checkedAt }
  const { state, reason, appliedPolicyRevision, appliedSource, nativeAuthentication, witnessSource, witnessAuthentication, offsetMilliseconds, containerOffsetMilliseconds, uncertaintyMilliseconds, observedAt, validUntil } = evidence
  return { status: status === 'publisher-reports-trusted' && !reading ? 'not-currently-trusted' as const : status,
    evidence: { state, reason, appliedPolicyRevision, appliedSource, nativeAuthentication, witnessSource, witnessAuthentication, offsetMilliseconds, containerOffsetMilliseconds, uncertaintyMilliseconds, observedAt, validUntil }, reading, checkedAt }
})
