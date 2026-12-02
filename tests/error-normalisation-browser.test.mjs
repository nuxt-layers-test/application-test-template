import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'

const origin = 'http://localhost:3000'
test('synthetic workbench preserves account navigation and renders actual public projections', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ channel: 'msedge' })
  try {
    for (const mode of ['light', 'dark']) {
      const context = await browser.newContext({ colorScheme: mode, viewport: { width: 1280, height: 900 } })
      try {
        await context.addCookies([{ name: 'test-colour-mode', value: mode, url: origin }])
        const session = await context.request.post(origin + '/api/local-test-session', { headers: { Origin: origin }, data: { actor: 'admin' } })
        assert.equal(session.status(), 200)
        const page = await context.newPage()
        await page.goto(origin + '/admin')
        await page.getByRole('button', { name: 'Account and settings' }).click()
        const panel = page.getByRole('region', { name: 'Account and settings' })
        await panel.getByRole('button', { name: 'Test and Development', exact: true }).click()
        await panel.getByRole('link', { name: 'Error Normalisation', exact: true }).click()
        await page.getByRole('heading', { name: 'Error Normalisation', exact: true }).waitFor()
        const read = async kind => JSON.parse(await page.getByTestId(kind + '-projection').innerText())
        assert.equal((await read('public')).code, 'unclassified')
        await page.getByLabel('Reveal mapped public code and message key').check()
        await page.getByLabel('Reveal approved public field hint').check()
        assert.equal((await read('public')).field, 'quantity')
        const scenario = page.getByLabel('Synthetic error scenario')
        await scenario.selectOption('timeout')
        await page.getByLabel('Reveal mapped public code and message key').check()
        await page.getByLabel('Reveal technical diagnostic mapping').check()
        await page.getByLabel('Reveal approved synthetic correlation').check()
        assert.equal((await read('public')).retry, 'conditional')
        assert.equal((await read('diagnostic')).outcome, 'uncertain')
        assert.equal((await read('diagnostic')).correlation, 'synthetic-trace-01')
        for (const kind of ['public', 'diagnostic']) assert.equal(JSON.stringify(await read(kind)).includes('DEMO_PRIVATE_MARKER'), false)
        await scenario.selectOption('protected')
        assert.equal(await page.getByLabel('Reveal mapped public code and message key').isDisabled(), true)
        assert.equal((await read('public')).code, 'unclassified')
        await scenario.selectOption('unknown')
        await page.getByText('Resolution: unknown', { exact: false }).waitFor()
        await scenario.selectOption('incompatible')
        await page.getByText('Resolution: incompatible', { exact: false }).waitFor()
        await page.waitForFunction(dark => document.documentElement.classList.contains('dark') === dark, mode === 'dark')
      } finally { await context.close() }
    }
  } finally { await browser.close() }
})
