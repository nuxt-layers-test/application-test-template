import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'

const origin = 'http://localhost:3000'
const group = '01900000-0000-7000-8000-000000000001'
const settings = origin + '/configuration?scope=group&groupId=' + group

async function login(context, actor) {
  const response = await context.request.post(origin + '/api/local-test-session', {
    headers: { Origin: origin }, data: { actor },
  })
  assert.equal(response.status(), 200)
}

test('Configuration uses shared UI within the application shell in light and dark modes', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ channel: 'msedge' })
  try {
    for (const mode of ['light', 'dark']) {
      const context = await browser.newContext({ colorScheme: mode, viewport: { width: 1280, height: 900 } })
      try {
        await context.addCookies([{ name: 'test-colour-mode', value: mode, url: origin }])
        await login(context, 'alice')
        const page = await context.newPage()
        await page.goto(origin + '/admin')
        await page.waitForFunction(dark => document.documentElement.classList.contains('dark') === dark, mode === 'dark')
        await page.getByRole('button', { name: 'Account and settings' }).and(page.locator('[title="alice"]')).click()
        const panel = page.getByRole('region', { name: 'Account and settings' })
        await panel.getByRole('button', { name: 'Settings', exact: true }).click()
        const link = panel.getByRole('link', { name: 'Configuration', exact: true })
        await link.focus()
        await page.keyboard.press('Enter')
        await page.waitForURL(url => url.pathname === '/configuration' && url.searchParams.get('groupId') === group)
        await page.getByRole('heading', { level: 1, name: 'Settings', exact: true }).waitFor()
        const search = page.getByLabel('Search settings')
        await search.fill('site.tagline')
        assert.equal(await search.evaluate(el => el.tagName), 'INPUT')
        assert.match(await search.getAttribute('class') ?? '', /rounded-control/)
        assert.equal(await search.evaluate(el => getComputedStyle(el).borderTopStyle), 'solid')
        const setting = page.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 2, name: 'Tagline', exact: true }) })
        const edit = setting.getByRole('button', { name: 'Change', exact: true })
        await edit.waitFor()
        assert.match(await edit.getAttribute('class') ?? '', /rounded-control/)
        await edit.focus()
        await page.keyboard.press('Enter')
        const input = setting.getByLabel('Tagline', { exact: true })
        await input.waitFor()
        const reason = setting.getByLabel('Reason', { exact: true })
        assert.equal(await reason.evaluate(el => el.tagName), 'SELECT')
        await reason.selectOption('update')
        const original = await input.inputValue()
        await input.fill('Unsubmitted application integration draft')
        await setting.getByRole('button', { name: 'Cancel', exact: true }).click()
        await edit.waitFor()
        await edit.click()
        assert.equal(await input.inputValue(), original, 'cancelled draft must not persist')
        await setting.getByRole('button', { name: 'Cancel', exact: true }).click()
        await page.getByRole('link', { name: 'Applied change history' }).click()
        await page.getByRole('heading', { level: 1, name: 'Applied change history' }).waitFor()
      } finally { await context.close() }
    }
  } finally { await browser.close() }
})

test('Configuration denies unauthorised application viewers', { timeout: 60000 }, async () => {
  const browser = await chromium.launch({ channel: 'msedge' })
  try {
    for (const actor of ['reader', 'outsider']) {
      const context = await browser.newContext()
      try {
        await login(context, actor)
        const page = await context.newPage()
        await page.goto(settings)
        await page.getByRole('alert').filter({ hasText: 'You cannot administer these settings' }).waitFor()
        assert.equal(await page.getByLabel('Search settings').count(), 0)
      } finally { await context.close() }
    }
  } finally { await browser.close() }
})
