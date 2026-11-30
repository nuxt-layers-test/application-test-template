import { useRequiredServerClock } from '@nuxt-layers/clock/server'
import { readDesktopUtc, requiredDesktopUtcProvider } from '../utils/desktop-utc'
import { resolveLocalTestSubject } from '../utils/local-test-subject'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  if (!await resolveLocalTestSubject(event)) throw createError({ statusCode: 401, statusMessage: 'Local test session required' })
  const { status, evidence } = await readDesktopUtc()
  if (status !== 'publisher-reports-trusted' || !evidence) throw createError({ statusCode: 503, statusMessage: 'Current UTC assurance unavailable' })
  try {
    return { instant: useRequiredServerClock(requiredDesktopUtcProvider(evidence)).now(), assurance: 'desktop-policy-qualified' as const,
      policyRevision: evidence.appliedPolicyRevision, observedAt: evidence.observedAt, validUntil: evidence.validUntil, uncertaintyMilliseconds: evidence.uncertaintyMilliseconds }
  } catch { throw createError({ statusCode: 503, statusMessage: 'Current UTC assurance unavailable' }) }
})
