import {allPresets,faceSettings} from '../head/catalog.js'
import {appearanceControls} from '../portrait/complexion.js'
import {paintEye} from '../portrait/eye-settings.js'
import {cuts,retiredCut} from '../hair-studio/curves.js'
import {digitControls,digitPresets} from '../extremities/index.js'
import {poseChoices} from './models.js'
import {routines} from '../motion/routines.js'
import {moods} from '../studio/rig-light.js'
import {nightLooks} from '../content/night.js'
import {makeLook} from '../clothing/atelier.js'
import {wearOutfit} from '../clothing/outfits.js'

const pick=items=>items[Math.floor(Math.random()*items.length)]
const pickOther=(items,current)=>{
  const next=items.filter(x=>x!==current)
  return pick(next.length?next:items)
}
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
export const safeVariation=(value,min,max,fraction=.08)=>{
  const span=Math.max(0,max-min)
  return clamp(value+(Math.random()*2-1)*span*fraction,min,max)
}
const varied=safeVariation
const colors={
  hair:['#201c1b','#352729','#583c35','#7b4731','#975b3d','#ce9c67','#d7c4a7'],
  eye:['#372222','#613722','#845229','#b07c3d','#757442','#498369','#648db4','#8999a0'],
  fabric:['#242431','#474e5d','#755a78','#557777','#294a64','#8c374b','#c89e76','#e5dfd7'],
  skin:['#e7bbaa','#c89173','#d6a38c','#a96f5c']
}
const activeCuts=()=>Object.keys(cuts).filter(k=>!retiredCut(k))

function randomizeBody(ctx){
  const controls=ctx.body.controls.filter(c=>c.metric&&!c.diagnostic&&Number.isFinite(c.min)&&Number.isFinite(c.max))
  if(!controls.length)return false
  ctx.edit(s=>{
    for(const c of controls){
      const value=s.targets[c.id]??(ctx.model.creatorValues||ctx.model.values)[c.id]
      if(!Number.isFinite(value))continue
      // Measurements move together only a little around the current fitted body.
      const bounds=ctx.bounds?.[c.id]
      const min=Math.max(c.min,Number.isFinite(bounds?.min)?bounds.min:c.min)
      const max=Math.min(c.max,Number.isFinite(bounds?.max)?bounds.max:c.max)
      if(min<=max)s.targets[c.id]=varied(value,min,max,.025)
    }
    s.solved=null
  },'commit',{measure:true,resetFit:true,panel:true})
  return true
}

function randomizeFace(ctx){
  if(ctx.sub==='Expression'){
    const entries=Object.entries(ctx.body.head.expressionPresets||{})
    if(!entries.length)return false
    const current=JSON.stringify(ctx.s.head.expression||{})
    const other=entries.filter(([,p])=>JSON.stringify(p.values)!==current)
    const [,preset]=pick(other.length?other:entries)
    ctx.edit(s=>{s.head.expression={...preset.values};s.head.rawExpression={}},'commit',{panel:true})
    return true
  }
  const ids=Object.keys(allPresets).filter(id=>id!=='neutral'&&ctx.body.head.presets?.[id])
  if(!ids.length)return false
  const id=pickOther(ids,ctx.s.head.preset)
  ctx.edit(s=>{s.head=faceSettings(id,s.head)},'commit',{panel:true})
  return true
}

