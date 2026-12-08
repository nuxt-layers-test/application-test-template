import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createPostgresDiagnosticStore } from '@nuxt-layers/logging/postgres'
import { ownerPool } from '../server/utils/owner-connection'
test('real Docker PostgreSQL uses the scoped runtime role and denies unscoped and cross-owner access', async () => {
  const { pool } = ownerPool('runtime', 'logging')
  try {
    await createPostgresDiagnosticStore(pool)
    const client = await pool.connect()
    try {
      const { rows: [identity] } = await client.query('select current_user as role')
      assert.equal(identity.role,'nl_logging_runtime')
      const result = await client.query('select count(*)::integer as n from logging.logging_diagnostics')
      assert.equal(result.rows[0].n,0)
      const grants = await client.query("select has_schema_privilege(current_user, 'application_test', 'USAGE') as access, has_schema_privilege(current_user, 'logging', 'CREATE') as ddl")
      assert.equal(grants.rows[0].access,false); assert.equal(grants.rows[0].ddl,false)
    } finally { client.release() }
  } finally { await pool.end() }
})
