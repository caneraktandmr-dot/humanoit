import {applyCharacterPrompt} from './prompt-sculpt.js'
import {moods} from '../studio/rig-light.js'
import {poseChoices} from './models.js'
import {routines} from '../motion/routines.js'
import {nightLooks} from '../content/night.js'
import {makeLook} from '../clothing/atelier.js'
import {wearOutfit} from '../clothing/outfits.js'
import {paintEye} from '../portrait/eye-settings.js'

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const lower=s=>String(s||'').toLocaleLowerCase('tr-TR')

export const STUDIO_COPY={
  tr:{
    title:'Karakter Stüdyosu',
    close:'Kapat',
    subtitle:'Karakter profili, akıllı uyum tahmini, bağlantılar/ortam, görüntü dili, etkileşimli tutumlar ve dil/kültür bağlamı. Tüm değişiklikler Undo (Ctrl+Z) ile geri alınır.',
    tabs:{
      profile:'Profil',
      harmony:'Uyum Tahmini',
      connections:'Bağlantılar',
      visual:'Görüntü Dili',
      interact:'Etkileşim',
      culture:'Dil & Kültür'
    },
    nameLabel:'Karakter adı',
    namePlaceholder:'Örn: Defne, Mira, Atlas…',
    notesLabel:'Notlar / kısa hikaye',
    notesPlaceholder:'Karakterin hikayesi, mesleği veya sahne notu…',
    applyArchetype:'Profili uygula',
    saveProfile:'Profili kaydet',
    generatePrompt:'Prompt oluştur',
    applyHarmony:'Önerileri uygula',
    refreshHarmony:'Yeniden analiz et',
    envLabel:'Ortam / sahne',
    applyEnv:'Ortamı uygula',
    addLink:'Bağlantı ekle',
    linkName:'Kişi / rol adı',
    linkNamePlaceholder:'Örn: Kaan',
    remove:'Sil',
    noLinks:'Henüz karakter bağlantısı eklenmedi.',
    visualHint:'Işık modu, pozlama ve odak hissini tek tıkla ayarla.',
    interactHint:'İfade, poz, fizik ve animasyon rutinini birlikte tetikler.',
    cultureHint:'Arayüz dilini ve estetik/kültürel stil bağlamını seç.',
    overallScore:'Genel uyum',
    bodyScore:'Oran dengesi',
    paletteScore:'Renk uyumu',
    styleScore:'Stil bütünlüğü',
    suggestionsTitle:'Tahmin edilen iyileştirmeler',
    noSuggestions:'Mevcut karakter dengeli görünüyor; ek düzeltme gerekmiyor.',
    applied:'Uygulandı',
    langLabel:'Arayüz dili'
  },
  en:{
    title:'Character Studio',
    close:'Close',
    subtitle:'Character profile, smart harmony prediction, connections/environment, visual language, interactive attitudes, and language/culture context. Every change supports Undo (Ctrl+Z).',
    tabs:{
      profile:'Profile',
      harmony:'Harmony',
      connections:'Connections',
      visual:'Visuals',
      interact:'Interaction',
      culture:'Language & Culture'
    },
    nameLabel:'Character name',
    namePlaceholder:'e.g. Elena, Mira, Atlas…',
    notesLabel:'Notes / short bio',
    notesPlaceholder:'Character background, role, or scene notes…',
    applyArchetype:'Apply profile',
    saveProfile:'Save profile',
    generatePrompt:'Build prompt',
    applyHarmony:'Apply suggestions',
    refreshHarmony:'Re-analyze',
    envLabel:'Environment / scene',
    applyEnv:'Apply scene',
    addLink:'Add connection',
    linkName:'Name / role',
    linkNamePlaceholder:'e.g. Kai',
    remove:'Remove',
    noLinks:'No character connections added yet.',
    visualHint:'Set lighting mood, exposure, and framing feel in one click.',
    interactHint:'Coordinates expression, pose, dynamics, and motion routine together.',
    cultureHint:'Pick the studio language and cultural aesthetic context.',
    overallScore:'Overall harmony',
    bodyScore:'Proportion balance',
    paletteScore:'Palette harmony',
    styleScore:'Style coherence',
    suggestionsTitle:'Predicted adjustments',
    noSuggestions:'This character looks well balanced; no extra adjustments needed.',
    applied:'Applied',
    langLabel:'Studio language'
  }
}

