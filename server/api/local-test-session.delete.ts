import { defineHostOperation } from '../utils/host-error-normalisation'
import { endLocalTestSession } from '../utils/local-test-subject'

export default defineHostOperation(async event => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  endLocalTestSession(event)
  return { actor: null, synthetic: true as const }
})
