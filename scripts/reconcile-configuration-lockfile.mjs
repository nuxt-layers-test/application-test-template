// Reconcile only verified, exact Configuration/UI package records into this host's
// existing peer graph. Never resolve exotic subdependencies or alter pnpm policy.
// Usage: node scripts/reconcile-configuration-lockfile.mjs ../configuration_test
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const source = process.argv[2]
assert.ok(source, 'Provide the independently installed configuration-test directory')
const read = file => readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
const manifest = JSON.parse(read('package.json'))
const verified = JSON.parse(read(resolve(source, 'package.json')))
assert.equal(verified.name, "configuration-test", 'Expected independent Configuration consumer')
let lock = read('pnpm-lock.yaml')
const verifiedLock = read(resolve(source, 'pnpm-lock.yaml'))
const pin = (pkg, name) => {
  const spec = pkg.dependencies?.['@nuxt-layers/' + name]
  const prefix = 'github:nuxt-layers/' + name + '#'
  assert.ok(spec?.startsWith(prefix), 'Expected GitHub pin: ' + name)
  const sha = spec.slice(prefix.length)
  assert.match(sha, /^[0-9a-f]{40}$/)
  return { spec, sha }
}
const record = (contents, name, sha) => {
  const header = "  '@nuxt-layers/" + name + "@https://codeload.github.com/nuxt-layers/" + name + "/tar.gz/" + sha + "':\n"
  const start = contents.indexOf(header)
  assert.ok(start >= 0, 'Missing exact package record: ' + name + ' ' + sha)
  const end = contents.indexOf('\n\n', start)
  assert.ok(end > start, 'Unrecognised lockfile record boundary')
  const block = contents.slice(start, end)
  assert.match(block, /integrity: sha512-[A-Za-z0-9+/=]+/)
  return block
}
const canonical = (block, sha) => block.replaceAll(sha, 'REVISION').replace(/sha512-[A-Za-z0-9+/=]+/g, 'INTEGRITY')

for (const name of ['configuration', 'ui']) {
  const old = pin(manifest, name)
  const next = pin(verified, name)
  assert.ok(lock.includes('specifier: ' + old.spec), 'Host manifest/lockfile mismatch: ' + name)
  assert.ok(verifiedLock.includes('specifier: ' + next.spec), 'Independent manifest/lockfile mismatch: ' + name)
  const before = record(lock, name, old.sha)
  const after = record(verifiedLock, name, next.sha)
  assert.equal(canonical(before, old.sha), canonical(after, next.sha), 'Package metadata changed; cannot preserve host peer graph: ' + name)
  if (old.sha !== next.sha) {
    assert.ok(!lock.includes(next.sha), 'Unexpected pre-existing target revision: ' + name)
    lock = lock.replace(before, after).replaceAll(old.sha, next.sha)
    assert.ok(!lock.includes(old.sha), 'Old revision still present: ' + name)
    manifest.dependencies['@nuxt-layers/' + name] = next.spec
  }
  assert.equal(record(lock, name, next.sha), after)
  console.log(name + ': ' + next.sha)
}
// Write only after both records have passed every validation.
writeFileSync('package.json', JSON.stringify(manifest, null, 2) + '\n')
writeFileSync('pnpm-lock.yaml', lock)
console.log('Exact records reconciled; run pnpm install --frozen-lockfile to verify integrity and policy.')
