import {createAudit} from '@nuxt-layers/audit'
import type {Action,Caller,Producer,Resource} from '@nuxt-layers/audit'
import {createAuditOperator} from '@nuxt-layers/audit/operator-server'
import {auditPool} from './audit-database.mjs'
import {actors,directory} from './acceptance-fixtures'
import {resolveLocalTestSession} from './local-test-subject'
import {qualifiedClock} from './desktop-utc-reading'
type Event=Parameters<typeof getRequestHeader>[0]
export const auditSource='application-test-template'
const auditPurpose='acceptance'
// Application-owned synthetic directory is the tenant authority, not Logging.
async function tenantForSubject(subjectId:string|null){
 if(!subjectId)return null
 const actor=await directory.describeActor(subjectId)
 return actor?.memberships.length===1?actor.memberships[0]?.tenantId??null:null
}
const producers=new WeakMap<Event,Producer>()
export async function auditCaller(event:Event):Promise<Caller|null>{
 const session=resolveLocalTestSession(event)
 if(!session)return null
 const subjectId=actors[session.actor],tenantId=await tenantForSubject(subjectId)
 return tenantId?{tenantId,subjectId,assurance:{synthetic:true,authenticatedAt:session.authenticatedAt}}:null
}
const actorOf=(caller:Caller)=>Object.keys(actors).find(k=>actors[k as keyof typeof actors]===caller.subjectId)
const reads=new Set<Action>(['audit.health','audit.query','audit.detail','audit.resource.query','audit.verify','audit.coverage','audit.catalogue','audit.review.read','audit.exchange.read','audit.anchor.verify'])
const controls=new Set<Action>(['audit.submit','audit.review','audit.preserve','audit.checkpoint','audit.export','audit.attest'])
export const auditManager=(actor:string|undefined)=>!!actor&&['admin','alice','bob','outsider'].includes(actor)
async function decide(caller:Caller,action:Action,resource:Resource){
 const actor=actorOf(caller),source=resource.type==='audit.stream'?resource.id:resource.source
 const scoped=!!actor&&await tenantForSubject(caller.subjectId)===caller.tenantId&&resource.tenantId===caller.tenantId&&source===auditSource&&(resource.purpose===undefined||resource.purpose===auditPurpose)
 const allowed=scoped&&(reads.has(action)||auditManager(actor)&&controls.has(action))
 return {allowed,reason:allowed?'synthetic-scoped-access':'denied'}
}
let service:ReturnType<typeof createAudit<Event>>|undefined
export function hostAudit(){
 if(service)return service
 const pool=auditPool()
 service=createAudit<Event>({pool,resolveCaller:auditCaller,resolveProducer:event=>producers.get(event)??null,decide,
  definitions:[{source:auditSource,type:'acceptance.fixture',version:1,policyRevision:'local-synthetic-v1',retentionClass:'local-acceptance',captureTier:'controlled',family:13,purpose:'acceptance',sensitivity:'synthetic',allowedOutcomes:['committed'],allowedActors:['human']}],
  requiredDefinitions:[{source:auditSource,type:'acceptance.fixture',version:1,minimumTier:'controlled'}],
  admit:({receiptTime})=>({allowed:true,reference:'local-synthetic-v1',region:'local-desktop',retainUntil:new Date(Date.parse(receiptTime)+86400000).toISOString(),requireQualifiedTime:true}),
  readTime:async()=>{const time=await qualifiedClock.now();return time?{time,quality:'qualified',reference:'desktop-policy-qualified'}:{time:new Date().toISOString(),quality:'unknown'}},
  approveLifecycle:({caller,request})=>({allowed:auditManager(actorOf(caller))&&['hold','checkpoint'].includes(request.kind),reference:'local-synthetic-preservation-v1'})})
 return service
}
export function auditOperator(){
 return createAuditOperator({audit:hostAudit(),allow:async(event,{input,mode})=>{
  const caller=await auditCaller(event)
  return !!caller&&input.source===auditSource&&(!('purpose' in input)||input.purpose===auditPurpose)&&(mode==='read'||auditManager(actorOf(caller)))
 }})
}
export async function submitAuditFixture(event:Event){
 const caller=await auditCaller(event)
 if(!caller||!auditManager(actorOf(caller)))return {status:'rejected',code:'AUDIT_DENIED'}
 const time=await qualifiedClock.now()
 if(!time)return {status:'unavailable',code:'AUDIT_TIME_UNAVAILABLE'}
 const eventId=globalThis.crypto.randomUUID()
 producers.set(event,{...caller,source:auditSource,actorKind:'human',assuranceRef:'synthetic-local-session'})
 try{return await hostAudit().submit(event,{sourceEventId:eventId,type:'acceptance.fixture',version:1,targetType:'acceptance',targetId:eventId,outcome:'committed',occurrenceTime:time,observationTime:time})}finally{producers.delete(event)}
}
