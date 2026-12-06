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
        await page.getByRole('heading', { level: 1, name: 'Configuration', exact: true }).waitFor()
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
        const input = setting.getByRole('textbox', { name: 'Tagline', exact: true })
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
        await page.getByRole('link', { name: /Applied change history/ }).click()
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


const dimensions = [[320,640],[390,844],[768,1024],[1024,768],[1440,900],[1920,1080]]
test('Configuration adapts to the actual host workspace on phones, tablets and desktop', { timeout: 120000 }, async () => {
  const browser = await chromium.launch({ channel: 'msedge' })
  try {
    for (const mode of ['light', 'dark']) {
      const context = await browser.newContext({ hasTouch: true, colorScheme: mode, viewport: { width: 390, height: 844 } })
      try {
        await context.addCookies([{ name: 'test-colour-mode', value: mode, url: origin }])
        await login(context, 'alice')
        const page = await context.newPage()
        await page.goto(origin + '/admin')
        await page.getByRole('button', { name: 'Open navigation' }).click()
        await page.getByRole('button', { name: 'Account and settings' }).and(page.locator('[title="alice"]')).click()
        const panel = page.getByRole('region', { name: 'Account and settings' })
        await panel.getByRole('button', { name: 'Settings', exact: true }).click()
        await panel.getByRole('link', { name: 'Configuration', exact: true }).click()
        await page.waitForURL(url => url.pathname === '/configuration' && url.searchParams.get('groupId') === group)
        await page.getByRole('heading', { level: 1, name: 'Configuration', exact: true }).waitFor()
        await page.waitForFunction(dark => document.documentElement.classList.contains('dark') === dark, mode === 'dark')
        const workspace = page.locator('[class~="@container/workspace"]').first()
        const nav = page.getByRole('navigation', { name: 'Setting categories' })
        const compact = nav.getByRole('combobox', { name: 'Setting categories' })
        const search = page.getByRole('searchbox', { name: 'Search settings' })
        const setting = page.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 2, name: 'Tagline', exact: true }) })
        const edit = setting.getByRole('button', { name: 'Change', exact: true })
        const facility = page.getByRole('navigation', { name: 'Configuration navigation' })
        for (const [width, height] of dimensions) {
          await page.setViewportSize({ width, height })
          await workspace.waitFor()
          const available = (await workspace.boundingBox()).width
          await facility.waitFor()
          assert.equal(await facility.getByRole('link', { name: 'Settings', exact: true }).getAttribute('aria-current'), 'page')
          assert.equal(await facility.getByRole('link').count(), 3)
          for (const link of await facility.getByRole('link').all()) {
            const target = await link.boundingBox()
            assert.ok(target && target.width >= 44 && target.height >= 44, 'navigation touch target')
            assert.equal(await link.evaluate(el => getComputedStyle(el).textDecorationLine), 'none')
          }
          assert.ok((await search.boundingBox()).width >= available - 2, 'search uses available workspace')
          if (available >= 48 * await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))) {
            await compact.waitFor({ state: 'hidden' })
            await nav.getByRole('button', { name: /^Appearance \(/ }).click()
          } else {
            await compact.waitFor()
            await compact.selectOption('appearance')
          }
          await page.getByRole('heading', { level: 2, name: 'Logo', exact: true }).waitFor()
          await setting.waitFor({ state: 'hidden' })
          await search.fill('site.tagline')
          await edit.waitFor()
          const target = await edit.boundingBox()
          assert.ok(target && target.width >= 44 && target.height >= 44, '44 CSS px action target')
          if (width <= 390) await edit.tap()
          else { await edit.focus(); await page.keyboard.press('Enter') }
          const input = setting.getByRole('textbox', { name: 'Tagline', exact: true })
          await input.waitFor()
          assert.ok(await input.evaluate(el => el === document.activeElement), 'focus moves to editor')
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'page must reflow without horizontal overflow')
          await setting.getByRole('button', { name: 'Cancel', exact: true }).click()
          await edit.waitFor()
          assert.ok(await edit.evaluate(el => el === document.activeElement), 'cancel restores focus')
          await search.clear()
        }
        // Force a narrow host workspace while retaining the desktop viewport.
        await page.setViewportSize({ width: 1440, height: 900 })
        await workspace.evaluate(el => { el.style.maxWidth = '480px' })
        await compact.waitFor()
        await compact.selectOption('general')
        await edit.waitFor()
        await page.setViewportSize({ width: 390, height: 844 })
        await page.getByRole('link', { name: /Changes awaiting a decision/ }).click()
        await page.getByRole('heading', { level: 1, name: 'Changes awaiting a decision' }).waitFor()
        await facility.getByRole('link', { name: /Changes awaiting a decision/ }).and(page.locator('[aria-current="page"]')).waitFor()
        assert.equal(await facility.locator('[aria-current="page"]').count(), 1)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'pending view reflows')
        await page.getByRole('link', { name: /Applied change history/ }).click()
        await page.getByRole('heading', { level: 1, name: 'Applied change history' }).waitFor()
        await facility.getByRole('link', { name: /Applied change history/ }).and(page.locator('[aria-current="page"]')).waitFor()
        assert.equal(await facility.locator('[aria-current="page"]').count(), 1)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), 'history view reflows')
        await facility.getByRole('link', { name: 'Settings', exact: true }).click()
        await page.waitForURL(url => url.pathname === '/configuration' && url.searchParams.get('groupId') === group)
        await page.getByRole('heading', { level: 1, name: 'Configuration', exact: true }).waitFor()
        await facility.getByRole('link', { name: 'Settings', exact: true }).and(page.locator('[aria-current="page"]')).waitFor()
        assert.equal(await facility.locator('[aria-current="page"]').count(), 1)
      } finally { await context.close() }
    }
  } finally { await browser.close() }
})
