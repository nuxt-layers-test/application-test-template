import assert from 'node:assert/strict'
import { test } from 'node:test'
import { request } from 'node:http'
import { chromium } from 'playwright'

const origin = 'http://localhost:3000'
const token = process.env.APPLICATION_TEST_TOKEN
assert.match(token ?? '', /^[a-f0-9]{64}$/)
const group = '01900000-0000-7000-8000-000000000001'
async function get(path, actor) {
  const headers = actor ? { 'x-configuration-test-token': token, 'x-configuration-test-actor': actor } : {}
  const res = await fetch(origin + path, { headers, signal: AbortSignal.timeout(15000) })
  return { status: res.status, cache: res.headers.get('cache-control'), body: await res.json() }
}
test('real persisted group time zone reaches the artefact-owned Clock surface', async () => {
  const config = await get('/api/configuration/admin?scope=group&groupId=' + group, 'alice')
  assert.equal(config.status, 200)
  assert.equal(config.body.values['clock.time-zone'], 'Europe/London')
  const revision = config.body.inForce.revisions['clock.time-zone']
  assert.equal(revision.definitionOwner, 'clock')
  assert.equal(revision.definitionVersion, 1)
  assert.equal(revision.qualification, 'recorded')
  assert.ok(revision.revision)
  const clock = await get('/api/clock-sample', 'alice')
  assert.equal(clock.status, 200)
  assert.match(clock.cache ?? '', /no-store/)
  assert.equal(clock.body.preferenceSource, 'host-resolved')
  assert.equal(clock.body.preferences.timeZone, 'Europe/London')
  assert.equal(clock.body.assurance, 'not-verified')
  for (const actor of ['bob', 'reader']) {
    const sample = await get('/api/clock-sample', actor)
    assert.equal(sample.status, 200)
    assert.deepEqual(sample.body.preferences, clock.body.preferences)
  }
  const other = await get('/api/configuration/admin?scope=group&groupId=01900000-0000-7000-8000-000000000002', 'outsider')
  assert.equal(other.status, 200)
  const outsider = await get('/api/clock-sample', 'outsider')
  assert.equal(outsider.status, 200)
  assert.equal(outsider.body.preferenceSource, 'host-resolved')
  assert.equal(outsider.body.preferences.timeZone, other.body.inForce.values['clock.time-zone'])
  assert.equal((await get('/api/configuration/admin?scope=group&groupId=' + group, 'outsider')).status, 403)
  const anonymous = await get('/api/clock-sample')
  assert.equal(anonymous.status, 200)
  assert.equal(anonymous.body.preferenceSource, 'clock-defaults')
  assert.equal(anonymous.body.preferences.timeZone, 'UTC')
  assert.equal(anonymous.body.assurance, 'not-verified')
  assert.equal((await get('/api/configuration/admin?scope=group&groupId=' + group, 'reader')).status, 403)
})
test('required UTC endpoint either proves a current policy-qualified reading or fails closed', async () => {
  const expected = process.env.APPLICATION_TEST_EXPECT_UTC
  assert.ok(['qualified', 'unavailable'].includes(expected), 'Set APPLICATION_TEST_EXPECT_UTC explicitly')
  const actual = await get('/api/utc-now', 'admin')
  assert.equal(actual.status, expected === 'qualified' ? 200 : 503)
  assert.match(actual.cache ?? '', /no-store/)
  if (expected === 'qualified') {
    assert.equal(actual.body.assurance, 'desktop-policy-qualified')
    assert.equal(actual.body.policyRevision, 'desktop-utc-v2')
    assert.match(actual.body.instant, /Z$/)
    assert.ok(Date.parse(actual.body.instant) >= Date.parse(actual.body.observedAt))
    assert.ok(Date.parse(actual.body.instant) < Date.parse(actual.body.validUntil))
    assert.ok(actual.body.uncertaintyMilliseconds >= 0)
  } else assert.equal(actual.body.instant, undefined)
  assert.equal((await get('/api/utc-now')).status, 401)
  assert.equal((await get('/api/utc-evidence')).status, 401)
  for (const actor of ['alice', 'bob', 'reader', 'outsider']) {
    assert.equal((await get('/api/utc-evidence', actor)).status, 403)
    assert.equal((await get('/api/utc-now', actor)).status, 403)
  }
})

