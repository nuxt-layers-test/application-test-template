import { resolveLocalTestSession } from '../utils/local-test-subject'

export default defineEventHandler(event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const session = resolveLocalTestSession(event)
  return { actor: session?.actor ?? null, synthetic: true as const }
})
