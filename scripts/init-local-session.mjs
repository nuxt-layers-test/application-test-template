import { randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const path = fileURLToPath(new URL('../.env.application-test', import.meta.url))
try {
  writeFileSync(path, 'APPLICATION_TEST_TOKEN=' + randomBytes(32).toString('hex') + '\n', { flag: 'wx', mode: 0o600 })
  console.log('Local test session created in Git-ignored .env.application-test.')
} catch (error) {
  if (error.code !== 'EEXIST') throw error
  if (!/^APPLICATION_TEST_TOKEN=[a-f0-9]{64}\r?\n?$/.test(readFileSync(path, 'utf8'))) throw new Error('Invalid existing .env.application-test; remove it with the server stopped and initialise again.')
  console.log('Existing local test session retained.')
}
console.log('Start pnpm dev in one terminal and pnpm dev:browser alice in another. Do not share the environment file.')
