import { assertNoDisclosure, assertNoStore } from '@nuxt-layers-test/development-tools/http'
import assert from 'node:assert/strict'
import { test } from 'node:test'

const origin = 'http://localhost:3000'
const token = process.env.APPLICATION_TEST_TOKEN
assert.match(token ?? '', /^[a-f0-9]{64}$/)
const group = '01900000-0000-7000-8000-000000000001'
const credentials = actor => ({ 'x-configuration-test-token': token, 'x-configuration-test-actor': actor })
const request = (path, options = {}) => fetch(origin + path, { ...options, signal: AbortSignal.timeout(15000) })

async function failure(response, status, expected) {
  assert.equal(response.status, status)
  const body = await response.json()
  assert.deepEqual(body.data, expected)
  assert.equal(body.data.diagnostic, undefined)
  assert.equal(body.data.resolution, undefined)
  assert.equal(body.data.outcome, undefined)
  assert.equal(body.data.correlation, undefined)
  assert.equal(body.data.stack, undefined)
  return body
}

const hostProjection = (code, category, retry) => ({
  schemaVersion: 1, code, category, messageKey: 'application.error.' + code, retry,
})

test('real session rejection returns only the approved public projection', async () => {
  const marker = 'private-payload-marker'
  const response = await request('/api/local-test-session', {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'x-configuration-test-token': token },
    body: JSON.stringify({ actor: marker }),
  })
  const body = await failure(response, 400, hostProjection('session.invalid-identity', 'invalid', 'no'))
  assertNoDisclosure(JSON.stringify(body.data), [marker])
  await failure(await request('/api/local-test-session', {
    method: 'POST', headers: { Origin: 'http://example.invalid', 'Content-Type': 'application/json' },
    body: '{"actor":"alice"}',
  }), 403, hostProjection('session.origin-forbidden', 'forbidden', 'no'))
  await failure(await request('/api/local-test-session', {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'text/plain' }, body: 'private-payload-marker',
  }), 415, hostProjection('session.json-required', 'invalid', 'no'))
})

test('UTC authorization remains unchanged and unavailable readings fail closed', async () => {
  await failure(await request('/api/utc-now'), 401, hostProjection('session.required', 'unauthenticated', 'conditional'))
  await failure(await request('/api/utc-now', { headers: credentials('alice') }), 403,
    hostProjection('session.administrator-required', 'forbidden', 'no'))
  const expected = process.env.APPLICATION_TEST_EXPECT_UTC
  assert.ok(['qualified', 'unavailable'].includes(expected), 'Set APPLICATION_TEST_EXPECT_UTC explicitly')
  const response = await request('/api/utc-now', { headers: credentials('admin') })
  assertNoStore(response.headers)
  if (expected === 'qualified') {
    assert.equal(response.status, 200)
    assert.equal((await response.json()).assurance, 'desktop-policy-qualified')
  } else {
    const body = await failure(response, 503, hostProjection('utc.assurance.unavailable', 'unavailable', 'conditional'))
    assert.equal(body.instant, undefined)
    assert.equal(body.data.instant, undefined)
  }
})

test('Configuration preserves legacy public error shape and cross-tenant nondisclosure', async () => {
  const route = '/api/configuration/admin?scope=group&groupId=' + group
  await failure(await request(route), 401, { code: 'unauthenticated', messageKey: 'configuration.error.unauthenticated' })
  for (const actor of ['reader', 'outsider']) {
    await failure(await request(route, { headers: credentials(actor) }), 403, { code: 'forbidden', messageKey: 'configuration.error.forbidden' })
  }
  assert.equal((await request(route, { headers: credentials('alice') })).status, 200)
})

test('Theme Manager normalises actual invalid and missing resource requests', async () => {
  // The host's existing explicitly local Theme Manager test repository is in use.
  const capabilities = await request('/api/theme-manager/capabilities')
  assert.equal(capabilities.status, 200)
  assert.deepEqual(await capabilities.json(), { storage: true, testMode: true })
  const projection = (code, category, retry) => ({
    schemaVersion: 1, code: 'theme.' + code, category, messageKey: 'theme-manager.error.' + code, retry,
  })
  const missing = await failure(await request('/api/themes/private-payload-marker-not-found'), 404, projection('not-found', 'not_found', 'no'))
  assert.equal(missing.statusMessage, 'Theme not found.')
  const invalid = await failure(await request('/api/themes', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ private: 'private-payload-marker' }),
  }), 400, projection('invalid', 'invalid', 'no'))
  assert.equal(invalid.statusMessage, 'Invalid theme definition or request body.')
  const template = await request('/api/themes/theme-test-template')
  assert.equal(template.status, 200)
  assert.equal((await template.json()).id, 'theme-test-template')
})
