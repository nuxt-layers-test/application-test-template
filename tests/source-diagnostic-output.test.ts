import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createSourceDiagnosticOutput} from '../server/utils/source-diagnostic-output.ts'

test('host diagnostic output is independently consumable and failure cannot alter source outcome',async()=>{
 const source=createSourceDiagnosticOutput<string>()
 const first={},other={},seen:unknown[]=[]
 const projection={schemaVersion:1,source:'application-test-template',code:'session.required',severity:'warning'}
 const time='2026-12-08T00:00:00Z'
 await source.publish(first,'context',projection,time)
 const disconnect=source.connect(first,async(context,diagnostic,occurredAt)=>{seen.push({context,diagnostic,occurredAt})})
 assert.throws(()=>source.connect(first,async()=>{}),/already connected/)
 await source.publish(other,'context',projection,time)
 await source.publish(first,'context',projection,time)
 assert.deepEqual(seen,[{context:'context',diagnostic:projection,occurredAt:time}])
 disconnect()
 await source.publish(first,'context',projection,time)
 assert.equal(seen.length,1)
 source.connect(first,async()=>{throw Error('consumer unavailable')})
 await assert.doesNotReject(()=>source.publish(first,'context',projection,time))
})
