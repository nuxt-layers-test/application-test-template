import assert from 'node:assert/strict'
import { test } from 'node:test'
import { writeFileSync } from 'node:fs'
import { operation, createDiagnostic, tenant, source, query, origin, headers } from './logging-helpers.mjs'
assert.match(process.env.APPLICATION_TEST_TOKEN ?? '', /^[a-f0-9]{64}$/)

test('authorised source discovery is scoped to the authenticated installation or tenant', async () => {
  for (const actor of ['admin','alice','outsider']) {
    const own = await operation(actor, 'sources', {tenantId:tenant[actor]})
    assert.equal(own.http, 200); assert.deepEqual(own.body, {status:'completed',sources:[source]})
    const other = await operation(actor, 'sources', {tenantId:actor==='admin'?tenant.alice:tenant.admin})
    assert.deepEqual(other.body, {status:'rejected',sources:[]})
  }
  assert.equal((await operation(null,'sources',{tenantId:tenant.alice})).http,401)
  assert.equal((await operation('alice','sources',{tenantId:tenant.alice},{'x-configuration-test-token':'0'.repeat(64)})).http,401)
})
test('actual normalised host errors survive durable intake without exposing private data', async () => {
  const record = await createDiagnostic('alice')
  assert.equal(record.source,source); assert.equal(record.tenantId,tenant.alice)
  assert.equal(record.code,'session.json-required'); assert.equal(record.severity,'warn')
  assert.ok(['verified','unknown'].includes(record.timeQuality))
  if (process.env.APPLICATION_TEST_EXPECT_UTC === 'qualified') assert.equal(record.timeQuality,'verified')
  assert.deepEqual(record.attributes,{})
  assert.match(record.correlation, /^[0-9a-f-]{36}$/)
  for(const key of ['raw','cause','messageKey','outcome','retry']) assert.equal(Object.hasOwn(record,key),false)
  assert.equal(JSON.stringify(record).includes('private-payload-marker'),false)
  const delivery=await operation('alice','delivery',query(tenant.alice,{id:record.id}))
  assert.equal(delivery.body.status,'completed')
  assert.equal(delivery.body.records[0].delivery.find(x=>x.target==='local').status,'delivered')
  for(const actor of ['admin','outsider']) assert.deepEqual((await operation(actor,'records',query(tenant.alice,{id:record.id}))).body,{status:'rejected',records:[]})
  const reader=await operation('reader','records',query(tenant.alice,{id:record.id}))
  assert.equal(reader.body.records[0].id,record.id)
  assert.equal((await operation('reader','policy',{tenantId:tenant.alice,source})).body.status,'rejected')
  writeFileSync('.logging-acceptance.json',JSON.stringify({id:record.id,tenantId:record.tenantId,source:record.source,receiptTime:record.receiptTime}))
})
test('origin, browser intake and unapproved privileged operations fail closed', async () => {
  assert.equal((await operation('alice','sources',{tenantId:tenant.alice},{Origin:'http://example.invalid'})).http,403)
  assert.equal((await operation('alice','submit',{tenantId:tenant.alice,source})).http,400)
  const forbidden=await operation('alice','erase',{tenantId:tenant.alice,source,id:'unknown-record'})
  assert.ok(['blocked','rejected'].includes(forbidden.body.status))
  assert.equal((await operation('alice','sources',{tenantId:tenant.alice,actor:'admin'})).body.status,'rejected')
})


test('actual unauthenticated and forbidden host requests produce separately scoped diagnostics', async () => {
  const cases = [
    { reader: 'admin', target: tenant.admin, code: 'session.invalid-credentials', request: () => fetch(origin + '/api/local-test-session', {method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({actor:'admin'})}), status:401 },
    { reader: 'alice', target: tenant.alice, code: 'session.administrator-required', request: () => fetch(origin + '/api/utc-now',{headers:headers('alice')}), status:403 },
  ]
  for (const item of cases) {
    const filter=query(item.target,{code:item.code})
    const before=await operation(item.reader,'records',filter)
    assert.equal(before.body.status,'completed')
    const known=new Set(before.body.records.map(r=>r.id))
    const response=await item.request()
    assert.equal(response.status,item.status)
    assert.equal(response.headers.get('set-cookie'),null)
    const after=await operation(item.reader,'records',filter)
    assert.equal(after.body.status,'completed')
    const record=after.body.records.find(r=>!known.has(r.id))
    assert.ok(record,'Actual denial must produce a new persisted diagnostic')
    assert.equal(record.tenantId,item.target)
    assert.match(record.correlation,/^[0-9a-f-]{36}$/)
    assert.deepEqual(record.attributes,{})
    assert.equal((await operation('outsider','records',query(item.target,{id:record.id}))).body.status,'rejected')
  }
})


