import assert from 'node:assert/strict'
export const origin = 'http://localhost:3000'
export const source = 'application-test-template'
export const tenant = { admin: '01900000-0000-7000-8000-00000000000b', alice: '01900000-0000-7000-8000-000000000003', outsider: '01900000-0000-7000-8000-000000000004' }
export const headers = actor => ({ ...(actor ? { 'x-configuration-test-token': process.env.APPLICATION_TEST_TOKEN, 'x-configuration-test-actor': actor } : {}), Origin: origin, 'Content-Type': 'application/json', 'x-logging-request': '1' })
export const query = (tenantId, extra = {}) => ({ tenantId, source, from: new Date(Date.now()-3600000).toISOString(), to: new Date(Date.now()+60000).toISOString(), limit: 100, ...extra })
export async function operation(actor, operation, input, extras = {}) {
  const response = await fetch(origin + '/api/logging/operation', { method: 'POST', headers: { ...headers(actor), ...extras }, body: JSON.stringify({ operation, input }), signal: AbortSignal.timeout(20000) })
  return { http: response.status, body: await response.json() }
}
export async function createDiagnostic(actor) {
  const before = await operation(actor, 'records', query(tenant[actor], {code:'session.json-required'}))
  assert.equal(before.body.status, 'completed')
  const ids = new Set(before.body.records.map(record => record.id))
  const response = await fetch(origin + '/api/local-test-session', { method:'POST', headers:{...headers(actor),'Content-Type':'text/plain'}, body:'private-payload-marker', signal:AbortSignal.timeout(20000) })
  assert.equal(response.status, 415)
  const projection = (await response.json()).data
  assert.equal(projection.code, 'session.json-required')
  assert.equal(projection.diagnostic, undefined)
  const after = await operation(actor, 'records', query(tenant[actor], {code:'session.json-required'}))
  assert.equal(after.body.status, 'completed')
  const record = after.body.records.find(record => !ids.has(record.id))
  assert.ok(record, 'normalised diagnostic must be newly persisted')
  return record
}
