import type {NativeExportRequest} from '@nuxt-layers/message-queue/server'
import {requireMqSubject,mqJson,withMq} from '../../utils/message-queue-http'
export default defineEventHandler(async event=>{
 const subject=await requireMqSubject(event,true),body=await mqJson(event,4096)
 if(Object.keys(body).some(k=>!['kind','format','scope','filter','cursor'].includes(k)))throw createError({statusCode:400,statusMessage:'Invalid export fields'})
 try{return await withMq(subject,q=>q.exportHistory(subject,subject.tenantId,body as NativeExportRequest)) }
 catch{return {state:'unavailable'}}
})
