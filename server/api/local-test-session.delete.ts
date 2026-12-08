import { reportHostFailure } from '../utils/host-error-normalisation'
import { endLocalTestSession } from '../utils/local-test-subject'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try { endLocalTestSession(event) }
  catch (error) { throw await reportHostFailure(event, error) }
  return { actor: null, synthetic: true as const }
})
