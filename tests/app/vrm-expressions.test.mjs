import test from 'node:test'
import assert from 'node:assert/strict'
import {vrmExpressions,vrmPresetNames} from '../../src/app/vrm-expressions.js'

test('neutral is the only active preset when nothing moves',()=>{
  const out=vrmExpressions({})
  assert.deepEqual(Object.keys(out.preset),['neutral'])
  assert.equal(out.preset.neutral.value,1)
  assert.equal(out.customCount,0)
  assert.deepEqual(out.conflicts,[])
})

test('smile drives happy and blocks procedural mouth and blink',()=>{
  const out=vrmExpressions({smile:.8})
  assert.ok(out.preset.happy.value>.5)
  assert.equal(out.preset.happy.overrideBlink,'block')
  assert.equal(out.preset.happy.overrideLookAt,'block')
  assert.equal(out.preset.happy.overrideMouth,'block')
  assert.deepEqual(out.preset.happy.drivers,['smile'])
})

test('gaze signs follow the subject point of view',()=>{
  assert.equal(vrmExpressions({lookX:1}).preset.lookLeft.value,1)
  assert.equal(vrmExpressions({lookX:-1}).preset.lookRight.value,1)
  assert.equal(vrmExpressions({lookY:1}).preset.lookUp.value,1)
  assert.equal(vrmExpressions({lookY:-1}).preset.lookDown.value,1)
})

test('unmapped controls become namespaced custom expressions',()=>{
  const out=vrmExpressions({browSpread:.4,jawShift:-.2})
  assert.equal(out.custom.humanoit_browSpread.value,.4)
  assert.equal(out.custom.humanoit_jawShift.signed,true)
  assert.equal(out.custom.humanoit_jawShift.value,.2)
  assert.equal(out.customCount,2)
})

test('a happy face plus blink reports that blink is blocked',()=>{
  const out=vrmExpressions({smile:.8,blink:1})
  const hit=out.conflicts.find(c=>c.kind==='blink-blocked')
  assert.ok(hit)
  assert.deepEqual(hit.expressions,['happy','blink'])
})

test('every key is a VRM preset or a namespaced custom name',()=>{
  const out=vrmExpressions({smile:.4,jawOpen:.3,browSpread:.2})
  for(const name of Object.keys(out.preset))assert.ok(vrmPresetNames.includes(name),name)
  for(const name of Object.keys(out.custom))assert.match(name,/^humanoit_/)
})
