import {ARCHETYPES,CULTURE_CONTEXTS,ENVIRONMENTS,getProfile} from './character-studio.js'

const LLM_CONFIG_KEY='humanoit.chat.llm.v1'
let memoryConfig={endpoint:'',model:'gpt-4o-mini',apiKey:''}
let activeTimer=null
let idleAnimationTimer=null
let currentEmotion='neutral'
let speechAudioContext=null
let speechOscillator=null

// Emotion mappings for facial expressions
export const EMOTIONS = {
  happy: { label: { tr: 'Mutlu', en: 'Happy' }, expression: { smile: 0.8, browRaise: 0.2, jawOpen: 0.1 } },
  excited: { label: { tr: 'Heyecanlı', en: 'Excited' }, expression: { smile: 0.9, browRaise: 0.4, jawOpen: 0.2, widen: 0.5 } },
  sad: { label: { tr: 'Üzgün', en: 'Sad' }, expression: { frown: 0.6, browInner: 0.5, jawOpen: 0.05 } },
  angry: { label: { tr: 'Kızgın', en: 'Angry' }, expression: { browDown: 0.7, frown: 0.5, jawOpen: 0.1, squint: 0.3 } },
  surprised: { label: { tr: 'Şaşırmış', en: 'Surprised' }, expression: { browRaise: 0.9, widen: 0.8, jawOpen: 0.5, funnel: 0.4 } },
  neutral: { label: { tr: 'Nötr', en: 'Neutral' }, expression: {} },
  thoughtful: { label: { tr: 'Düşünceli', en: 'Thoughtful' }, expression: { browInner: 0.4, lookY: -0.2 } },
  shy: { label: { tr: 'Utanmış', en: 'Shy' }, expression: { smile: 0.3, lookX: -0.1, lookY: -0.1 } },
  proud: { label: { tr: 'Gururlu', en: 'Proud' }, expression: { smile: 0.4, jawFwd: 0.1, browRaise: 0.3 } },
  tired: { label: { tr: 'Yorgun', en: 'Tired' }, expression: { browInner: 0.3, eyeOpen: -0.2, jawOpen: 0.05 } }
}

// Body idle movement presets for different contexts
const IDLE_MOVEMENTS = {
  neutral: {
    pelvis: { translateY: 0.002, rotateX: 0.5 },
    spine_01: { rotateX: 0.2 },
    spine_02: { rotateX: 0.3 },
    spine_03: { rotateX: 0.2 },
    neck_01: { rotateX: 0.1 },
    head: { rotateX: 0.1 }
  },
  happy: {
    pelvis: { translateY: 0.003, rotateX: 0.3 },
    spine_01: { rotateX: 0.15 },
    spine_02: { rotateX: 0.25 },
    spine_03: { rotateX: 0.15 },
    neck_01: { rotateX: 0.05 },
    head: { rotateX: 0.05, rotateY: 0.1 },
    amplitude: 1.2
  },
  excited: {
    pelvis: { translateY: 0.004, rotateX: 0.4 },
    spine_01: { rotateX: 0.25 },
    spine_02: { rotateX: 0.35 },
    spine_03: { rotateX: 0.25 },
    neck_01: { rotateX: 0.15 },
    head: { rotateX: 0.15, rotateY: 0.2 },
    amplitude: 1.5
  },
  sad: {
    pelvis: { translateY: 0.001, rotateX: 0.2 },
    spine_01: { rotateX: 0.1 },
    spine_02: { rotateX: 0.15 },
    spine_03: { rotateX: 0.1 },
    neck_01: { rotateX: -0.05 },
    head: { rotateX: -0.1, rotateY: -0.05 },
    amplitude: 0.8
  },
  angry: {
    pelvis: { translateY: 0.0025, rotateX: 0.3 },
    spine_01: { rotateX: 0.2 },
    spine_02: { rotateX: 0.3 },
    spine_03: { rotateX: 0.2 },
    neck_01: { rotateX: 0.1 },
    head: { rotateX: 0.05, rotateY: -0.1 },
    amplitude: 1.1
  }
}

export function loadLlmConfig(){
  try{
    if(typeof localStorage!=='undefined'){
      const raw=localStorage.getItem(LLM_CONFIG_KEY)
      if(raw)return {...memoryConfig,...JSON.parse(raw)}
    }
  }catch{}
  return {...memoryConfig}
}

