import test from 'node:test'
import assert from 'node:assert/strict'
import {safeVariation} from '../../src/app/randomize-panel.js'

test('panel variations stay inside the authored interval and close to the current value',()=>{
  const original=Math.random
  try{
    for(const random of [0,.25,.5,.75,1]){
      Math.random=()=>random
      const value=safeVariation(50,0,100,.08)
      assert.ok(value>=0&&value<=100)
      assert.ok(Math.abs(value-50)<=8)
    }
    Math.random=()=>0
    assert.equal(safeVariation(-100,-100,100,.08),-100)
    Math.random=()=>1
    assert.equal(safeVariation(100,-100,100,.08),100)
  }finally{Math.random=original}
})

