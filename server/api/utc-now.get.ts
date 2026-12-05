import { loggedHostHttpError } from '../utils/host-logging'
import { readDesktopUtc } from '../utils/desktop-utc'
import { qualifiedDesktopUtcReading } from '../utils/desktop-utc-reading'
import { requireLocalInstallationAdministrator } from '../utils/local-test-subject'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  await requireLocalInstallationAdministrator(event)
  const reading = qualifiedDesktopUtcReading(await readDesktopUtc())
  if (!reading) throw await loggedHostHttpError(event, 'utc.assurance.unavailable')
  return reading
})
