import {allPresets,faceSettings} from '../head/catalog.js'
import {paintEye} from '../portrait/eye-settings.js'
import {cuts,retiredCut} from '../hair-studio/curves.js'
import {poseChoices} from './models.js'
import {routines} from '../motion/routines.js'
import {moods} from '../studio/rig-light.js'
import {nightLooks} from '../content/night.js'
import {makeLook} from '../clothing/atelier.js'
import {wearOutfit} from '../clothing/outfits.js'

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const lower=text=>String(text||'').toLocaleLowerCase('tr-TR')
const has=(text,terms)=>terms.some(term=>term.test(text))

const word=(pattern)=>new RegExp(`(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`,'iu')

const hairColors=[
  {hex:'#1c1817',label:'Siyah / Black',re:word('siyah|black|jet|ebony|kuzguni')},
  {hex:'#352729',label:'Koyu kahve / Dark brown',re:word('koyu\\s*kahve|dark\\s*brown|espresso|brunette|esmer\\s*saç')},
  {hex:'#583c35',label:'Kahverengi / Brown',re:word('kahverengi|kahve|chestnut|brown|fındık')},
  {hex:'#7b4731',label:'Kestane / Auburn',re:word('kestane|auburn|tarçın|cinnamon')},
  {hex:'#975b3d',label:'Bakır - kızıl / Copper red',re:word('kızıl|bakır|turuncu|redhead|red\\s*hair|copper|ginger')},
  {hex:'#ce9c67',label:'Sarı / Blonde',re:word('sarışın|sarı|altın\\s*sarı|blonde|blond|honey|golden')},
  {hex:'#d7c4a7',label:'Platin / Platinum',re:word('platin|çok\\s*açık\\s*sarı|platinum|ash\\s*blonde')},
  {hex:'#c9ccd1',label:'Gümüş - gri / Silver gray',re:word('gümüş|beyaz\\s*saç|gri\\s*saç|silver|grey\\s*hair|gray\\s*hair|white\\s*hair')}
]

const hairCuts=[
  {id:'coils',label:'Kıvırcık / Coils',re:word('kıvırcık|bukleli|afro|coils|curly|curls')},
  {id:'waves',label:'Dalgalı / Waves',re:word('dalgalı|dalga|waves|wavy')},
  {id:'bob',label:'Küt / Bob',re:word('küt|kısa\\s*saç|bob|short\\s*hair|omuz\\s*hizası')},
  {id:'braid',label:'Örgü / Braid',re:word('örgü|örgülü|braid|braided|plaits')},
  {id:'tail',label:'At kuyruğu / Ponytail',re:word('at\\s*kuyruğu|toplu\\s*saç|ponytail|updo|tail')},
  {id:'cascade',label:'Uzun katlı / Cascade',re:word('uzun\\s*saç|kaskad|cascade|long\\s*hair|katlı')},
  {id:'silk',label:'Düz ipeksi / Silk',re:word('düz\\s*saç|ipeksi|straight\\s*hair|silk|sleek')}
]

const eyeColors=[
  {hex:'#648db4',inner:'#8999a0',label:'Mavi / Blue',re:word('mavi|blue|buz\\s*mavisi|ice\\s*blue|açık\\s*mavi')},
  {hex:'#498369',inner:'#b4b77d',label:'Yeşil / Green',re:word('yeşil|zümrüt|green|emerald|jade')},
  {hex:'#757442',inner:'#b07c3d',label:'Ela / Hazel',re:word('ela|hazel')},
  {hex:'#b07c3d',inner:'#e0a053',label:'Kehribar - bal / Amber',re:word('kehribar|bal\\s*rengi|amber|golden\\s*eyes')},
  {hex:'#8999a0',inner:'#648db4',label:'Gri / Gray',re:word('gri\\s*göz|gray\\s*eyes|grey\\s*eyes|gümüş\\s*göz')},
  {hex:'#372222',inner:'#613722',label:'Koyu kahve - siyah / Dark',re:word('siyah\\s*göz|koyu\\s*göz|koyu\\s*kahve\\s*göz|dark\\s*eyes|black\\s*eyes')},
  {hex:'#613722',inner:'#845229',label:'Kahverengi / Brown',re:word('kahverengi\\s*göz|brown\\s*eyes|gözler\\s*kahve|kahve\\s*göz')}
]

