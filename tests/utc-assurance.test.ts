import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseDesktopUtc, qualifiesDesktopUtc } from '../server/utils/desktop-utc.ts'

const observedAt = '2026-11-30T12:00:00.000Z'
const now = Date.parse(observedAt) + 2000
const machine = 'LOCAL-TEST'
const good = {
  schemaVersion: 1, environment: 'docker-desktop-development', hostIdentity: machine,
  desiredPolicyRevision: 'desktop-utc-v2', appliedPolicyRevision: 'desktop-utc-v2',
  requestedSources: ['ntp1.npl.co.uk', 'ntp2.npl.co.uk', 'time.cloudflare.com'],
  requestedWitnessSources: ['time.cloudflare.com', 'sth1.nts.netnod.se'],
  appliedSource: 'ntp1.npl.co.uk', witnessSource: 'sth1.nts.netnod.se',
  nativeAuthentication: 'unverified', witnessAuthentication: 'nts',
  state: 'synchronised', reason: 'native-policy-and-authenticated-witness',
  observedAt, validUntil: '2026-11-30T12:00:15.000Z', lastTrustedSynchronisation: observedAt,
  nativeAgeSeconds: 10, ageSeconds: 5, offsetMilliseconds: 20, containerOffsetMilliseconds: -10,
  uncertaintyMilliseconds: 50, driftPpm: -2, skewPpm: 1, leapPolicy: 'unsmeared-utc', trusted: true,
}
const qualifies = (change = {}, at = now, host = machine) => qualifiesDesktopUtc(parseDesktopUtc({ ...good, ...change }), at, host)

test('current authenticated desktop evidence qualifies', () => assert.equal(qualifies(), true))
test('stale, future, foreign, contradictory and weak evidence fails closed', () => {
  for (const change of [
    { state: 'holdover' }, { state: 'degraded' }, { state: 'unavailable' }, { trusted: false },
    { witnessAuthentication: 'unverified' }, { appliedPolicyRevision: 'old' },
    { desiredPolicyRevision: 'unknown', appliedPolicyRevision: 'unknown' }, { requestedSources: ['unexpected'] },
    { appliedSource: 'unexpected' }, { witnessSource: 'unexpected' },
    { validUntil: null }, { validUntil: '2026-11-30T12:01:00.000Z' },
    { ageSeconds: 179 }, { nativeAgeSeconds: 899 }, { offsetMilliseconds: -1001 },
    { containerOffsetMilliseconds: 1001 }, { uncertaintyMilliseconds: 2001 }, { skewPpm: 101 },
    { offsetMilliseconds: null }, { driftPpm: null }, { lastTrustedSynchronisation: null },
  ]) assert.equal(qualifies(change), false, JSON.stringify(change))
  assert.equal(qualifies({}, Date.parse(good.validUntil)), false)
  assert.equal(qualifies({}, Date.parse(observedAt) - 1), false)
  assert.equal(qualifies({}, now, 'different-machine'), false)
})
test('malformed and unknown-version evidence fails parsing', () => {
  assert.throws(() => parseDesktopUtc({ ...good, schemaVersion: 2 }))
  assert.throws(() => parseDesktopUtc({ ...good, uncertaintyMilliseconds: -1 }))
  assert.throws(() => parseDesktopUtc({ ...good, offsetMilliseconds: '20' }))
  assert.throws(() => parseDesktopUtc({ ...good, hostIdentity: undefined }))
})
