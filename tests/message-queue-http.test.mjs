import assert from 'node:assert/strict'
import test from 'node:test'
const origin='http://localhost:3000',base=origin+'/api/message-queue/'
const send=(path,options={})=>fetch(base+path,{...options,signal:AbortSignal.timeout(20000)})
async function login(actor){
 const response=await fetch(origin+'/api/local-test-session',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','x-configuration-test-token':process.env.APPLICATION_TEST_TOKEN},body:JSON.stringify({actor})})
 assert.equal(response.status,200)
 const cookie=response.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);return cookie
}
async function logout(cookie){await fetch(origin+'/api/local-test-session',{method:'DELETE',headers:{Origin:origin,Cookie:cookie}})}
const post=(path,cookie,body,originValue=origin)=>send(path,{method:'POST',headers:{Cookie:cookie,Origin:originValue,'Content-Type':'application/json'},body:JSON.stringify(body)})
const history=async(cookie,kind,search='')=>{
 const r=await send('history?'+new URLSearchParams({kind,...(search?{search}:{})}),{headers:{Cookie:cookie}})
 assert.equal(r.status,200);assert.match(r.headers.get('cache-control')??'',/no-store/)
 const h=await r.json();assert.equal(h.state,'available');assert.match(h.observedAt.evidenceId,/^desktop-utc-v2:sha256:[a-f0-9]{64}$/)
 assert.ok(h.items.every(item=>!('payload' in item)&&!('envelope' in item)))
 return h.items
}
test('MQ rejects anonymous, outsider, injected scope and cross-origin controls; reader is read-only',async()=>{
 assert.equal((await send('history')).status,401)
 const cookies={}
 try{
  for(const actor of ['admin','alice','bob','reader','outsider'])cookies[actor]=await login(actor)
  for(const [actor,cookie] of Object.entries(cookies)){
   const response=await send('session',{headers:{Cookie:cookie}})
   assert.equal(response.status,actor==='outsider'?403:200)
   if(actor==='outsider'){assert.equal((await send('history',{headers:{Cookie:cookie}})).status,403);continue}
   const session=await response.json();assert.equal(session.role,actor==='reader'?'reader':'operator');assert.equal(session.canControl,actor!=='reader')
   assert.equal((await send('history?kind=overview&tenantId=other',{headers:{Cookie:cookie}})).status,400)
   if(actor==='reader'){
    for(const path of ['configuration','control','export'])assert.equal((await post(path,cookie,{confirmed:true})).status,403)
   }else{
    assert.equal((await post('configuration',cookie,{confirmed:true},'http://foreign.example')).status,403)
    assert.equal((await post('configuration',cookie,{confirmed:true,settings:{maxAttempts:99}})).status,400)
    assert.equal((await post('control',cookie,{action:'dispatch-pause',tenantId:'other'})).status,400)
    assert.equal((await post('control',cookie,{action:'payload-retire'})).status,403)
   }
  }
 }finally{for(const cookie of Object.values(cookies))await logout(cookie)}
})
test('effective Configuration provenance, actual fixture deliveries, separate domains and native export',async()=>{
 const admin=await login('admin'),alice=await login('alice'),reader=await login('reader')
 try{
  for(const cookie of [admin,alice]){
   const result=await post('configuration',cookie,{confirmed:true});assert.equal(result.status,200)
   const a=await result.json();assert.equal(a.state,'already-applied','Run both fixture commands first')
   assert.match(a.reference,/^configuration:sha256:[a-f0-9]{64}$/)
   const [overview]=await history(cookie,'overview')
   assert.equal(overview.providerEvidence,'pointer-check-passed')
   assert.equal(overview.configurationSourceRevision,a.reference)
   assert.ok(Number(overview.configurationRevision)>0)
   assert.ok(overview.capacityLimits.maxAttempts<=5)
  }
  const installation=await history(admin,'custody','application-test-template')
  const tenant=await history(alice,'custody','application-test-template')
  assert.ok(installation.length>0&&tenant.length>0,'Both application fixture scopes must have durable records')
  assert.ok(!installation.some(i=>tenant.some(t=>t.eventId===i.eventId)))
  assert.equal((await history(reader,'custody',String(tenant[0].eventId))).length,1)
  assert.equal((await history(reader,'custody',String(installation[0].eventId))).length,0)
  const deliveries=await history(alice,'deliveries',String(tenant[0].eventId))
  assert.equal(deliveries.length,2);assert.ok(deliveries.every(d=>d.state==='acknowledged'))
  const response=await post('export',alice,{kind:'custody',format:'json',scope:'matching',filter:{search:String(tenant[0].eventId)}})
  assert.equal(response.status,200)
  const result=await response.json();assert.equal(result.state,'available');assert.equal(result.auditState,'pending')
  const file=JSON.parse(result.content);assert.equal(file.items.length,1);assert.equal(file.items[0].eventId,tenant[0].eventId);assert.ok(!('payload' in file.items[0]))
 }finally{for(const cookie of [admin,alice,reader])await logout(cookie)}
})
