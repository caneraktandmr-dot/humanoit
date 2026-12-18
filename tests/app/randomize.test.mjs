import test from 'node:test'
import assert from 'node:assert/strict'
import {randomizeState,randomPalette} from '../../src/app/randomize.js'

const controls=[
  {id:1,min:0,max:10},
  {id:2,min:-2,max:2},
  {id:3,min:0,max:1,diagnostic:true}
]
const base=()=>({
  head:{preset:'neutral',expression:{smile:1},rawExpression:{smile:1}},
  look:{hair:'none'},
  targets:{},
  pose:'relaxed'
})

test('randomize chooses every element and keeps body values in range',()=>{
  const input=base()
  const out=randomizeState(input,{
    faceIds:['neutral','iris'],poses:['relaxed','study'],controls,random:()=>.5
  })
  assert.notEqual(out,input)
  assert.deepEqual(input.head.expression,{smile:1})
  assert.ok(['neutral','iris'].includes(out.head.preset))
  assert.deepEqual(out.head.expression,{})
  assert.deepEqual(out.head.rawExpression,{})
  assert.ok(randomPalette.skin.includes(out.look.skin))
  assert.ok(randomPalette.hair.includes(out.look.hairColor))
  assert.ok(randomPalette.fabric.includes(out.look.top))
  assert.ok(['crop','bun','none'].includes(out.look.hair))
  assert.ok(['relaxed','study'].includes(out.pose))
  const ids=Object.keys(out.targets)
  assert.equal(ids.length,2)
  assert.ok(!ids.includes('3'))
  for(const id of ids){
    const control=controls.find(c=>String(c.id)===id)
    assert.ok(out.targets[id]>=control.min&&out.targets[id]<=control.max)
  }
})

test('randomize tolerates an empty catalogue',()=>{
  const out=randomizeState(base(),{random:()=>0})
  assert.equal(out.head.preset,'neutral')
  assert.equal(out.pose,'relaxed')
  assert.deepEqual(out.targets,{})
  assert.equal(out.look.hair,'crop')
})