// Use the raw HTTP client for Host tests: fetch may normalise the Host
// header to the URL authority before the request reaches Nitro.
function rawHostStatus(host, extra = {}) {
  return new Promise((resolve, reject) => {
    const req = request(origin + '/api/utc-evidence', {
      method: 'GET',
      headers: { Host: host, 'x-configuration-test-token': token, 'x-configuration-test-actor': 'admin', ...extra },
      signal: AbortSignal.timeout(10000),
    }, response => {
      response.resume()
      response.once('end', () => resolve(response.statusCode))
      response.once('error', reject)
    })
    req.once('error', reject)
    req.end()
  })
}

test('local session rejects wrong token and spoofed Host', async () => {
  const headers = { 'x-configuration-test-token': token, 'x-configuration-test-actor': 'admin' }
  const badToken = await fetch(origin + '/api/utc-evidence', { headers: { ...headers, 'x-configuration-test-token': '0'.repeat(64) }, signal: AbortSignal.timeout(10000) })
  assert.equal(badToken.status, 401)
  assert.equal(await rawHostStatus('localhost:3000'), 200, 'raw HTTP control')
  assert.ok([401, 403].includes(await rawHostStatus('example.invalid:3000')), 'foreign Host must be rejected')
  assert.ok([401, 403].includes(await rawHostStatus('example.invalid:3000', { 'x-forwarded-host': 'localhost:3000' })), 'forwarded Host cannot override foreign Host')
})

test('functional navigation uses outline icons in both colour modes', { timeout: 60000 }, async () => {
  const browser = await chromium.launch({ channel: 'msedge' })
  try {
    for (const mode of ['light', 'dark']) {
      const context = await browser.newContext({ colorScheme: mode, viewport: { width: 1280, height: 900 } })
      try {
        await context.addCookies([{ name: 'test-colour-mode', value: mode, url: origin }])
        const session = await context.request.post(origin + '/api/local-test-session', { headers: { Origin: origin, 'x-configuration-test-token': token }, data: { actor: 'admin' } })
        assert.equal(session.status(), 200)
        const page = await context.newPage()
        await page.goto(origin + '/admin')
        await page.waitForFunction(dark => document.documentElement.classList.contains('dark') === dark && document.documentElement.style.colorScheme === (dark ? 'dark' : 'light'), mode === 'dark')
        const account = page.getByRole('button', { name: 'Account and settings' })
        // Wait for the client session, not only the server-rendered colour mode.
        await account.and(page.locator('[title="Installation administrator"]')).click()
        assert.equal(await account.getAttribute('aria-expanded'), 'true')
        const panel = page.getByRole('region', { name: 'Account and settings' })
        for (const [section, label, icon] of [['Appearance', 'Theme Manager', 'appearance'], ['Settings', 'Configuration', 'configuration'], ['Monitoring', 'Clock', 'clock']]) {
          await panel.getByRole('button', { name: section, exact: true }).click()
          const link = panel.getByRole('link', { name: label, exact: true })
          const svg = link.locator('svg')
          await svg.waitFor({ state: 'visible' })
          assert.equal(await svg.getAttribute('data-navigation-icon'), icon)
          assert.equal(await svg.getAttribute('stroke'), 'currentColor')
          assert.equal(await svg.getAttribute('width'), '20')
          assert.equal(await link.locator('img').count(), 0)
        }
      } finally { await context.close() }
    }
  } finally { await browser.close() }
})

test('displayed assurance and required UTC reading share one validated evidence snapshot', async () => {
  const actual = await get('/api/utc-evidence', 'admin')
  assert.equal(actual.status, 200)
  assert.match(actual.cache ?? '', /no-store/)
  const { status, evidence, reading, checkedAt } = actual.body
  assert.ok(Number.isFinite(Date.parse(checkedAt)))
  if (status === 'publisher-reports-trusted') {
    assert.ok(evidence && reading)
    assert.equal(reading.assurance, 'desktop-policy-qualified')
    assert.equal(reading.observedAt, evidence.observedAt)
    assert.equal(reading.validUntil, evidence.validUntil)
    assert.equal(reading.policyRevision, evidence.appliedPolicyRevision)
    assert.equal(reading.uncertaintyMilliseconds, evidence.uncertaintyMilliseconds)
    assert.ok(Date.parse(reading.instant) >= Date.parse(evidence.observedAt))
    assert.ok(Date.parse(reading.instant) < Date.parse(evidence.validUntil))
  } else assert.equal(reading, null)
})