const skinTones=[
  {hex:'#edd0c4',label:'Çok açık / Fair',re:word('çok\\s*açık|porselen|soluk|beyaz\\s*ten|porcelain|very\\s*fair|pale')},
  {hex:'#e7bbaa',label:'Açık / Light',re:word('açık\\s*ten|fair\\s*skin|light\\s*skin|açık\\s*tenli')},
  {hex:'#d6a38c',label:'Buğday - sıcak / Warm',re:word('buğday|sıcak\\s*ten|natural\\s*skin|warm\\s*skin|medium\\s*skin|orta\\s*ten')},
  {hex:'#c89173',label:'Bronz - zeytin / Olive tan',re:word('bronz|zeytin|tan\\s*skin|olive\\s*skin|tanned|güneş\\s*yanığı|buğday\\s*bronz')},
  {hex:'#a96f5c',label:'Esmer - koyu / Deep',re:word('esmer|koyu\\s*ten|deep\\s*skin|dark\\s*skin|brown\\s*skin')}
]

const lipColors=[
  {hex:'#9a2342',label:'Kırmızı ruj / Red',re:word('kırmızı\\s*ruj|kırmızı\\s*dudak|red\\s*lips|crimson\\s*lips')},
  {hex:'#793641',label:'Bordo - koyu / Berry',re:word('bordo|koyu\\s*ruj|koyu\\s*dudak|burgundy|berry\\s*lips|plum\\s*lips')},
  {hex:'#af565f',label:'Pembe / Pink',re:word('pembe\\s*ruj|pembe\\s*dudak|pink\\s*lips|rose\\s*lips')},
  {hex:'#be826b',label:'Doğal - nude / Natural',re:word('doğal\\s*dudak|nude|natural\\s*lips|sade\\s*dudak')}
]

const expressions=[
  {keys:['smile','happy','joy','gül'],label:'Gülümseyen / Smile',re:word('gülümse|gülümseyen|mutlu|neşeli|smile|smiling|happy|cheerful')},
  {keys:['surprise','shock','şaş'],label:'Şaşkın / Surprise',re:word('şaşkın|şaşıran|surprise|surprised|shocked')},
  {keys:['angry','mad','frown','kızg'],label:'Kızgın / Angry',re:word('kızgın|sinirli|öfkeli|angry|fierce|mad')},
  {keys:['sad','üzg'],label:'Üzgün / Sad',re:word('üzgün|hüzünlü|sad|melancholy')},
  {keys:['serious','calm','ciddi'],label:'Sakin - ciddi / Calm',re:word('ciddi|sakin|soğukkanlı|serious|calm|composed|neutral|nötr')}
]

const lightMoods=[
  {id:'nocturne',label:'Nocturne (Gece)',re:word('gece\\s*ışığı|gece|nocturne|night\\s*light|moonlight|ay\\s*ışığı')},
  {id:'daylight',label:'Daylight (Gün ışığı)',re:word('gün\\s*ışığı|aydınlık|doğal\\s*ışık|daylight|bright\\s*light|sunny')},
  {id:'sand',label:'Sienna (Sıcak)',re:word('sıcak\\s*ışık|altın\\s*saat|gün\\s*batımı|golden\\s*hour|sunset|warm\\s*light|sienna|kum')},
  {id:'graphite',label:'Carbon (Dramatik)',re:word('karanlık|dramatik|sinematik|noir|dramatic|cinematic|dark\\s*mood|carbon|graphite')},
  {id:'softbox',label:'Softbox (Stüdyo)',re:word('stüdyo|yumuşak\\s*ışık|softbox|soft\\s*light|studio\\s*light')}
]

