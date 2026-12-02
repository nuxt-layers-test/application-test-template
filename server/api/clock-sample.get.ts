import { readClockDiagnosticSample } from '@nuxt-layers/clock/diagnostics-server'
import { ConfigurationFailure, CONFIGURATION_ERROR_STATUS } from '@nuxt-layers/configuration/contracts'
import { preferences } from '../../shared/clock-preferences'
import { groupA, tenantA, isInstallationAdministrator } from '../utils/acceptance-fixtures'
import { resolveLocalTestSubject } from '../utils/local-test-subject'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const subject = await resolveLocalTestSubject(event)
  if (!subject) throw createError({ statusCode: 401, statusMessage: 'Local test session required' })
  try {
    const answer = await readConfigurationForViewer(isInstallationAdministrator(subject.identityId)
      ? { subject, tenantId: null }
      : { subject, tenantId: tenantA, groupId: groupA })
    if (!answer) throw new ConfigurationFailure('unavailable')
    return readClockDiagnosticSample({ preferences: preferences(answer.values) })
  } catch (error) {
    throw createError({ statusCode: error instanceof ConfigurationFailure ? CONFIGURATION_ERROR_STATUS[error.code] : 503, statusMessage: 'Configuration context unavailable' })
  }
})
