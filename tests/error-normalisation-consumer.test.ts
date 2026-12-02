import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normaliseError, classifyError, resolveDefinition, sanitiseError, prepareMessageReference, type Catalogue } from '@nuxt-layers/error-normalisation'

const catalogue: Catalogue = {
  schemaVersion: 1, source: 'acceptance.payment', revision: '1',
  definitions: [
    { inputCode: 'DELAY', code: 'payment.delay', category: 'unavailable', messageKey: 'payment.delay', retry: 'yes', severity: 'error' },
    { inputCode: 'DENIED', code: 'payment.denied', category: 'forbidden', messageKey: 'payment.denied', retry: 'no' },
  ],
}

test('installed package resolves and classifies through documented root exports', () => {
  assert.equal(resolveDefinition('DELAY', catalogue).resolution, 'recognised')
  assert.equal(classifyError('DELAY', catalogue, { outcome: 'uncertain', retrySafe: true }).retry, 'conditional')
  assert.equal(resolveDefinition('MISSING', catalogue).resolution, 'unknown')
  assert.equal(resolveDefinition('DELAY', { ...catalogue, schemaVersion: 2 } as unknown as Catalogue).resolution, 'incompatible')
  assert.deepEqual(prepareMessageReference('payment.delay'), { key: 'payment.delay' })
})
test('opaque hostile exception cannot execute getters or leak private data', () => {
  let touched = false
  const raw = new Proxy({}, {
    get() { touched = true; throw Error('secret') },
    ownKeys() { touched = true; throw Error('secret') },
    getOwnPropertyDescriptor() { touched = true; throw Error('secret') },
  })
  const context = { outcome: 'uncertain', retrySafe: true, correlation: 'fixture-1' } as const
  const disclosure = { publicCode: true, diagnostic: true, correlation: true }
  const result = normaliseError(raw, 'DELAY', catalogue, context, disclosure)
  assert.equal(touched, false)
  assert.equal(result.public.retry, 'conditional')
  assert.equal(result.diagnostic.outcome, 'uncertain')
  assert.equal(result.diagnostic.correlation, 'fixture-1')
  assert.equal(result.public.code, 'payment.delay')
  assert.equal(JSON.stringify(result).includes('secret'), false)
  assert.deepEqual(sanitiseError(raw, 'DELAY', catalogue, context, disclosure), result)
})
test('default public disclosure conceals protected resource existence', () => {
  const denied = normaliseError(new Error('private resource'), 'DENIED', catalogue, { outcome: 'rejected' }, { diagnostic: true })
  const unknown = normaliseError(null, 'MISSING', catalogue)
  assert.deepEqual(denied.public, unknown.public)
  assert.equal(denied.diagnostic.code, 'payment.denied')
  assert.equal(denied.diagnostic.correlation, undefined)
})

test('message references contain only approved bounded parameters', () => {
  const parameters = [{ name: 'minimum', value: 1 }, { name: 'unit', value: 'items' }]
  assert.deepEqual(prepareMessageReference('order.invalid', 'quantity', parameters), { key: 'order.invalid', field: 'quantity', parameters })
  assert.deepEqual(prepareMessageReference('order.invalid', 'quantity', Array(17).fill(parameters[0])), { key: 'order.invalid', field: 'quantity' })
  assert.deepEqual(prepareMessageReference('invalid key'), { key: 'error.unclassified' })
})
test('distinct source catalogues retain their own meanings and deterministic results', () => {
  const orders: Catalogue = {
    schemaVersion: 1, source: 'acceptance.orders', revision: '2',
    definitions: [{ inputCode: 'DELAY', code: 'order.delay', category: 'conflict', messageKey: 'order.delay', retry: 'no', field: 'quantity' }],
  }
  const disclosure = { publicCode: true, publicField: true, diagnostic: true }
  const first = normaliseError(null, 'DELAY', orders, { outcome: 'rejected' }, disclosure)
  assert.equal(first.public.code, 'order.delay')
  assert.equal(first.public.category, 'conflict')
  assert.equal(first.public.field, 'quantity')
  assert.equal(first.diagnostic.source, 'acceptance.orders')
  assert.equal(first.diagnostic.revision, '2')
  assert.deepEqual(normaliseError(null, 'DELAY', orders, { outcome: 'rejected' }, disclosure), first)
  assert.equal(normaliseError(null, 'DELAY', catalogue, { outcome: 'uncertain' }, disclosure).public.code, 'payment.delay')
})