export const ARCHETYPES=[
  {
    id:'editorial',
    label:{tr:'Editoryal',en:'Editorial'},
    summary:{tr:'Uzun, zarif, dalgalı saç ve dengeli stüdyo ışığı',en:'Tall, poised, wavy hair and balanced studio light'},
    traits:['Zarif','Odaklı','Dengeli'],
    prompt:{
      tr:'173 cm uzun boylu, ince bel, dalgalı koyu kahve saçlı, ela gözlü, buğday tenli, sakin ciddi ifade, Heather kombini, stüdyo ışığı',
      en:'173 cm tall, slim waist, wavy dark brown hair, hazel eyes, warm skin, calm serious expression, Heather outfit, studio light'
    },
    outfit:'Heather',light:'softbox',pose:'contrapposto',routine:'quiet'
  },
  {
    id:'streetwear',
    label:{tr:'Sokak Stili',en:'Streetwear'},
    summary:{tr:'Rahat duruş, modern kombin ve doğal enerji',en:'Relaxed stance, casual outfit and natural energy'},
    traits:['Rahat','Modern','Özgür'],
    prompt:{
      tr:'168 cm, atletik, küt siyah saçlı, koyu gözlü, doğal dudak, gülümseyen, Washed kombini, gün ışığı, rahat poz',
      en:'168 cm, athletic, bob black hair, dark eyes, natural lips, smiling, Washed outfit, daylight, relaxed pose'
    },
    outfit:'Washed',light:'daylight',pose:'relax',routine:'standard'
  },
  {
    id:'performer',
    label:{tr:'Sahne / Gece',en:'Performer / Night'},
    summary:{tr:'Dramatik ışık, belirgin makyaj ve ifade dolu hareket',en:'Dramatic lighting, bold lips and expressive motion'},
    traits:['Karizmatik','Dinamik','Cesur'],
    prompt:{
      tr:'170 cm, kıvrımlı, uzun katlı bakır saçlı, yeşil parlak gözlü, kırmızı ruj, Tour kombini, gece ışığı, dans, ifade dolu',
      en:'170 cm, curvy, long layered copper hair, green glossy eyes, red lips, Tour outfit, night light, dance, expressive'
    },
    outfit:'Tour',light:'nocturne',pose:'contrapposto',routine:'expressive'
  },
  {
    id:'classic',
    label:{tr:'Klasik Şık',en:'Classic'},
    summary:{tr:'Sıcak tonlar, dengeli oranlar ve yumuşak gülümseme',en:'Warm tones, balanced proportions and soft smile'},
    traits:['Sıcak','Zamansız','Nazik'],
    prompt:{
      tr:'167 cm, ince, kestane örgü saçlı, kahverengi gözlü, açık ten çilli, gülümseyen, Plum kombini, sıcak ışık',
      en:'167 cm, slim, auburn braided hair, brown eyes, light skin freckles, smiling, Plum outfit, warm light'
    },
    outfit:'Plum',light:'sand',pose:'relax',routine:'standard'
  },
  {
    id:'athlete',
    label:{tr:'Atletik',en:'Athletic'},
    summary:{tr:'Güçlü omuz, toplu saç ve sıkı fizik dengesi',en:'Broad shoulders, ponytail and firm physics balance'},
    traits:['Güçlü','Enerjik','Disiplinli'],
    prompt:{
      tr:'174 cm atletik, geniş omuzlu, sarı at kuyruğu saçlı, mavi gözlü, bronz tenli, Bias kombini, gün ışığı, sıkı fizik',
      en:'174 cm athletic, broad shoulders, blonde ponytail hair, blue eyes, tan skin, Bias outfit, daylight, firm physics'
    },
    outfit:'Bias',light:'daylight',pose:'athletic',routine:'standard'
  },
  {
    id:'minimalist',
    label:{tr:'Minimalist',en:'Minimalist'},
    summary:{tr:'Sade renk paleti, dramatik kontrast ve dinginlik',en:'Restrained palette, clean contrast and calm poise'},
    traits:['Sade','Dingin','Keskin'],
    prompt:{
      tr:'166 cm minyon, düz siyah saçlı, gri gözlü, çok açık tenli, ciddi sakin ifade, Midnight kombini, dramatik ışık',
      en:'166 cm petite, straight black hair, gray eyes, porcelain skin, serious calm expression, Midnight outfit, dramatic light'
    },
    outfit:'Midnight',light:'graphite',pose:'fit',routine:'quiet'
  }
]

