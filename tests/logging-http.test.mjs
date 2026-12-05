import assert from 'node:assert/strict'
import { test } from 'node:test'
import { writeFileSync } from 'node:fs'
import { operation, createDiagnostic, tenant, source, query } from './logging-helpers.mjs'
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
