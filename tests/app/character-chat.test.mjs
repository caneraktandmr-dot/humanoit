import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildCharacterSystemPrompt,
  generateCharacterReply,
  saveLlmConfig,
  speakReply,
  stopSpeaking
} from '../../src/app/character-chat.js'
import {
  applyRecipe,
  buildShareBundle,
  deleteRecipe,
  listRecipes,
  saveRecipe
} from '../../src/app/studio-extensions.js'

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
    characterProfile:{name:'Defne',archetype:'editorial',traits:['Zarif','Sıcak'],notes:'Stüdyo sanatçısı',environment:'studio',culture:'anatolian-warm',language:'tr',connections:[{name:'Kaan',type:'partner'}]}
  }
  return {
    s:state,
    model:{values:{...state.targets}},
    body:{
      controls:[{id:'height',label:'Height',metric:true,diagnostic:false,min:150,max:190,unit:'cm'}],
      head:{presets:{iris:{}},expressionPresets:{smile:{label:'Smile',values:{mouthSmile:1}}}},
      poses:{fitted:'Fitted'}
    },
    bounds:{height:{min:155,max:185}},
    motion:{hasClip:()=>false,selectClip:async()=>{},setRoutine:()=>{}},
    clothing:{showOutfit:()=>{}},
    setPose:id=>{state.pose=id},
    edit:fn=>fn(state),
    notify:()=>{}
  }
}

test('buildCharacterSystemPrompt includes persona details and local reply works offline',async()=>{
  const ctx=makeCtx()
  const sys=buildCharacterSystemPrompt(ctx.s)
  assert.ok(sys.includes('Defne'))
  assert.ok(sys.includes('Kaan'))
  saveLlmConfig({endpoint:'',apiKey:''})
  const res=await generateCharacterReply(ctx,'Merhaba kimsin?')
  assert.equal(res.source,'local')
  assert.ok(res.reply.includes('Defne'))
})

test('generateCharacterReply calls OpenAI-compatible LLM endpoint when configured',async()=>{
  const ctx=makeCtx()
  saveLlmConfig({endpoint:'https://example.test/v1/chat/completions',model:'test-model',apiKey:'dummy'})
  const fakeFetch=async()=>({
    ok:true,
    json:async()=>({choices:[{message:{content:'Selam! Ben Defne.'}}]})
  })
  const res=await generateCharacterReply(ctx,'Selam',[],fakeFetch)
  assert.equal(res.source,'llm')
  assert.equal(res.reply,'Selam! Ben Defne.')
  saveLlmConfig({endpoint:'',apiKey:''})
})

test('speakReply and stopSpeaking safely manage facial mouth state',()=>{
  const ctx=makeCtx()
  speakReply(ctx,'Merhaba dünya',{lang:'tr'})
  stopSpeaking(ctx)
  assert.equal(ctx.s.head.expression.jawOpen,0)
  assert.equal(ctx.s.head.expression.mouthOpen,0)
})

test('favorite recipes save, list, apply, and delete cleanly',async()=>{
  const ctx=makeCtx()
  const r=saveRecipe('Bakır Dalgalı','dalgalı bakır saç, yeşil göz, sıcak ışık')
  assert.ok(listRecipes().some(x=>x.id===r.id))
  const res=await applyRecipe(ctx,r)
  assert.ok(res.applied.length>=2)
  deleteRecipe(r.id)
  assert.ok(!listRecipes().some(x=>x.id===r.id))
})

test('buildShareBundle packages character-card.json and measurements.csv into a zip',async()=>{
  const ctx=makeCtx()
  const bundle=await buildShareBundle(ctx)
  assert.ok(bundle.filename.endsWith('-share-bundle.zip'))
  assert.ok(bundle.bytes.byteLength>50)
  assert.ok(bundle.included.includes('character-card.json'))
})
