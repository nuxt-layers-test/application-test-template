import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
const revision=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).dependencies['@nuxt-layers/temporal-gateway'].split('#')[1]
const origin='http://localhost:3000'
const send=(path,options={})=>fetch(origin+path,{...options,signal:AbortSignal.timeout(20000)})
const session='/api/local-test-session', endpoint='/api/temporal-operations'
async function login(actor){
  const r=await send(session,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','x-configuration-test-token':process.env.APPLICATION_TEST_TOKEN},body:JSON.stringify({actor})})
  assert.equal(r.status,200)
  const cookie=r.headers.get('set-cookie')?.split(';')[0];assert(cookie);return cookie
}
test('Temporal operations API is installation-admin-only and redacted',async()=>{
  assert.equal((await send(endpoint)).status,401)
  for(const actor of ['alice','bob','reader','outsider','admin']){
    const cookie=await login(actor)
    try{
      const r=await send(endpoint,{headers:{Cookie:cookie}})
      assert.equal(r.status,actor==='admin'?200:403)
      if(actor==='admin'){
        assert.match(r.headers.get('cache-control')??'',/no-store/)
        const view=await r.json()
        assert.equal(view.namespace,'nl-application-test-template')
        assert.equal(view.source,'temporal-provider')
        assert.equal(view.adapterRevision,revision)
        assert(['ready','degraded','not-configured'].includes(view.state))
        if(process.env.APPLICATION_TEST_EXPECT_TEMPORAL==='ready'){
          assert.equal(view.state,'ready')
          assert.match(view.observedAt??'',/^\d{4}-\d\d-\d\dT.*Z$/)
          assert(Number.isFinite(Date.parse(view.observedAt)))
        }
        assert.deepEqual(Object.keys(view).sort(),['adapterRevision','inventory','namespace','observedAt','queue','source','state'].sort())
        for(const kind of ['executions','schedules']){
          const records=view.inventory[kind]
          if(records===null)continue
          assert(records.length<=50)
          for(const record of records){
            assert.deepEqual(Object.keys(record).sort(),['reference','status'])
            assert.match(record.reference,/^nl-v1-(execution|schedule)-[a-f0-9]{64}$/)
          }
        }
        assert(!JSON.stringify(view).includes('token.jwt'))
        assert.equal((await send(endpoint,{method:'POST',headers:{Cookie:cookie,Origin:origin}})).status!==200,true)
      }
    }finally{await send(session,{method:'DELETE',headers:{Cookie:cookie,Origin:origin}})}
  }
})

test('Temporal administration page prohibits caching, framing and referrer disclosure',async()=>{
  const response=await send('/admin/infrastructure/temporal?section=executions')
  assert.equal(response.status,200)
  assert.match(response.headers.get('cache-control')??'',/no-store/)
  assert.match(response.headers.get('content-security-policy')??'',/frame-ancestors 'none'/)
  assert.equal(response.headers.get('referrer-policy'),'no-referrer')
})

test('host documents declare their current English language and direction before hydration',async()=>{
  for(const path of ['/admin','/admin/infrastructure/temporal?section=executions']){
    const response=await send(path)
    assert.equal(response.status,200)
    const html=(await response.text()).match(/<html\b[^>]*>/i)?.[0]??''
    assert.match(html,/\blang=["']en-GB["']/i)
    assert.match(html,/\bdir=["']ltr["']/i)
  }
})
