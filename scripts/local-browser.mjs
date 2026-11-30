import { chromium } from 'playwright'

const token = process.env.APPLICATION_TEST_TOKEN
const actor = process.argv[2] ?? 'alice'
if (!/^[a-f0-9]{64}$/.test(token ?? '') || !['alice', 'bob', 'reader', 'outsider'].includes(actor)) throw new Error('Set APPLICATION_TEST_TOKEN and select alice, bob, reader or outsider.')
const origin = 'http://127.0.0.1:3109'
const headers = { 'x-configuration-test-token': token, 'x-configuration-test-actor': actor }
const check = await fetch(origin + '/api/utc-evidence', { headers, redirect: 'error', signal: AbortSignal.timeout(10000) })
if (!check.ok) throw new Error('Local session preflight failed: HTTP ' + check.status + '. Confirm the host uses the same session file and port 3109.')
console.log('Local session preflight passed for ' + actor)
const browser = await chromium.launch({ channel: 'msedge', headless: false })
try {
  const context = await browser.newContext({ serviceWorkers: 'block' })
  // Credentials are sent only to this local application, never other origins.
  await context.route(origin + '/**', async route => route.continue({ headers: {
    ...route.request().headers(), ...headers,
  } }))
  const page = await context.newPage()
  await page.goto(origin + '/admin')
  const status = await page.evaluate(async () => (await fetch('/api/utc-evidence', { cache: 'no-store' })).status)
  if (status !== 200) throw new Error('Browser session preflight failed: HTTP ' + status)
  console.log('Browser session verified for ' + actor)
  await new Promise(resolve => browser.once('disconnected', resolve))
} finally { await browser.close() }
