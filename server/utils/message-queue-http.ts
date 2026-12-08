import { reportHostDiagnostic, reportHostFailure } from './host-error-normalisation'
import {createHash} from 'node:crypto'
import {messageQueueConfigurationKeys,messageQueuePolicyFromConfiguration,type RuntimeSql} from '@nuxt-layers/message-queue/server'
import {resolveLocalTestSubject,requireLocalSessionMutation} from './local-test-subject'
import {composeApplicationMessageQueue,mqSubject,mqOwnerPool,mqClock,type MqSnapshot,type MqSubject} from './message-queue-runtime'

type RequestEvent=Parameters<typeof getRequestHeader>[0]
export async function requireMqSubject(event:RequestEvent,mutation=false){
 setResponseHeader(event,'Cache-Control','private, no-store')
 setResponseHeader(event,'X-Content-Type-Options','nosniff')
 if(mutation){try{requireLocalSessionMutation(event)}catch(error){throw await reportHostFailure(event,error)}}
 const principal=await resolveLocalTestSubject(event)
 if(!principal){await reportHostDiagnostic(event,'message-queue.access.required');throw createError({statusCode:401,statusMessage:'Local session required'})}
 const subject=mqSubject(principal.identityId,principal.assurance.authenticatedAt)
 if(!subject||mutation&&(subject.role!=='operator'||!subject.fresh)){await reportHostDiagnostic(event,'message-queue.access.denied');throw createError({statusCode:403,statusMessage:'Message Queue access denied'})}
 return subject
}
export async function effectiveMqConfiguration(tenantId:string,onUnavailable?:(reason:string)=>void):Promise<MqSnapshot|null>{
 const unavailable=(reason:string)=>{onUnavailable?.(reason);return null}
 const answer=await getConfiguration({tenantId,keys:messageQueueConfigurationKeys,visibility:'server'})
 if(!answer)return unavailable('configuration-scope-unavailable')
 if(answer.unavailableKeys?.length)return unavailable('configuration-keys-unavailable')
 const settings=messageQueuePolicyFromConfiguration(answer.values)
 if(!settings)return unavailable('configuration-policy-values-missing-or-invalid')
 if(messageQueueConfigurationKeys.some(k=>!answer.provenance[k]||answer.revisions[k]?.definitionOwner!=='message-queue'||answer.revisions[k]?.definitionVersion!==1||answer.revisions[k]?.qualification==='legacy-unverified'))return unavailable('configuration-provenance-unqualified')
 const evidence=messageQueueConfigurationKeys.map(k=>[k,answer.values[k],answer.provenance[k],answer.revisions[k]])
 return {settings,reference:'configuration:sha256:'+createHash('sha256').update(JSON.stringify(evidence)).digest('hex')}
}
export async function withMq<T>(subject:MqSubject,run:(queue:ReturnType<typeof composeApplicationMessageQueue>)=>Promise<T>):Promise<T>{
 const pool=mqOwnerPool('message_queue')
 try{
  const sql:RuntimeSql={async query(statement,values){const result=await pool.query(statement,[...values]);return {rows:result.rows}}}
  return await run(composeApplicationMessageQueue({sql,clock:mqClock,configuration:t=>t===subject.tenantId?effectiveMqConfiguration(t):Promise.resolve(null)}))
 }finally{await pool.end()}
}
export async function mqJson(event:RequestEvent,limit:number):Promise<Record<string,unknown>>{
 if(!/^application\/json(?:\s*;|$)/i.test(getRequestHeader(event,'content-type')??''))throw createError({statusCode:400,statusMessage:'JSON required'})
 const length=Number(getRequestHeader(event,'content-length')??0)
 if(!Number.isSafeInteger(length)||length<1||length>limit)throw createError({statusCode:413,statusMessage:'Invalid request size'})
 const raw=await readRawBody(event)
 if(!raw||Buffer.byteLength(raw)>limit)throw createError({statusCode:413,statusMessage:'Invalid request size'})
 let body:unknown
 try{body=JSON.parse(raw)}catch{throw createError({statusCode:400,statusMessage:'Invalid JSON'})}
 if(!body||typeof body!=='object'||Array.isArray(body))throw createError({statusCode:400,statusMessage:'Invalid command'})
 return body as Record<string,unknown>
}

/** Report only documented unavailable/unknown provider outcomes from the host boundary. */
export async function observeMqOutcome<T>(event:RequestEvent,result:T):Promise<T>{
 const state=(result as {state?:unknown}|null)?.state
 if(state==='unavailable'||state==='unknown')await reportHostDiagnostic(event,'message-queue.provider.unavailable')
 return result
}
