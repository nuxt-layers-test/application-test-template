import {submitAuditFixture} from '../utils/host-audit'
import {requireLocalSessionMutation,resolveLocalTestSession} from '../utils/local-test-subject'
export default defineEventHandler(async event=>{
 setResponseHeader(event,'Cache-Control','private, no-store')
 requireLocalSessionMutation(event)
 if(!getRequestHeader(event,'x-configuration-test-token')||!resolveLocalTestSession(event))throw createError({statusCode:401})
 try{return await submitAuditFixture(event)}catch{return {status:'unavailable',code:'AUDIT_UNAVAILABLE'}}
})
