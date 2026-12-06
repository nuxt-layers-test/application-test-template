import {migrateAudit} from '@nuxt-layers/audit/migrate'
import {auditPool} from './audit-database.mjs'
const pool=auditPool('migration')
try{const result=await migrateAudit({pool,runtimeRole:'nl_audit_runtime'});console.log('Audit schema version',result.version,'applied',result.applied.length)}finally{await pool.end()}
