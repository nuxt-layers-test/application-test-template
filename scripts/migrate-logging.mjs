import { migrateLogging } from '@nuxt-layers/logging/postgres'
import { ownerPool } from '../server/utils/owner-connection.ts'

const { pool } = ownerPool('migration', 'logging')
try { await migrateLogging(pool); console.log('Logging migrations applied or already current.') }
finally { await pool.end() }
