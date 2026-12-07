import assert from 'node:assert/strict'
import { test } from 'node:test'
import { request } from 'node:http'

const origin = 'http://localhost:3000'
const endpoint = '/api/local-test-session'
const group = '01900000-0000-7000-8000-000000000001'
const send = (path, options = {}) => fetch(origin + path, { ...options, signal: AbortSignal.timeout(15000) })
const token = process.env.APPLICATION_TEST_TOKEN
assert.match(token ?? '', /^[a-f0-9]{64}$/)
const login = (actor, headers = {}) => send(endpoint, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'x-configuration-test-token': token, ...headers }, body: JSON.stringify({ actor }) })
const cookieOf = response => response.headers.get('set-cookie')?.split(';')[0]

test('local session supports ordinary browser requests, actor isolation, rotation and revocation', async () => {
  const anonymous = await send('/api/clock-sample')
  assert.equal(anonymous.status, 200)
  assert.equal((await anonymous.json()).preferenceSource, 'clock-defaults')
  assert.equal((await login('alice', { Origin: 'http://example.invalid' })).status, 403)
  assert.equal((await login('alice', { Origin: 'http://127.0.0.1:3000' })).status, 403)
  assert.equal((await login('alice', { Origin: 'http://localhost:3109' })).status, 403)
  assert.equal((await login('alice', { 'Sec-Fetch-Site': 'cross-site' })).status, 403)
  assert.equal((await send(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"actor":"alice"}' })).status, 403)
  for (const credential of ['', '0'.repeat(64)]) {
    const refused = await login('admin', { 'x-configuration-test-token': credential })
    assert.equal(refused.status, 401)
    assert.equal(refused.headers.get('set-cookie'), null)
    assert.match(refused.headers.get('cache-control') ?? '', /no-store/)
  }
  const missing = await send(endpoint, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ actor: 'admin' }) })
  assert.equal(missing.status, 401)
  assert.equal(missing.headers.get('set-cookie'), null)
  assert.equal((await login('unknown')).status, 400)
  const signedIn = await login('alice')
  assert.equal(signedIn.status, 200)
  assert.deepEqual(await signedIn.json(), { actor: 'alice', synthetic: true })
  const setCookie = signedIn.headers.get('set-cookie') ?? ''
  assert.match(setCookie, /HttpOnly/i)
  assert.match(setCookie, /SameSite=Strict/i)
  assert.match(setCookie, /Max-Age=28800/i)
  const first = cookieOf(signedIn)
  assert.ok(first)
  const headers = { Cookie: first }
  const status = await send(endpoint, { headers })
  assert.equal(status.status, 200)
  assert.match(status.headers.get('cache-control') ?? '', /no-store/)
  assert.deepEqual(await status.json(), { actor: 'alice', synthetic: true })
  assert.equal((await send('/api/configuration/admin?scope=group&groupId=' + group, { headers })).status, 200)
  assert.equal((await send('/api/clock-sample', { headers })).status, 200)
  assert.equal((await send('/api/utc-evidence', { headers })).status, 403)
  assert.equal((await send('/api/clock-sample', { headers: { ...headers, 'x-configuration-test-actor': 'alice', 'x-configuration-test-token': '0'.repeat(64) } })).status, 401)
  assert.equal((await send(endpoint, { method: 'DELETE', headers: { ...headers, Origin: 'http://example.invalid' } })).status, 403)
  const deniedSwitch = await login('admin', { ...headers, 'x-configuration-test-token': '' })
  assert.equal(deniedSwitch.status, 401)
  assert.deepEqual(await (await send(endpoint, { headers })).json(), { actor: 'alice', synthetic: true })
  const switched = await login('outsider', headers)
  assert.equal(switched.status, 200)
  const second = cookieOf(switched)
  assert.ok(second && second !== first)
  assert.equal((await send('/api/utc-evidence', { headers })).status, 401)
  const revoked = await send('/api/clock-sample', { headers })
  assert.equal(revoked.status, 200)
  assert.equal((await revoked.json()).preferenceSource, 'clock-defaults')
  assert.equal((await send('/api/clock-sample', { headers: { Cookie: second } })).status, 200)
  assert.equal((await send('/api/utc-evidence', { headers: { Cookie: first.replace(/=[a-f0-9]+$/, '=' + '0'.repeat(64)) } })).status, 401)
  assert.equal((await send(endpoint, { method: 'DELETE', headers: { Cookie: second, Origin: origin } })).status, 200)
  assert.equal((await send('/api/utc-evidence', { headers: { Cookie: second } })).status, 401)
})

test('foreign Host cannot mint a local session even with a spoofed forwarded Host', async () => {
  const status = await new Promise((resolve, reject) => {
    const body = JSON.stringify({ actor: 'alice' })
    const req = request(origin + endpoint, { method: 'POST', headers: {
      Host: 'example.invalid:3000', 'X-Forwarded-Host': 'localhost:3000', Origin: origin, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body),
    }, signal: AbortSignal.timeout(10000) }, response => {
      response.resume()
      response.once('end', () => resolve(response.statusCode))
      response.once('error', reject)
    })
    req.once('error', reject)
    req.end(body)
  })
  assert.ok([401, 403].includes(status))
})

test('installation administrator has platform authority without tenant business authority', async () => {
  const signedIn = await login('admin')
  assert.equal(signedIn.status, 200)
  assert.deepEqual(await signedIn.json(), { actor: 'admin', synthetic: true })
  const cookie = cookieOf(signedIn)
  assert.ok(cookie)
  const headers = { Cookie: cookie }
  try {
    const platform = await send('/api/configuration/admin?scope=platform', { headers })
    assert.equal(platform.status, 200)
    const configuration = await platform.json()
    const clock = await send('/api/clock-sample', { headers })
    assert.equal(clock.status, 200)
    const sample = await clock.json()
    assert.equal(sample.preferenceSource, 'host-resolved')
    assert.equal(sample.preferences.timeZone, configuration.inForce.values['clock.time-zone'])
    for (const groupId of [group, '01900000-0000-7000-8000-000000000002']) {
      assert.equal((await send('/api/configuration/admin?scope=group&groupId=' + groupId, { headers })).status, 403)
    }
    assert.equal((await send('/api/utc-evidence', { headers })).status, 200)
  } finally {
    await send(endpoint, { method: 'DELETE', headers: { ...headers, Origin: origin } })
  }
  for (const actor of ['alice', 'bob', 'reader', 'outsider']) {
    const response = await login(actor)
    assert.equal(response.status, 200)
    const actorCookie = cookieOf(response)
    assert.ok(actorCookie)
    try {
      const actorHeaders = { Cookie: actorCookie }
      assert.equal((await send('/api/configuration/admin?scope=platform', { headers: actorHeaders })).status, 403)
      assert.equal((await send('/api/clock-sample', { headers: actorHeaders })).status, 200)
      assert.equal((await send('/api/utc-evidence', { headers: actorHeaders })).status, 403)
      assert.equal((await send('/api/utc-now', { headers: actorHeaders })).status, 403)
    } finally {
      await send(endpoint, { method: 'DELETE', headers: { Cookie: actorCookie, Origin: origin } })
    }
  }
})
