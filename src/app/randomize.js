import {faceSettings} from '../head/catalog.js'
import {checkedPair} from '../portrait/creator-eyes.js'

// Muted studio colours that stay readable under both the Studio and Clay
// materials. Every value is a plain #RRGGBB string, as storage expects.
export const randomPalette=Object.freeze({
  skin:['#f1c7b3','#e0aa8d','#c98d6e','#a96b50','#8a563f','#6b4232'],
  hair:['#1c1614','#2b211c','#3b2418','#5a3825','#8a5a35','#b07a45','#4a4a52'],
  fabric:['#1f2937','#334155','#4b5563','#3f3f46','#7f1d1d','#14532d','#0f766e','#5b21b6','#92400e','#be123c']
})

const HAIR_STYLES=['crop','bun','crop','bun','none']

// Build one character by choosing each editable element independently. The
// caller supplies the available identity, eye, pose and body controls so this
// stays pure and testable outside the editor.
export function randomizeState(state,{faceIds=[],eyePresets=[],poses=[],controls=[],random=Math.random}={}){
  const pick=list=>list[Math.floor(random()*list.length)]
  const next=structuredClone(state)
  next.targets={...next.targets}
  if(faceIds.length){
    next.head=faceSettings(pick(faceIds),next.head)
    next.head.expression={}
    next.head.rawExpression={}
  }
  if(eyePresets.length)next.look.creatorEyes=checkedPair(pick(eyePresets))
  next.look.hair=pick(HAIR_STYLES)
  next.look.showHair=true
  next.look.skin=pick(randomPalette.skin)
  next.look.hairColor=pick(randomPalette.hair)
  next.look.top=pick(randomPalette.fabric)
  next.look.shorts=pick(randomPalette.fabric)
  next.look.trim=pick(randomPalette.fabric)
  if(poses.length)next.pose=pick(poses)
  // Keep body variation inside the middle half of each published range, so a
  // random result is visibly different without sitting on a solver limit.
  const usable=controls.filter(c=>!c.diagnostic&&Number.isFinite(c.min)&&Number.isFinite(c.max)&&c.max>c.min)
  const count=Math.min(2,usable.length)
  for(let i=0;i<count;i++){
    const [control]=usable.splice(Math.floor(random()*usable.length),1)
    const low=control.min+(control.max-control.min)*.25
    const high=control.min+(control.max-control.min)*.75
    next.targets[control.id]=low+random()*(high-low)
  }
  return next
}
