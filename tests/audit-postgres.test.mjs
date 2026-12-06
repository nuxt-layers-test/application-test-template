import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createAudit} from '@nuxt-layers/audit'
import {auditPool} from '../scripts/audit-database.mjs'
const tenant='audit-independent-'+crypto.randomUUID(),source='independent-consumer',subjectId='test-producer'
const definition={source,type:'test.event',version:1,policyRevision:'test',retentionClass:'test',captureTier:'controlled',family:13,purpose:'test',sensitivity:'synthetic',allowedOutcomes:['committed'],allowedActors:['human']}
const options=pool=>({pool,resolveCaller:e=>e,resolveProducer:e=>({...e,source,actorKind:'human'}),decide:(c,a,r)=>({allowed:c.tenantId===r.tenantId,reason:'fixture'}),definitions:[definition],requiredDefinitions:[],admit:({receiptTime})=>({allowed:true,reference:'test',region:'local',retainUntil:new Date(Date.parse(receiptTime)+86400000).toISOString(),requireQualifiedTime:false})})
test('independent headless consumer: PostgreSQL custody survives reconnect, replay and isolation',async()=>{
 let pool=auditPool(),audit=createAudit(options(pool));const caller={tenantId:tenant,subjectId,assurance:null}
 const instant=new Date().toISOString(),event={sourceEventId:'event1',type:'test.event',version:1,targetType:'test',targetId:'target',outcome:'committed',occurrenceTime:instant,observationTime:instant}
 try{
  const first=await audit.submit(caller,event);assert.equal(first.status,'accepted');await pool.end();pool=auditPool();audit=createAudit(options(pool))
  const retry=await audit.submit(caller,event);assert.equal(retry.code,'AUDIT_DUPLICATE');assert.equal(retry.evidenceId,first.evidenceId)
  assert.equal((await audit.submit(caller,{...event,targetId:'conflict'})).code,'AUDIT_IDEMPOTENCY_CONFLICT')
  assert.equal((await audit.verify(caller,source)).status,'verified')
  assert.equal((await audit.detail({...caller,tenantId:tenant+'-other'},{source,purpose:'test',evidenceId:first.evidenceId})).status,'rejected')
  const db=await pool.connect();try{
   await db.query('BEGIN');await db.query("SELECT set_config('audit.tenant_id',$1,true)",[tenant+'-other'])
   assert.equal((await db.query('SELECT evidence_id FROM audit.evidence WHERE tenant_id=$1',[tenant])).rows.length,0)
   await db.query('ROLLBACK')
   await assert.rejects(db.query('DELETE FROM audit.evidence WHERE false'))
  }finally{db.release()}
 }finally{await pool.end()}
})
