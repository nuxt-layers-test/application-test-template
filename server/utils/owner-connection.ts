import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import pg from 'pg'

export function ownerPool(role: 'runtime' | 'migration', owner: 'application_test' | 'logging' = 'application_test') {
  if (!['runtime', 'migration'].includes(role) || !['application_test', 'logging'].includes(owner)) throw new Error('Unsupported local database owner or role.')
  const root = process.env.LOCALAPPDATA
  if (!root) throw new Error('Protected Docker Desktop owner configuration required.')
  let c
  try { c = JSON.parse(readFileSync(join(root, 'NuxtLayers', 'development', 'owners', owner, role + '.json'), 'utf8')) }
  catch { throw new Error('Protected database owner connection unavailable.') }
  if (c.schema !== owner || c.user !== 'nl_' + owner + '_' + role || c.host !== '127.0.0.1' || c.port !== 5432 || c.database !== 'nuxt_layers' || typeof c.password !== 'string' || !/^[a-f0-9]{64}$/.test(c.password)) {
    throw new Error('Invalid scoped owner connection.')
  }
  return { schema: owner, role: c.user as string, pool: new pg.Pool({ host: c.host, port: c.port, database: c.database, user: c.user, password: c.password, connectionTimeoutMillis: 5000, max: 4 }) }
}
