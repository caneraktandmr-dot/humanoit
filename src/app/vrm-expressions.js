// A small, independent bridge from Humanoit expression controls to the
// VRM 1.0 preset names. It reads no Charakuru code or data: the preset names
// come from the public VRM specification, and the weights below are ours.
export const vrmPresetNames=Object.freeze([
  'aa','angry','blink','blinkLeft','blinkRight','ee','happy','ih','lookDown',
  'lookLeft','lookRight','lookUp','neutral','oh','ou','relaxed','sad','surprised'
])

// sign multiplies the signed Humanoit gaze value before clamping. Humanoit
// labels horizontal motion from the subject's point of view, so +lookX is the
// subject's left, which is VRM lookLeft.
const PRESETS=Object.freeze({
  happy:{sources:{smile:.85,cheekRaise:.25,squint:.15},eyes:true,mouth:true},
  angry:{sources:{browDown:.85,frown:.55,nostril:.25},eyes:true,mouth:true},
  sad:{sources:{browInner:.7,frown:.45,lowerLip:.3},eyes:true,mouth:true},
  relaxed:{sources:{lidRelax:.55,smile:.2},eyes:true},
  surprised:{sources:{browRaise:.8,widen:.5,jawOpen:.45},eyes:true,mouth:true},
  aa:{sources:{jawOpen:1},mouth:true},
  ih:{sources:{stretch:.55,smile:.2},mouth:true},
  ou:{sources:{funnel:.75,purse:.35},mouth:true},
  ee:{sources:{stretch:.7,smile:.15},mouth:true},
  oh:{sources:{funnel:.65,jawOpen:.35},mouth:true},
  blink:{sources:{blink:1},eyes:true,procedural:'blink'},
  blinkLeft:{sources:{blinkL:1},eyes:true,procedural:'blink'},
  blinkRight:{sources:{blinkR:1},eyes:true,procedural:'blink'},
  lookUp:{sources:{lookY:1},eyes:true,procedural:'look'},
  lookDown:{sources:{lookY:-1},eyes:true,procedural:'look'},
  lookLeft:{sources:{lookX:1},eyes:true,procedural:'look'},
  lookRight:{sources:{lookX:-1},eyes:true,procedural:'look'}
})

const EYE_CONTROLS=new Set(['blink','blinkL','blinkR','widen','squint','lidRelax','lidRaise','cheekRaise','lookX','lookY'])
const MOUTH_CONTROLS=new Set(['smile','frown','purse','funnel','lipContact','stretch','upperLip','lowerLip','puff','jawOpen','jawShift','jawFwd'])
const areaOf=id=>EYE_CONTROLS.has(id)?'eyes':MOUTH_CONTROLS.has(id)?'mouth':'brows'
const clamp01=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0))
const valueOf=(expression,id)=>{
  const v=expression?.[id]
  return Number.isFinite(v)?v:0
}

// Returns active preset weights with their procedural override flags, the
// remaining controls as namespaced custom expressions, and the places where
// two active expressions drive the same Humanoit control.
export function vrmExpressions(expression={}){
  const preset={},custom={},drivers=new Map()
  for(const [name,rule] of Object.entries(PRESETS)){
    let weight=0
    const used=[]
    for(const [control,amount] of Object.entries(rule.sources)){
      const raw=valueOf(expression,control)
      const signed=rule.sources[control]<0?-raw:raw
      const contribution=clamp01(signed)*Math.abs(amount)
      if(contribution>.0005){
        weight+=contribution
        used.push(control)
        if(!drivers.has(control))drivers.set(control,[])
        drivers.get(control).push(name)
      }
    }
    if(weight<=.0005)continue
    const entry={value:clamp01(weight),drivers:used,
      overrideBlink:rule.eyes&&rule.procedural!=='blink'?'block':'none',
      overrideLookAt:rule.eyes&&rule.procedural!=='look'?'block':'none',
      overrideMouth:rule.mouth?'block':'none'}
    preset[name]=entry
  }
  if(!Object.keys(preset).length)preset.neutral={value:1,drivers:[],overrideBlink:'none',overrideLookAt:'none',overrideMouth:'none'}
  const mapped=new Set(Object.values(PRESETS).flatMap(rule=>Object.keys(rule.sources)))
  for(const [id,raw] of Object.entries(expression)){
    if(mapped.has(id)||Math.abs(raw)<=.0005)continue
    const area=areaOf(id)
    custom['humanoit_'+id]={value:clamp01(Math.abs(raw)),source:id,signed:raw<0,
      overrideBlink:area==='eyes'?'block':'none',
      overrideLookAt:area==='eyes'?'block':'none',
      overrideMouth:area==='mouth'?'block':'none'}
  }
  const conflicts=[]
  for(const [control,list] of drivers){
    const names=[...new Set(list)]
    if(names.length>1)conflicts.push({kind:'shared-control',control,expressions:names,
      message:control+' aynı anda '+names.join(' ve ')+' ifadesini besliyor.'})
  }
  const active=name=>preset[name]?.value>0
  for(const name of ['blink','blinkLeft','blinkRight']){
    if(!active(name))continue
    const blocker=Object.entries(preset).find(([key,e])=>e.overrideBlink==='block'&&key!==name)
    if(blocker)conflicts.push({kind:'blink-blocked',control:name,expressions:[blocker[0],name],
      message:blocker[0]+' aktifken '+name+' sıfıra çekilir.'})
  }
  for(const name of ['aa','ih','ou','ee','oh']){
    if(!active(name))continue
    const blocker=Object.entries(preset).find(([key,e])=>e.overrideMouth==='block'&&key!==name)
    if(blocker)conflicts.push({kind:'mouth-blocked',control:name,expressions:[blocker[0],name],
      message:blocker[0]+' aktifken '+name+' sıfıra çekilir.'})
  }
  return {preset,custom,conflicts,customCount:Object.keys(custom).length}
}