export const RELATION_TYPES=[
  {id:'partner',label:{tr:'Partner',en:'Partner'}},
  {id:'friend',label:{tr:'Arkadaş',en:'Friend'}},
  {id:'mentor',label:{tr:'Mentor',en:'Mentor'}},
  {id:'rival',label:{tr:'Rakip',en:'Rival'}},
  {id:'team',label:{tr:'Ekip Üyesi',en:'Teammate'}}
]

export const ENVIRONMENTS=[
  {id:'studio',label:{tr:'Stüdyo',en:'Studio'},light:'softbox',exposure:0,floor:true},
  {id:'city-night',label:{tr:'Gece Şehri',en:'City Night'},light:'nocturne',exposure:-0.08,floor:true},
  {id:'daylight-loft',label:{tr:'Aydınlık Loft',en:'Daylight Loft'},light:'daylight',exposure:0.06,floor:true},
  {id:'golden-terrace',label:{tr:'Gün Batımı Teras',en:'Sunset Terrace'},light:'sand',exposure:0.04,floor:true},
  {id:'noir-stage',label:{tr:'Noir Sahne',en:'Noir Stage'},light:'graphite',exposure:-0.12,floor:true}
]

export const VISUAL_PRESETS=[
  {id:'natural-editorial',label:{tr:'Doğal Editoryal',en:'Natural Editorial'},light:'softbox',exposure:0,focus:'full',note:{tr:'Yumuşak ve dengeli portre tonu',en:'Soft balanced editorial tone'}},
  {id:'noir-cinema',label:{tr:'Noir Sinema',en:'Noir Cinema'},light:'graphite',exposure:-0.15,focus:'head',note:{tr:'Yüksek kontrastlı dramatik gölgeler',en:'High-contrast dramatic shadows'}},
  {id:'golden-portrait',label:{tr:'Altın Portre',en:'Golden Portrait'},light:'sand',exposure:0.08,focus:'head',note:{tr:'Sıcak gün batımı hissi',en:'Warm sunset portrait glow'}},
  {id:'studio-clean',label:{tr:'Temiz Katalog',en:'Clean Catalog'},light:'daylight',exposure:0.1,focus:'full',note:{tr:'Net ve aydınlık ürün görünümü',en:'Crisp bright catalog look'}},
  {id:'vivid-stage',label:{tr:'Gece Sahnesi',en:'Night Stage'},light:'nocturne',exposure:0.02,focus:'full',note:{tr:'Derin gece ışığı ve parlaklık',en:'Deep nocturnal sheen'}}
]

