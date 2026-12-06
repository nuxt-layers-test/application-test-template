import assert from 'node:assert/strict'
import test from 'node:test'
import {chromium} from 'playwright'
const origin='http://localhost:3000'
async function login(context,actor){
 const r=await context.request.post(origin+'/api/local-test-session',{headers:{Origin:origin},data:{actor}});assert.equal(r.status(),200)
}
test('operator reaches artefact-owned Message Queue from Monitoring; reader cannot control or export',{timeout:90000},async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
  for(const [actor,colorScheme] of [['alice','light'],['reader','dark']]){
   const context=await browser.newContext({colorScheme,viewport:{width:1280,height:900}})
   try{
    await login(context,actor)
    const page=await context.newPage()
    await page.goto(origin+'/admin')
    await page.getByRole('button',{name:'Account and settings'}).and(page.locator('[title="'+actor+'"]')).click()
    await page.getByRole('button',{name:'Monitoring',exact:true}).click()
    const link=page.getByRole('link',{name:'Message Queue',exact:true})
    await link.focus();await page.keyboard.press('Enter')
    await page.waitForURL('**/message-queue')
    const panel=page.getByRole('region',{name:'Message Queue operations'})
    await panel.getByRole('heading',{name:'Message Queue',exact:true}).waitFor()
    assert.match(await panel.getAttribute('class')??'',/rounded-panel/)
    const navRegion=panel.getByRole('navigation',{name:'Message Queue sections'})
    assert.match(await navRegion.getByRole('button',{name:'Dashboard',exact:true}).getAttribute('class')??'',/bg-fill-base-selected/)
    assert.equal(await panel.getByRole('button',{name:'Apply effective Configuration',exact:true}).count(),0)
    await navRegion.getByRole('button',{name:'Administration',exact:true}).click()
    if(actor==='alice') await panel.getByRole('button',{name:'Apply effective Configuration',exact:true}).waitFor()
    else assert.equal(await panel.getByRole('button',{name:'Apply effective Configuration',exact:true}).count(),0)
    await navRegion.getByRole('button',{name:'Dashboard',exact:true}).click()
    const evidence=panel.getByText('Scoped pointer check passed',{exact:true})
    await evidence.waitFor()
    const badgeClass=await evidence.getAttribute('class')??''
    assert.match(badgeClass,/\bbg-fill-success-default\b/)
    assert.match(badgeClass,/\btext-pen-success-default\b/)
    assert.match(badgeClass,/\brounded-full\b/)
    assert.equal(await evidence.evaluate(el=>el.tagName),'SPAN')
    assert.equal(await evidence.evaluate(el=>el.tabIndex),-1)
    assert.equal(await evidence.evaluate(el=>parseFloat(getComputedStyle(el).borderTopWidth)),0)
    assert.match(await panel.getByRole('button',{name:'Refresh',exact:true}).getAttribute('class')??'',/rounded-control/)
    if(actor==='alice'){
     const exportButton=panel.getByRole('button',{name:'Export',exact:true})
     await exportButton.focus();await page.keyboard.press('Enter')
     await panel.getByRole('button',{name:'Cancel export',exact:true}).click()
     assert(await exportButton.evaluate(el=>document.activeElement===el),'export cancel restores focus')
    }
    assert.equal(await panel.getByRole('button',{name:'Export',exact:true}).count(),actor==='alice'?1:0)
    const subscriptions=panel.getByRole('button',{name:'Subscriptions',exact:true})
    await subscriptions.click()
    assert.equal(await subscriptions.getAttribute('aria-pressed'),'true')
    assert.match(await subscriptions.getAttribute('class')??'',/border-b-2/)
    assert.match(await subscriptions.getAttribute('class')??'',/bg-fill-base-selected/)
    await panel.getByRole('status').filter({hasText:'Page loaded'}).waitFor()
    assert.equal(await panel.getByRole('button',{name:'Register subscription'}).count(),actor==='alice'?1:0)
    await panel.getByRole('button',{name:/^Inspect /}).first().click()
    await panel.getByRole('region',{name:'Subscription details'}).waitFor()
    for(const [width,height] of [[320,800],[390,844],[768,1024],[1024,768],[1440,900],[1920,1080]]){
     await page.setViewportSize({width,height})
     const nav=await subscriptions.boundingBox()
     assert(nav&&nav.width>=44&&nav.height>=44,'section selection touch target')
     const inspect=panel.getByRole('button',{name:/^Inspect /}).first()
     const target=await inspect.boundingBox()
     assert(target&&target.width>=44&&target.height>=44,'record inspection touch target')
     assert(await panel.getByRole('region',{name:'Subscription details'}).isVisible(),'record remains expanded')
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),'no page horizontal overflow')
    }
    await page.setViewportSize({width:1440,height:900})
    await panel.evaluate(el=>{el.style.maxWidth='320px'})
    assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'narrow host workspace reflows')
    const search=panel.getByRole('searchbox')
    assert.match(await search.getAttribute('class')??'',/rounded-control/)
    await search.fill('no-such-record-for-presentation-acceptance')
    await panel.getByRole('button',{name:'Apply filters'}).click()
    await panel.getByText('No matching records.',{exact:true}).waitFor()
    assert.equal(await panel.getByRole('button',{name:/^Inspect /}).count(),0)
    await panel.getByRole('button',{name:'Clear filters'}).click()
    await panel.getByRole('button',{name:/^Inspect /}).first().waitFor()
   }finally{await context.close()}
  }
 }finally{await browser.close()}
})
test('anonymous and outsider are denied direct access',{timeout:45000},async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
  for(const actor of [null,'outsider']){
   const context=await browser.newContext()
   try{
    if(actor)await login(context,actor)
    const page=await context.newPage()
    await page.goto(origin+'/message-queue')
    await page.getByRole('alert').filter({hasText:'Message Queue access is denied'}).waitFor()
    assert.equal(await page.getByRole('region',{name:'Message Queue operations'}).count(),0)
   }finally{await context.close()}
  }
 }finally{await browser.close()}
})
