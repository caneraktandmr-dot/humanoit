import {
  ARCHETYPES,
  defaultProfile,
  getProfile,
  predictHarmony,
  saveProfileFields
} from './character-studio.js'
import {applyCharacterPrompt} from './prompt-sculpt.js'
import {moods} from '../studio/rig-light.js'
import {paintEye} from '../portrait/eye-settings.js'
import {zipSync,strToU8} from 'fflate'
import {measurements} from './export.js'
import {photo} from './photo.js'

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const lower=s=>String(s||'').toLocaleLowerCase('tr-TR')
const toHex=(r,g,b)=>'#'+[r,g,b].map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('')

const SLOT_STORAGE_KEY='humanoit.studio.slots.v1'
const memorySlots={A:null,B:null}

function safeClone(value){
  return value==null?value:JSON.parse(JSON.stringify(value))
}

function clampTargetValue(ctx,id,value){
  if(!Number.isFinite(value))return value
  const control=(ctx.body?.controls||[]).find(c=>c.id===id)
  const b=ctx.bounds?.[id]
  const min=Math.max(Number.isFinite(control?.min)?control.min:-Infinity,Number.isFinite(b?.min)?b.min:-Infinity)
  const max=Math.min(Number.isFinite(control?.max)?control.max:Infinity,Number.isFinite(b?.max)?b.max:Infinity)
  return Number(clamp(value,Number.isFinite(min)?min:value,Number.isFinite(max)?max:value).toFixed(2))
}

// ---------------------------------------------------------------------------
// 1) Forma -> Humanoit JSON Bridge
// ---------------------------------------------------------------------------
function pickFormaItem(raw){
  const data=typeof raw==='string'?JSON.parse(raw):raw
  if(!data||typeof data!=='object')throw Error('Geçersiz Forma JSON verisi.')
  if(Array.isArray(data))return data[0]||null
  if(Array.isArray(data.items)&&data.items.length)return data.items[0]
  if(Array.isArray(data.cards)&&data.cards.length)return data.cards[0]
  if(Array.isArray(data.references)&&data.references.length)return data.references[0]
  return data
}

export async function importFormaReference(ctx,raw){
  const item=pickFormaItem(raw)
  if(!item)throw Error('Forma JSON dosyasında aktarılabilir kart bulunamadı.')

  const textParts=[
    item.title,
    item.category,
    item.angle,
    item.lighting,
    item.style,
    item.pose,
    item.prompt,
    Array.isArray(item.tags)?item.tags.join(' '):item.tags
  ].filter(Boolean).join(', ')

  const lowerAngle=lower(item.angle||item.camera||'')
  let focusTarget=null
  if(/face|portrait|close|head|yüz|portre|yakın/.test(lowerAngle))focusTarget='head'
  else if(/hand|el/.test(lowerAngle))focusTarget='hands'
  else if(/foot|feet|ayak/.test(lowerAngle))focusTarget='feet'
  else if(/full|body|tam/.test(lowerAngle))focusTarget='full'

  const lowerLight=lower(`${item.lighting||''} ${textParts}`)
  let lightId=null
  if(/night|nocturne|gece/.test(lowerLight)&&moods.nocturne)lightId='nocturne'
  else if(/warm|sunset|golden|sıcak|altın/.test(lowerLight)&&moods.sand)lightId='sand'
  else if(/noir|dramatic|dark|karanlık|dramatik/.test(lowerLight)&&moods.graphite)lightId='graphite'
  else if(/day|sun|gün|aydın/.test(lowerLight)&&moods.daylight)lightId='daylight'
  else if(/studio|soft|stüdyo/.test(lowerLight)&&moods.softbox)lightId='softbox'

  saveProfileFields(ctx,{
    formaReference:{
      title:String(item.title||'Forma Referans').slice(0,120),
      sourceUrl:String(item.sourceUrl||item.url||'').slice(0,300),
      category:String(item.category||'').slice(0,60),
      angle:String(item.angle||'').slice(0,60),
      importedAt:new Date().toISOString()
    }
  })

  const promptRes=textParts?await applyCharacterPrompt(ctx,textParts):{applied:[]}
  if(lightId){
    ctx.edit(s=>{s.look.light=lightId;s.look.floor=true},'commit',{panel:true})
  }
  if(focusTarget)ctx.focus?.(focusTarget)
  return {
    title:item.title||'Forma Referans',
    applied:promptRes.applied||[],
    lightId,
    focusTarget
  }
}

