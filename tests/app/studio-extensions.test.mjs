import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applyExtractedPalette,
  applyLineupItem,
  applySnapshot,
  captureSnapshot,
  compareSnapshots,
  exportCharacterCard,
  extractPaletteFromPixels,
  generateLineup,
  importCharacterCard,
  importFormaReference
} from '../../src/app/studio-extensions.js'
import {applyUiLocale} from '../../src/app/locale-tr.js'

function makeCtx(){
  const state={
    engine:'epic',
    pose:'fitted',
    amount:100,
    correctives:true,
    targets:{height:168,waist:64,hip:92,chest:86,shoulder:32,thigh:49},
    solved:{},
    head:{preset:'iris',values:{},expression:{},rawExpression:{}},
    look:{shade:'studio',eyeSource:'studio',hair:'studio',showHair:true,skin:'#d6a38c',hairColor:'#352729',lipColor:'#9a5552',light:'softbox',exposure:0,groom:{cut:'silk'}},
    digits:{left:{},right:{}},
    detail:{},
    dynamics:{softness:100,elasticity:100,damping:70},
    wardrobe:null,
    characterProfile:{name:'Mira',archetype:'editorial',language:'tr',connections:[]}
  }
  let focused=null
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
      head:{presets:{iris:{}},expressionPresets:{smile:{label:'Smile',values:{mouthSmile:1}}}},
      poses:{fitted:'Fitted',relaxed:'Relaxed',contrapposto:'Contrapposto'}
    },
    bounds:{height:{min:155,max:185},waist:{min:56,max:85},hip:{min:82,max:110}},
    motion:{hasClip:()=>false,selectClip:async()=>{},setRoutine:()=>{}},
    clothing:{showOutfit:()=>{}},
    setPose:id=>{state.pose=id},
    focus:id=>{focused=id},
    edit:fn=>fn(state),
    notify:()=>{},
    get focused(){return focused}
  }
}

test('importFormaReference applies Forma JSON lighting, angle, prompt traits and metadata',async()=>{
  const ctx=makeCtx()
  const res=await importFormaReference(ctx,{
    title:'Warm Editorial Portrait',
    angle:'close-up portrait',
    lighting:'warm golden hour',
    tags:['wavy','copper','smile'],
    sourceUrl:'https://example.com/forma/1'
  })
  assert.equal(res.title,'Warm Editorial Portrait')
  assert.equal(ctx.s.look.light,'sand')
  assert.equal(ctx.focused,'head')
  assert.equal(ctx.s.characterProfile.formaReference.sourceUrl,'https://example.com/forma/1')
  assert.ok(res.applied.length>=2)
})

test('A/B snapshots capture, diff, and restore state safely',()=>{
  const ctx=makeCtx()
  const snapA=captureSnapshot(ctx,'A')
  ctx.s.targets.height=176
  ctx.s.look.light='nocturne'
  const snapB=captureSnapshot(ctx,'B')
  const diff=compareSnapshots(snapA,snapB)
  assert.ok(diff.some(r=>r.label==='Boy'&&r.changed))
  assert.ok(diff.some(r=>r.label==='Işık'&&r.changed))

  applySnapshot(ctx,'A')
  assert.equal(ctx.s.targets.height,168)
  assert.equal(ctx.s.look.light,'softbox')
})

test('extractPaletteFromPixels extracts tones and applies them to character look',()=>{
  // 4 synthetic RGBA pixels: dark hair, warm skin, red lip, green accent
  const rgba=new Uint8ClampedArray([
    30,22,20,255,
    218,168,142,255,
    185,55,70,255,
    60,150,115,255
  ])
  const pal=extractPaletteFromPixels(rgba,2,2)
  assert.match(pal.skin,/^#[0-9a-f]{6}$/)
  assert.match(pal.hair,/^#[0-9a-f]{6}$/)
  assert.match(pal.lip,/^#[0-9a-f]{6}$/)
  assert.match(pal.eye,/^#[0-9a-f]{6}$/)

  const ctx=makeCtx()
  assert.equal(applyExtractedPalette(ctx,pal),true)
  assert.equal(ctx.s.look.skin,pal.skin)
  assert.equal(ctx.s.look.hairColor,pal.hair)
})

test('generateLineup builds 3 scored variations without mutating state until applied',async()=>{
  const ctx=makeCtx()
  const lineup=generateLineup(ctx)
  assert.equal(lineup.length,3)
  assert.equal(ctx.s.characterProfile.archetype,'editorial')
  await applyLineupItem(ctx,lineup[2]) // performer
  assert.equal(ctx.s.characterProfile.archetype,'performer')
})

test('exportCharacterCard and importCharacterCard round-trip with bounds clamping',()=>{
  const ctx=makeCtx()
  ctx.s.characterProfile.name='Defne'
  ctx.s.characterProfile.connections=[{name:'Kaan',type:'friend'}]
  const card=exportCharacterCard(ctx)
  assert.equal(card.schema,'humanoit.character-card.v1')
  card.character.targets.height=240 // out of bounds test

  const targetCtx=makeCtx()
  importCharacterCard(targetCtx,JSON.stringify(card))
  assert.equal(targetCtx.s.characterProfile.name,'Defne')
  assert.equal(targetCtx.s.characterProfile.connections.length,1)
  assert.equal(targetCtx.s.targets.height,185) // clamped safely
})

test('applyUiLocale returns valid locale code safely in non-DOM environment',()=>{
  assert.equal(applyUiLocale('tr',null),'tr')
  assert.equal(applyUiLocale('en',null),'en')
})
