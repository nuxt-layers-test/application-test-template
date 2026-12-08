import { reportHostDiagnostic, reportHostFailure } from '../utils/host-error-normalisation'
import { readDesktopUtc } from '../utils/desktop-utc'
import { qualifiedDesktopUtcReading } from '../utils/desktop-utc-reading'
import { requireLocalInstallationAdministrator } from '../utils/local-test-subject'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try { await requireLocalInstallationAdministrator(event) }
  catch (error) { throw await reportHostFailure(event, error) }
  const reading = qualifiedDesktopUtcReading(await readDesktopUtc())
  if (!reading) throw await reportHostDiagnostic(event, 'utc.assurance.unavailable')
  return reading
})