const outfitMatches=[
  {name:'Heather',re:word('heather|kazak|ekose\\s*etek|bere|knit|sweater|plaid\\s*skirt|beanie')},
  {name:'Plum',re:word('plum|flannel|gömlek|dantel\\s*elbise|slip\\s*dress|şık\\s*gece')},
  {name:'Washed',re:word('washed|kapüşonlu|hoodie|denim|şort|sokak\\s*stili|streetwear|casual')},
  {name:'Bias',re:word('bias|spor\\s*ayakkabı|high-top|uzun\\s*kol|günlük|rahat\\s*kombin')},
  {name:'Tour',re:word('tour|konser|zincir|rock|punk|grunge|mesh|asi')},
  {name:'Midnight',re:word('midnight|kargo|cargo|çiçek|floral|asi\\s*gece|gece\\s*kombini|gözlük')}
]

function extractMeasurement(text,patterns){
  for(const re of patterns){
    const m=text.match(re)
    if(m){
      const raw=parseFloat(String(m[1]).replace(',','.'))
      if(Number.isFinite(raw))return raw
    }
  }
  return null
}

function matchControl(controls,keywords){
  return controls.find(c=>{
    const hay=lower(`${c.id} ${c.label||''}`)
    return keywords.some(k=>hay.includes(k))
  })
}

function adjustTarget(ctx,state,control,value,applied,label){
  if(!control||!Number.isFinite(value))return false
  const bounds=ctx.bounds?.[control.id]
  const min=Math.max(Number.isFinite(control.min)?control.min:-Infinity,Number.isFinite(bounds?.min)?bounds.min:-Infinity)
  const max=Math.min(Number.isFinite(control.max)?control.max:Infinity,Number.isFinite(bounds?.max)?bounds.max:Infinity)
  const next=clamp(value,Number.isFinite(min)?min:value,Number.isFinite(max)?max:value)
  state.targets[control.id]=Number(next.toFixed(2))
  state.solved=null
  applied.push(`${label}: ${next.toFixed(1)}${control.unit?' '+control.unit:''}`)
  return true
}

function shiftTarget(ctx,state,control,fraction,applied,label){
  if(!control)return false
  const base=state.targets[control.id]??(ctx.model?.creatorValues||ctx.model?.values)?.[control.id]
  const bounds=ctx.bounds?.[control.id]
  const min=Math.max(Number.isFinite(control.min)?control.min:0,Number.isFinite(bounds?.min)?bounds.min:-Infinity)
  const max=Math.min(Number.isFinite(control.max)?control.max:100,Number.isFinite(bounds?.max)?bounds.max:Infinity)
  if(!Number.isFinite(min)||!Number.isFinite(max)||max<=min)return false
  const current=Number.isFinite(base)?base:(min+max)/2
  return adjustTarget(ctx,state,control,current+(max-min)*fraction,applied,label)
}