export function saveLlmConfig(patch){
  const next={...loadLlmConfig(),...patch}
  memoryConfig=next
  try{
    if(typeof localStorage!=='undefined')localStorage.setItem(LLM_CONFIG_KEY,JSON.stringify(next))
  }catch{}
  return next
}

export function setEmotion(emotion){
  currentEmotion=emotion
}

export function getEmotion(){
  return currentEmotion
}

export function getEmotionLabel(lang='tr'){
  return EMOTIONS[currentEmotion]?.label[lang] || (lang==='en'?'Neutral':'Nötr')
}

export function buildCharacterSystemPrompt(s){
  const p=getProfile(s)
  const lang=p.language==='en'?'en':'tr'
  const arch=ARCHETYPES.find(a=>a.id===p.archetype)||ARCHETYPES[0]
  const cult=CULTURE_CONTEXTS.find(c=>c.id===p.culture)||CULTURE_CONTEXTS[0]
  const env=ENVIRONMENTS.find(e=>e.id===p.environment)||ENVIRONMENTS[0]
  const name=p.name||(lang==='en'?'your character':'karakterin')
  const traits=(p.traits||[]).join(', ')||'balanced'
  const links=(p.connections||[]).map(c=>`${c.name} (${c.type})`).join(', ')

  if(lang==='en'){
    return `You are ${name}, a 3D character speaking in first person. Style: ${arch.label.en}. Traits: ${traits}. Cultural mood: ${cult.label.en}. Scene: ${env.label.en}.${p.notes?` Background: ${p.notes}.`:''}${links?` Connections: ${links}.`:''} Reply warmly in 1-3 short natural sentences suitable for spoken voice.`
  }
  return `Sen ${name} adlı 3D karaktersin ve birinci tekil şahısla konuşuyorsun. Stil: ${arch.label.tr}. Özellikler: ${traits}. Kültür/estetik: ${cult.label.tr}. Ortam: ${env.label.tr}.${p.notes?` Hikaye: ${p.notes}.`:''}${links?` Bağlantılar: ${links}.`:''} Seslendirmeye uygun, doğal ve sıcak şekilde 1-3 kısa cümleyle Türkçe yanıt ver.`
}

function localPersonaReply(ctx,userText){
  const p=getProfile(ctx.s)
  const lang=p.language==='en'?'en':'tr'
  const arch=ARCHETYPES.find(a=>a.id===p.archetype)||ARCHETYPES[0]
  const env=ENVIRONMENTS.find(e=>e.id===p.environment)||ENVIRONMENTS[0]
  const name=p.name||(lang==='en'?'Humanoit':'Humanoit')
  const q=String(userText||'').toLocaleLowerCase('tr-TR')

  if(lang==='en'){
    if(/hello|hi|hey|good morning|good evening/.test(q))return `Hi! I'm ${name}, feeling right at home in this ${env.label.en} mood.`
    if(/who|name|about|tell me about yourself/.test(q))return `I'm ${name}. My look leans ${arch.label.en.toLowerCase()} with a ${(p.traits||[]).join(', ').toLowerCase()||'balanced'} vibe.`
    if(/look|outfit|hair|style|appearance/.test(q))return `I'm styled in the ${arch.label.en} direction right now. Want to try another prompt or tweak the lighting?`
    if(/how are you|how do you feel|mood/.test(q))return `I'm doing great! Ready for the next scene in ${env.label.en}.`
    return `Got it! As ${name}, I'm ready for the next scene in ${env.label.en}. (Tip: add an LLM endpoint in settings for full live replies.)`
  }

  if(/merhaba|selam|hey|günaydın|iyi akşam|iyi günler/.test(q))return `Merhaba! Ben ${name}, ${env.label.tr} atmosferinde seni dinliyorum.`
  if(/kimsin|adın|kendini tanıt|hikaye|sana dair|kim oldugunu/.test(q))return `Ben ${name}. ${arch.label.tr} tarzındayım; özelliklerim ${(p.traits||[]).join(', ')||'dengeli'}.${p.notes?` ${p.notes}`:''}`
  if(/kıyafet|saç|ışık|görünüm|stil|nasıl görünüyorsun/.test(q))return `Şu an ${arch.label.tr} görünümündeyim ve ışık ${env.label.tr} havasında. İstersen Prompt veya Lineup ile yeni bir görünüm deneyelim.`
  if(/nasılsın|nasıl sin|halin nasıl|ruh halin/.test(q))return `Harika! ${name} olarak ${env.label.tr} sahnesinde hazırım.`
  return `Anladım! ${name} olarak ${env.label.tr} sahnesinde sıradaki adıma hazırım. (Canlı yapay zeka yanıtları için yukarıya OpenAI-uyumlu bir endpoint/anahtar ekleyebilirsin.)`
}