// ---------------------------------------------------------------------------
// 2) Smart Preset Snapshots & A/B Comparison
// ---------------------------------------------------------------------------
function readSlotStore(){
  try{
    if(typeof localStorage!=='undefined'){
      const raw=localStorage.getItem(SLOT_STORAGE_KEY)
      if(raw)return JSON.parse(raw)
    }
  }catch{}
  return {...memorySlots}
}

function writeSlotStore(store){
  memorySlots.A=store.A||null
  memorySlots.B=store.B||null
  try{
    if(typeof localStorage!=='undefined')localStorage.setItem(SLOT_STORAGE_KEY,JSON.stringify(store))
  }catch{}
}

export function getSnapshots(){
  const store=readSlotStore()
  return {A:store.A||null,B:store.B||null}
}

export function captureSnapshot(ctx,slot='A'){
  const key=slot==='B'?'B':'A'
  const s=ctx.s||{}
  const harmony=predictHarmony(ctx)
  const snap={
    slot:key,
    savedAt:new Date().toISOString(),
    label:getProfile(s).name||`Slot ${key}`,
    harmony:harmony.overall,
    pose:s.pose||'fitted',
    targets:safeClone(s.targets||{}),
    look:safeClone(s.look||{}),
    head:safeClone(s.head||{}),
    detail:safeClone(s.detail||{}),
    dynamics:safeClone(s.dynamics||{}),
    characterProfile:safeClone(getProfile(s))
  }
  const store=readSlotStore()
  store[key]=snap
  writeSlotStore(store)
  return snap
}

export function applySnapshot(ctx,slot='A'){
  const snap=getSnapshots()[slot==='B'?'B':'A']
  if(!snap)return null
  ctx.edit(s=>{
    if(snap.targets){
      for(const [k,v] of Object.entries(snap.targets)){
        s.targets[k]=clampTargetValue(ctx,k,v)
      }
      s.solved=null
    }
    if(snap.look)s.look=safeClone(snap.look)
    if(snap.head)s.head=safeClone(snap.head)
    if(snap.detail)s.detail=safeClone(snap.detail)
    if(snap.dynamics)s.dynamics=safeClone(snap.dynamics)
    if(snap.characterProfile)s.characterProfile=defaultProfile(safeClone(snap.characterProfile))
    ctx.stage?.figure?.surface?.update?.(s.look)
  },'commit',{measure:true,resetFit:true,panel:true})
  if(snap.pose)ctx.setPose?.(snap.pose)
  return snap
}

export function compareSnapshots(a,b){
  if(!a&&!b)return []
  const row=(label,av,bv)=>({label,a:av??'—',b:bv??'—',changed:String(av??'')!==String(bv??'')})
  return [
    row('Profil',a?.characterProfile?.archetype,b?.characterProfile?.archetype),
    row('Genel uyum',a?.harmony!=null?`${a.harmony}/100`:null,b?.harmony!=null?`${b.harmony}/100`:null),
    row('Boy',a?.targets?.height!=null?`${a.targets.height} cm`:null,b?.targets?.height!=null?`${b.targets.height} cm`:null),
    row('Bel',a?.targets?.waist!=null?`${a.targets.waist} cm`:null,b?.targets?.waist!=null?`${b.targets.waist} cm`:null),
    row('Kalça',a?.targets?.hip!=null?`${a.targets.hip} cm`:null,b?.targets?.hip!=null?`${b.targets.hip} cm`:null),
    row('Saç rengi',a?.look?.hairColor,b?.look?.hairColor),
    row('Ten',a?.look?.skin,b?.look?.skin),
    row('Dudak',a?.look?.lipColor,b?.look?.lipColor),
    row('Işık',a?.look?.light,b?.look?.light),
    row('Poz',a?.pose,b?.pose)
  ]
}

