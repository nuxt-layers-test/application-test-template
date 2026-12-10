import { defineHostOperation, observeHostDiagnostic } from '../../utils/host-error-normalisation'
import {createHash} from 'node:crypto'
import {requireMqSubject,mqJson,withMq,effectiveMqConfiguration,observeMqOutcome} from '../../utils/message-queue-http'
import {mqPolicyRevision} from '../../utils/message-queue-runtime'
export default defineHostOperation(async event=>{
 const subject=await requireMqSubject(event,true),body=await mqJson(event,512)
 if(Object.keys(body).length!==1||body.confirmed!==true)throw createError({statusCode:400,statusMessage:'Explicit confirmation required'})
 let stage='configuration-read'
 try{
  let reason='configuration-snapshot-unavailable'
  const snapshot=await effectiveMqConfiguration(subject.tenantId,value=>{reason=value})
  if(!snapshot){await observeHostDiagnostic(event,'message-queue.configuration.unavailable');return {state:'unavailable',stage,reason}}
  stage='provider-administration'
  return await observeMqOutcome(event,await withMq(subject,async q=>{
   const current=await q.queryHistory(subject,subject.tenantId,'administration')
   if(current.state!=='available')return {...current,stage}
   const row=current.items[0],revision=Number(row?.configurationRevision)
   if(!Number.isSafeInteger(revision)||revision<0)return {state:'unavailable',stage,reason:'invalid-configuration-revision'}
   if(row?.configurationSourceRevision===snapshot.reference)return {state:'already-applied',reference:snapshot.reference,revision}
   const requestId='configuration-'+createHash('sha256').update(JSON.stringify([subject.tenantId,subject.actorId,revision,snapshot.reference])).digest('hex')
   stage='configuration-control'
   const receipt=await q.control(subject,{action:'configuration-apply',tenantId:subject.tenantId,actorId:subject.actorId,policyRevision:mqPolicyRevision,requestId,targetId:'configuration',reason:'Apply verified effective local Configuration snapshot',expectedRevision:revision,configurationRevision:snapshot.reference,settings:snapshot.settings})
   return {...receipt,reference:snapshot.reference,stage}
  }))
 }catch{await observeHostDiagnostic(event,stage==='configuration-read'?'message-queue.configuration.unavailable':'message-queue.provider.unavailable');return {state:'unknown',stage}}
})