// Enhanced emotion detection from text
export function detectEmotionFromText(text, lang='tr'){
  const lower = String(text||'').toLowerCase()
  
  if(lang==='en'){
    if(/happy|joy|excited|great|wonderful|awesome|fantastic|love|amazing/.test(lower))return 'happy'
    if(/sad|unhappy|upset|depressed|sorry|terrible|awful/.test(lower))return 'sad'
    if(/angry|mad|furious|annoyed|hate|rage/.test(lower))return 'angry'
    if(/surprise|surprised|wow|oh my|really|no way|omg/.test(lower))return 'surprised'
    if(/thinking|wonder|ponder|consider|maybe|perhaps/.test(lower))return 'thoughtful'
    if(/shy|embarrassed|nervous|bashful/.test(lower))return 'shy'
    if(/proud|happy|achievement|success|won|accomplish/.test(lower))return 'proud'
    if(/tired|exhausted|sleepy|weary|drained/.test(lower))return 'tired'
  } else {
    // Turkish
    if(/mutlu|sevinç|heyecan|harika|mükemmel|muhteşem|seviyorum|aşık/.test(lower))return 'happy'
    if(/üzgün|kederli|mutsuz|kırgın|üzül|keşke/.test(lower))return 'sad'
    if(/kızgın|öfkel|sinirli|kız|hiddet|nefret/.test(lower))return 'angry'
    if(/şaşır|hayret|vay|aman|ciddi|gerçekten|olamaz/.test(lower))return 'surprised'
    if(/düşün|merak|acaba|belki|sanki|sanırım/.test(lower))return 'thoughtful'
    if(/utan|mahçup|çekingen|tereddüt|utz./.test(lower))return 'shy'
    if(/gurur|iftehar|başar|kazan|başard/.test(lower))return 'proud'
    if(/yorgun|bitkin|uyku|halsiz|yorul|dargın/.test(lower))return 'tired'
  }
  return 'neutral'
}

export async function generateCharacterReply(ctx,userText,history=[],fetchImpl=globalThis.fetch){
  const text=String(userText||'').trim()
  if(!text)return {reply:'',source:'local',emotion:'neutral'}
  const cfg=loadLlmConfig()
  const system=buildCharacterSystemPrompt(ctx.s)

  // Detect emotion from user input
  const detectedEmotion = detectEmotionFromText(text, getProfile(ctx.s).language||'tr')

  if(cfg.endpoint&&fetchImpl){
    try{
      const headers={'Content-Type':'application/json'}
      if(cfg.apiKey)headers.Authorization=`Bearer ${cfg.apiKey}`
      const messages=[
        {role:'system',content:system},
        ...history.slice(-6).map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.text||'')})),
        {role:'user',content:text}
      ]
      const res=await fetchImpl(cfg.endpoint,{
        method:'POST',
        headers,
        body:JSON.stringify({model:cfg.model||'gpt-4o-mini',messages,temperature:0.75,max_tokens:160})
      })
      if(!res.ok)throw Error(`HTTP ${res.status}`)
      const data=await res.json()
      const reply=data?.choices?.[0]?.message?.content?.trim()||data?.message?.content?.trim()||''
      if(reply)return {reply,source:'llm',emotion:detectedEmotion}
    }catch(error){
      return {reply:localPersonaReply(ctx,text),source:'local-fallback',error:error.message,emotion:detectedEmotion}
    }
  }
  return {reply:localPersonaReply(ctx,text),source:'local',emotion:detectedEmotion}
}

// Stop all animations and speech
export function stopAllAnimations(ctx){
  stopSpeaking(ctx)
  stopIdleAnimation(ctx)
}

// Stop idle body animation
export function stopIdleAnimation(ctx){
  if(idleAnimationTimer){
    clearInterval(idleAnimationTimer)
    idleAnimationTimer=null
  }
  
  // Reset body to neutral pose
  if(ctx?.edit){
    ctx.edit(s=>{
      // Reset any body modifications from idle animation
      if(s.bodyPose?.idleOffsets){
        delete s.bodyPose.idleOffsets
      }
    },'commit',{panel:false})
  }
}

