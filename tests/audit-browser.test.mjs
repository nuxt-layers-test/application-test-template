import { assertNoPageOverflow, assertNoElementOverflow } from '@nuxt-layers-test/development-tools/browser'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {chromium} from 'playwright'
const origin='http://localhost:3000',token=process.env.APPLICATION_TEST_TOKEN
test('Audit workspace through Monitoring, real evidence, modes and responsive reflow',{timeout:180000},async()=>{
 const seeded=await fetch(origin+'/api/audit-fixture',{method:'POST',headers:{Origin:origin,'x-configuration-test-token':token,'x-configuration-test-actor':'alice'}})
 assert.equal((await seeded.json()).status,'accepted')
 const browser=await chromium.launch({channel:'msedge'})
 try{for(const colorScheme of ['light','dark']){
  const context=await browser.newContext({viewport:{width:1280,height:900},colorScheme})
  try{
   const login=await context.request.post(origin+'/api/local-test-session',{headers:{Origin:origin,'x-configuration-test-token':token},data:{actor:'alice'}});assert.equal(login.status(),200)
   const page=await context.newPage();await page.goto(origin+'/admin')
   await page.getByRole('button',{name:'Account and settings'}).and(page.locator('[title="alice"]')).click()
   await page.getByRole('button',{name:'Monitoring',exact:true}).click()
   assert.equal(await page.getByRole('button',{name:'Audit Planned',exact:true}).count(),0)
   assert.equal(await page.getByRole('link',{name:'Audit',exact:true}).count(),1)
   await page.getByRole('link',{name:'Audit',exact:true}).click();await page.waitForURL('**/audit')
   const panel=page.locator('.audit-panel');await panel.getByRole('heading',{name:'Audit',exact:true}).waitFor()
   await panel.getByText('Observed',{exact:true}).waitFor()
   await panel.getByText('Accepted evidence',{exact:true}).waitFor()
   await panel.getByRole('button',{name:'Refresh',exact:true}).click()
   await panel.getByText('Observed',{exact:true}).waitFor()
   await panel.getByRole('button',{name:'Governed controls',exact:true}).click()
   await panel.getByLabel('Action',{exact:true}).selectOption('hold')
   assert.equal(await panel.getByRole('button',{name:'Submit protected action'}).isDisabled(),true)
   await panel.getByRole('button',{name:'Cancel',exact:true}).click()
   assert.equal(await panel.getByLabel('Action',{exact:true}).inputValue(),'')
   await panel.getByRole('button',{name:'Evidence',exact:true}).click()
   await panel.getByRole('button',{name:'Apply filters'}).click()
   const table=panel.getByRole('table',{name:'Evidence'});await table.getByRole('cell',{name:'acceptance.fixture',exact:true}).first().waitFor()
   for(const [width,height] of [[320,640],[390,844],[768,1024],[1024,768],[1440,900],[1920,1080]]){
    await page.setViewportSize({width,height})
    await assertNoPageOverflow(page, 1)
    for(const button of await panel.getByRole('navigation',{name:'Audit'}).getByRole('button').all()){const b=await button.boundingBox();assert.ok(b&&b.height>=44&&b.width>=44)}
   }
   await panel.evaluate(el=>{el.style.maxWidth='390px'});await assertNoElementOverflow(panel, 1);await panel.evaluate(el=>{el.style.maxWidth=''})
   await panel.getByRole('button',{name:'Integrity and coverage',exact:true}).click()
   await panel.getByRole('button',{name:'Verify evidence',exact:true}).click();await panel.getByText('Verified',{exact:true}).waitFor()
  }finally{await context.close()}
 }}finally{await browser.close()}
})
