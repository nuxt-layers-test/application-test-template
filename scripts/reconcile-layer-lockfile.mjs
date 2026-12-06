// Transfer the exact package record from an independently generated pnpm lockfile.
// Preserve this host's existing peer graph and supply-chain policy.
// Usage: node scripts/reconcile-layer-lockfile.mjs message-queue ../message_queue_test
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const [name, source] = process.argv.slice(2)
assert.match(name ?? '', /^[a-z][a-z0-9-]*$/, 'Expected artefact name')
assert.ok(source, 'Provide independent consumer directory')
const read = path => readFileSync(path, 'utf8').replace(/\r\n/g, '\n')
const packageName = '@nuxt-layers/' + name
const prefix = 'github:nuxt-layers/' + name + '#'
const manifest = JSON.parse(read('package.json'))
const independent = JSON.parse(read(resolve(source, 'package.json')))
const spec = manifest.dependencies?.[packageName]
assert.ok(spec?.startsWith(prefix), 'Host must declare an exact GitHub pin')
const target = spec.slice(prefix.length)
assert.match(target, /^[a-f0-9]{40}$/)
assert.equal(independent.dependencies?.[packageName], spec, 'Independent consumer must declare the same exact revision')
let lock = read('pnpm-lock.yaml')
const verified = read(resolve(source, 'pnpm-lock.yaml'))
const importerSpec = contents => {
  // pnpm 12 emits separate manager and project YAML documents. Search each
  // importers section, never the package or snapshot graph.
  const marker = "      '" + packageName + "':\n        specifier: " + prefix
  const matches = []
  for (const document of contents.split(/^---[ \t]*$/m)) {
    const start = document.indexOf('\nimporters:')
    const end = document.indexOf('\npackages:', start + 1)
    if (start < 0 || end < 0) continue
    const importers = document.slice(start, end)
    let offset = importers.indexOf(marker)
    while (offset >= 0) {
      const sha = importers.slice(offset + marker.length).split('\n')[0]
      assert.match(sha, /^[a-f0-9]{40}$/)
      matches.push(sha)
      offset = importers.indexOf(marker, offset + marker.length)
    }
  }
  assert.equal(matches.length, 1, 'Expected exactly one project importer package specifier: ' + packageName)
  return matches[0]
}
assert.equal(importerSpec(verified), target, 'Independent lockfile is stale')
const old = importerSpec(lock)
const record = (contents, sha) => {
  const header = "  '" + packageName + "@https://codeload.github.com/nuxt-layers/" + name + "/tar.gz/" + sha + "':\n"
  const start = contents.indexOf(header)
  assert.ok(start >= 0, 'Missing exact package record: ' + sha)
  assert.equal(contents.indexOf(header, start + header.length), -1, 'Ambiguous package record')
  const end = contents.indexOf('\n\n', start)
  assert.ok(end > start, 'Unrecognised package record boundary')
  const block = contents.slice(start, end)
  assert.match(block, /integrity: sha512-[A-Za-z0-9+/=]+/)
  return block
}
const before = record(lock, old)
const after = record(verified, target)
const canonical = (block, sha) => block.replaceAll(sha, 'REVISION').replace(/sha512-[A-Za-z0-9+/=]+/g, 'INTEGRITY')
assert.equal(canonical(before, old), canonical(after, target), 'Package metadata changed: preserving existing host peer graph would be unsafe')
if (old !== target) {
  assert.ok(!lock.includes(target), 'Unexpected pre-existing target revision')
  lock = lock.replace(before, after).replaceAll(old, target)
  assert.ok(!lock.includes(old), 'Old revision still present')
}
assert.equal(importerSpec(lock), target)
assert.equal(record(lock, target), after)
writeFileSync('pnpm-lock.yaml', lock)
console.log(packageName + ': ' + target + '; exact record reconciled. Run pnpm install --frozen-lockfile.')