// Start idle body animation based on emotion
export function startIdleAnimation(ctx, emotion='neutral'){
  stopIdleAnimation(ctx)
  
  const movement = IDLE_MOVEMENTS[emotion] || IDLE_MOVEMENTS.neutral
  const amplitude = movement.amplitude || 1
  const period = 3000 + Math.random() * 2000 // 3-5 seconds per cycle
  let startTime = Date.now()
  
  idleAnimationTimer = setInterval(()=>{
    const elapsed = Date.now() - startTime
    const phase = (elapsed % period) / period
    const wave = Math.sin(2 * Math.PI * phase)
    
    if(ctx?.edit && ctx.model?.raw){
      ctx.edit(s=>{
        s.bodyPose ??= {}
        s.bodyPose.idleOffsets = {}
        
        // Apply idle movements to spine and head
        for(const [joint, offsets] of Object.entries(movement)){
          if(joint === 'amplitude') continue
          
          s.bodyPose.idleOffsets[joint] = {}
          if(offsets.translateY !== undefined){
            s.bodyPose.idleOffsets[joint].translateY = offsets.translateY * wave * amplitude
          }
          if(offsets.rotateX !== undefined){
            s.bodyPose.idleOffsets[joint].rotateX = offsets.rotateX * wave * amplitude
          }
          if(offsets.rotateY !== undefined){
            s.bodyPose.idleOffsets[joint].rotateY = offsets.rotateY * wave * amplitude
          }
        }
      }, 'drag', {panel: false})
    }
  }, 50) // Update 20 times per second
}

// Enhanced lip sync with emotion-based facial expressions
export function speakReply(ctx,text,{lang='tr',emotion=null,onDone}={}){
  stopSpeaking(ctx)
  stopIdleAnimation(ctx)
  
  const clean=String(text||'').trim()
  if(!clean)return

  // Use detected emotion or default to neutral
  const targetEmotion = emotion || currentEmotion
  const emotionData = EMOTIONS[targetEmotion] || EMOTIONS.neutral
  
  // Calculate speech duration based on text length
  const durationMs=Math.min(15000,Math.max(1500,clean.length*70))
  const wordCount = clean.split(/\s+/).length
  const syllableCount = (clean.match(/[aeıioöuüAEIİOÖUÜ]/gi)||[]).length
  const actualDuration = Math.min(20000, Math.max(1000, syllableCount * 120 + wordCount * 100))
  
  const started=Date.now()
  let step=0
  let lastBlink=0
  let lastExpressionUpdate=0
  
  // Start idle animation after speech ends
  setTimeout(() => {
    startIdleAnimation(ctx, targetEmotion)
  }, actualDuration)
  
  activeTimer=setInterval(()=>{
    const elapsed=Date.now()-started
    if(elapsed>=actualDuration){
      stopSpeaking(ctx)
      startIdleAnimation(ctx, targetEmotion)
      onDone?.()
      return
    }
    step++
    
    const progress=Math.min(1,elapsed/actualDuration)
    
    // Natural lip movement based on speech pattern
    // More varied and natural jaw/mouth movement
    const lipCycle = Math.sin(step * 0.8) * 0.5 + 0.5
    const jawWave = Math.sin(step * 1.2) * 0.3 + 0.2
    const smileVariation = Math.sin(step * 0.5) * 0.1 + 0.25
    
    // Calculate mouth open amount based on progress and randomness
    const baseOpen = 0.15 + 0.35 * Math.abs(Math.sin(step * 1.5))
    const jawOpen = Math.min(0.9, baseOpen * (0.8 + 0.4 * Math.random()))
    const mouthOpen = jawOpen * 0.9
    
    // Eye blink - random but natural timing (every 3-8 seconds)
    const blinkInterval = 5000 + Math.random() * 4000
    const shouldBlink = elapsed - lastBlink > blinkInterval && Math.random() < 0.02
    const blinkValue = shouldBlink ? (1 - Math.min(1, (elapsed - lastBlink - blinkInterval) / 150)) : 0
    
    if(shouldBlink && elapsed - lastBlink > blinkInterval + 200){
      lastBlink = elapsed
    }
    
    // Apply emotion-based facial expression
    const emotionExpr = emotionData.expression || {}
    
    // Combine emotion expression with speech animation
    ctx.edit?.(s=>{
      s.head??={}
      s.head.expression={...(s.head.expression||{}),
        // Base speech animation
        jawOpen: jawOpen,
        mouthOpen: mouthOpen,
        mouthSmile: Math.min(0.8, emotionExpr.smile ? emotionExpr.smile * 1.2 : smileVariation),
        mouthCornerPull: emotionExpr.smile || 0,
        
        // Emotion-based expressions
        browRaise: emotionExpr.browRaise || 0,
        browInner: emotionExpr.browInner || 0,
        browDown: emotionExpr.browDown || 0,
        frown: emotionExpr.frown || 0,
        widen: emotionExpr.widen || 0,
        squint: emotionExpr.squint || 0,
        funnel: emotionExpr.funnel || 0,
        jawFwd: emotionExpr.jawFwd || 0,
        
        // Blink
        blink: blinkValue,
        
        // Eye movement for more natural look
        lookX: (emotionExpr.lookX || 0) + (Math.sin(step * 0.3) * 0.05),
        lookY: (emotionExpr.lookY || 0) + (Math.sin(step * 0.4) * 0.03)
      }
      s.head.rawExpression={}
    },'drag',{panel:false})
  },45) // Faster update rate for smoother animation

  // Play sound effect
  try{
    playSpeechSound(lang)
  }catch{}
  
  // Use Web Speech API for text-to-speech
  try{
    if(typeof speechSynthesis!=='undefined'&&typeof SpeechSynthesisUtterance!=='undefined'){
      const utter=new SpeechSynthesisUtterance(clean)
      utter.lang=lang==='en'?'en-US':'tr-TR'
      const voices=speechSynthesis.getVoices?.()||[]
      const match=voices.find(v=>v.lang?.toLowerCase().startsWith(lang==='en'?'en':'tr'))
      if(match)utter.voice=match
      
      // Adjust speech rate based on emotion
      if(targetEmotion === 'excited' || targetEmotion === 'happy'){
        utter.rate = 1.05
      } else if(targetEmotion === 'sad' || targetEmotion === 'tired'){
        utter.rate = 0.95
      } else if(targetEmotion === 'angry'){
        utter.rate = 1.1
      } else {
        utter.rate = 1.0
      }
      
      utter.onend=()=>{stopSpeaking(ctx);startIdleAnimation(ctx, targetEmotion);onDone?.()}
      utter.onerror=()=>{stopSpeaking(ctx);startIdleAnimation(ctx, targetEmotion);onDone?.()}
      speechSynthesis.speak(utter)
    }
  }catch{}
}

