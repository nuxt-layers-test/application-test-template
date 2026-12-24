import assert from 'node:assert/strict'
import {test} from 'node:test'
const origin='http://localhost:3000',source='application-test-template',token=process.env.APPLICATION_TEST_TOKEN
assert.match(token??'',/^[a-f0-9]{64}$/)
const headers=actor=>({Origin:origin,'Content-Type':'application/json',...(actor?{'x-configuration-test-token':token,'x-configuration-test-actor':actor}:{})})
async function call(actor,operation,input={source,purpose:'acceptance'},extra={}){
 const response=await fetch(origin+'/api/audit-operation',{method:'POST',headers:{...headers(actor),...extra},body:JSON.stringify({operation,input})})
 return {http:response.status,body:await response.json()}
}
test('real Audit custody, provenance and tenant scope',async()=>{
 const fixture=await fetch(origin+'/api/audit-fixture',{method:'POST',headers:headers('alice')});assert.equal(fixture.status,200)
 const receipt=await fixture.json();assert.equal(receipt.status,'accepted')
 const detail=await call('alice','detail',{source,purpose:'acceptance',evidenceId:receipt.evidenceId})
 assert.equal(detail.body.status,'ok');assert.equal(detail.body.evidence.receiptTimeQuality,'qualified')
 assert.equal(detail.body.provenance.source,source);assert.equal(detail.body.evidence.classification,'native-assertion')
 assert.equal((await call('reader','detail',{source,purpose:'acceptance',evidenceId:receipt.evidenceId})).body.status,'ok')
 assert.equal((await call('outsider','detail',{source,purpose:'acceptance',evidenceId:receipt.evidenceId})).body.status,'rejected')
 assert.equal((await call('admin','detail',{source,purpose:'acceptance',evidenceId:receipt.evidenceId})).body.status,'rejected')
 assert.equal((await call('alice','verify',{source})).body.status,'verified')
 assert.equal((await call('reader','record',{source,requestId:'reader-test',kind:'hold',reason:'acceptance',reference:receipt.evidenceId})).body.status,'rejected')
 assert.equal((await call('alice','record',{source,requestId:crypto.randomUUID(),kind:'hold',reason:'acceptance',reference:receipt.evidenceId})).body.status,'accepted')
 assert.equal((await call('alice','review',{source})).body.status,'ok')
})
test('browser cannot forge producer, tenant or credentials',async()=>{
 assert.equal((await call(null,'health',{source})).http,401)
 assert.equal((await call('alice','health',{source},{Origin:'http://example.invalid'})).http,403)
 assert.equal((await call('alice','submit',{source})).body.status,'rejected')
 assert.equal((await call('alice','query',{source,purpose:'acceptance',tenantId:'forged'})).body.status,'rejected')
 assert.equal((await call('alice','health',{source},{'x-configuration-test-token':'0'.repeat(64)})).http,401)
})

test('Audit refuses purposes and streams outside the host policy',async()=>{
 for(const actor of ['admin','alice','reader','outsider']){
  assert.equal((await call(actor,'query',{source,purpose:'unapproved-purpose'})).body.code,'AUDIT_DENIED')
  assert.equal((await call(actor,'health',{source:'unapproved-stream'})).body.code,'AUDIT_DENIED')
 }
})