function randomizeEyes(ctx){
  if(ctx.sub==='Shape'){
    const controls=ctx.body.head.controls.filter(c=>c.group==='Eyes')
    if(!controls.length)return false
    ctx.edit(s=>{for(const c of controls){
      const current=s.head.values[c.id]??allPresets[s.head.preset]?.values?.[c.id]??0
      s.head.values[c.id]=varied(current,c.min,c.max,.06)
    }},'commit',{panel:true})
    return true
  }
  if(ctx.sub==='Motion'){
    const controls=ctx.body.head.expressions.filter(c=>c.group==='Eyes')
    if(!controls.length)return false
    ctx.edit(s=>{for(const c of controls)s.head.expression[c.id]=varied(s.head.expression[c.id]??0,c.min,c.max,.08)},'commit',{panel:true})
    return true
  }
  const color=pick(colors.eye),inner=pickOther(colors.eye,color)
  ctx.edit(s=>{
    s.look.shade='studio';s.look.eyeSource='studio'
    for(const side of ['left','right']){
      paintEye(s.look,side,'eyeColor',color)
      paintEye(s.look,side,'eyeInnerColor',inner)
      paintEye(s.look,side,'eyeInnerMix',Math.round(38+Math.random()*30))
      paintEye(s.look,side,'eyeSeed',Math.floor(Math.random()*99999))
      if(ctx.sub==='Optics'){
        paintEye(s.look,side,'eyeIris',Math.round(varied(s.look.eyeIris??50,35,68,.1)))
        paintEye(s.look,side,'eyePupil',Math.round(varied(s.look.eyePupil??40,22,58,.1)))
        paintEye(s.look,side,'eyeRing',Math.round(varied(s.look.eyeRing??55,30,85,.12)))
        paintEye(s.look,side,'eyeWetness',Math.round(varied(s.look.eyeWetness??62,40,90,.12)))
        paintEye(s.look,side,'eyeIrisDepth',Math.round(varied(s.look.eyeIrisDepth??55,30,85,.12)))
      }
    }
  },'commit',{panel:true})
  return true
}

function randomizeHair(ctx){
  ctx.edit(s=>{
    if(ctx.sub==='Brows & lashes'){
      s.look.shade='studio'
      s.look.browColor=pickOther(colors.hair,s.look.browColor)
      s.look.browDensity=Math.round(clamp(varied(s.look.browDensity??68,25,95,.12),25,95))
      s.look.browLength=Math.round(clamp(varied(s.look.browLength??0,-15,25,.12),-15,25))
      s.look.browSoftness=Math.round(clamp(varied(s.look.browSoftness??0,0,60,.12),0,60))
    }else{
      s.look.shade='studio';s.look.hair='studio';s.look.showHair=true
      s.look.hairColor=pickOther(colors.hair,s.look.hairColor)
      const list=activeCuts()
      if(s.look.groom&&s.look.groom.cut!=='custom'&&list.length)
        s.look.groom.cut=pickOther(list,s.look.groom.cut)
    }
  },'commit',{panel:true})
  return true
}

function randomizeDigits(ctx){
  const area=ctx.tab,kind=ctx.sub==='Pose'?'pose':'shape'
  const controls=digitControls.filter(c=>c.area===area&&c.kind===kind)
  if(!controls.length)return false
  const side=ctx.side||'both'
  const presetList=kind==='pose'?Object.values(digitPresets).filter(p=>p.area===area):[]
  const preset=presetList.length?pick(presetList).values:null
  ctx.edit(s=>{
    s.digits??={}
    s.digits.left??={}
    s.digits.right??={}
    for(const c of controls){
      const min=Number.isFinite(c.min)?c.min:-100,max=Number.isFinite(c.max)?c.max:100
      const current=s.digits.left?.[c.id]??s.digits[c.id]??0
      const value=preset?clamp(preset[c.id]??0,min,max):varied(current,min,max,.1)
      if(side==='both'){
        delete s.digits[c.id]
        s.digits.left[c.id]=value;s.digits.right[c.id]=value
      }else s.digits[side][c.id]=value
    }
    if(kind==='shape'){
      s.detail??={}
      const key=area==='Hands'?'hands':null
      if(key)s.detail[key]=varied(s.detail[key]??0,-25,25,.1)
      else for(const id of ['length','feet','instep','ankles'])s.detail[id]=varied(s.detail[id]??0,-20,20,.1)
    }
  },'commit',{panel:true})
  return true
}

function randomizeStyle(ctx){
  if(ctx.sub==='Scene'){
    ctx.edit(s=>{
      s.look.light=pickOther(Object.keys(moods),s.look.light)
      s.look.lightAngle=Math.round(varied(s.look.lightAngle??0,-70,70,.16))
      s.look.keyPower=Math.round(varied(s.look.keyPower??100,55,145,.12))
      s.look.fillPower=Math.round(varied(s.look.fillPower??100,55,145,.12))
      s.look.ambientPower=Math.round(varied(s.look.ambientPower??100,65,135,.1))
      s.look.exposure=Number(varied(s.look.exposure??0,-.6,.6,.15).toFixed(2))
      s.look.floor=true
    },'commit',{panel:true})
    return true
  }
  const controls=appearanceControls.filter(c=>c.group!=='Eyes'&&c.group!=='Nails')
  ctx.edit(s=>{
    s.look.shade='studio'
    for(const c of controls){
      if(c.type==='color')s.look[c.id]=pickOther(c.id.toLowerCase().includes('brow')?colors.hair:c.id.toLowerCase().includes('skin')?colors.skin:colors.fabric,s.look[c.id])
      else if(c.group==='Skin'||c.group==='Lips')s.look[c.id]=Math.round(varied(s.look[c.id]??c.default,c.min,c.max,.12))
    }
    s.look.skin=pickOther(colors.skin,s.look.skin)
    ctx.stage?.figure?.surface?.update?.(s.look)
  },'commit',{panel:true})
  return true
}

