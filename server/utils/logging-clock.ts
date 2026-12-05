import { readFileSync } from 'node:fs'
import { hostname } from 'node:os'
import { join } from 'node:path'
import { useRequiredServerClock } from '@nuxt-layers/clock/server'
import { parseDesktopUtc, qualifiesDesktopUtc, requiredDesktopUtcProvider } from './desktop-utc'

/** Logging's published clock port is synchronous; requalify the protected evidence
 * at each reading. Ordinary technical time is explicitly unknown without evidence. */
export function loggingClock(): { instant: string; quality: 'verified' | 'unknown' } {
  try {
    if (process.platform === 'win32' && process.env.ProgramData) {
      const evidence = parseDesktopUtc(JSON.parse(readFileSync(join(process.env.ProgramData, 'NuxtLayers-UTC', 'consumer', 'status.json'), 'utf8')))
      if (qualifiesDesktopUtc(evidence, Date.now(), hostname())) return { instant: useRequiredServerClock(requiredDesktopUtcProvider(evidence)).now(), quality: 'verified' }
    }
  } catch { /* no qualification claim when evidence is absent or invalid */ }
  return { instant: new Date().toISOString(), quality: 'unknown' }
}
