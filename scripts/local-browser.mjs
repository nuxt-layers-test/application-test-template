import { chromium } from 'playwright'

const token = process.env.APPLICATION_TEST_TOKEN
const actor = process.argv[2] ?? 'alice'
if (!/^[a-f0-9]{64}$/.test(token ?? '') || !['alice', 'bob', 'reader', 'outsider'].includes(actor)) throw new Error('Set APPLICATION_TEST_TOKEN and select alice, bob, reader or outsider.')
const origin = 'http://127.0.0.1:3109'
const browser = await chromium.launch({ channel: 'msedge', headless: false })
try {
  const context = await browser.newContext({ serviceWorkers: 'block' })
  // Credentials are sent only to this local application, never other origins.
  await context.route(origin + '/**', async route => route.continue({ headers: {
    ...route.request().headers(), 'x-configuration-test-token': token, 'x-configuration-test-actor': actor,
  } }))
  const page = await context.newPage()
  await page.goto(origin + '/admin')
  await new Promise(resolve => browser.once('disconnected', resolve))
} finally { await browser.close() }