export const INTERACTIONS=[
  {
    id:'greet',
    label:{tr:'Selamla',en:'Greet'},
    expressionKeys:['smile','happy','joy','gül'],
    poseKeyword:'relax',
    dynamics:{softness:104,elasticity:104,damping:68},
    clip:'Idle',
    routine:'expressive'
  },
  {
    id:'confident',
    label:{tr:'Özgüvenli',en:'Confident'},
    expressionKeys:['serious','calm','neutral'],
    poseKeyword:'contrapposto',
    dynamics:{softness:94,elasticity:98,damping:76},
    clip:'Idle',
    routine:'standard'
  },
  {
    id:'shy',
    label:{tr:'Çekingen',en:'Shy'},
    expressionKeys:['sad','üzg','calm'],
    poseKeyword:'relax',
    dynamics:{softness:108,elasticity:96,damping:74},
    clip:'Idle',
    routine:'quiet'
  },
  {
    id:'playful',
    label:{tr:'Neşeli / Dans',en:'Playful / Dance'},
    expressionKeys:['smile','happy','surprise'],
    poseKeyword:'contrapposto',
    dynamics:{softness:114,elasticity:112,damping:62},
    clip:'Dance',
    routine:'expressive'
  },
  {
    id:'focused',
    label:{tr:'Odaklı / Otur',en:'Focused / Sit'},
    expressionKeys:['serious','neutral','calm'],
    poseKeyword:'sit',
    dynamics:{softness:90,elasticity:92,damping:82},
    clip:'Sitting',
    routine:'quiet'
  },
  {
    id:'dramatic',
    label:{tr:'Dramatik',en:'Dramatic'},
    expressionKeys:['angry','fierce','surprise'],
    poseKeyword:'athletic',
    dynamics:{softness:98,elasticity:108,damping:70},
    clip:'Idle',
    routine:'expressive'
  }
]

export const CULTURE_CONTEXTS=[
  {
    id:'anatolian-warm',
    label:{tr:'Anadolu Sıcak',en:'Anatolian Warm'},
    note:{tr:'Bakır/kestane tonları, sıcak ışık ve doğal ten',en:'Warm chestnut/copper tones and sunlit glow'},
    skin:'#d6a38c',hair:'#583c35',eye:'#757442',lip:'#9a4d47',light:'sand',outfit:'Plum'
  },
  {
    id:'mediterranean',
    label:{tr:'Akdeniz',en:'Mediterranean'},
    note:{tr:'Bronz ten, dalgalı saç ve parlak gün ışığı',en:'Sun-kissed skin, wavy hair and bright daylight'},
    skin:'#c89173',hair:'#352729',eye:'#613722',lip:'#af565f',light:'daylight',outfit:'Washed'
  },
  {
    id:'nordic',
    label:{tr:'İskandinav',en:'Nordic'},
    note:{tr:'Açık ten, serin tonlar ve yumuşak stüdyo ışığı',en:'Fair skin, cool tones and soft diffused light'},
    skin:'#edd0c4',hair:'#ce9c67',eye:'#648db4',lip:'#be826b',light:'softbox',outfit:'Heather'
  },
  {
    id:'east-asian-minimal',
    label:{tr:'Doğu Asya Minimal',en:'East Asian Minimal'},
    note:{tr:'İpeksi düz saç, pürüzsüz kontrast ve sakin çizgiler',en:'Sleek hair, clean contrast and calm lines'},
    skin:'#e7bbaa',hair:'#1c1817',eye:'#372222',lip:'#793641',light:'graphite',outfit:'Midnight'
  },
  {
    id:'paris-classic',
    label:{tr:'Paris Klasik',en:'Paris Classic'},
    note:{tr:'Doğal ten, klasik kırmızı ruj ve dengeli ışık',en:'Natural skin, classic red lip and balanced mood'},
    skin:'#e7bbaa',hair:'#7b4731',eye:'#498369',lip:'#9a2342',light:'softbox',outfit:'Bias'
  },
  {
    id:'urban-global',
    label:{tr:'Küresel Şehir',en:'Urban Global'},
    note:{tr:'Modern gece paleti ve yüksek kontrastlı stil',en:'Modern night palette and high-contrast styling'},
    skin:'#a96f5c',hair:'#1c1817',eye:'#b07c3d',lip:'#793641',light:'nocturne',outfit:'Tour'
  }
]

export function defaultProfile(existing={}){
  return {
    name:'',
    archetype:'editorial',
    notes:'',
    environment:'studio',
    visualLanguage:'natural-editorial',
    interaction:'confident',
    culture:'anatolian-warm',
    language:'tr',
    traits:['Zarif','Dengeli'],
    connections:[],
    ...existing,
    connections:Array.isArray(existing?.connections)?existing.connections.map(c=>({...c})):[]
  }
}

export function getProfile(s){
  return defaultProfile(s?.characterProfile)
}

