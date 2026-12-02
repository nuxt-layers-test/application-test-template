import { createLocalTestSession, requireLocalSessionMutation } from '../utils/local-test-subject'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  requireLocalSessionMutation(event)
  if (!/^application\/json(?:\s*;|$)/i.test(getRequestHeader(event, 'content-type') ?? '')) {
    throw createError({ statusCode: 415, statusMessage: 'JSON required' })
  }
  const body = await readBody<{ actor?: unknown } | null>(event)
  return createLocalTestSession(event, body?.actor)
})
