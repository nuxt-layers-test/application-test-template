import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

const repository = 'nuxt-layers-test/application-test-template'
const baselinePath = 'toolchain.json'
const shaPattern = /^[0-9a-f]{40}$/
const stableVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
const framework = ['nuxt', 'vue', 'vue-router']
const coreDev = ['@types/node', 'typescript', 'vue-tsc']
const profiles = ['nuxt-host', 'nuxt-layer-development', 'typescript']
const readJson = path => JSON.parse(readFileSync(path, 'utf8'))
const json = value => JSON.stringify(value, null, 2) + '\n'

export function validateBaseline(baseline) {
  assert.equal(baseline.schemaVersion, 1, 'Unsupported baseline schema')
  for (const name of ['node', 'corepack', 'pnpm']) {
    assert.match(baseline[name], stableVersion, 'Invalid stable version: ' + name)
  }
  for (const [section, required] of [
    ['dependencies', framework],
    ['devDependencies', [...coreDev, 'tsx', 'playwright']],
    ['frameworkManaged', ['nitropack', 'vite']],
  ]) {
    const values = baseline[section]
    assert.ok(values && typeof values === 'object' && !Array.isArray(values), 'Missing ' + section)
    for (const name of required) assert.ok(Object.hasOwn(values, name), 'Missing ' + name)
    for (const [name, version] of Object.entries(values)) {
      assert.match(version, stableVersion, 'Invalid stable version: ' + name)
    }
  }
  return baseline
}

function inferProfile(manifest, record, explicit) {
  const inferred = manifest.peerDependencies?.nuxt || manifest.devDependencies?.nuxt
    ? 'nuxt-layer-development'
    : manifest.dependencies?.nuxt ? 'nuxt-host' : 'typescript'
  const profile = explicit ?? record?.profile ?? inferred
  assert.ok(profiles.includes(profile), 'Unknown profile: ' + profile)
  assert.equal(profile, inferred, 'Profile does not match package framework ownership')
  return profile
}

// Pure planning: no package installation, file writes or network.
export function planSync({ baseline, revision, manifest, record, nodeVersion, profile: requested, legacy = false }) {
  validateBaseline(baseline)
  assert.match(revision, shaPattern, 'Invalid canonical revision')
  const profile = inferProfile(manifest, record, requested)
  const host = profile === 'nuxt-host'
  const nuxt = profile !== 'typescript'
  const next = structuredClone(manifest)
  const drift = []
  const change = (section, name, value) => {
    const current = section ? next[section]?.[name] : next[name]
    if (current === value) return
    drift.push((section ? section + '.' : '') + name + ': ' + (current ?? '(missing)') + ' -> ' + value)
    if (section) (next[section] ??= {})[name] = value
    else next[name] = value
  }
  change(null, 'packageManager', 'pnpm@' + baseline.pnpm)
  // Exact development version is not a layer/library's supported runtime range.
  if (host) change('engines', 'node', baseline.node)
  if (host || next.engines?.pnpm !== undefined) change('engines', 'pnpm', baseline.pnpm)
  if (nodeVersion.trim() !== baseline.node) {
    drift.push('.node-version: ' + (nodeVersion.trim() || '(missing)') + ' -> ' + baseline.node)
  }

  const deps = {}
  const dev = {}
  if (nuxt) {
    for (const name of framework) {
      const section = host ? 'dependencies' : 'devDependencies'
      const other = host ? 'devDependencies' : 'dependencies'
      assert.equal(next[other]?.[name], undefined, name + ' is declared in the wrong framework section; review manually')
      change(section, name, baseline.dependencies[name])
      deps[name] = baseline.dependencies[name]
    }
  } else {
    for (const name of framework) {
      assert.ok(!next.dependencies?.[name] && !next.devDependencies?.[name] && !next.peerDependencies?.[name],
        'Framework-independent profile cannot include ' + name)
    }
  }
  for (const [name, version] of Object.entries(baseline.devDependencies)) {
    const aliases = name === 'playwright' ? ['playwright', '@playwright/test'] : [name]
    for (const localName of aliases) {
      const required = nuxt && coreDev.includes(name)
      const used = Object.hasOwn(next.devDependencies ?? {}, localName)
      if (!required && !used) continue
      assert.equal(next.dependencies?.[localName], undefined, localName + ' also occurs in runtime dependencies; review manually')
      change('devDependencies', localName, version)
      dev[localName] = version
    }
  }

  const snapshot = {
    schemaVersion: 1,
    node: baseline.node,
    corepack: baseline.corepack,
    pnpm: baseline.pnpm,
    dependencies: deps,
    devDependencies: dev,
    frameworkManaged: nuxt ? { ...baseline.frameworkManaged } : {},
  }
  const provenance = legacy ? record : record?.source
  const validProvenance = provenance?.repository === repository &&
    provenance?.path === baselinePath && shaPattern.test(provenance?.revision ?? '')
  const sameSnapshot = Object.entries(snapshot).every(([key, value]) =>
    isDeepStrictEqual(record?.[key], value))
  // An unrelated commit on canonical master is not version drift.
  const recordChanged = !validProvenance || !sameSnapshot ||
    (record?.profile !== undefined && record.profile !== profile)
  if (recordChanged) drift.push('Local toolchain snapshot or provenance needs synchronisation')
  const source = { repository, revision, path: baselinePath }
  const nextRecord = recordChanged
    ? { ...record, ...snapshot, profile, ...(legacy ? source : { source }) }
    : record
  return { profile, manifest: next, record: nextRecord, nodeVersion: baseline.node + '\n', drift, recordChanged }
}

