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
    await panel.getByRole('button',{name:'Subscriptions',exact:true}).click()
    await panel.getByRole('status').filter({hasText:'Page loaded'}).waitFor()
    assert.equal(await panel.getByRole('button',{name:'Register subscription'}).count(),actor==='alice'?1:0)
    await panel.getByRole('button',{name:/^Inspect /}).first().click()
    await panel.getByRole('region',{name:'Subscription details'}).waitFor()
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),'no page horizontal overflow')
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