// ---------------------------------------------------------------------------
// 3) Image / Photo Palette Extraction (Pure JS RGBA + Browser helper)
// ---------------------------------------------------------------------------
function avgColor(list,fallback){
  if(!list.length)return fallback
  const sum=list.reduce((acc,p)=>[acc[0]+p[0],acc[1]+p[1],acc[2]+p[2]],[0,0,0])
  return toHex(sum[0]/list.length,sum[1]/list.length,sum[2]/list.length)
}

export function extractPaletteFromPixels(rgba,width,height){
  const total=width*height
  if(!rgba||total<=0)throw Error('Görsel piksel verisi okunamadı.')
  const stride=Math.max(1,Math.floor(total/2500))
  const skinCandidates=[]
  const darkCandidates=[]
  const lipCandidates=[]
  const accentCandidates=[]

  for(let i=0;i<total;i+=stride){
    const idx=i*4
    const a=rgba[idx+3]
    if(a<180)continue
    const r=rgba[idx],g=rgba[idx+1],b=rgba[idx+2]
    const lum=(0.2126*r+0.7152*g+0.0722*b)/255
    const max=Math.max(r,g,b),min=Math.min(r,g,b)
    const sat=max===0?0:(max-min)/max

    if(lum<0.28)darkCandidates.push([r,g,b])
    if(r>95&&g>55&&b>35&&r>g&&g>b&&lum>0.32&&lum<0.88&&sat<0.62)skinCandidates.push([r,g,b])
    if(r>115&&r-g>35&&r-b>25&&sat>0.32)lipCandidates.push([r,g,b])
    if(sat>0.28&&(b>r||g>r)&&lum>0.22&&lum<0.78)accentCandidates.push([r,g,b])
  }

  return {
    skin:avgColor(skinCandidates,'#d6a38c'),
    hair:avgColor(darkCandidates,'#352729'),
    lip:avgColor(lipCandidates,'#9a5552'),
    eye:avgColor(accentCandidates,'#498369')
  }
}

export async function extractPaletteFromFile(file){
  if(!file)throw Error('Lütfen bir görsel dosyası seç.')
  const bitmap=await createImageBitmap(file)
  const w=Math.min(128,bitmap.width)
  const h=Math.min(128,Math.max(1,Math.round(bitmap.height*(w/bitmap.width))))
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const g=canvas.getContext('2d',{willReadFrequently:true})
  g.drawImage(bitmap,0,0,w,h)
  const {data}=g.getImageData(0,0,w,h)
  bitmap.close?.()
  return extractPaletteFromPixels(data,w,h)
}

export function applyExtractedPalette(ctx,palette){
  if(!palette)return false
  ctx.edit(s=>{
    s.look.shade='studio'
    s.look.eyeSource='studio'
    s.look.hair='studio'
    s.look.showHair=true
    if(palette.skin)s.look.skin=palette.skin
    if(palette.hair)s.look.hairColor=palette.hair
    if(palette.lip){
      s.look.lipColor=palette.lip
      s.look.lipLowerColor=palette.lip
      s.look.lipTint=60
    }
    if(palette.eye){
      for(const side of ['left','right']){
        paintEye(s.look,side,'eyeColor',palette.eye)
        paintEye(s.look,side,'eyeInnerMix',45)
      }
    }
    ctx.stage?.figure?.surface?.update?.(s.look)
  },'commit',{panel:true})
  return true
}

// ---------------------------------------------------------------------------
// 4) One-click Lineup Variations (non-destructive preview list)
// ---------------------------------------------------------------------------
const lineupPalettes={
  editorial:{hair:'#352729',skin:'#d6a38c',lip:'#9a5552',eye:'#757442',waistDelta:-2,hipDelta:1,heightDelta:3},
  streetwear:{hair:'#1c1817',skin:'#e7bbaa',lip:'#be826b',eye:'#613722',waistDelta:0,hipDelta:0,heightDelta:0},
  performer:{hair:'#975b3d',skin:'#c89173',lip:'#9a2342',eye:'#498369',waistDelta:-3,hipDelta:3,heightDelta:1},
  classic:{hair:'#7b4731',skin:'#edd0c4',lip:'#af565f',eye:'#648db4',waistDelta:-1,hipDelta:1,heightDelta:-1},
  athlete:{hair:'#ce9c67',skin:'#c89173',lip:'#be826b',eye:'#648db4',waistDelta:0,hipDelta:-1,heightDelta:4},
  minimalist:{hair:'#1c1817',skin:'#edd0c4',lip:'#793641',eye:'#8999a0',waistDelta:-1,hipDelta:-1,heightDelta:-2}
}

