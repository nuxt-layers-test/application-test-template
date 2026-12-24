import { hostHttpError, defineHostOperation } from '../utils/host-error-normalisation'
import { readDesktopUtc } from '../utils/desktop-utc'
import { qualifiedDesktopUtcReading } from '../utils/desktop-utc-reading'
import { requireLocalInstallationAdministrator } from '../utils/local-test-subject'

export default defineHostOperation(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  await requireLocalInstallationAdministrator(event)
  const reading = qualifiedDesktopUtcReading(await readDesktopUtc())
  if (!reading) throw hostHttpError('utc.assurance.unavailable')
  return reading
})
