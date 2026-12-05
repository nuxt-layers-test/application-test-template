import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import pg from 'pg'

/** Logging owns its schema; never reuse Configuration's connection. */
export function loggingPool() {
  const root = process.env.LOCALAPPDATA
  if (!root) throw new Error('Protected Logging owner configuration required.')
  let c
  try { c = JSON.parse(readFileSync(join(root, 'NuxtLayers', 'development', 'owners', 'logging', 'runtime.json'), 'utf8')) }
  catch { throw new Error('Protected Logging runtime connection unavailable.') }
  if (c.schema !== 'logging' || c.user !== 'nl_logging_runtime' || c.host !== '127.0.0.1' || c.port !== 5432 || c.database !== 'nuxt_layers' || typeof c.password !== 'string' || !/^[a-f0-9]{64}$/.test(c.password)) throw new Error('Invalid Logging runtime connection.')
  return new pg.Pool({ host: c.host, port: c.port, database: c.database, user: c.user, password: c.password, max: 4, connectionTimeoutMillis: 5000 })
}
