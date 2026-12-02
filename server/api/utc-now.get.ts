import { readDesktopUtc } from '../utils/desktop-utc'
import { qualifiedDesktopUtcReading } from '../utils/desktop-utc-reading'
import { resolveLocalTestSubject } from '../utils/local-test-subject'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  if (!await resolveLocalTestSubject(event)) throw createError({ statusCode: 401, statusMessage: 'Local test session required' })
  const reading = qualifiedDesktopUtcReading(await readDesktopUtc())
  if (!reading) throw createError({ statusCode: 503, statusMessage: 'Current UTC assurance unavailable' })
  return reading
})
