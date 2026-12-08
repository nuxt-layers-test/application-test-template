import { reportHostDiagnostic, reportHostFailure } from '../utils/host-error-normalisation'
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
  const answer = await readConfigurationForViewer(target).catch(async error => {
    await reportHostDiagnostic(event, 'clock.configuration.unavailable', error)
    // Ordinary time remains available without Configuration; never substitute another viewer's preferences.
    return null
  })
  if (answer && Object.keys(answer.values).some(key => key.startsWith('clock.'))) {
    try { return readClockDiagnosticSample({ preferences: preferences(answer.values) }) }
    catch (error) { throw await reportHostDiagnostic(event, 'clock.sample.unavailable', error) }
  }
  // Explicitly labelled clock-defaults, never a fallback for required UTC.
  try { return readClockDiagnosticSample() }
  catch (error) { throw await reportHostDiagnostic(event, 'clock.sample.unavailable', error) }
})
