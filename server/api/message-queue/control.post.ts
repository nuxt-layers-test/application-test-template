import { defineHostOperation, observeHostDiagnostic } from '../../utils/host-error-normalisation'
import type {Control} from '@nuxt-layers/message-queue/server'
import {mqPolicyRevision} from '../../utils/message-queue-runtime'
import {requireMqSubject,mqJson,withMq,observeMqOutcome} from '../../utils/message-queue-http'
export default defineHostOperation(async event=>{
 const subject=await requireMqSubject(event,true),body=await mqJson(event,16384)
 if(Object.keys(body).some(k=>!['action','targetId','requestId','reason','expectedRevision','consumerId','producerId','eventType','schemaVersion','classification'].includes(k)))throw createError({statusCode:400,statusMessage:'Invalid command fields'})
 if(!['subscription-put','subscription-revoke','replay','dispatch-pause','dispatch-resume'].includes(String(body.action))){await observeHostDiagnostic(event,'message-queue.access.denied');throw createError({statusCode:403,statusMessage:'Control denied'})}
 const request={...body,tenantId:subject.tenantId,actorId:subject.actorId,policyRevision:mqPolicyRevision} as Control
 try{return await observeMqOutcome(event,await withMq(subject,q=>q.control(subject,request))) }
 catch{await observeHostDiagnostic(event,'message-queue.provider.unavailable');return {state:'unknown'}}
})
