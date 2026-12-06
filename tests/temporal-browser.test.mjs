import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright'
const origin='http://localhost:3000', path='/admin/infrastructure/temporal'
const dimensions=[[320,640],[390,844],[768,1024],[1024,768],[1440,900],[1920,1080]]
const axeScript=process.env.APPLICATION_TEST_AXE_SCRIPT
async function checkAccessibility(page){
  if(!axeScript){
    assert.notEqual(process.env.APPLICATION_TEST_EXPECT_TEMPORAL,'ready','Real acceptance requires the approved axe script from logging-test')
    return
  }
  if(!await page.evaluate(()=>typeof globalThis.axe?.run==='function'))await page.addScriptTag({path:axeScript})
  const violations=await page.evaluate(async()=>{
    const result=await globalThis.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})
    return result.violations.filter(v=>['serious','critical'].includes(v.impact)).map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))
  })
  assert.deepEqual(violations,[],'No serious or critical WCAG axe findings')
}
async function login(context,actor){
  const response=await context.request.post(origin+'/api/local-test-session',{headers:{Origin:origin},data:{actor}})
  assert.equal(response.status(),200)
}
async function select(page,name){
  const nav=page.getByRole('navigation',{name:'Temporal operations navigation'})
  const link=nav.getByRole('link',{name,exact:true})
  await link.focus(); await page.keyboard.press('Enter')
  await page.getByRole('heading',{name,level:2,exact:true}).waitFor()
  assert.equal(await link.getAttribute('aria-current'),'page')
  assert.equal(await nav.locator('[aria-current="page"]').count(),1)
}
async function geometry(page,targets){
  for(const target of targets){
    const box=await target.boundingBox()
    assert.ok(box&&box.width>=44&&box.height>=44,'44 CSS px touch target')
  }
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),'no horizontal page overflow')
}
test('administrator reaches real read-only Temporal workspace via Monitoring in both modes',{timeout:180000},async()=>{
  const browser=await chromium.launch({channel:'msedge'})
  try{
    for(const colour of ['light','dark']){
      const width=colour==='light'?1280:390
      const context=await browser.newContext({viewport:{width,height:900},colorScheme:colour,hasTouch:true})
      try{
        await context.addCookies([{name:'test-colour-mode',value:colour,url:origin}])
        await login(context,'admin')
        const page=await context.newPage()
        await page.goto(origin+'/admin')
        await page.waitForFunction(dark=>document.documentElement.classList.contains('dark')===dark,colour==='dark')
        if(width<700){
          const toggle=page.getByRole('button',{name:'Open navigation'})
          await toggle.click()
          await page.waitForFunction(()=>document.querySelector('[aria-label="Open navigation"]')?.getAttribute('aria-expanded')==='true')
          await page.waitForFunction(()=>{
            const sidebar=document.querySelector('#test-navigation')
            const account=sidebar?.querySelector('[aria-label="Account and settings"]')
            if(!sidebar||!account)return false
            const bounds=account.getBoundingClientRect()
            return sidebar.classList.contains('test-sidebar--open')&&bounds.left>=0&&bounds.top>=0&&bounds.right<=window.innerWidth&&bounds.bottom<=window.innerHeight
          })
        }
        const account=page.getByRole('button',{name:'Account and settings'}).and(page.locator('[title="Installation administrator"]'))
        await account.click()
        const monitoring=page.getByRole('button',{name:'Monitoring',exact:true})
        await monitoring.focus();await page.keyboard.press('Enter')
        const link=page.getByRole('link',{name:'Infrastructure · Temporal',exact:true})
        await link.focus();await page.keyboard.press('Enter')
        await page.waitForURL('**'+path)
        const panel=page.locator('.temporal-panel')
        await panel.getByRole('heading',{level:1,name:'Temporal operations'}).waitFor()
        const nav=panel.getByRole('navigation',{name:'Temporal operations navigation'})
        assert.equal(await nav.getByRole('link').count(),4)
        assert.equal(await nav.getByRole('link',{name:'Overview'}).getAttribute('aria-current'),'page')
        assert.equal(await page.getByRole('main').count(),1)
        const readiness=panel.getByRole('status').filter({hasText:/^(Ready|Degraded or unavailable|Not configured)$/})
        await readiness.waitFor()
        await checkAccessibility(page)
        if(process.env.APPLICATION_TEST_EXPECT_TEMPORAL==='ready')assert.equal(await readiness.textContent(),'Ready')
        const refresh=panel.getByRole('button',{name:'Refresh observations'})
        const response=page.waitForResponse(r=>r.url()===origin+'/api/temporal-operations'&&r.request().method()==='GET')
        await refresh.focus();await page.keyboard.press('Enter')
        assert.equal((await response).status(),200)
        await readiness.waitFor()
        await select(page,'Workers')
        await panel.getByText(/Recent provider pollers are not proof of live workers/).waitFor()
        await checkAccessibility(page)
        await select(page,'Executions and schedules')
        await panel.getByText(/First provider page only/).waitFor()
        const search=panel.getByRole('searchbox',{name:'Search references or statuses'})
        await search.waitFor()
        await checkAccessibility(page)
        for(const [w,h] of dimensions){
          await page.setViewportSize({width:w,height:h})
          await geometry(page,[...await nav.getByRole('link').all(),search,refresh])
        }
        await panel.evaluate(el=>{el.style.maxWidth='390px'})
        assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'narrow host workspace reflows')
        await panel.evaluate(el=>{el.style.maxWidth=''})
        await select(page,'Failures and reconciliation')
        await panel.getByText(/Uncertain operation receipts and business reconciliation/).waitFor()
        await checkAccessibility(page)
        assert.equal(await panel.getByRole('button',{name:/^(cancel|drain|retry|force success)$/i}).count(),0)
        await select(page,'Overview')
        await readiness.waitFor()
      }finally{await context.close()}
    }
  }finally{await browser.close()}
})