export function generateLineup(ctx,ids=['editorial','streetwear','performer']){
  const s=ctx.s||{}
  const baseTargets=s.targets||{}
  const lang=getProfile(s).language==='en'?'en':'tr'
  return ids.map(id=>{
    const arch=ARCHETYPES.find(a=>a.id===id)||ARCHETYPES[0]
    const pal=lineupPalettes[arch.id]||lineupPalettes.editorial
    const targets={...baseTargets}
    if(Number.isFinite(targets.height))targets.height=clampTargetValue(ctx,'height',targets.height+pal.heightDelta)
    if(Number.isFinite(targets.waist))targets.waist=clampTargetValue(ctx,'waist',targets.waist+pal.waistDelta)
    if(Number.isFinite(targets.hip))targets.hip=clampTargetValue(ctx,'hip',targets.hip+pal.hipDelta)
    const look={...s.look,showHair:true,skin:pal.skin,hairColor:pal.hair,lipColor:pal.lip,light:arch.light}
    const simCtx={...ctx,s:{...s,targets,look,characterProfile:{...getProfile(s),archetype:arch.id}}}
    const harmony=predictHarmony(simCtx)
    return {
      id:arch.id,
      title:arch.label[lang],
      summary:arch.summary[lang],
      prompt:arch.prompt[lang],
      swatches:[pal.skin,pal.hair,pal.eye,pal.lip],
      light:arch.light,
      harmony:harmony.overall,
      targets
    }
  })
}

export async function applyLineupItem(ctx,item){
  if(!item)return null
  saveProfileFields(ctx,{archetype:item.id})
  return applyCharacterPrompt(ctx,item.prompt)
}

// ---------------------------------------------------------------------------
// 5) Portable Character Card JSON Export / Import
// ---------------------------------------------------------------------------
export function exportCharacterCard(ctx){
  const s=ctx.s||{}
  const profile=getProfile(s)
  return {
    schema:'humanoit.character-card.v1',
    exportedAt:new Date().toISOString(),
    profile,
    harmony:predictHarmony(ctx),
    character:{
      pose:s.pose||'fitted',
      targets:safeClone(s.targets||{}),
      look:safeClone(s.look||{}),
      head:safeClone(s.head||{}),
      detail:safeClone(s.detail||{}),
      dynamics:safeClone(s.dynamics||{})
    }
  }
}

export function importCharacterCard(ctx,raw){
  const card=typeof raw==='string'?JSON.parse(raw):raw
  if(!card||card.schema!=='humanoit.character-card.v1'||!card.character){
    throw Error('Geçersiz karakter kartı dosyası (schema: humanoit.character-card.v1 bekleniyor).')
  }
  const ch=card.character
  ctx.edit(s=>{
    if(card.profile)s.characterProfile=defaultProfile(safeClone(card.profile))
    if(ch.targets){
      for(const [k,v] of Object.entries(ch.targets)){
        s.targets[k]=clampTargetValue(ctx,k,v)
      }
      s.solved=null
    }
    if(ch.look)s.look={...s.look,...safeClone(ch.look)}
    if(ch.head)s.head=safeClone(ch.head)
    if(ch.detail)s.detail=safeClone(ch.detail)
    if(ch.dynamics)s.dynamics=safeClone(ch.dynamics)
    ctx.stage?.figure?.surface?.update?.(s.look)
  },'commit',{measure:true,resetFit:true,panel:true})
  if(ch.pose)ctx.setPose?.(ch.pose)
  return card
}

// ---------------------------------------------------------------------------
// 6) Favorite Recipes (Named Prompt & Character Presets)
// ---------------------------------------------------------------------------
const RECIPE_STORAGE_KEY='humanoit.studio.recipes.v1'
let memoryRecipes=[]

