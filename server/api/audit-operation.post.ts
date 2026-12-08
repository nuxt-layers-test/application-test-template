import {auditOperator} from '../utils/host-audit'
import type {OperatorRequest} from '@nuxt-layers/audit/operator-server'
import {requireLocalSessionMutation,resolveLocalTestSession} from '../utils/local-test-subject'
export default defineEventHandler(async event=>{
 setResponseHeader(event,'Cache-Control','private, no-store')
 requireLocalSessionMutation(event)
 if(!resolveLocalTestSession(event))throw createError({statusCode:401})
 if(!/^application\/json(?:\s*;|$)/i.test(getRequestHeader(event,'content-type')??''))throw createError({statusCode:415})
 const length=Number(getRequestHeader(event,'content-length'))
 if(!Number.isSafeInteger(length)||length<1||length>16384)throw createError({statusCode:413})
 const raw=await readRawBody(event)
 if(!raw||Buffer.byteLength(raw)>16384)throw createError({statusCode:413})
 let input:OperatorRequest
 try{input=JSON.parse(raw)}catch{throw createError({statusCode:400})}
 try{
  const result=await auditOperator()(event,input)
  return result
 }catch{return {status:'unavailable',code:'AUDIT_UNAVAILABLE'}}
})
