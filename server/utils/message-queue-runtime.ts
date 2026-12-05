import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import pg from 'pg'
import {createRequiredClock} from '@nuxt-layers/clock/core'
import {composeMessageQueue,type ClockPort,type Control,type RuntimeSql,type IntakeAuthority,type ConsumerResolver,type MessageQueuePolicy} from '@nuxt-layers/message-queue/server'
import {readDesktopUtc,requiredDesktopUtcProvider} from './desktop-utc'
import {actors,tenantA,installationTenant} from './acceptance-fixtures'

export const mqProducer='application-test-template'
export const mqConsumers=['application-inbox-a','application-inbox-b'] as const
export type MqSubject={actorId:string;tenantId:string;role:'operator'|'reader'|'worker';fresh:boolean}
export type MqSnapshot={reference:string;settings:MessageQueuePolicy}
export const mqPolicyRevision='application-test-mq-v1'

export function mqSubject(identityId:string,authenticatedAt:string):MqSubject|null{
 const age=Date.now()-Date.parse(authenticatedAt)
 const fresh=Number.isFinite(age)&&age>=0&&age<=15*60*1000
 if(identityId===actors.admin)return {actorId:identityId,tenantId:installationTenant,role:'operator',fresh}
 if(identityId===actors.alice||identityId===actors.bob)return {actorId:identityId,tenantId:tenantA,role:'operator',fresh}
 if(identityId===actors.reader)return {actorId:identityId,tenantId:tenantA,role:'reader',fresh:false}
 return null
}
export const mqClock:ClockPort={async now(){
 try{
  const snapshot=await readDesktopUtc()
  if(snapshot.status!=='publisher-reports-trusted'||!snapshot.evidence)return null
  const instant=createRequiredClock(requiredDesktopUtcProvider(snapshot.evidence)).now()
  return {instant,quality:'qualified',evidenceId:'desktop-utc-v2:sha256:'+createHash('sha256').update(JSON.stringify(snapshot.evidence)).digest('hex')}
 }catch{return null}
}}
const owners=['message_queue','mq_test_producer','mq_test_consumer_a','mq_test_consumer_b'] as const
export type MqOwner=typeof owners[number]
export function mqOwnerPool(owner:MqOwner){
 if(process.platform!=='win32'||!process.env.LOCALAPPDATA||!owners.includes(owner))throw Error('Scoped local MQ owner unavailable')
 const c=JSON.parse(readFileSync(join(process.env.LOCALAPPDATA,'NuxtLayers','development','owners',owner,'runtime.json'),'utf8'))
 if(c.schema!==owner||c.user!=='nl_'+owner+'_runtime'||c.host!=='127.0.0.1'||c.port!==5432||c.database!=='nuxt_layers'||! /^[a-f0-9]{64}$/.test(c.password))throw Error('Invalid scoped MQ owner descriptor')
 return new pg.Pool({host:c.host,port:c.port,database:c.database,user:c.user,password:c.password,connectionTimeoutMillis:5000,max:2})
}
export function composeApplicationMessageQueue(options:{
 sql:RuntimeSql;clock:ClockPort;configuration?:(tenantId:string)=>Promise<MqSnapshot|null>;
 intake?:(subject:MqSubject)=>IntakeAuthority;consumers?:ConsumerResolver;workerReady?:(tenantId:string)=>Promise<boolean>
}){
 const allowed=(s:MqSubject,t:string)=>s.tenantId===t&&(t===tenantA||t===installationTenant)
 const operator=(s:MqSubject,t:string)=>allowed(s,t)&&s.role==='operator'&&s.fresh
 return composeMessageQueue<MqSubject>({sql:options.sql,clock:options.clock,
  intake:s=>({permits:async claim=>s.role==='worker'&&allowed(s,claim.event.tenantId)&&claim.event.producerId===mqProducer&&await options.workerReady?.(s.tenantId)===true&&await options.intake?.(s).permits(claim)===true}),
  consumers:options.consumers??{resolve:async()=>null},
  authority:{
   dispatch:async(s,l)=>s.role==='worker'&&allowed(s,l.tenantId)&&mqConsumers.some(id=>id===l.consumerId)&&await options.workerReady?.(s.tenantId)===true,
   history:async(s,t)=>allowed(s,t),
   exportHistory:async(s,t)=>operator(s,t)?{actorId:s.actorId,policyRevision:mqPolicyRevision}:null,
   control:async(s,c:Control)=>operator(s,c.tenantId)&&c.actorId===s.actorId&&c.policyRevision===mqPolicyRevision&&(
    c.action==='configuration-apply'||c.action==='dispatch-pause'||c.action==='dispatch-resume'||c.action==='replay'||
    c.action==='subscription-revoke'&&mqConsumers.some(id=>id===c.targetId)||
    c.action==='subscription-put'&&mqConsumers.some(id=>id===c.targetId)&&c.targetId===c.consumerId&&c.producerId===mqProducer&&c.eventType==='fixture.created'&&c.schemaVersion===1&&c.classification==='internal'),
   configure:async(s,c)=>{
    if(!operator(s,c.tenantId)||!options.configuration)return false
    const actual=await options.configuration(c.tenantId)
    return !!actual&&actual.reference===c.configurationRevision&&Object.keys(actual.settings).every(k=>actual.settings[k as keyof MessageQueuePolicy]===c.settings[k as keyof MessageQueuePolicy])
   },
   // No synthetic legal authority. Lifecycle controls stay denied.
  }
 })
}
