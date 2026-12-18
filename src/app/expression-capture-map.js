// Maps MediaPipe face blendshape scores to Humanoit expression controls.
// This is our own mapping; no code or data comes from the reference demos.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,Number.isFinite(v)?v:0))

export function blendshapesToExpression(categories,{gain=1}={}){
  const read=Object.fromEntries((categories??[]).map(c=>[c.categoryName,Number(c.score)||0]))
  const score=name=>read[name]??0
  const avg=(...names)=>names.reduce((sum,name)=>sum+score(name),0)/names.length
  const out={}
  const set=(id,value,min=0,max=1)=>{
    const v=clamp(value*gain,min,max)
    if(Math.abs(v)>.01)out[id]=v
  }
  const blinkL=score('eyeBlinkLeft'),blinkR=score('eyeBlinkRight')
  set('blink',(blinkL+blinkR)/2)
  if(Math.abs(blinkL-blinkR)>.15){set('blinkL',blinkL);set('blinkR',blinkR)}
  set('widen',avg('eyeWideLeft','eyeWideRight'))
  set('squint',avg('eyeSquintLeft','eyeSquintRight'))
  set('cheekRaise',avg('cheekSquintLeft','cheekSquintRight'))
  set('browDown',avg('browDownLeft','browDownRight'))
  set('browInner',score('browInnerUp'))
  set('browRaise',Math.max(score('browOuterUpLeft'),score('browOuterUpRight')))
  set('browOuter',avg('browOuterUpLeft','browOuterUpRight'))
  set('smile',avg('mouthSmileLeft','mouthSmileRight'))
  set('frown',avg('mouthFrownLeft','mouthFrownRight'))
  set('jawOpen',score('jawOpen'))
  set('jawFwd',score('jawForward'))
  set('purse',score('mouthPucker'))
  set('funnel',score('mouthFunnel'))
  set('stretch',avg('mouthStretchLeft','mouthStretchRight'))
  set('lipContact',score('mouthClose'))
  set('upperLip',avg('mouthUpperUpLeft','mouthUpperUpRight'))
  set('lowerLip',avg('mouthLowerDownLeft','mouthLowerDownRight'))
  set('puff',score('cheekPuff'))
  set('nostril',avg('noseSneerLeft','noseSneerRight'))
  const lookX=((score('eyeLookOutLeft')+score('eyeLookInRight'))-
    (score('eyeLookInLeft')+score('eyeLookOutRight')))/2
  const lookY=((score('eyeLookUpLeft')+score('eyeLookUpRight'))-
    (score('eyeLookDownLeft')+score('eyeLookDownRight')))/2
  set('lookX',lookX,-1,1)
  set('lookY',lookY,-1,1)
  return out
}