function hexToRgb(hex){
  const m=String(hex||'').trim().match(/^#?([0-9a-f]{6})$/i)
  if(!m)return null
  const n=parseInt(m[1],16)
  return [(n>>16)&255,(n>>8)&255,n&255]
}

function luminance(hex){
  const rgb=hexToRgb(hex)
  if(!rgb)return 0.5
  return (0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2])/255
}

function getMetric(ctx,keywords){
  const controls=(ctx.body?.controls||[]).filter(c=>c.metric&&!c.diagnostic)
  const keys=keywords.map(k=>lower(k))
  // Prefer exact id match first (e.g. 'hip' over 'high_hip', 'waist' over 'neck_to_waist').
  const control=controls.find(c=>keys.includes(lower(c.id)))
    ||controls.find(c=>keys.includes(lower(c.label||'')))
    ||controls.find(c=>{
      const hay=lower(`${c.id} ${c.label||''}`)
      if(/high[_\s-]?hip|neck[_\s-]?to[_\s-]?waist|waist[_\s-]?to/.test(hay))return false
      return keys.some(k=>hay.includes(k))
    })
  if(!control)return null
  const value=ctx.s.targets?.[control.id]??(ctx.model?.creatorValues||ctx.model?.values)?.[control.id]
  return {control,value:Number.isFinite(value)?value:null}
}

function safeClamp(ctx,control,value){
  const b=ctx.bounds?.[control.id]
  const min=Math.max(Number.isFinite(control.min)?control.min:-Infinity,Number.isFinite(b?.min)?b.min:-Infinity)
  const max=Math.min(Number.isFinite(control.max)?control.max:Infinity,Number.isFinite(b?.max)?b.max:Infinity)
  return Number(clamp(value,Number.isFinite(min)?min:value,Number.isFinite(max)?max:value).toFixed(2))
}

/**
 * Local deterministic prediction engine: scores body proportion balance,
 * color palette harmony, and style coherence, and produces bounded suggestions.
 */
