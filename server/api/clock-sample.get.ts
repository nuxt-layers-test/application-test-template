import { loggedHostHttpError, reportHostFailure } from '../utils/host-logging'
import { readClockDiagnosticSample } from '@nuxt-layers/clock/diagnostics-server'
import { preferences } from '../../shared/clock-preferences'
import { actors, groupA, tenantA, groupB, tenantB, isInstallationAdministrator } from '../utils/acceptance-fixtures'
import { resolveLocalClockViewer } from '../utils/local-test-subject'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const subject = await resolveLocalClockViewer(event).catch(async error => { throw await reportHostFailure(event, error) })
  // Anonymous viewers never receive member-visible preferences.
  const target = !subject || isInstallationAdministrator(subject.identityId)
    ? { subject, tenantId: null }
    : subject.identityId === actors.outsider
      ? { subject, tenantId: tenantB, groupId: groupB }
      : { subject, tenantId: tenantA, groupId: groupA }
  try {
    const answer = await readConfigurationForViewer(target)
    if (answer && Object.keys(answer.values).some(key => key.startsWith('clock.'))) {
      return readClockDiagnosticSample({ preferences: preferences(answer.values) })
    }
  } catch (error) {
    await loggedHostHttpError(event, 'clock.configuration.unavailable', error)
    // Ordinary time remains available without Configuration; never substitute
    // another viewer's protected preferences.
  }
  // Explicitly labelled clock-defaults, never a fallback for required UTC.
  try { return readClockDiagnosticSample() }
  catch (error) { throw await loggedHostHttpError(event, 'clock.sample.unavailable', error) }
})
