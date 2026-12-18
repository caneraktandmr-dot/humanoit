import test from 'node:test'
import assert from 'node:assert/strict'
import {blendshapesToExpression} from '../../src/app/expression-capture-map.js'

const shapes=entries=>Object.entries(entries).map(([categoryName,score])=>({categoryName,score}))

test('a smile and open jaw reach the matching Humanoit controls',()=>{
  const out=blendshapesToExpression(shapes({mouthSmileLeft:.8,mouthSmileRight:.6,jawOpen:.5}))
  assert.equal(out.smile,.7)
  assert.equal(out.jawOpen,.5)
})

test('symmetric blink uses blink, asymmetric blink keeps both sides',()=>{
  assert.equal(blendshapesToExpression(shapes({eyeBlinkLeft:.4,eyeBlinkRight:.4})).blink,.4)
  const out=blendshapesToExpression(shapes({eyeBlinkLeft:.9,eyeBlinkRight:.1}))
  assert.equal(out.blinkL,.9)
  assert.equal(out.blinkR,.1)
})

test('gaze keeps its signed direction and clamps',()=>{
  const left=blendshapesToExpression(shapes({eyeLookOutLeft:1,eyeLookInRight:1}))
  assert.equal(left.lookX,1)
  const right=blendshapesToExpression(shapes({eyeLookInLeft:1,eyeLookOutRight:1}))
  assert.equal(right.lookX,-1)
  const up=blendshapesToExpression(shapes({eyeLookUpLeft:1,eyeLookUpRight:1}))
  assert.equal(up.lookY,1)
})

test('gain scales values and missing categories are ignored',()=>{
  const out=blendshapesToExpression(shapes({jawOpen:.5}),{gain:.5})
  assert.equal(out.jawOpen,.25)
  assert.deepEqual(blendshapesToExpression([]),{})
})
