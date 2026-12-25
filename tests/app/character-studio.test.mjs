import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ARCHETYPES,
  CULTURE_CONTEXTS,
  ENVIRONMENTS,
  INTERACTIONS,
  VISUAL_PRESETS,
  applyArchetype,
  applyCultureContext,
  applyEnvironment,
  applyHarmonySuggestions,
  applyInteraction,
  applyVisualPreset,
  buildPromptFromProfile,
  getProfile,
  predictHarmony,
  saveProfileFields
} from '../../src/app/character-studio.js'

function makeCtx(){
  const state={
    engine:'epic',
    pose:'fitted',
    amount:100,
    correctives:true,
    targets:{height:168,waist:48,hip:96,chest:88,shoulder:32,thigh:66},
    solved:{},
    head:{preset:'iris',values:{},expression:{},rawExpression:{}},
    look:{shade:'studio',eyeSource:'studio',hair:'none',showHair:true,skin:'#d6a38c',hairColor:'#d5a48e',lipColor:'#d4a28b',light:'softbox',exposure:0.65,groom:{cut:'silk'}},
    digits:{left:{},right:{}},
    detail:{},
    dynamics:{softness:100,elasticity:100,damping:70},
    wardrobe:null
  }
  let routine='standard'
  let clip='Idle'
  let focusTarget=null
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
        presets:{iris:{},lena:{}},
        expressionPresets:{
          smile:{label:'Smile',values:{mouthSmile:1}},
          serious:{label:'Serious',values:{browDown:0.6}},
          angry:{label:'Angry',values:{browDown:1}}
        }
      },
      poses:{fitted:'Fitted',relaxed:'Relaxed',contrapposto:'Contrapposto',sitting:'Sitting',athletic:'Athletic'}
    },
    bounds:{height:{min:155,max:185},waist:{min:56,max:85},hip:{min:82,max:110},chest:{min:78,max:106},shoulder:{min:29,max:40},thigh:{min:42,max:62}},
    motion:{
      hasClip:id=>['Idle','Dance','Sitting'].includes(id),
      selectClip:async id=>{clip=id},
      setRoutine:id=>{routine=id}
    },
    clothing:{showOutfit:()=>{}},
    setPose:id=>{state.pose=id},
    focus:id=>{focusTarget=id},
    edit:fn=>fn(state),
    notify:()=>{},
    get clip(){return clip},
    get routine(){return routine},
    get focusTarget(){return focusTarget}
  }
}

test('predictHarmony detects imbalanced proportions, low contrast, and high exposure and applies fixes safely',()=>{
  const ctx=makeCtx()
  const before=predictHarmony(ctx)
  assert.ok(before.overall<90)
  assert.ok(before.suggestions.length>=3)
  applyHarmonySuggestions(ctx,before.suggestions)
  const after=predictHarmony(ctx)
  assert.ok(after.overall>before.overall,`Expected harmony to improve: ${before.overall} -> ${after.overall}`)
  assert.ok(ctx.s.targets.waist>=56&&ctx.s.targets.waist<=85)
  assert.ok(Math.abs(ctx.s.look.exposure)<=0.25)
})

test('all six studio features update state coherently',async()=>{
  const ctx=makeCtx()

  // 1) Character profile & archetype
  saveProfileFields(ctx,{name:'Defne',notes:'Editorial portrait',connections:[{name:'Kaan',type:'partner'}]})
  assert.equal(getProfile(ctx.s).name,'Defne')
  const arch=await applyArchetype(ctx,ARCHETYPES[2].id) // performer
  assert.ok(arch.applied.length>=5)
  assert.equal(getProfile(ctx.s).archetype,'performer')

  // 3) Environment & connections
  applyEnvironment(ctx,ENVIRONMENTS[1].id) // city-night
  assert.equal(ctx.s.look.light,'nocturne')
  assert.equal(getProfile(ctx.s).connections.length,1)

  // 4) Visual language preset
  applyVisualPreset(ctx,VISUAL_PRESETS[1].id) // noir-cinema
  assert.equal(ctx.s.look.light,'graphite')
  assert.equal(ctx.focusTarget,'head')

  // 5) Interactive attitude
  await applyInteraction(ctx,INTERACTIONS[3].id) // playful
  assert.equal(ctx.s.pose,'contrapposto')
  assert.equal(ctx.clip,'Dance')
  assert.equal(ctx.routine,'expressive')

  // 6) Culture & language context
  applyCultureContext(ctx,CULTURE_CONTEXTS[2].id) // nordic
  assert.equal(ctx.s.look.skin,'#edd0c4')
  assert.equal(ctx.s.look.showHair,true)
  saveProfileFields(ctx,{language:'en'})
  const enPrompt=buildPromptFromProfile(ctx.s)
  assert.ok(enPrompt.length>20)
})