async function loadAcceptedBaseline() {
  // Resolve accepted master once; the content is read at that immutable SHA.
  const url = 'https://github.com/' + repository + '.git'
  const output = execFileSync('git', ['ls-remote', '--exit-code', url, 'refs/heads/master'], {
    encoding: 'utf8', timeout: 20000, windowsHide: true,
  }).trim()
  const [revision, ref] = output.split(/\s+/)
  assert.equal(ref, 'refs/heads/master', 'Unexpected canonical ref')
  assert.match(revision, shaPattern, 'Invalid canonical revision')
  const response = await fetch('https://raw.githubusercontent.com/' + repository + '/' + revision + '/' + baselinePath, {
    redirect: 'error', signal: AbortSignal.timeout(20000),
  })
  assert.ok(response.ok, 'Canonical baseline fetch failed: HTTP ' + response.status)
  const body = await response.text()
  assert.ok(body.length < 65536, 'Canonical baseline is unexpectedly large')
  return { revision, baseline: validateBaseline(JSON.parse(body)) }
}

function installedPackage(requireFrom, name) {
  try {
    const path = requireFrom.resolve(name + '/package.json')
    return { path, manifest: readJson(path) }
  } catch (error) {
    let dir = resolve(requireFrom.resolve(name), '..')
    for (;;) {
      const path = join(dir, 'package.json')
      if (existsSync(path)) {
        const manifest = readJson(path)
        if (manifest.name === name) return { path, manifest }
      }
      const parent = resolve(dir, '..')
      if (parent === dir) throw error
      dir = parent
    }
  }
}

function verifyInstalled(root, plan) {
  assert.equal(process.versions.node, plan.record.node, 'Active Node version')
  // Direct node invocation need not have pnpm's lifecycle environment.
  const agent = process.env.npm_config_user_agent?.split(' ')[0]
  if (agent?.startsWith('pnpm/')) assert.equal(agent, 'pnpm/' + plan.record.pnpm, 'Active pnpm version')
  const localRequire = createRequire(join(root, 'package.json'))
  for (const [name, version] of Object.entries({ ...plan.record.dependencies, ...plan.record.devDependencies })) {
    assert.equal(installedPackage(localRequire, name).manifest.version, version, name + ' installed version')
  }
  if (plan.profile !== 'typescript') {
    const nuxtRequire = createRequire(installedPackage(localRequire, 'nuxt').path)
    for (const name of ['vue', 'vue-router']) {
      assert.equal(installedPackage(nuxtRequire, name).manifest.version, plan.record.dependencies[name], 'Nuxt ' + name + ' resolution')
    }
    for (const [owner, name] of [['@nuxt/nitro-server', 'nitropack'], ['@nuxt/vite-builder', 'vite']]) {
      const requireFrom = createRequire(installedPackage(nuxtRequire, owner).path)
      assert.equal(installedPackage(requireFrom, name).manifest.version, plan.record.frameworkManaged[name], 'Nuxt ' + name + ' resolution')
    }
  }
  console.log('PASS: applicable installed versions and framework resolutions.')
  console.log('Expected Corepack ' + plan.record.corepack + ', pnpm ' + plan.record.pnpm + '; verify CLI versions separately.')
}

async function main(args) {
  let root = process.cwd()
  let profile
  let apply = false
  let installed = false
  for (let index = 0; index < args.length; index++) {
    const arg = args[index]
    if (arg === '--check') continue
    if (arg === '--apply') { apply = true; continue }
    if (arg === '--installed') { installed = true; continue }
    if (arg === '--root' || arg === '--profile') {
      const value = args[++index]
      assert.ok(value && !value.startsWith('--'), 'Missing value for ' + arg)
      if (arg === '--root') root = resolve(value)
      else profile = value
      continue
    }
    throw new Error('Unknown option: ' + arg)
  }
  assert.ok(!(apply && installed), 'Install and verify separately after applying declarations')
  const manifestPath = join(root, 'package.json')
  const manifest = readJson(manifestPath)
  assert.notEqual(manifest.name, 'application-test-template', 'Canonical source is maintained directly; choose a consumer with --root')
  const nodePath = join(root, '.node-version')
  const snapshotPath = join(root, 'toolchain.json')
  const legacyPath = join(root, 'toolchain-baseline.json')
  assert.ok(!(existsSync(snapshotPath) && existsSync(legacyPath)), 'Two toolchain records exist; reconcile manually')
  const legacy = existsSync(legacyPath)
  const recordPath = legacy ? legacyPath : snapshotPath
  const record = existsSync(recordPath) ? readJson(recordPath) : undefined
  const nodeVersion = existsSync(nodePath) ? readFileSync(nodePath, 'utf8') : ''
  const { baseline, revision } = await loadAcceptedBaseline()
  const plan = planSync({ baseline, revision, manifest, record, nodeVersion, profile, legacy })
  console.log('Canonical ' + repository + '@' + revision + ' | ' + plan.profile)
  if (!plan.drift.length) {
    console.log('PASS: no applicable toolchain declaration drift.')
    if (installed) verifyInstalled(root, plan)
    return
  }
  for (const item of plan.drift) console.log('- ' + item)
  if (!apply) {
    process.exitCode = 1
    return
  }
  if (!isDeepStrictEqual(manifest, plan.manifest)) writeFileSync(manifestPath, json(plan.manifest))
  if (nodeVersion.trim() !== baseline.node) writeFileSync(nodePath, plan.nodeVersion)
  if (plan.recordChanged) writeFileSync(recordPath, json(plan.record))
  console.log('Declarations synchronised. Review git diff, activate the selected Node/Corepack/pnpm, regenerate the lockfile locally, verify and test before merging.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch(error => {
    console.error('Toolchain synchronisation failed: ' + error.message)
    process.exitCode = 1
  })
}