function randomizeClothing(ctx){
  if(ctx.s.engine==='epic'&&nightLooks.length){
    const visible=new Set((ctx.s.wardrobe?.items||[]).filter(i=>i.visible).map(i=>i.preset).filter(Boolean))
    const current=nightLooks.find(l=>l.ids.length===visible.size&&l.ids.every(id=>visible.has(id)))
    const chosen=pickOther(nightLooks,current)
    const wardrobe=makeLook(chosen,ctx.runtime?.root)
    ctx.edit(s=>{
      wearOutfit(s,wardrobe)
      s.look.details=Math.round(45+Math.random()*35)
    },'commit',{panel:true})
    ctx.clothing?.showOutfit?.()
    return true
  }
  const combinations=[['none','trousers','none'],['warmup','trousers','none'],['none','longskirt','none'],['none','none','scarf']]
  const [outer,bottom,head]=pick(combinations)
  ctx.edit(s=>{
    s.look.shade='studio';s.look.clothing=true
    s.look.outer=outer;s.look.bottom=bottom;s.look.head=head
    s.look.top=pick(colors.fabric);s.look.shorts=pick(colors.fabric);s.look.trim=pick(colors.fabric)
    s.look.details=Math.round(45+Math.random()*35)
    if(bottom==='longskirt')s.look.skirt=false
  },'commit',{panel:true})
  return true
}

function randomizePose(ctx){
  const choices=poseChoices(ctx.body.poses).map(([id])=>id)
  if(!choices.length)return false
  const next=pickOther(choices,ctx.s.pose)
  ctx.setPose(next)
  ctx.edit(s=>{s.amount=Math.round(82+Math.random()*18);s.correctives=true},'commit',{panel:true})
  return true
}

function randomizeDynamics(ctx){
  const numeric={weight:[65,135],lateral:[-18,18],forward:[-18,18],gravity:[80,120],softness:[80,120],joints:[85,115],spread:[85,115],elasticity:[80,120],inertia:[45,85],damping:[55,90],friction:[55,90],feet:[85,115],legs:[85,115],torso:[85,115],arms:[85,115],hands:[85,115]}
  ctx.edit(s=>{
    const current=ctx.dynamics.settings()
    s.dynamics={...s.dynamics}
    for(const [key,[min,max]] of Object.entries(numeric))s.dynamics[key]=Math.round(varied(current[key]??(min+max)/2,min,max,.08))
  },'commit',{panel:true})
  return true
}

export async function randomizePanel(ctx){
  const handlers={Body:randomizeBody,Face:randomizeFace,Eyes:randomizeEyes,Hair:randomizeHair,Hands:randomizeDigits,Feet:randomizeDigits,
    Style:randomizeStyle,Clothing:randomizeClothing,Pose:randomizePose,Dynamics:randomizeDynamics}
  let changed=handlers[ctx.tab]?.(ctx)??false
  if(ctx.tab==='Animation'){
    const choices=['Idle',...(ctx.motion.hasClip('Sitting')?['Sitting']:[]),...(ctx.motion.hasClip('Dance')?['Dance']:[])]
    const current=ctx.motion.id
    const next=pickOther(choices,current)
    if(next!==current)await ctx.motion.selectClip(next,false)
    else{
      const options=Object.keys(routines).filter(id=>id!==ctx.motion.template)
      if(options.length)ctx.motion.setRoutine(pick(options),false)
      else await ctx.motion.selectClip(next,false)
    }
    changed=true
  }
  if(changed)ctx.notify(ctx.tab+' randomized within safe ranges.')
  else ctx.notify('No compatible values are available to randomize here.')
  return changed
}