export function predictHarmony(ctx){
  const s=ctx.s||{}
  const profile=getProfile(s)
  const lang=profile.language==='en'?'en':'tr'
  const suggestions=[]

  // 1) Body proportion harmony
  let bodyScore=92
  const waist=getMetric(ctx,['waist','bel'])
  const hip=getMetric(ctx,['hip','kalça'])
  const height=getMetric(ctx,['height','boy'])
  const thigh=getMetric(ctx,['thigh','uyluk'])

  if(waist?.value!=null&&hip?.value!=null&&hip.value>0){
    const whr=waist.value/hip.value
    if(whr<0.62){
      bodyScore-=16
      const target=safeClamp(ctx,waist.control,hip.value*0.68)
      suggestions.push({
        id:'balance-whr-low',
        kind:'body',
        controlId:waist.control.id,
        value:target,
        label:lang==='en'?`Balance waist to ${target} cm (WHR too narrow)`:`Bel ölçüsünü ${target} cm'ye dengele (bel/kalça oranı çok dar)`
      })
    }else if(whr>0.84){
      bodyScore-=14
      const target=safeClamp(ctx,waist.control,hip.value*0.74)
      suggestions.push({
        id:'balance-whr-high',
        kind:'body',
        controlId:waist.control.id,
        value:target,
        label:lang==='en'?`Refine waist to ${target} cm (WHR balance)`:`Bel ölçüsünü ${target} cm'ye yumuşat (oran dengesi)`
      })
    }else{
      bodyScore+=5
    }
  }
  if(height?.value!=null&&thigh?.value!=null){
    const ratio=thigh.value/height.value
    if(ratio<0.24||ratio>0.36){
      bodyScore-=10
      const target=safeClamp(ctx,thigh.control,height.value*0.295)
      suggestions.push({
        id:'balance-thigh',
        kind:'body',
        controlId:thigh.control.id,
        value:target,
        label:lang==='en'?`Balance thigh to ${target} cm`:`Uyluk ölçüsünü ${target} cm'ye dengele`
      })
    }
  }
  bodyScore=clamp(Math.round(bodyScore),40,100)

  // 2) Color palette harmony
  let paletteScore=88
  const skinL=luminance(s.look?.skin||'#d6a38c')
  const hairL=luminance(s.look?.hairColor||'#352729')
  const lipL=luminance(s.look?.lipColor||'#be826b')
  const contrast=Math.abs(skinL-hairL)
  if(contrast<0.07&&s.look?.showHair){
    paletteScore-=12
    const nextHair=skinL>0.55?'#583c35':'#d7c4a7'
    suggestions.push({
      id:'hair-contrast',
      kind:'look',
      patch:{shade:'studio',hairColor:nextHair},
      label:lang==='en'?'Increase hair/skin contrast for clearer framing':'Saç/ten kontrastını netleştir'
    })
  }
  if(Math.abs(skinL-lipL)<0.05){
    paletteScore-=8
    suggestions.push({
      id:'lip-contrast',
      kind:'look',
      patch:{shade:'studio',lipColor:'#9a5552',lipLowerColor:'#9a5552',lipTint:55},
      label:lang==='en'?'Add subtle natural lip contrast':'Doğal dudak kontrastı ekle'
    })
  }
  if(!s.look?.showHair){
    paletteScore-=4
  }
  paletteScore=clamp(Math.round(paletteScore),45,100)

  // 3) Style & lighting coherence
  let styleScore=86
  const arch=ARCHETYPES.find(a=>a.id===profile.archetype)
  if(arch&&s.look?.light&&s.look.light!==arch.light){
    styleScore-=12
    suggestions.push({
      id:'match-light',
      kind:'look',
      patch:{light:arch.light,floor:true},
      label:lang==='en'?`Switch light to ${moods[arch.light]?.label||arch.light} for ${arch.label.en}`:`${arch.label.tr} profili için ${moods[arch.light]?.label||arch.light} ışığına geç`
    })
  }
  if(s.look?.clothing===false){
    styleScore-=8
  }
  if(Number.isFinite(s.look?.exposure)&&Math.abs(s.look.exposure)>0.45){
    styleScore-=10
    suggestions.push({
      id:'clamp-exposure',
      kind:'look',
      patch:{exposure:clamp(s.look.exposure,-0.25,0.25)},
      label:lang==='en'?'Bring exposure back to a balanced range':'Pozlamayı dengeli aralığa çek'
    })
  }
  styleScore=clamp(Math.round(styleScore),45,100)

  const overall=Math.round(bodyScore*0.4+paletteScore*0.3+styleScore*0.3)
  return {overall,bodyScore,paletteScore,styleScore,suggestions}
}

export function applyHarmonySuggestions(ctx,suggestions){
  if(!suggestions?.length)return {applied:0}
  let bodyChanged=false
  let surfaceChanged=false
  ctx.edit(s=>{
    for(const item of suggestions){
      if(item.kind==='body'&&item.controlId&&Number.isFinite(item.value)){
        s.targets[item.controlId]=item.value
        s.solved=null
        bodyChanged=true
      }else if(item.kind==='look'&&item.patch){
        Object.assign(s.look,item.patch)
        if(item.patch.shade==='studio'||item.patch.lipColor||item.patch.hairColor)surfaceChanged=true
      }
    }
    if(surfaceChanged)ctx.stage?.figure?.surface?.update?.(s.look)
  },'commit',{measure:bodyChanged,resetFit:bodyChanged,panel:true})
  return {applied:suggestions.length}
}

export function saveProfileFields(ctx,patch){
  ctx.edit(s=>{
    s.characterProfile={...getProfile(s),...patch}
  },'commit',{panel:false})
}

export async function applyArchetype(ctx,archetypeId){
  const arch=ARCHETYPES.find(a=>a.id===archetypeId)
  if(!arch)return null
  const lang=getProfile(ctx.s).language==='en'?'en':'tr'
  saveProfileFields(ctx,{archetype:arch.id,traits:[...arch.traits]})
  return applyCharacterPrompt(ctx,arch.prompt[lang])
}

