import {ARCHETYPES,CULTURE_CONTEXTS,ENVIRONMENTS,getProfile} from './character-studio.js'

const LLM_CONFIG_KEY='humanoit.chat.llm.v1'
let memoryConfig={endpoint:'',model:'gpt-4o-mini',apiKey:''}
let activeTimer=null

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
    if(/hello|hi|hey/.test(q))return `Hi! I'm ${name}, feeling right at home in this ${env.label.en} mood.`
    if(/who|name|about/.test(q))return `I'm ${name}. My look leans ${arch.label.en.toLowerCase()} with a ${(p.traits||[]).join(', ').toLowerCase()||'balanced'} vibe.`
    if(/look|outfit|hair|style/.test(q))return `I'm styled in the ${arch.label.en} direction right now. Want to try another prompt or tweak the lighting?`
    return `Got it! As ${name}, I'm ready for the next scene in ${env.label.en}. (Tip: add an LLM endpoint in settings for full live replies.)`
  }

  if(/merhaba|selam|hey|günaydın|iyi akşam/.test(q))return `Merhaba! Ben ${name}, ${env.label.tr} atmosferinde seni dinliyorum.`
  if(/kimsin|adın|kendini tanıt|hikaye/.test(q))return `Ben ${name}. ${arch.label.tr} tarzındayım; özelliklerim ${(p.traits||[]).join(', ')||'dengeli'}.${p.notes?` ${p.notes}`:''}`
  if(/kıyafet|saç|ışık|görünüm|stil/.test(q))return `Şu an ${arch.label.tr} görünümündeyim ve ışık ${env.label.tr} havasında. İstersen Prompt veya Lineup ile yeni bir görünüm deneyelim.`
  return `Anladım! ${name} olarak ${env.label.tr} sahnesinde sıradaki adıma hazırım. (Canlı yapay zeka yanıtları için yukarıya OpenAI-uyumlu bir endpoint/anahtar ekleyebilirsin.)`
}

export async function generateCharacterReply(ctx,userText,history=[],fetchImpl=globalThis.fetch){
  const text=String(userText||'').trim()
  if(!text)return {reply:'',source:'local'}
  const cfg=loadLlmConfig()
  const system=buildCharacterSystemPrompt(ctx.s)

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
      if(reply)return {reply,source:'llm'}
    }catch(error){
      return {reply:localPersonaReply(ctx,text),source:'local-fallback',error:error.message}
    }
  }
  return {reply:localPersonaReply(ctx,text),source:'local'}
}

export function stopSpeaking(ctx){
  if(activeTimer){clearInterval(activeTimer);activeTimer=null}
  try{if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel()}catch{}
  if(ctx?.edit){
    ctx.edit(s=>{
      if(s.head?.expression){
        s.head.expression={...s.head.expression,jawOpen:0,mouthOpen:0}
      }
    },'commit',{panel:false})
  }
}

export function speakReply(ctx,text,{lang='tr',onDone}={}){
  stopSpeaking(ctx)
  const clean=String(text||'').trim()
  if(!clean)return

  const durationMs=Math.min(12000,Math.max(1400,clean.length*65))
  const started=Date.now()
  let step=0
  activeTimer=setInterval(()=>{
    const elapsed=Date.now()-started
    if(elapsed>=durationMs){
      stopSpeaking(ctx)
      onDone?.()
      return
    }
    step++
    const open=Number((0.18+0.42*Math.abs(Math.sin(step*1.35))).toFixed(2))
    ctx.edit?.(s=>{
      s.head??={}
      s.head.expression={...(s.head.expression||{}),jawOpen:open,mouthOpen:open,mouthSmile:0.25}
      s.head.rawExpression={}
    },'drag',{panel:false})
  },95)

  try{
    if(typeof speechSynthesis!=='undefined'&&typeof SpeechSynthesisUtterance!=='undefined'){
      const utter=new SpeechSynthesisUtterance(clean)
      utter.lang=lang==='en'?'en-US':'tr-TR'
      const voices=speechSynthesis.getVoices?.()||[]
      const match=voices.find(v=>v.lang?.toLowerCase().startsWith(lang==='en'?'en':'tr'))
      if(match)utter.voice=match
      utter.onend=()=>{stopSpeaking(ctx);onDone?.()}
      utter.onerror=()=>{stopSpeaking(ctx);onDone?.()}
      speechSynthesis.speak(utter)
    }
  }catch{}
}
