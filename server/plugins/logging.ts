import { composeLogging, publishNormalisedDiagnostic } from '@nuxt-layers/logging/nuxt/server'
import type { Caller, Producer, AccessResource } from '@nuxt-layers/logging'
import { ownerPool } from '../utils/owner-connection'
import { actors, installationTenant, tenantForIdentity } from '../utils/acceptance-fixtures'
import { resolveLocalScopedCaller } from '../utils/local-test-subject'
import { technicalClock } from '../utils/desktop-utc-reading'
import { hostErrorCatalogue, hostDiagnosticOutput } from '../utils/host-error-normalisation'

export default defineNitroPlugin(async app=>{
  if(process.env.NODE_ENV!=='development')throw Error('Synthetic local host only')
  const {pool}=ownerPool('runtime','logging')
  pool.on('error',()=>console.error('Logging database connection lost'))
  const source=hostErrorCatalogue.source
  const installation:Producer=Object.freeze({tenantId:installationTenant,subjectId:null,assurance:null,source})
  await composeLogging(app,{
    pool,release:()=>pool.end(),
    resolveCaller:resolveLocalScopedCaller,now:technicalClock,
    policyRevision:'application-test-logging-v1',retentionMs:86400000,capacity:10000,
    normalisedSources:[{catalogue:hostErrorCatalogue,resolve:async event=>{
      const origin=event&&getRequestHeader(event,'origin')
      const caller=!event||origin&&origin!=='http://localhost:3000'?null:await resolveLocalScopedCaller(event)
      return caller?{...caller,source}:installation
    }}],
    decide:async(caller:Caller,action:string,resource:AccessResource)=>{
      const scoped=resource.source===source&&resource.tenantId===caller.tenantId
      const read=['logging.read','logging.delivery.read','logging.health.read','logging.health.scope.read','logging.policy.read'].includes(action)
      const allowed=scoped&&(caller===installation?action==='logging.submit':tenantForIdentity(caller.subjectId)===caller.tenantId&&(action==='logging.submit'||read&&(caller.subjectId!==actors.reader||action==='logging.read')))
      return {allowed,reason:allowed?'synthetic-scoped-access':'denied'}
    },
  })
  const disconnect=hostDiagnosticOutput.connect(app,(event,projection,time)=>publishNormalisedDiagnostic(app,source,event,projection,time))
  app.hooks.hook('close',()=>disconnect())
})
