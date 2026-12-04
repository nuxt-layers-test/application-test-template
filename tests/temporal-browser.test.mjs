import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright'
const origin='http://localhost:3000', path='/admin/infrastructure/temporal'
async function login(context,actor){
  const response=await context.request.post(origin+'/api/local-test-session',{headers:{Origin:origin},data:{actor}})
  assert.equal(response.status(),200)
}
test('administrator reaches read-only Temporal dashboard via Monitoring, keyboard and narrow layout',{timeout:90000},async()=>{
  const browser=await chromium.launch({channel:'msedge'})
  try{
    for(const [width,height,colour] of [[1280,900,'light'],[390,844,'dark']]){
      const context=await browser.newContext({viewport:{width,height},colorScheme:colour})
      try{
        await login(context,'admin')
        const page=await context.newPage()
        await page.goto(origin+'/admin')
        if(width<700){
          // The server-rendered toggle is disabled until Vue has mounted.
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
        await monitoring.focus()
        await page.keyboard.press('Enter')
        const link=page.getByRole('link',{name:'Infrastructure · Temporal',exact:true})
        await link.focus();await page.keyboard.press('Enter')
        await page.waitForURL('**'+path)
        for(const name of ['Overview','Workers','Executions and schedules','Failures and reconciliation'])await page.getByRole('heading',{name,exact:true}).waitFor()
        assert.equal(await page.getByRole('button',{name:/^(cancel|drain|retry|force success)$/i}).count(),0)
        if(process.env.APPLICATION_TEST_EXPECT_TEMPORAL==='ready')await page.getByRole('status').filter({hasText:/^Ready$/}).waitFor()
        const refresh=page.getByRole('button',{name:'Refresh observations'})
        await refresh.focus();await page.keyboard.press('Enter')
        await page.getByRole('heading',{name:'Overview'}).waitFor()
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2),'no horizontal page overflow')
      }finally{await context.close()}
    }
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
        await page.goto(origin+path)
        await page.getByRole('alert').filter({hasText:'Installation administrator access is required.'}).waitFor()
        assert.equal(await page.getByRole('heading',{name:'Overview',exact:true}).count(),0)
        const account=page.getByRole('button',{name:'Account and settings'}).and(page.locator('[title="'+(actor??'Not signed in')+'"]'))
        await account.click()
        await page.getByRole('button',{name:'Monitoring',exact:true}).click()
        assert.equal(await page.getByRole('link',{name:'Infrastructure · Temporal',exact:true}).count(),0)
      }finally{await context.close()}
    }
  }finally{await browser.close()}
})
