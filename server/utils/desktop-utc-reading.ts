import { useRequiredServerClock } from '@nuxt-layers/clock/server'
import { readDesktopUtc, requiredDesktopUtcProvider } from './desktop-utc'

/** Obtain the required Clock reading from exactly the evidence being displayed. */
export function qualifiedDesktopUtcReading(snapshot: Awaited<ReturnType<typeof readDesktopUtc>>) {
  const { status, evidence } = snapshot
  if (status !== 'publisher-reports-trusted' || !evidence) return null
  try {
    return {
      instant: useRequiredServerClock(requiredDesktopUtcProvider(evidence)).now(),
      assurance: 'desktop-policy-qualified' as const,
      policyRevision: evidence.appliedPolicyRevision,
      observedAt: evidence.observedAt,
      validUntil: evidence.validUntil,
      uncertaintyMilliseconds: evidence.uncertaintyMilliseconds,
    }
  } catch { return null }
}

/** Host-composed Clock port for security-sensitive server consumers. Requalify on every reading. */
export const qualifiedClock = Object.freeze({
  async now(): Promise<string | null> {
    return qualifiedDesktopUtcReading(await readDesktopUtc())?.instant ?? null
  },
})

