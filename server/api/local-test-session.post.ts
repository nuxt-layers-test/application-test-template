import { hostHttpError, defineHostOperation } from '../utils/host-error-normalisation'
import { createLocalTestSession, requireLocalSessionMutation } from '../utils/local-test-subject'

export default defineHostOperation(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  requireLocalSessionMutation(event)
  if (!/^application\/json(?:\s*;|$)/i.test(getRequestHeader(event, 'content-type') ?? '')) {
    throw hostHttpError('session.json-required')
  }
  let body: { actor?: unknown } | null
  try { body = await readBody<{ actor?: unknown } | null>(event) }
  catch (error) { throw hostHttpError('session.invalid-body', error) }
  return createLocalTestSession(event, body?.actor)
})