export function parseCharacterPrompt(prompt){
  const text=String(prompt||'').trim()
  const t=lower(text)
  if(!t)return null

  const meters=t.match(/\b(1[.,][4-9]\d?)\s*m\b/)
  const cmHeight=extractMeasurement(t,[
    word('(?:boy|height|uzunluk)\\s*[:=]?\\s*(1\\d\\d|2[0-4]\\d)(?:[.,]\\d+)?\\s*(?:cm)?'),
    word('(1\\d\\d|2[0-4]\\d)(?:[.,]\\d+)?\\s*cm\\s*(?:boy|height|boyunda)?')
  ])
  const heightCm=cmHeight??(meters?parseFloat(meters[1].replace(',','.'))*100:null)

  const measurements={
    height:heightCm,
    waist:extractMeasurement(t,[word('(?:bel|waist)\\s*[:=]?\\s*(\\d{2,3}(?:[.,]\\d+)?)\\s*(?:cm)?')]),
    hip:extractMeasurement(t,[word('(?:kalça|basen|hip|hips)\\s*[:=]?\\s*(\\d{2,3}(?:[.,]\\d+)?)\\s*(?:cm)?')]),
    chest:extractMeasurement(t,[word('(?:göğüs|chest|bust)\\s*[:=]?\\s*(\\d{2,3}(?:[.,]\\d+)?)\\s*(?:cm)?')]),
    shoulder:extractMeasurement(t,[word('(?:omuz|shoulder|shoulders)\\s*[:=]?\\s*(\\d{2,3}(?:[.,]\\d+)?)\\s*(?:cm)?')]),
    thigh:extractMeasurement(t,[word('(?:uyluk|thigh)\\s*[:=]?\\s*(\\d{2,3}(?:[.,]\\d+)?)\\s*(?:cm)?')])
  }

  return {
    text,
    measurements,
    build:{
      tall:has(t,[word('uzun\\s*boylu|tall|long\\s*legs|model\\s*boy')]),
      petite:has(t,[word('kısa\\s*boylu|minyon|petite|short\\s*height|küçük\\s*yapılı')]),
      slim:has(t,[word('ince|zayıf|narin|zarif|slim|slender|lean|thin')]),
      athletic:has(t,[word('atletik|kaslı|fit|sportif|güçlü|athletic|muscular|toned|strong')]),
      curvy:has(t,[word('dolgun|kıvrımlı|kum\\s*saati|curvy|hourglass|voluptuous')]),
      soft:has(t,[word('yumuşak|kilolu|balık\\s*etli|soft\\s*body|full\\s*figured|plus\\s*size|chubby')]),
      broadShoulders:has(t,[word('geniş\\s*omuz|broad\\s*shoulders|wide\\s*shoulders')]),
      narrowWaist:has(t,[word('ince\\s*bel|slim\\s*waist|narrow\\s*waist|küçük\\s*bel')])
    },
    hairColor:hairColors.find(x=>x.re.test(t))||null,
    hairCut:hairCuts.find(x=>x.re.test(t))||null,
    noHair:has(t,[word('kel|saçsız|bald|no\\s*hair')]),
    thickBrows:has(t,[word('kalın\\s*kaş|gür\\s*kaş|thick\\s*brows|bushy\\s*brows')]),
    thinBrows:has(t,[word('ince\\s*kaş|thin\\s*brows')]),
    eyeColor:eyeColors.find(x=>x.re.test(t))||null,
    bigEyes:has(t,[word('iri\\s*göz|büyük\\s*göz|big\\s*eyes|large\\s*eyes')]),
    glossyEyes:has(t,[word('parlak\\s*göz|ıslak\\s*göz|canlı\\s*göz|glossy\\s*eyes|wet\\s*eyes')]),
    skinTone:skinTones.find(x=>x.re.test(t))||null,
    freckles:has(t,[word('çil|çilli|freckle|freckles')]),
    flush:has(t,[word('allık|pembe\\s*yanak|kızarık|blush|rosy|flush')]),
    lipColor:lipColors.find(x=>x.re.test(t))||null,
    glossyLips:has(t,[word('parlak\\s*dudak|parlatıcı|glossy\\s*lips|lip\\s*gloss')]),
    expression:expressions.find(x=>x.re.test(t))||null,
    facePreset:Object.keys(allPresets).find(id=>word(id).test(t))||null,
    lightMood:lightMoods.find(x=>x.re.test(t))||null,
    outfit:outfitMatches.find(x=>x.re.test(t))||null,
    hideClothing:has(t,[word('kıyafetsiz|çıplak|sade\\s*gövde|no\\s*clothes|hide\\s*clothing|bare')]),
    slenderDigits:has(t,[word('ince\\s*el|zarif\\s*el|ince\\s*parmak|slender\\s*hands|delicate\\s*hands')]),
    strongDigits:has(t,[word('büyük\\s*el|güçlü\\s*el|broad\\s*hands|strong\\s*hands')]),
    slenderFeet:has(t,[word('küçük\\s*ayak|ince\\s*ayak|zarif\\s*ayak|small\\s*feet|slender\\s*feet')]),
    largeFeet:has(t,[word('büyük\\s*ayak|uzun\\s*ayak|large\\s*feet|long\\s*feet')]),
    poseKeyword:has(t,[word('otur|oturan|sitting|seated')])?'sit'
      :has(t,[word('yürü|yürüyen|walk|walking')])?'walk'
      :has(t,[word('rahat|doğal\\s*duruş|relaxed|casual\\s*pose')])?'relax'
      :has(t,[word('atletik\\s*poz|güçlü\\s*duruş|hero|power\\s*pose')])?'athletic'
      :has(t,[word('dinamik\\s*poz|moda\\s*poz|contrapposto|fashion\\s*pose|dynamic\\s*pose')])?'contrapposto'
      :has(t,[word('dik\\s*duruş|ayakta|nötr\\s*duruş|standing|neutral\\s*pose|a-pose')])?'fit'
      :null,
    dynamicsProfile:has(t,[word('yumuşak\\s*fizik|akışkan|soft\\s*physics|bouncy')])?'soft'
      :has(t,[word('sıkı\\s*fizik|sert\\s*fizik|firm\\s*physics|rigid')])?'firm'
      :null,
    animation:has(t,[word('dans|dance')])?'Dance'
      :has(t,[word('oturma\\s*animasyonu|sitting\\s*anim')])?'Sitting'
      :has(t,[word('hareketsiz|idle|bekleme')])?'Idle'
      :null,
    routine:has(t,[word('ifade\\s*dolu|canlı\\s*animasyon|expressive')])?'expressive'
      :has(t,[word('sakin\\s*animasyon|durgun|quiet')])?'quiet'
      :has(t,[word('standart\\s*animasyon|standard')])?'standard'
      :null
  }
}

