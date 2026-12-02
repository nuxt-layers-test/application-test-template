import { endLocalTestSession } from '../utils/local-test-subject'

export default defineEventHandler(event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  endLocalTestSession(event)
  return { actor: null, synthetic: true as const }
})
