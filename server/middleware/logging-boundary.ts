import { resolveLocalTestSession } from '../utils/local-test-subject'

let minute = -1, total = 0
const perActor = new Map<string, number>()
export default defineEventHandler(event => {
  if (getRequestURL(event).pathname !== '/api/logging/operation') return
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const current = Math.floor(Date.now() / 60000)
  if (current !== minute) { minute = current; total = 0; perActor.clear() }
  if (++total > 600) throw createError({ statusCode: 429 })
  const caller = resolveLocalTestSession(event)
  if (!caller) throw createError({ statusCode: 401 })
  const count = (perActor.get(caller.actor) ?? 0) + 1
  perActor.set(caller.actor, count)
  if (count > 120) throw createError({ statusCode: 429 })
  // The artefact's operation handler separately enforces exact Origin, JSON,
  // request marker, declared size and actual body size before dispatch.
})