test('ordinary Clock GUI works for all local viewers without exposing privileged diagnostics', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ channel: 'msedge' })
  try {
    for (const actor of [null, 'reader', 'outsider', 'alice', 'bob', 'admin']) {
      const context = await browser.newContext()
      try {
        const page = await context.newPage()
        if (actor) {
          const response = await context.request.post(origin + '/api/local-test-session', { headers: { Origin: origin, 'x-configuration-test-token': token }, data: { actor } })
          assert.equal(response.status(), 200)
        }
        await page.goto(origin + '/clock')
        const panel = page.locator('.clock-diagnostics')
        await panel.locator('time').first().waitFor({ state: 'visible' })
        const sections = panel.getByRole('navigation', { name: 'Clock sections' })
        await sections.waitFor()
        assert.match(await panel.getAttribute('class') ?? '', /rounded-panel/)
        const overview = sections.getByRole('link', { name: 'Overview' })
        assert.match(await overview.getAttribute('class') ?? '', /bg-fill-base-selected/)
        assert.equal(await overview.getAttribute('aria-current'), 'location')
        await panel.getByText('Ordinary · not verified', { exact: true }).waitFor()
        assert.match(await panel.locator('time').first().getAttribute('datetime'), /Z$/)
        await panel.getByLabel('Time zone', { exact: true }).selectOption('Asia/Tokyo')
        await panel.getByRole('button', { name: 'Autumn overlap' }).click()
        await panel.getByText('CLOCK_AMBIGUOUS_LOCAL_TIME', { exact: true }).waitFor()
        await panel.getByLabel('Disambiguation').selectOption('later')
        await panel.getByText('2026-10-25T01:30:00+00:00[Europe/London] → 2026-10-25T01:30:00Z', { exact: true }).waitFor()
        if (actor === 'admin') {
          await panel.getByRole('button', { name: 'Simulate provider failure' }).click()
          await panel.getByText('CLOCK_PROVIDER_UNAVAILABLE', { exact: true }).waitFor()
          await panel.getByRole('button', { name: 'Restore simulated provider' }).click()
          await panel.getByText('CLOCK_PROVIDER_UNAVAILABLE', { exact: true }).waitFor({ state: 'hidden' })
          await panel.getByRole('heading', { name: 'Infrastructure UTC assurance' }).waitFor()
        } else {
          await panel.getByText('Infrastructure assurance diagnostics are reserved', { exact: false }).waitFor()
          assert.equal(await panel.getByRole('heading', { name: 'Infrastructure UTC assurance' }).count(), 0)
        }
      } finally { await context.close() }
    }
  } finally { await browser.close() }
})