export function applyEnvironment(ctx,envId){
  const env=ENVIRONMENTS.find(e=>e.id===envId)
  if(!env)return null
  ctx.edit(s=>{
    s.characterProfile={...getProfile(s),environment:env.id}
    if(moods[env.light])s.look.light=env.light
    s.look.exposure=env.exposure
    s.look.floor=env.floor
  },'commit',{panel:true})
  return env
}

export function applyVisualPreset(ctx,presetId){
  const preset=VISUAL_PRESETS.find(v=>v.id===presetId)
  if(!preset)return null
  ctx.edit(s=>{
    s.characterProfile={...getProfile(s),visualLanguage:preset.id}
    if(moods[preset.light])s.look.light=preset.light
    s.look.exposure=preset.exposure
    s.look.floor=true
    ctx.stage?.figure?.surface?.update?.(s.look)
  },'commit',{panel:true})
  if(preset.focus)ctx.focus?.(preset.focus)
  return preset
}

export async function applyInteraction(ctx,interactionId){
  const act=INTERACTIONS.find(i=>i.id===interactionId)
  if(!act)return null
  let nextPose=null
  if(act.poseKeyword&&ctx.body?.poses){
    const entries=poseChoices(ctx.body.poses)
    nextPose=entries.find(([id,label])=>lower(`${id} ${label}`).includes(act.poseKeyword))||null
  }
  ctx.edit(s=>{
    s.characterProfile={...getProfile(s),interaction:act.id}
    if(ctx.body?.head?.expressionPresets){
      const entries=Object.entries(ctx.body.head.expressionPresets)
      const found=entries.find(([id,p])=>act.expressionKeys.some(k=>lower(`${id} ${p.label||''}`).includes(k)))
      if(found){
        s.head.expression={...found[1].values}
        s.head.rawExpression={}
      }
    }
    s.dynamics={...s.dynamics,...act.dynamics}
    if(nextPose){s.amount=95;s.correctives=true}
  },'commit',{panel:true})

  if(nextPose)ctx.setPose?.(nextPose[0])
  if(act.clip&&ctx.motion?.hasClip?.(act.clip))await ctx.motion.selectClip(act.clip,false)
  if(act.routine&&routines[act.routine]&&ctx.motion?.setRoutine)ctx.motion.setRoutine(act.routine,false)
  return act
}

export function applyCultureContext(ctx,cultureId){
  const cult=CULTURE_CONTEXTS.find(c=>c.id===cultureId)
  if(!cult)return null
  let outfit=null
  if(cult.outfit&&ctx.s.engine==='epic'){
    const look=nightLooks.find(l=>l.name===cult.outfit)
    if(look)outfit=makeLook(look,ctx.runtime?.root)
  }
  ctx.edit(s=>{
    s.characterProfile={...getProfile(s),culture:cult.id}
    s.look.shade='studio'
    s.look.skin=cult.skin
    s.look.hairColor=cult.hair
    s.look.showHair=true
    s.look.lipColor=cult.lip
    s.look.lipLowerColor=cult.lip
    s.look.lipTint=58
    if(moods[cult.light])s.look.light=cult.light
    for(const side of ['left','right']){
      paintEye(s.look,side,'eyeColor',cult.eye)
      paintEye(s.look,side,'eyeInnerMix',45)
    }
    if(outfit)wearOutfit(s,outfit)
    ctx.stage?.figure?.surface?.update?.(s.look)
  },'commit',{panel:true})
  if(outfit)ctx.clothing?.showOutfit?.()
  return cult
}

export function buildPromptFromProfile(s){
  const p=getProfile(s)
  const arch=ARCHETYPES.find(a=>a.id===p.archetype)||ARCHETYPES[0]
  const env=ENVIRONMENTS.find(e=>e.id===p.environment)||ENVIRONMENTS[0]
  const lang=p.language==='en'?'en':'tr'
  const lightLabel=lang==='en'?moods[env.light]?.label||env.label.en:env.label.tr
  return lang==='en'
    ?`${arch.prompt.en}, ${lightLabel}`
    :`${arch.prompt.tr}, ${lightLabel}`
}