function readRecipes(){
  try{
    if(typeof localStorage!=='undefined'){
      const raw=localStorage.getItem(RECIPE_STORAGE_KEY)
      if(raw){
        const parsed=JSON.parse(raw)
        if(Array.isArray(parsed))return parsed
      }
    }
  }catch{}
  return memoryRecipes.map(r=>({...r}))
}

function writeRecipes(list){
  memoryRecipes=list.map(r=>({...r}))
  try{
    if(typeof localStorage!=='undefined')localStorage.setItem(RECIPE_STORAGE_KEY,JSON.stringify(list))
  }catch{}
}

export function listRecipes(){
  return readRecipes()
}

export function saveRecipe(name,prompt,note=''){
  const cleanName=String(name||'').trim()
  const cleanPrompt=String(prompt||'').trim()
  if(!cleanName||!cleanPrompt)throw Error('Tarif adı ve prompt metni gerekli.')
  const item={
    id:'rcp-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6),
    name:cleanName.slice(0,60),
    prompt:cleanPrompt.slice(0,600),
    note:String(note||'').trim().slice(0,120),
    createdAt:new Date().toISOString()
  }
  const next=[item,...readRecipes()].slice(0,40)
  writeRecipes(next)
  return item
}

export function deleteRecipe(id){
  const next=readRecipes().filter(r=>r.id!==id)
  writeRecipes(next)
  return next
}

export async function applyRecipe(ctx,recipe){
  if(!recipe?.prompt)return {applied:[],message:'Tarif boş.'}
  return applyCharacterPrompt(ctx,recipe.prompt)
}

// ---------------------------------------------------------------------------
// 7) Live 3D Lineup Thumbnail Capture (non-destructive)
// ---------------------------------------------------------------------------
export async function captureLineupPreviews(ctx,items){
  if(!Array.isArray(items)||!items.length)return []
  if(typeof document==='undefined'||!ctx.stage?.renderer)return items
  const prevState={
    targets:safeClone(ctx.s.targets||{}),
    look:safeClone(ctx.s.look||{}),
    head:safeClone(ctx.s.head||{}),
    detail:safeClone(ctx.s.detail||{}),
    dynamics:safeClone(ctx.s.dynamics||{}),
    pose:ctx.s.pose||'fitted',
    characterProfile:safeClone(getProfile(ctx.s))
  }
  const results=[]
  try{
    for(const item of items){
      await applyLineupItem(ctx,item)
      ctx.draw?.()
      let thumb=null
      try{
        const canvas=photo(ctx,240,true)
        thumb=canvas?.toDataURL?.('image/png')||null
      }catch{}
      results.push({...item,thumb})
    }
  }finally{
    ctx.edit(s=>{
      s.targets=safeClone(prevState.targets)
      s.solved=null
      s.look=safeClone(prevState.look)
      s.head=safeClone(prevState.head)
      s.detail=safeClone(prevState.detail)
      s.dynamics=safeClone(prevState.dynamics)
      s.characterProfile=defaultProfile(safeClone(prevState.characterProfile))
      ctx.stage?.figure?.surface?.update?.(s.look)
    },'commit',{measure:true,resetFit:true,panel:true})
    if(prevState.pose)ctx.setPose?.(prevState.pose)
    ctx.draw?.()
  }
  return results
}

// ---------------------------------------------------------------------------
// 8) One-click Share Bundle (.zip: card JSON + measurements CSV + preview PNG)
// ---------------------------------------------------------------------------
export async function buildShareBundle(ctx){
  const card=exportCharacterCard(ctx)
  const slug=(card.profile?.name||'character').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'character'
  const files={
    'character-card.json':strToU8(JSON.stringify(card,null,2))
  }
  try{
    if(ctx.body?.controls)files['measurements.csv']=strToU8(measurements(ctx))
  }catch{}
  if(typeof document!=='undefined'&&ctx.stage?.renderer){
    try{
      const canvas=photo(ctx,720,false)
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
      if(blob)files['preview.png']=new Uint8Array(await blob.arrayBuffer())
    }catch{}
  }
  return {
    filename:`${slug}-share-bundle.zip`,
    bytes:zipSync(files,{level:6}),
    included:Object.keys(files)
  }
}
