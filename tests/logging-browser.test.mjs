import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { origin, tenant, source } from './logging-helpers.mjs'
async function login(context,actor) {
  const response=await context.request.post(origin+'/api/local-test-session',{headers:{Origin:origin},data:{actor}})
  assert.equal(response.status(),200)
}
test('signed-in manager reaches the actual Logging GUI via Monitoring and reads a normalised record', {timeout:120000}, async () => {
  const browser=await chromium.launch({channel:'msedge'})
  try {
    for(const [width,height,colorScheme] of [[1280,900,'light'],[390,844,'dark']]) {
      const context=await browser.newContext({viewport:{width,height},colorScheme})
      try {
        await login(context,'alice')
        const diagnostic=await context.request.post(origin+'/api/local-test-session',{headers:{Origin:origin,'Content-Type':'text/plain'},data:'private-payload-marker'})
        assert.equal(diagnostic.status(),415)
        const page=await context.newPage()
        await page.goto(origin+'/admin')
        if(width<700) await page.getByRole('button',{name:'Open navigation'}).click()
        const account=page.getByRole('button',{name:'Account and settings'}).and(page.locator('[title="alice"]'))
        await account.click()
        const monitoring=page.getByRole('button',{name:'Monitoring',exact:true})
        await monitoring.focus(); await page.keyboard.press('Enter')
        const link=page.getByRole('link',{name:'Logging',exact:true})
        await link.focus(); await page.keyboard.press('Enter')
        await page.waitForURL('**/logging')
        await page.getByRole('heading',{name:'Logging overview'}).waitFor()
        await page.getByText('Query completed; coverage may be limited.',{exact:true}).first().waitFor()
        assert.equal(await page.getByLabel('Tenant identifier').inputValue(),tenant.alice)
        const select=page.getByLabel('Source identifier')
        assert.equal(await select.evaluate(el=>el.tagName),'SELECT')
        assert.equal(await select.inputValue(),source)
        assert.equal(await page.getByRole('button',{name:'Load',exact:true}).evaluate(el=>el.tagName),'BUTTON')
        await page.getByRole('link',{name:'Diagnostic records',exact:true}).click()
        const table=page.getByRole('table',{name:'Diagnostic records'})
        await table.getByRole('cell',{name:'session.json-required',exact:true}).first().waitFor()
        await table.getByRole('columnheader',{name:'Diagnostic code'}).waitFor()
        await table.getByRole('cell',{name:'Warning',exact:true}).first().waitFor()
        assert.equal(await page.getByText('private-payload-marker',{exact:true}).count(),0)
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),'no horizontal page overflow')
        const panel=page.locator('.logging-panel')
        const facility=panel.getByRole('navigation',{name:'Logging navigation'})
        const search=panel.getByRole('searchbox',{name:'Diagnostic code'})
        const load=panel.getByRole('button',{name:'Load',exact:true})
        assert.equal(await facility.getByRole('link',{name:'Diagnostic records',exact:true}).getAttribute('aria-current'),'page')
        assert.equal(await facility.getByRole('link').count(),5)
        for(const [w,h] of [[320,640],[390,844],[768,1024],[1024,768],[1440,900],[1920,1080]]){
          await page.setViewportSize({width:w,height:h})
          for(const target of [...await facility.getByRole('link').all(),search,load]){
            const box=await target.boundingBox()
            assert.ok(box&&box.width>=44&&box.height>=44,'44 CSS px touch target')
          }
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'no horizontal page overflow')
        }
        await panel.evaluate(el=>{el.style.maxWidth='390px'})
        assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'narrow host workspace reflows')
        await panel.evaluate(el=>{el.style.maxWidth=''})
        await page.setViewportSize({width,height})
        await panel.getByRole('searchbox',{name:'Correlation identifier'}).fill('presentation-empty-fixture-6dec2026')
        await load.click()
        await panel.getByText('No matching diagnostic records.',{exact:true}).waitFor()
        assert.equal(await table.count(),0)
        await panel.getByRole('searchbox',{name:'Correlation identifier'}).clear()
        assert.equal(await panel.getByText('No matching diagnostic records.',{exact:true}).count(),0)
        await load.click()
        await table.getByRole('cell',{name:'session.json-required',exact:true}).first().waitFor()
        for(const name of ['Delivery and sinks','Settings and retention','Exports and data management']) {
          await page.getByRole('link',{name,exact:true}).click()
          await page.getByRole('heading',{name,exact:true}).waitFor()
          await page.getByText('Query completed; coverage may be limited.',{exact:true}).first().waitFor()
        }
      } finally { await context.close() }
    }
  } finally { await browser.close() }
})
test('guest is redirected and signed-in outsider cannot discover another tenant source', {timeout:60000}, async()=>{
  const browser=await chromium.launch({channel:'msedge'})
  try {
    const context=await browser.newContext()
    try {
      const page=await context.newPage()
      await page.goto(origin+'/logging'); await page.waitForURL('**/sign-in')
      await login(context,'outsider')
      await page.goto(origin+'/logging')
      await page.getByText('Query completed; coverage may be limited.',{exact:true}).first().waitFor()
      assert.equal(await page.getByLabel('Tenant identifier').inputValue(),tenant.outsider)
      await page.getByLabel('Tenant identifier').fill(tenant.alice)
      await page.getByText('Authorised sources could not be loaded.',{exact:true}).waitFor()
      assert.equal(await page.getByLabel('Source identifier').locator('option').filter({hasText:source}).count(),0)
      assert.equal(await page.getByLabel('Source identifier').isDisabled(),true)
    }finally{await context.close()}
  }finally{await browser.close()}
})