test('workspace navigation separates planned business areas from account facilities', { timeout: 60000 }, async () => {
  const browser = await chromium.launch({ channel: 'msedge' })
  try {
    const context = await browser.newContext()
    const page = await context.newPage()
    await page.goto(origin + '/admin')
    const navigation = page.getByRole('navigation', { name: 'Application navigation' })
    const dashboard = navigation.getByRole('link', { name: 'Dashboard' })
    assert.equal(await dashboard.locator('svg').getAttribute('data-navigation-icon'), 'dashboard')
    assert.equal(await dashboard.getAttribute('aria-current'), 'page')
    assert.ok(await dashboard.evaluate(el => el.classList.contains('bg-fill-base-selected') && !el.classList.contains('bg-fill-primary-selected')))
    assert.equal(await dashboard.evaluate(el => getComputedStyle(el).borderTopWidth), '0px')
    assert.equal(await page.getByRole('link', { name: 'Open capability directory' }).count(), 0)
    for (const area of ['eCommerce', 'Marketing', 'Logistics', 'Organisations']) {
      assert.ok(await navigation.getByRole('button', { name: area + ' — planned' }).isDisabled())
    }
    const account = page.getByRole('button', { name: 'Account and settings' })
    await account.and(page.locator('[title="Not signed in"]')).click()
    assert.equal(await account.getAttribute('aria-expanded'), 'true')
    const panel = page.getByRole('region', { name: 'Account and settings' })
    for (const name of ['Personal', 'Appearance', 'Monitoring', 'Settings', 'Test and Development']) await panel.getByRole('button', { name, exact: true }).waitFor()
    for (const name of ['Profile', 'Identity and Security', 'Accounts']) {
      const item = panel.getByRole('button', { name: name + ' Planned', exact: true })
      assert.ok(await item.isVisible())
      assert.ok(await item.isDisabled())
    }
    await panel.getByRole('button', { name: 'Appearance', exact: true }).click()
    for (const name of ['UI Components', 'Page Builder']) {
      const item = panel.getByRole('button', { name: name + ' Planned', exact: true })
      assert.ok(await item.isVisible())
      assert.ok(await item.isDisabled())
    }
    await panel.getByRole('button', { name: 'Theme and colour mode' }).click()
    await panel.getByRole('button', { name: 'dark', exact: true }).click()
    await page.waitForFunction(() => document.documentElement.classList.contains('dark'))
    for (const element of [dashboard, account, panel.getByRole('button', { name: 'Appearance', exact: true })]) {
      assert.equal(await element.evaluate(el => getComputedStyle(el).borderTopWidth), '0px')
      assert.ok(await element.evaluate(el => el.classList.contains('bg-fill-base-selected')))
    }
    await panel.getByRole('button', { name: 'Monitoring', exact: true }).click()
    // Logging is integrated and available only to signed-in test identities.
    // The separate Logging browser suite verifies the authenticated navigation journey.
    assert.equal(await panel.getByRole('button', { name: 'Logging Planned', exact: true }).count(), 0)
    assert.equal(await panel.getByRole('link', { name: 'Logging', exact: true }).count(), 0)
    // Audit is integrated, not planned; guests must not receive its navigation link.
    assert.equal(await panel.getByRole('button', { name: 'Audit Planned', exact: true }).count(), 0)
    assert.equal(await panel.getByRole('link', { name: 'Audit', exact: true }).count(), 0)
    const observability = panel.getByRole('button', { name: 'Observability Planned', exact: true })
    await observability.waitFor({ state: 'visible' })
    assert.ok(await observability.isDisabled())
    assert.ok(await panel.getByRole('link', { name: 'Clock', exact: true }).isVisible())
    await panel.getByRole('button', { name: 'Test and Development', exact: true }).click()
    assert.equal(await panel.getByRole('link', { name: 'Clock', exact: true }).isVisible(), false)
    assert.equal(await panel.getByRole('button', { name: 'Appearance', exact: true }).getAttribute('aria-expanded'), 'false')
    assert.equal(await panel.getByRole('button', { name: 'Capabilities', exact: true }).count(), 0)
    await page.keyboard.press('Escape')
    assert.equal(await account.getAttribute('aria-expanded'), 'false')
    assert.ok(await account.evaluate(el => el === document.activeElement))
    await account.click()
    await panel.getByRole('button', { name: 'Monitoring', exact: true }).click()
    await panel.getByRole('link', { name: 'Clock', exact: true }).click()
    await page.waitForURL('**/clock')
    assert.equal(await account.getAttribute('aria-expanded'), 'false')
    assert.equal(await dashboard.getAttribute('aria-current'), null)
    await page.locator('.clock-diagnostics time').first().waitFor({ state: 'visible' })
    await page.getByRole('button', { name: 'Collapse sidebar' }).click()
    await account.click()
    await panel.getByRole('link', { name: 'Sign in', exact: true }).waitFor()
    await page.keyboard.press('Escape')
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: 'Open navigation' }).click()
    await account.click()
    await panel.getByRole('link', { name: 'Sign in', exact: true }).waitFor()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
    await context.close()
  } finally { await browser.close() }
})