export async function applyCharacterPrompt(ctx,prompt){
  const spec=parseCharacterPrompt(prompt)
  if(!spec)return {applied:[],message:'Lütfen bir prompt yaz.'}

  const applied=[]
  const bodyControls=(ctx.body?.controls||[]).filter(c=>c.metric&&!c.diagnostic)

  let nextPose=null
  if(spec.poseKeyword&&ctx.body?.poses){
    const entries=poseChoices(ctx.body.poses)
    const found=entries.find(([id,label])=>lower(`${id} ${label}`).includes(spec.poseKeyword))
    if(found)nextPose=found
  }

  let nextOutfit=null
  if(spec.outfit&&ctx.s.engine==='epic'){
    const look=nightLooks.find(l=>l.name===spec.outfit.name)
    if(look)nextOutfit={look,wardrobe:makeLook(look,ctx.runtime?.root)}
  }

  const bodyChanged=Boolean(
    Object.values(spec.measurements).some(v=>v!=null)||
    Object.values(spec.build).some(Boolean)
  )

  ctx.edit(s=>{
    // Body measurements & build proportions
    if(spec.measurements.height!=null)
      adjustTarget(ctx,s,matchControl(bodyControls,['height','boy']),spec.measurements.height,applied,'Boy')
    else if(spec.build.tall)
      shiftTarget(ctx,s,matchControl(bodyControls,['height','boy']),.22,applied,'Boy (+uzun)')
    else if(spec.build.petite)
      shiftTarget(ctx,s,matchControl(bodyControls,['height','boy']),-.22,applied,'Boy (minyon)')

    if(spec.measurements.waist!=null)
      adjustTarget(ctx,s,matchControl(bodyControls,['waist','bel']),spec.measurements.waist,applied,'Bel')
    else if(spec.build.narrowWaist||spec.build.slim)
      shiftTarget(ctx,s,matchControl(bodyControls,['waist','bel']),-.18,applied,'Bel (ince)')
    else if(spec.build.soft)
      shiftTarget(ctx,s,matchControl(bodyControls,['waist','bel']),.2,applied,'Bel (dolgun)')

    if(spec.measurements.hip!=null)
      adjustTarget(ctx,s,matchControl(bodyControls,['hip','kalça']),spec.measurements.hip,applied,'Kalça')
    else if(spec.build.curvy)
      shiftTarget(ctx,s,matchControl(bodyControls,['hip','kalça']),.22,applied,'Kalça (kıvrımlı)')
    else if(spec.build.slim)
      shiftTarget(ctx,s,matchControl(bodyControls,['hip','kalça']),-.14,applied,'Kalça (ince)')

    if(spec.measurements.chest!=null)
      adjustTarget(ctx,s,matchControl(bodyControls,['chest','bust','göğüs']),spec.measurements.chest,applied,'Göğüs')
    else if(spec.build.curvy||spec.build.athletic)
      shiftTarget(ctx,s,matchControl(bodyControls,['chest','bust','göğüs']),.14,applied,'Göğüs')

    if(spec.measurements.shoulder!=null)
      adjustTarget(ctx,s,matchControl(bodyControls,['shoulder','omuz']),spec.measurements.shoulder,applied,'Omuz')
    else if(spec.build.broadShoulders||spec.build.athletic)
      shiftTarget(ctx,s,matchControl(bodyControls,['shoulder','omuz']),.16,applied,'Omuz (geniş)')

    if(spec.measurements.thigh!=null)
      adjustTarget(ctx,s,matchControl(bodyControls,['thigh','uyluk']),spec.measurements.thigh,applied,'Uyluk')
    else if(spec.build.athletic||spec.build.curvy)
      shiftTarget(ctx,s,matchControl(bodyControls,['thigh','uyluk']),.14,applied,'Uyluk')
    else if(spec.build.slim)
      shiftTarget(ctx,s,matchControl(bodyControls,['thigh','uyluk']),-.14,applied,'Uyluk (ince)')

    // Face preset & expression
    if(spec.facePreset&&ctx.body?.head?.presets?.[spec.facePreset]){
      s.head=faceSettings(spec.facePreset,s.head)
      applied.push(`Yüz: ${spec.facePreset}`)
    }
    if(spec.expression&&ctx.body?.head?.expressionPresets){
      const entries=Object.entries(ctx.body.head.expressionPresets)
      const found=entries.find(([id,p])=>spec.expression.keys.some(k=>lower(`${id} ${p.label||''}`).includes(k)))
      if(found){
        s.head.expression={...found[1].values}
        s.head.rawExpression={}
        applied.push(`İfade: ${spec.expression.label}`)
      }
    }

    // Eyes
    if(spec.eyeColor||spec.bigEyes||spec.glossyEyes){
      s.look.shade='studio';s.look.eyeSource='studio'
      for(const side of ['left','right']){
        if(spec.eyeColor){
          paintEye(s.look,side,'eyeColor',spec.eyeColor.hex)
          paintEye(s.look,side,'eyeInnerColor',spec.eyeColor.inner)
          paintEye(s.look,side,'eyeInnerMix',48)
        }
        if(spec.bigEyes)paintEye(s.look,side,'eyeIris',64)
        if(spec.glossyEyes){
          paintEye(s.look,side,'eyeWetness',86)
          paintEye(s.look,side,'eyeIrisDepth',72)
        }
      }
      if(spec.eyeColor)applied.push(`Göz rengi: ${spec.eyeColor.label}`)
      if(spec.bigEyes)applied.push('Göz: iri iris')
      if(spec.glossyEyes)applied.push('Göz: parlak/ıslak')
    }

    // Hair & brows
    if(spec.noHair){
      s.look.showHair=false
      applied.push('Saç: gizli')
    }else if(spec.hairColor||spec.hairCut){
      s.look.shade='studio';s.look.hair='studio';s.look.showHair=true
      if(spec.hairColor){
        s.look.hairColor=spec.hairColor.hex
        applied.push(`Saç rengi: ${spec.hairColor.label}`)
      }
      if(spec.hairCut&&!retiredCut(spec.hairCut.id)&&cuts[spec.hairCut.id]){
        if(s.look.groom&&s.look.groom.cut!=='custom')s.look.groom.cut=spec.hairCut.id
        applied.push(`Saç kesimi: ${spec.hairCut.label}`)
      }
    }
    if(spec.thickBrows||spec.thinBrows){
      s.look.shade='studio'
      if(spec.thickBrows){s.look.browDensity=88;s.look.browLength=14;applied.push('Kaş: gür')}
      if(spec.thinBrows){s.look.browDensity=40;s.look.browLength=-6;applied.push('Kaş: ince')}
    }

    // Skin, lips, lighting
    if(spec.skinTone){
      s.look.shade='studio'
      s.look.skin=spec.skinTone.hex
      applied.push(`Ten: ${spec.skinTone.label}`)
    }
    if(spec.freckles){s.look.shade='studio';s.look.skinFreckles=58;applied.push('Ten: çilli')}
    if(spec.flush){s.look.shade='studio';s.look.skinFlush=64;applied.push('Ten: allık / sıcak yanak')}
    if(spec.lipColor){
      s.look.shade='studio'
      s.look.lipColor=spec.lipColor.hex
      s.look.lipLowerColor=spec.lipColor.hex
      s.look.lipTint=65
      applied.push(`Dudak: ${spec.lipColor.label}`)
    }
    if(spec.glossyLips){s.look.shade='studio';s.look.lipGloss=78;applied.push('Dudak: parlak')}
    if(spec.skinTone||spec.freckles||spec.flush||spec.lipColor||spec.glossyLips){
      ctx.stage?.figure?.surface?.update?.(s.look)
    }

    if(spec.lightMood&&moods[spec.lightMood.id]){
      s.look.light=spec.lightMood.id
      s.look.floor=true
      applied.push(`Işık: ${spec.lightMood.label}`)
    }

    // Hands & feet detail
    if(spec.slenderDigits||spec.strongDigits||spec.slenderFeet||spec.largeFeet){
      s.detail??={}
      if(spec.slenderDigits){s.detail.hands=-18;applied.push('Eller: zarif/ince')}
      if(spec.strongDigits){s.detail.hands=18;applied.push('Eller: güçlü/geniş')}
      if(spec.slenderFeet){s.detail.feet=-16;s.detail.length=-14;applied.push('Ayaklar: küçük/zarif')}
      if(spec.largeFeet){s.detail.feet=16;s.detail.length=14;applied.push('Ayaklar: uzun/büyük')}
    }

    // Clothing
    if(spec.hideClothing){
      s.look.clothing=false
      applied.push('Kıyafet: gizli')
    }else if(nextOutfit){
      wearOutfit(s,nextOutfit.wardrobe)
      applied.push(`Kıyafet: ${nextOutfit.look.name}`)
    }

    // Pose & dynamics
    if(nextPose){
      s.amount=95;s.correctives=true
      applied.push(`Poz: ${nextPose[1]||nextPose[0]}`)
    }
    if(spec.dynamicsProfile){
      s.dynamics={...s.dynamics}
      if(spec.dynamicsProfile==='soft'){
        Object.assign(s.dynamics,{softness:116,elasticity:112,damping:62})
        applied.push('Dinamikler: yumuşak')
      }else{
        Object.assign(s.dynamics,{softness:84,elasticity:88,damping:84})
        applied.push('Dinamikler: sıkı')
      }
    }
  },'commit',{measure:bodyChanged,resetFit:bodyChanged,panel:true})

  if(nextPose)ctx.setPose(nextPose[0])
  if(nextOutfit)ctx.clothing?.showOutfit?.()

  if(spec.animation&&ctx.motion?.hasClip?.(spec.animation)){
    await ctx.motion.selectClip(spec.animation,false)
    applied.push(`Animasyon: ${spec.animation}`)
  }
  if(spec.routine&&routines[spec.routine]&&ctx.motion?.setRoutine){
    ctx.motion.setRoutine(spec.routine,false)
    applied.push(`Rutin: ${routines[spec.routine].label}`)
  }

  const message=applied.length
    ?`Prompt uygulandı (${applied.length} özellik).`
    :'Promptta eşleşen özellik bulunamadı. Renk, boy, saç, göz, ifade veya kıyafet eklemeyi dene.'
  ctx.notify?.(message)
  return {applied,message}
}
