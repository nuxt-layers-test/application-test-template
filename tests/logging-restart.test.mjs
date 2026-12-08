import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { operation, query, tenant } from './logging-helpers.mjs'
test('same diagnostic and local delivery survive host and provider restart', async () => {
  const saved=JSON.parse(readFileSync('.logging-acceptance.json','utf8'))
  const q=query(tenant.alice,{id:saved.id,from:new Date(Date.parse(saved.receiptTime)-1000).toISOString()})
  const result=await operation('alice','records',q)
  assert.equal(result.body.status,'completed')
  assert.equal(result.body.records.length,1)
  assert.equal(result.body.records[0].id,saved.id)
  assert.equal(result.body.records[0].receiptTime,saved.receiptTime)
  const delivery=await operation('alice','delivery',q)
  assert.equal(delivery.body.records[0].delivery.find(d=>d.target==='local').status,'delivered')
  assert.equal((await operation('outsider','records',q)).body.status,'rejected')
})
