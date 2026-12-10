import { defineHostOperation, observeHostDiagnostic } from '../../utils/host-error-normalisation'
import type {QueryKind} from '@nuxt-layers/message-queue/server'
import {requireMqSubject,withMq,observeMqOutcome} from '../../utils/message-queue-http'
export default defineHostOperation(async event=>{
 const subject=await requireMqSubject(event),q=getQuery(event)
 const kind=q.kind??'overview'
 if(typeof kind!=='string'||!['overview','subscriptions','deliveries','attempts','custody','controls','administration'].includes(kind)||Object.keys(q).some(k=>!['kind','cursor','search','state'].includes(k))||[q.cursor,q.search,q.state].some(v=>v!==undefined&&typeof v!=='string'))throw createError({statusCode:400,statusMessage:'Invalid query'})
 try{return await observeMqOutcome(event,await withMq(subject,queue=>queue.queryHistory(subject,subject.tenantId,kind as QueryKind,typeof q.cursor==='string'?q.cursor:null,{search:typeof q.search==='string'?q.search:'',state:typeof q.state==='string'?q.state:''},50))) }
 catch{await observeHostDiagnostic(event,'message-queue.provider.unavailable');return {state:'unavailable'}}
})
