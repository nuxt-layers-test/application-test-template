// Legacy entry point for external PowerShell tooling. No verifier logic here.
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
const require = createRequire(import.meta.url)
const manifest = require.resolve('@nuxt-layers-test/development-tools/package.json')
const bin = JSON.parse(readFileSync(manifest, 'utf8')).bin['development-tools']
const child = spawnSync(process.execPath, [resolve(dirname(manifest), bin), 'toolchain', 'sync', ...process.argv.slice(2)], { stdio: 'inherit' })
if (child.error) throw child.error
process.exitCode = child.status ?? 1
