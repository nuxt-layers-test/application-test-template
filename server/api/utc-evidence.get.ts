import { readDesktopUtc } from '../utils/desktop-utc'
import { resolveLocalTestSubject } from '../utils/local-test-subject'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  if (!await resolveLocalTestSubject(event)) throw createError({ statusCode: 401, statusMessage: 'Local test session required' })
  const { status, evidence } = await readDesktopUtc()
  if (!evidence) return { status, evidence: null }
  const { state, appliedSource, witnessSource, witnessAuthentication, offsetMilliseconds, containerOffsetMilliseconds, uncertaintyMilliseconds, observedAt, validUntil } = evidence
  return { status, evidence: { state, appliedSource, witnessSource, witnessAuthentication, offsetMilliseconds, containerOffsetMilliseconds, uncertaintyMilliseconds, observedAt, validUntil } }
})
