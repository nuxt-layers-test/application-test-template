import { defineHostOperation, observeHostDiagnostic } from '../../utils/host-error-normalisation'
import type {NativeExportRequest} from '@nuxt-layers/message-queue/server'
import {requireMqSubject,mqJson,withMq,observeMqOutcome} from '../../utils/message-queue-http'
export default defineHostOperation(async event=>{
 const subject=await requireMqSubject(event,true),body=await mqJson(event,4096)
 if(Object.keys(body).some(k=>!['kind','format','scope','filter','cursor'].includes(k)))throw createError({statusCode:400,statusMessage:'Invalid export fields'})
 try{return await observeMqOutcome(event,await withMq(subject,q=>q.exportHistory(subject,subject.tenantId,body as NativeExportRequest))) }
 catch{await observeHostDiagnostic(event,'message-queue.provider.unavailable');return {state:'unavailable'}}
})
