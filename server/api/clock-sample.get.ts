import { readClockDiagnosticSample } from '@nuxt-layers/clock/diagnostics-server'
import { preferences } from '../../shared/clock-preferences'
import { groupA, tenantA } from '../utils/acceptance-fixtures'
import { resolveLocalTestSubject } from '../utils/local-test-subject'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const subject = await resolveLocalTestSubject(event)
  if (!subject) throw createError({ statusCode: 401, statusMessage: 'Local test session required' })
  const answer = await readConfigurationForViewer({ subject, tenantId: tenantA, groupId: groupA })
  if (!answer) throw createError({ statusCode: 403, statusMessage: 'Configuration context unavailable' })
  return readClockDiagnosticSample({ preferences: preferences(answer.values) })
})
