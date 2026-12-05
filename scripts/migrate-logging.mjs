import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { createRequire } from 'node:module'
import pg from 'pg'

const root = process.env.LOCALAPPDATA
if (!root) throw new Error('Protected Logging migration configuration required.')
const c = JSON.parse(readFileSync(join(root, 'NuxtLayers', 'development', 'owners', 'logging', 'migration.json'), 'utf8'))
if (c.schema !== 'logging' || c.user !== 'nl_logging_migration' || c.host !== '127.0.0.1' || c.port !== 5432 || c.database !== 'nuxt_layers' || typeof c.password !== 'string' || !/^[a-f0-9]{64}$/.test(c.password)) throw new Error('Invalid Logging migration connection.')
const require = createRequire(import.meta.url)
const sql = readFileSync(join(dirname(require.resolve('@nuxt-layers/logging')), '..', 'migrations', '001-logging.sql'), 'utf8')
const client = new pg.Client({ host: c.host, port: c.port, database: c.database, user: c.user, password: c.password, connectionTimeoutMillis: 5000 })
try {
  await client.connect()
  const { rows: [identity] } = await client.query('select current_user as role')
  if (identity.role !== c.user) throw new Error('Logging migration role mismatch')
  await client.query(sql)
  console.log('Logging migrations applied or already current.')
} finally { await client.end() }
