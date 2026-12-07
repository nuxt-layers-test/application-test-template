import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { layout, measure, classifyComposition, dependencyOnly, main } from '../scripts/check-architecture.mjs'

test('layout identifies parallel Nuxt sources but permits standalone libraries', () => {
  assert.equal(layout(['nuxt.config.ts', 'src/index.ts']).status, 'review-required')
  assert.equal(layout(['src/index.ts']).status, 'pass-structural-only')
  assert.equal(layout(['nuxt.config.ts', 'server/services/index.ts']).status, 'pass-structural-only')
})
test('composition counts nonblank physical lines and rejects ambiguous/overlapping selection', () => {
  const read = () => 'first\n\nsecond\nthird\n'
  assert.deepEqual(measure([{path:'a',range:[1,2]},{path:'a',match:'third'}],read), {total:2,files:[{path:'a',lines:2}]})
  assert.throws(() => measure([{path:'a',range:[0,2]}],read))
  assert.throws(() => measure([{path:'a'},{path:'a',match:'third'}],read))
  assert.throws(() => measure([{path:'a',match:'missing'}],read))
  assert.throws(() => measure([{path:'a',match:'i'}],read))
  assert.throws(() => measure([],read))
  assert.equal(classifyComposition(51,false),'over-ceiling-selected-lines')
  assert.equal(classifyComposition(50,false),'incomplete-selection')
  assert.equal(classifyComposition(50,true),'within-ceiling-declared-selection')
})
test('dependency-only comparison rejects application manifest changes and additions', () => {
  const a={name:'host',scripts:{test:'node test'},dependencies:{provider:'a'}}
  assert.equal(dependencyOnly(a,{...a,dependencies:{provider:'b'}}),true)
  assert.equal(dependencyOnly(a,{...a,scripts:{test:'false'},dependencies:{provider:'b'}}),false)
  assert.equal(dependencyOnly(a,{...a,dependencies:{provider:'b',extra:'c'}}),false)
})
test('upgrade guard checks actual committed source differences', t => {
  const root=mkdtempSync(join(tmpdir(),'architecture-check-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim()
  const write=(path,content)=>writeFileSync(join(root,path),content)
  const commit=()=>{git('add','.');git('-c','user.name=Test','-c','user.email=test@example.invalid','commit','-m','fixture');return git('rev-parse','HEAD')}
  git('init','-q')
  write('package.json',JSON.stringify({name:'host',dependencies:{provider:'a'}}))
  write('pnpm-lock.yaml','a')
  write('host.ts','original')
  const a=commit()
  write('package.json',JSON.stringify({name:'host',dependencies:{provider:'b'}}))
  write('pnpm-lock.yaml','b')
  const b=commit()
  assert.equal(main(['upgrade',a,b],root),0)
  assert.equal(main(['upgrade',a,a],root),1)
  write('host.ts','changed')
  assert.equal(main(['upgrade',a,commit()],root),1)
})