test('layer-owned authenticated context rejects caller-selected scope and returns only authorised sources',async()=>{
 for(const actor of ['admin','alice','outsider']){
  const result=await operation(actor,'context',undefined)
  assert.equal(result.http,200)
  assert.deepEqual(result.body,{status:'completed',tenantId:tenant[actor],sources:[source]})
  assert.equal((await operation(actor,'context',{tenantId:tenant.admin})).http,400)
 }
 assert.equal((await operation(null,'context',undefined)).http,401)
 assert.equal((await operation('alice','context',undefined,{'x-configuration-test-token':'0'.repeat(64)})).http,401)
})

test('host-owned Message Queue, Audit and Temporal access failures are real separately scoped diagnostics',async()=>{
 const cases=[
  {actor:null,reader:'admin',target:tenant.admin,code:'message-queue.access.required',path:'/api/message-queue/history',status:401},
  {actor:'outsider',reader:'outsider',target:tenant.outsider,code:'message-queue.access.denied',path:'/api/message-queue/history',status:403},
  {actor:null,reader:'admin',target:tenant.admin,code:'audit.access.required',path:'/api/audit-operation',status:401,body:{operation:'health',input:{source}}},
  {actor:'alice',reader:'alice',target:tenant.alice,code:'session.administrator-required',path:'/api/temporal-operations',status:403},
 ]
 for(const item of cases){
  const filter=query(item.target,{code:item.code})
  const before=await operation(item.reader,'records',filter)
  assert.equal(before.body.status,'completed')
  const known=new Set(before.body.records.map(r=>r.id))
  const response=await fetch(origin+item.path,{headers:headers(item.actor),...(item.body?{method:'POST',body:JSON.stringify(item.body)}:{})})
  assert.equal(response.status,item.status)
  const after=await operation(item.reader,'records',filter)
  const record=after.body.records.find(r=>!known.has(r.id))
  assert.ok(record,'Real denied request must produce a new diagnostic: '+item.path)
  assert.equal(record.source,source);assert.equal(record.tenantId,item.target)
  assert.deepEqual(record.attributes,{})
  assert.match(record.correlation,/^[0-9a-f-]{36}$/)
  assert.equal((await operation(item.reader==='admin'?'alice':'admin','records',query(item.target,{id:record.id}))).body.status,'rejected')
 }
})


test('concurrent genuine host rejections produce distinct durable diagnostics',async()=>{
 const from=new Date(Date.now()-1000).toISOString()
 const filter=query(tenant.alice,{code:'session.json-required',from})
 const before=await operation('alice','records',filter)
 assert.equal(before.body.status,'completed')
 const known=new Set(before.body.records.map(r=>r.id))
 const responses=await Promise.all(Array.from({length:8},()=>fetch(origin+'/api/local-test-session',{method:'POST',headers:{...headers('alice'),'Content-Type':'text/plain'},body:'private-concurrent-payload',signal:AbortSignal.timeout(20000)})))
 assert.ok(responses.every(r=>r.status===415))
 await Promise.all(responses.map(r=>r.text()))
 const after=await operation('alice','records',filter)
 assert.equal(after.body.status,'completed')
 const added=after.body.records.filter(r=>!known.has(r.id))
 assert.equal(added.length,8)
 assert.equal(new Set(added.map(r=>r.correlation)).size,8)
 assert.ok(added.every(r=>r.tenantId===tenant.alice&&r.source===source))
 assert.equal(JSON.stringify(added).includes('private-concurrent-payload'),false)
})
