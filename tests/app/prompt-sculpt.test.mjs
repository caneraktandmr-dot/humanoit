import test from 'node:test'
import assert from 'node:assert/strict'
import {parseCharacterPrompt,applyCharacterPrompt} from '../../src/app/prompt-sculpt.js'

function makeCtx(){
  const state={
    engine:'epic',
    pose:'fitted',
    amount:100,
    correctives:true,
    targets:{height:168,waist:64,hip:92,chest:86,shoulder:32,thigh:49},
    solved:{},
    head:{preset:'iris',values:{},expression:{},rawExpression:{}},
    look:{shade:'studio',eyeSource:'studio',hair:'none',showHair:false,hairColor:'#201c1b',light:'softbox',groom:{cut:'silk'}},
    digits:{left:{},right:{}},
    detail:{},
    dynamics:{softness:100,elasticity:100,damping:70},
    wardrobe:null
  }
  let routine='standard'
  let clip='Idle'
  const notices=[]
  return {
    s:state,
    model:{values:{...state.targets}},
    body:{
      controls:[
        {id:'height',label:'Height',metric:true,diagnostic:false,min:150,max:190,unit:'cm'},
        {id:'waist',label:'Waist',metric:true,diagnostic:false,min:55,max:90,unit:'cm'},
        {id:'hip',label:'Hip',metric:true,diagnostic:false,min:80,max:115,unit:'cm'},
        {id:'chest',label:'Chest',metric:true,diagnostic:false,min:75,max:110,unit:'cm'},
        {id:'shoulder',label:'Across Shoulder',metric:true,diagnostic:false,min:28,max:42,unit:'cm'},
        {id:'thigh',label:'Thigh',metric:true,diagnostic:false,min:40,max:65,unit:'cm'}
      ],
      head:{
        presets:{iris:{},lena:{},mira:{}},
        expressionPresets:{smile:{label:'Smile',values:{mouthSmile:1}},neutral:{label:'Neutral',values:{}}}
      },
      poses:{fitted:'Fitted',relaxed:'Relaxed',contrapposto:'Contrapposto'}
    },
    bounds:{height:{min:155,max:185},waist:{min:56,max:85},hip:{min:82,max:110},chest:{min:78,max:106},shoulder:{min:29,max:40},thigh:{min:42,max:62}},
    motion:{
      hasClip:id=>['Idle','Dance'].includes(id),
      selectClip:async id=>{clip=id},
      setRoutine:id=>{routine=id}
    },
    clothing:{showOutfit:()=>{}},
    setPose:id=>{state.pose=id},
    edit:fn=>fn(state),
    notify:msg=>notices.push(msg),
    get clip(){return clip},
    get routine(){return routine},
    notices
  }
}

test('parseCharacterPrompt extracts Turkish and English traits and numeric measurements',()=>{
  const tr=parseCharacterPrompt('172 cm uzun boylu, bel 60 cm, dalgalı bakır saçlı, yeşil gözlü, açık tenli çilli, gülümseyen, Heather kombini, sıcak ışık, rahat duruş')
  assert.equal(tr.measurements.height,172)
  assert.equal(tr.measurements.waist,60)
  assert.equal(tr.hairCut.id,'waves')
  assert.equal(tr.hairColor.hex,'#975b3d')
  assert.equal(tr.eyeColor.hex,'#498369')
  assert.equal(tr.freckles,true)
  assert.equal(tr.outfit.name,'Heather')
  assert.equal(tr.lightMood.id,'sand')
  assert.equal(tr.poseKeyword,'relax')

  const en=parseCharacterPrompt('1.65 m tall, slim waist, curly black hair, blue glossy eyes, red lips, Midnight outfit, dramatic light, dance')
  assert.equal(en.measurements.height,165)
  assert.equal(en.hairCut.id,'coils')
  assert.equal(en.hairColor.hex,'#1c1817')
  assert.equal(en.eyeColor.hex,'#648db4')
  assert.equal(en.glossyEyes,true)
  assert.equal(en.lipColor.hex,'#9a2342')
  assert.equal(en.outfit.name,'Midnight')
  assert.equal(en.lightMood.id,'graphite')
  assert.equal(en.animation,'Dance')
})

test('applyCharacterPrompt updates all matching sections safely within bounds',async()=>{
  const ctx=makeCtx()
  const {applied}=await applyCharacterPrompt(
    ctx,
    '210 cm boy, bel 40 cm, lena yüzü, gülümseyen, kıvırcık kızıl saç, yeşil parlak göz, kalın kaş, açık ten çilli, kırmızı ruj, zarif el, Tour kombini, gece ışığı, rahat poz, yumuşak fizik, dans, ifade dolu'
  )
  assert.ok(applied.length>=12,`Expected many applied traits, got ${applied.length}`)
  // Clamped to safe bounds!
  assert.equal(ctx.s.targets.height,185)
  assert.equal(ctx.s.targets.waist,56)
  assert.equal(ctx.s.head.preset,'lena')
  assert.equal(ctx.s.head.expression.mouthSmile,1)
  assert.equal(ctx.s.look.showHair,true)
  assert.equal(ctx.s.look.groom.cut,'coils')
  assert.equal(ctx.s.look.eyeSides.left.eyeColor,'#498369')
  assert.equal(ctx.s.look.browDensity,88)
  assert.equal(ctx.s.look.skinFreckles,58)
  assert.equal(ctx.s.look.lipColor,'#9a2342')
  assert.equal(ctx.s.detail.hands,-18)
  assert.equal(ctx.s.look.clothing,true)
  assert.ok(ctx.s.wardrobe?.items?.some(i=>i.visible))
  assert.equal(ctx.s.look.light,'nocturne')
  assert.equal(ctx.s.pose,'relaxed')
  assert.equal(ctx.s.dynamics.softness,116)
  assert.equal(ctx.clip,'Dance')
  assert.equal(ctx.routine,'expressive')
})
