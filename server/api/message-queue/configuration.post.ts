import {createHash} from 'node:crypto'
import {requireMqSubject,mqJson,withMq,effectiveMqConfiguration} from '../../utils/message-queue-http'
import {mqPolicyRevision} from '../../utils/message-queue-runtime'
export default defineEventHandler(async event=>{
 const subject=await requireMqSubject(event,true),body=await mqJson(event,512)
 if(Object.keys(body).length!==1||body.confirmed!==true)throw createError({statusCode:400,statusMessage:'Explicit confirmation required'})
 try{
  const snapshot=await effectiveMqConfiguration(subject.tenantId)
  if(!snapshot)return {state:'unavailable'}
  return await withMq(subject,async q=>{
   const current=await q.queryHistory(subject,subject.tenantId,'administration')
   if(current.state!=='available')return current
   const row=current.items[0],revision=Number(row?.configurationRevision)
   if(!Number.isSafeInteger(revision)||revision<0)return {state:'unavailable'}
   if(row?.configurationSourceRevision===snapshot.reference)return {state:'already-applied',reference:snapshot.reference,revision}
   const requestId='configuration-'+createHash('sha256').update(JSON.stringify([subject.tenantId,subject.actorId,revision,snapshot.reference])).digest('hex')
   const receipt=await q.control(subject,{action:'configuration-apply',tenantId:subject.tenantId,actorId:subject.actorId,policyRevision:mqPolicyRevision,requestId,targetId:'configuration',reason:'Apply verified effective local Configuration snapshot',expectedRevision:revision,configurationRevision:snapshot.reference,settings:snapshot.settings})
   return {...receipt,reference:snapshot.reference}
  })
 }catch{return {state:'unknown'}}
})