// Presentation-only response fixtures: no claim of provider behaviour or authorisation.
test('bounded records, search, unavailable, empty, pending and failed presentation are distinct',{timeout:120000},async()=>{
  const browser=await chromium.launch({channel:'msedge'})
  try{
    const context=await browser.newContext({viewport:{width:390,height:844}})
    try{
      await login(context,'admin')
      const page=await context.newPage()
      const ref='nl-v1-execution-'+'a'.repeat(64)
      const second='nl-v1-execution-'+'b'.repeat(64)
      const schedule='nl-v1-schedule-'+'c'.repeat(64)
      const observed={state:'ready',namespace:'nl-application-test-template',adapterRevision:'2fd937121fa071e470002dda77a56dc69e736e39',observedAt:'2026-12-06T12:00:00.000Z',source:'temporal-provider',queue:{name:'application-test-template-operations',state:'observed',workflowPollers:0,activityPollers:0},inventory:{state:'observed',coverage:'first-page-only',executions:[{reference:ref,status:'FAILED'},{reference:second,status:'RUNNING'}],schedules:[{reference:schedule,status:'paused'}]}}
      let mode='observed'
      let release
      await page.route('**/api/temporal-operations',async route=>{
        if(mode==='failed'){await route.fulfill({status:503,json:{}});return}
        if(mode==='pending'){await new Promise(resolve=>{release=resolve});await route.fulfill({status:503,json:{}});return}
        const view=mode==='unavailable'?{...observed,state:'degraded',observedAt:null,queue:{name:observed.queue.name,state:'unknown'},inventory:{state:'unknown',coverage:'unavailable',executions:null,schedules:null}}:
          mode==='empty'?{...observed,inventory:{...observed.inventory,executions:[],schedules:[]}}:observed
        await route.fulfill({json:view})
      })
      await page.goto(origin+path)
      await page.getByRole('status').filter({hasText:/^Ready$/}).waitFor()
      await select(page,'Executions and schedules')
      const table=page.getByRole('table',{name:'Executions',exact:true})
      const schedules=page.getByRole('table',{name:'Schedules',exact:true})
      await table.getByRole('cell',{name:ref,exact:true}).waitFor()
      await table.getByRole('cell',{name:'Failed',exact:true}).waitFor()
      await schedules.getByRole('cell',{name:'Paused',exact:true}).waitFor()
      await checkAccessibility(page)
      const fixturePanel=page.locator('.temporal-panel')
      await geometry(page,[...await fixturePanel.getByRole('navigation').getByRole('link').all(),fixturePanel.getByRole('searchbox'),fixturePanel.getByRole('button',{name:'Refresh observations'})])
      const search=page.getByRole('searchbox',{name:'Search references or statuses'})
      await search.fill('running')
      await table.getByRole('cell',{name:second,exact:true}).waitFor()
      assert.equal(await table.getByRole('cell',{name:ref,exact:true}).count(),0)
      await search.fill('no-matching-record')
      await page.getByText('No displayed records match this search.',{exact:true}).first().waitFor()
      assert.equal(await table.count(),0)
      await select(page,'Failures and reconciliation')
      const failures=page.getByRole('table',{name:'Technical failure and unknown status records'})
      await failures.getByRole('cell',{name:ref,exact:true}).waitFor()
      assert.equal(await failures.getByRole('cell',{name:second,exact:true}).count(),0)
      await select(page,'Executions and schedules')
      assert.equal(await search.inputValue(),'')
      const refresh=page.getByRole('button',{name:'Refresh observations'})
      mode='empty';await refresh.click()
      await page.getByText('No matching Gateway references on this page.',{exact:true}).first().waitFor()
      assert.equal(await table.count(),0)
      mode='unavailable';await refresh.click()
      await page.getByText('Unavailable — not an empty result.',{exact:true}).first().waitFor()
      assert.equal(await page.getByText('No matching Gateway references on this page.',{exact:true}).count(),0)
      mode='pending';await refresh.click()
      await page.getByRole('status').filter({hasText:'Reading secured provider observations…'}).waitFor()
      assert.equal(await table.count(),0)
      assert.equal(await refresh.isDisabled(),true)
      await page.waitForFunction(()=>document.querySelector('[aria-busy="true"]')!==null)
      // Wait for the intercepted request, then allow it to fail.
      for(let attempt=0;!release&&attempt<500;attempt++)await new Promise(resolve=>setTimeout(resolve,10))
      assert.equal(typeof release,'function')
      release()
      await page.getByRole('alert').filter({hasText:'The observation request failed.'}).waitFor()
      assert.equal(await table.count(),0)
      assert.equal(await page.getByText('No matching Gateway references on this page.',{exact:true}).count(),0)
    }finally{await context.close()}
  }finally{await browser.close()}
})

test('tenant users and anonymous visitors cannot view operations dashboard or admin menu entry',{timeout:90000},async()=>{
  const browser=await chromium.launch({channel:'msedge'})
  try{
    for(const actor of [null,'alice','bob','reader','outsider']){
      const context=await browser.newContext()
      try{
        if(actor)await login(context,actor)
        const page=await context.newPage()
        await page.goto(origin+path+'?section=executions')
        await page.getByRole('alert').filter({hasText:'Installation administrator access is required.'}).waitFor()
        assert.equal(await page.getByRole('navigation',{name:'Temporal operations navigation'}).count(),0)
        assert.equal(await page.getByRole('searchbox',{name:'Search references or statuses'}).count(),0)
        assert.equal(await page.getByRole('button',{name:'Refresh observations'}).count(),0)
        const account=page.getByRole('button',{name:'Account and settings'}).and(page.locator('[title="'+(actor??'Not signed in')+'"]'))
        await account.click()
        await page.getByRole('button',{name:'Monitoring',exact:true}).click()
        assert.equal(await page.getByRole('link',{name:'Infrastructure · Temporal',exact:true}).count(),0)
      }finally{await context.close()}
    }
  }finally{await browser.close()}
})
