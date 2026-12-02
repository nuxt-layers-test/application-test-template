import { chromium } from 'playwright'

const token = process.env.APPLICATION_TEST_TOKEN
const actor = process.argv[2] ?? 'alice'
if (!/^[a-f0-9]{64}$/.test(token ?? '') || !['admin', 'alice', 'bob', 'reader', 'outsider'].includes(actor)) throw new Error('Initialise the local session with pnpm dev:session and select admin, alice, bob, reader or outsider.')
const origin = 'http://localhost:3000'
const query = actor === 'admin' ? '?scope=platform' : '?scope=group&groupId=01900000-0000-7000-8000-00000000000' + (actor === 'outsider' ? '2' : '1')
const settings = '/configuration' + query
const adminApi = '/api/configuration/admin' + query
const headers = { 'x-configuration-test-token': token, 'x-configuration-test-actor': actor }
const manager = actor === 'admin' || actor === 'alice' || actor === 'bob' || actor === 'outsider'
async function preflight(path, expected) {
  const response = await fetch(origin + path, { headers, redirect: 'error', signal: AbortSignal.timeout(10000) })
  console.log('HTTP preflight ' + path.split('?')[0] + ': ' + response.status)
  if (expected !== undefined && response.status !== expected) throw new Error('Unexpected status for ' + path.split('?')[0] + '; expected ' + expected)
  if (response.status === 401) throw new Error('Local test session rejected by ' + path.split('?')[0])
}
await preflight('/api/clock-sample', 200)
await preflight('/api/utc-evidence', actor === 'admin' ? 200 : 403)
await preflight(adminApi, manager ? 200 : undefined)
const browser = await chromium.launch({ channel: 'msedge', headless: false })
try {
  const context = await browser.newContext({ serviceWorkers: 'block' })
  await context.route(origin + '/**', async route => route.continue({ headers: {
    ...route.request().headers(), ...headers,
  } }))
  const page = await context.newPage()
  page.on('response', response => {
    const url = new URL(response.url())
    if (url.origin === origin && url.pathname.startsWith('/api/configuration/')) console.log('Browser ' + response.request().method() + ' ' + url.pathname + ': ' + response.status())
  })
  // A full page load of the client-rendered Configuration route avoids stale
  // navigation state; the same path is exercised by direct HTTP preflight.
  await page.goto(origin + settings)
  const status = await page.evaluate(async path => (await fetch(path, { cache: 'no-store' })).status, adminApi)
  console.log('Browser Configuration API preflight: ' + status)
  if (manager) {
    if (status !== 200) console.error('Browser credentials rejected; expected 200.')
    else {
      try {
        await page.locator('#configuration-setting-search').waitFor({ state: 'visible', timeout: 10000 })
        console.log('Configuration settings GUI verified for ' + actor)
      } catch { console.error('Configuration API passed but the settings form did not render. Inspect the page and API status above.') }
    }
  }
  await new Promise(resolve => browser.once('disconnected', resolve))
} finally { await browser.close() }
