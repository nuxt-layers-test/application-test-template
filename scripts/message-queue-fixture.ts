// Explicit local-only workload; never a browser endpoint or background worker.
// Reuses the independently provisioned synthetic producer/consumer owners, but a different tenant/event identity.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import type {Claim,Accepted,Envelope,RuntimeSql} from '@nuxt-layers/message-queue/server'
import {sourceOutbox} from '@nuxt-layers/message-queue/outbox'
import {composeApplicationMessageQueue,mqOwnerPool,mqClock,mqProducer,mqConsumers,type MqSubject} from '../server/utils/message-queue-runtime'
import {tenantA,installationTenant} from '../server/utils/acceptance-fixtures'

const scope=process.argv[2]??'tenant'
const resume=process.argv[3]
if(!['tenant','installation'].includes(scope)||process.argv.length>4||resume!==undefined&&!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(resume))throw Error('Usage: pnpm mq:fixture tenant|installation [existing-event-uuid]')
const tenantId=scope==='installation'?installationTenant:tenantA
const actor=scope==='installation'?'admin':'alice'
const token=process.env.APPLICATION_TEST_TOKEN
if(!token||! /^[a-f0-9]{64}$/.test(token))throw Error('Existing local application test token required')
const origin='http://localhost:3000'
const headers={'x-configuration-test-token':token,'x-configuration-test-actor':actor,Origin:origin,'Content-Type':'application/json'}
async function request(path:string,body?:object){
 const r=await fetch(origin+'/api/message-queue/'+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error('Local MQ API refused: '+r.status)
 return await r.json()
}
const session=await request('session')
assert.equal(session.tenantId,tenantId);assert.equal(session.canControl,true)
const applied=await request('configuration',{confirmed:true})
assert.ok(['committed','already-applied'].includes(applied.state),'Effective Configuration must be applied: '+JSON.stringify({state:applied.state,stage:applied.stage,reason:applied.reason}))
assert.match(applied.reference,/^configuration:sha256:[a-f0-9]{64}$/)
for(const id of mqConsumers){
 const h=await request('history?kind=subscriptions&search='+encodeURIComponent(id))
 assert.equal(h.state,'available')
 const old=h.items.find((r:Record<string,unknown>)=>r.subscriptionId===id)
 if(old?.active){
  assert.equal(old.consumerId,id);assert.equal(old.producerId,mqProducer);assert.equal(old.eventType,'fixture.created');assert.equal(old.schemaVersion,1);assert.equal(old.classification,'internal')
 }else{
  const r=await request('control',{action:'subscription-put',targetId:id,consumerId:id,producerId:mqProducer,eventType:'fixture.created',schemaVersion:1,classification:'internal',expectedRevision:Number(old?.revision??0),requestId:randomUUID(),reason:'Explicit local application fixture'})
  assert.equal(r.state,'committed')
 }
}
const mq=mqOwnerPool('message_queue'),source=mqOwnerPool('mq_test_producer'),a=mqOwnerPool('mq_test_consumer_a'),b=mqOwnerPool('mq_test_consumer_b')
const worker:MqSubject={actorId:'application-fixture-worker',tenantId,role:'worker',fresh:false}
const sql:RuntimeSql={async query(statement,values){const r=await mq.query(statement,[...values]);return {rows:r.rows}}}
const queue:ReturnType<typeof composeApplicationMessageQueue>=composeApplicationMessageQueue({sql,clock:mqClock,
 workerReady:async t=>{
  const h=await queue.queryHistory(worker,t,'administration')
  return h.state==='available'&&h.items[0]?.configurationSourceRevision===applied.reference&&h.items[0]?.providerEvidence==='pointer-check-passed'&&h.items[0]?.paused===false
 },
 intake:()=>({permits:async claim=>{
  if(claim.event.eventType!=='fixture.created'||claim.event.schemaVersion!==1||claim.event.classification!=='internal')return false
  const r=await source.query('SELECT claim=$2::jsonb AS exact FROM mq_test_producer.outbox WHERE event_id=$1',[claim.event.eventId,JSON.stringify(claim)])
  return r.rows[0]?.exact===true
 }}),
 consumers:{resolve:async lease=>{
  const pool=lease.consumerId===mqConsumers[0]?a:lease.consumerId===mqConsumers[1]?b:null
  const schema=lease.consumerId===mqConsumers[0]?'mq_test_consumer_a':'mq_test_consumer_b'
  if(!pool||lease.tenantId!==tenantId)return null
  return {receive:async(_lease,event:Envelope)=>{
   if(event.tenantId!==tenantId||event.producerId!==mqProducer||event.eventType!=='fixture.created'||event.schemaVersion!==1||event.classification!=='internal')return 'quarantined'
   const client=await pool.connect()
   try{
    await client.query('BEGIN')
    await client.query(`INSERT INTO ${schema}.intake(tenant_id,producer_id,event_id,envelope) VALUES($1,$2,$3,$4::jsonb) ON CONFLICT DO NOTHING`,[event.tenantId,event.producerId,event.eventId,JSON.stringify(event)])
    const r=await client.query(`SELECT envelope=$4::jsonb AS exact FROM ${schema}.intake WHERE tenant_id=$1 AND producer_id=$2 AND event_id=$3`,[event.tenantId,event.producerId,event.eventId,JSON.stringify(event)])
    if(r.rows[0]?.exact!==true){await client.query('ROLLBACK');return 'quarantined'}
    await client.query('COMMIT');return 'acknowledged'
   }catch{await client.query('ROLLBACK');return 'unknown'}finally{client.release()}
  }}
 }}
})
try{
 const now=await mqClock.now();assert.ok(now,'Qualified Clock required')
 const eventId=resume??randomUUID()
 console.log('Application fixture event: '+eventId+' (resume using the same scope and UUID if interrupted)')
 const claim:Claim={checkpoint:eventId,commitmentEvidence:'application-fixture:'+eventId,event:{tenantId,producerId:mqProducer,eventId,eventType:'fixture.created',schemaVersion:1,classification:'internal',resourceId:eventId,resourceRevision:'1',correlationId:eventId,occurredAt:now,payload:{fixture:true}}}
 if(!resume){
 const client=await source.connect()
 try{
  await client.query('BEGIN')
  await client.query('INSERT INTO mq_test_producer.business_record VALUES($1,$2::jsonb)',[eventId,JSON.stringify(claim.event.payload)])
  await client.query('INSERT INTO mq_test_producer.outbox(event_id,claim) VALUES($1,$2::jsonb)',[eventId,JSON.stringify(claim)])
  await client.query('COMMIT')
 }catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
 }else{
  const r=await source.query('SELECT claim FROM mq_test_producer.outbox WHERE event_id=$1',[eventId])
  const e=r.rows[0]?.claim?.event
  assert.ok(e&&e.tenantId===tenantId&&e.producerId===mqProducer&&e.eventId===eventId,'Resume only an existing application fixture in the selected scope')
 }
 const outbox=sourceOutbox({
  claimCommitted:async()=>{const r=await source.query('SELECT claim FROM mq_test_producer.outbox WHERE event_id=$1 AND receipt IS NULL',[eventId]);return r.rows[0]?.claim??null},
  checkpoint:async(c:Claim,receipt:Accepted)=>{
   const r=await source.query('UPDATE mq_test_producer.outbox SET receipt=$2::jsonb WHERE event_id=$1 AND claim=$3::jsonb AND (receipt IS NULL OR receipt=$2::jsonb)',[eventId,JSON.stringify(receipt),JSON.stringify(c)])
   assert.equal(r.rowCount,1)
  }
 })
 const receipt=await queue.handoff(worker,outbox)
 assert.ok(receipt.state==='accepted'||resume&&receipt.state==='empty','Source checkpoint not confirmed')
 const deadline=performance.now()+15000
 let rows:readonly Record<string,unknown>[]=[]
 do{
  const result=await queue.dispatchOne(worker)
  if(result.state==='held'||result.state==='unavailable')throw Error('Dispatch held/unavailable; stop other local workers and reconcile existing scope before retrying')
  const h=await queue.queryHistory(worker,tenantId,'deliveries',null,{search:eventId},100)
  assert.equal(h.state,'available')
  if(h.state==='available')rows=h.items.filter(row=>row.eventId===eventId)
  if(rows.length===2&&rows.every(row=>row.state==='acknowledged'))break
  await new Promise(r=>setTimeout(r,200))
 }while(performance.now()<deadline)
 assert.equal(rows.length,2);assert.ok(rows.every(row=>row.state==='acknowledged'))
 for(const [pool,schema] of [[a,'mq_test_consumer_a'],[b,'mq_test_consumer_b']] as const){
  const result=await pool.query(`SELECT count(*)::int AS n FROM ${schema}.intake WHERE tenant_id=$1 AND producer_id=$2 AND event_id=$3`,[tenantId,mqProducer,eventId])
  assert.equal(result.rows[0]?.n,1)
 }
 console.log('PASS: application-scoped committed source, Configuration, qualified Clock, two durable consumer effects and acknowledged transport. Event '+eventId)
}finally{await Promise.all([mq.end(),source.end(),a.end(),b.end()])}