export function stopSpeaking(ctx){
  if(activeTimer){clearInterval(activeTimer);activeTimer=null}
  try{if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel()}catch{}
  stopIdleAnimation(ctx)
  
  if(ctx?.edit){
    ctx.edit(s=>{
      if(s.head?.expression){
        s.head.expression={...s.head.expression,jawOpen:0,mouthOpen:0,blink:0}
      }
      if(s.head?.rawExpression){
        s.head.rawExpression={}
      }
    },'commit',{panel:false})
  }
}

// Play subtle sound effect during speech
function playSpeechSound(lang='tr'){
  // Only play if we have audio context and it's not already playing
  if(speechOscillator)return
  
  // Only run in browser environment
  if(typeof window==='undefined')return
  
  try{
    if(!speechAudioContext){
      speechAudioContext = new (window.AudioContext || window.webkitAudioContext)()
    }
    
    // Create a subtle ambient sound for speech
    const oscillator = speechAudioContext.createOscillator()
    const gainNode = speechAudioContext.createGain()
    
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(200 + Math.random() * 50, speechAudioContext.currentTime)
    gainNode.gain.setValueAtTime(0.02, speechAudioContext.currentTime)
    
    oscillator.connect(gainNode)
    gainNode.connect(speechAudioContext.destination)
    
    oscillator.start()
    speechOscillator = oscillator
    
    // Stop after 0.5 seconds
    setTimeout(()=>{
      if(speechOscillator === oscillator){
        oscillator.stop()
        speechOscillator = null
      }
    }, 500)
  }catch(e){
    // Audio might not be available or blocked
    console.debug('Speech sound effect not available:', e.message)
  }
}

// Clean up audio context when done
export function cleanupAudio(){
  if(speechOscillator){
    try{
      speechOscillator.stop()
      speechOscillator = null
    }catch{}
  }
  
  if(speechAudioContext){
    try{
      speechAudioContext.close()
      speechAudioContext = null
    }catch{}
  }
}
