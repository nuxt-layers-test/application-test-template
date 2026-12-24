import { defineHostOperation, observeHostDiagnostic } from '../utils/host-error-normalisation'
import { readDesktopUtc } from '../utils/desktop-utc'
import { qualifiedDesktopUtcReading } from '../utils/desktop-utc-reading'
import { requireLocalInstallationAdministrator } from '../utils/local-test-subject'

export default defineHostOperation(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  await requireLocalInstallationAdministrator(event)
  const snapshot = await readDesktopUtc()
  const { status, evidence } = snapshot
  const reading = qualifiedDesktopUtcReading(snapshot)
  if (!reading) await observeHostDiagnostic(event,'utc.assurance.unavailable')
  const checkedAt = new Date().toISOString()
  if (!evidence) return { status, evidence: null, reading: null, checkedAt }
  const { state, reason, appliedPolicyRevision, appliedSource, nativeAuthentication, witnessSource, witnessAuthentication, offsetMilliseconds, containerOffsetMilliseconds, uncertaintyMilliseconds, observedAt, validUntil } = evidence
  return { status: status === 'publisher-reports-trusted' && !reading ? 'not-currently-trusted' as const : status,
    evidence: { state, reason, appliedPolicyRevision, appliedSource, nativeAuthentication, witnessSource, witnessAuthentication, offsetMilliseconds, containerOffsetMilliseconds, uncertaintyMilliseconds, observedAt, validUntil }, reading, checkedAt }
})
