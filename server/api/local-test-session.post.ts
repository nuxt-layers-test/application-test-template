import { loggedHostHttpError } from '../utils/host-logging'
import { createLocalTestSession, requireLocalSessionMutation } from '../utils/local-test-subject'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  requireLocalSessionMutation(event)
  if (!/^application\/json(?:\s*;|$)/i.test(getRequestHeader(event, 'content-type') ?? '')) {
    throw await loggedHostHttpError(event, 'session.json-required')
  }
  let body: { actor?: unknown } | null
  try { body = await readBody<{ actor?: unknown } | null>(event) }
  catch (error) { throw await loggedHostHttpError(event, 'session.invalid-body', error) }
  return createLocalTestSession(event, body?.actor)
})
