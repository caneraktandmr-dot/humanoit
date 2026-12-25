import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildCharacterSystemPrompt,
  generateCharacterReply,
  saveLlmConfig,
  speakReply,
  stopSpeaking,
  stopIdleAnimation,
  detectEmotionFromText,
  EMOTIONS,
  setEmotion,
  getEmotion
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

test('detectEmotionFromText correctly identifies emotions in Turkish',()=>{
  setEmotion('neutral')
  assert.equal(detectEmotionFromText('Merhaba, çok mutlu oldum!', 'tr'), 'happy')
  assert.equal(detectEmotionFromText('Çok üzgünüm, ne yapmalıyım?', 'tr'), 'sad')
  assert.equal(detectEmotionFromText('Kızgınım ve sinirliyim!', 'tr'), 'angry')
  assert.equal(detectEmotionFromText('Vay canına, gerçekten şaşırmış durumdayım!', 'tr'), 'surprised')
  assert.equal(detectEmotionFromText('Acaba ne yapmalıyım?', 'tr'), 'thoughtful')
  assert.equal(detectEmotionFromText('Utanıyorum, mahcup oldum', 'tr'), 'shy')
  assert.equal(detectEmotionFromText('Gurur duyuyorum, başardım!', 'tr'), 'proud')
  assert.equal(detectEmotionFromText('Yorgunum, uyumak istiyorum', 'tr'), 'tired')
})

test('detectEmotionFromText correctly identifies emotions in English',()=>{
  setEmotion('neutral')
  assert.equal(detectEmotionFromText('I am so happy today!', 'en'), 'happy')
  assert.equal(detectEmotionFromText('I feel sad and upset', 'en'), 'sad')
  assert.equal(detectEmotionFromText('I am angry at you!', 'en'), 'angry')
  assert.equal(detectEmotionFromText('Wow, I am surprised!', 'en'), 'surprised')
  assert.equal(detectEmotionFromText('I wonder what will happen', 'en'), 'thoughtful')
  assert.equal(detectEmotionFromText('I am embarrassed and shy', 'en'), 'shy')
  assert.equal(detectEmotionFromText('I am proud of my achievement', 'en'), 'proud')
  assert.equal(detectEmotionFromText('I am so tired', 'en'), 'tired')
})

test('emotion setter and getter work correctly',()=>{
  setEmotion('happy')
  assert.equal(getEmotion(), 'happy')
  setEmotion('sad')
  assert.equal(getEmotion(), 'sad')
  setEmotion('neutral')
  assert.equal(getEmotion(), 'neutral')
})

test('EMOTIONS object contains expected emotions',()=>{
  const expectedEmotions = ['happy', 'excited', 'sad', 'angry', 'surprised', 'neutral', 'thoughtful', 'shy', 'proud', 'tired']
  for(const emotion of expectedEmotions){
    assert.ok(EMOTIONS[emotion], `Emotion ${emotion} should exist`)
    assert.ok(EMOTIONS[emotion].label, `Emotion ${emotion} should have labels`)
    assert.ok(EMOTIONS[emotion].label.tr, `Emotion ${emotion} should have Turkish label`)
    assert.ok(EMOTIONS[emotion].label.en, `Emotion ${emotion} should have English label`)
    assert.ok(EMOTIONS[emotion].expression, `Emotion ${emotion} should have expression`)
  }
})

test('stopIdleAnimation safely handles null context',()=>{
  stopIdleAnimation(null)
  stopIdleAnimation({})
  stopIdleAnimation({edit:null})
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
