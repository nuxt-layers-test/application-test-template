import { reportHostDiagnostic, reportHostFailure } from '../utils/host-error-normalisation'
import { createLocalTestSession, requireLocalSessionMutation } from '../utils/local-test-subject'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try { requireLocalSessionMutation(event) }
  catch (error) { throw await reportHostFailure(event, error) }
  if (!/^application\/json(?:\s*;|$)/i.test(getRequestHeader(event, 'content-type') ?? '')) {
    throw await reportHostDiagnostic(event, 'session.json-required')
  }
  let body: { actor?: unknown } | null
  try { body = await readBody<{ actor?: unknown } | null>(event) }
  catch (error) { throw await reportHostDiagnostic(event, 'session.invalid-body', error) }
  try { return createLocalTestSession(event, body?.actor) }
  catch (error) { throw await reportHostFailure(event, error) }
})
