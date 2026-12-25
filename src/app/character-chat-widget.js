import {getProfile} from './character-studio.js'
import {
  generateCharacterReply,
  loadLlmConfig,
  saveLlmConfig,
  speakReply,
  stopSpeaking,
  stopIdleAnimation,
  startIdleAnimation,
  setEmotion,
  getEmotion,
  getEmotionLabel,
  EMOTIONS
} from './character-chat.js'
import {attr,button,div,h,icon,info,span} from './ui.js'

const LABELS={
  tr:{
    open:'Konuştur',
    title:'Karakterle Konuş',
    subtitle:'Sesli yanıt ve canlı mimik',
    settings:'LLM ayarları',
    endpoint:'LLM Endpoint (isteğe bağlı)',
    model:'Model',
    apiKey:'API Anahtarı (yerel)',
    save:'Kaydet',
    saved:'LLM ayarları kaydedildi',
    empty:'Karakterine bir şey yazarak sohbeti başlat.',
    placeholder:'Bir şey yaz… (Enter gönderir)',
    send:'Gönder',
    stop:'Durdur',
    stopped:'Durduruldu',
    thinking:'Düşünüyor…',
    speakingLlm:'LLM yanıtı seslendiriliyor…',
    speakingLocal:'Yerel karakter yanıtı seslendiriliyor…',
    emotion:'Duygu',
    idleAnim:'Idle animasyonu',
    idleOn:'Açık',
    idleOff:'Kapalı',
    soundEffects:'Ses efektleri',
    soundOn:'Açık',
    soundOff:'Kapalı',
    voiceSpeed:'Konuşma hızı',
    normal:'Normal',
    fast:'Hızlı',
    slow:'Yavaş',
    volume:'Ses düzeyi',
    low:'Düşük',
    medium:'Orta',
    high:'Yüksek'
  },
  en:{
    open:'Talk',
    title:'Talk to Character',
    subtitle:'Spoken voice and live lip motion',
    settings:'LLM settings',
    endpoint:'LLM Endpoint (optional)',
    model:'Model',
    apiKey:'API Key (local)',
    save:'Save',
    saved:'LLM settings saved',
    empty:'Type a message to start talking with your character.',
    placeholder:'Say something… (Enter to send)',
    send:'Send',
    stop:'Stop',
    stopped:'Stopped',
    thinking:'Thinking…',
    speakingLlm:'Speaking LLM reply…',
    speakingLocal:'Speaking local persona reply…',
    emotion:'Emotion',
    idleAnim:'Idle animation',
    idleOn:'On',
    idleOff:'Off',
    soundEffects:'Sound effects',
    soundOn:'On',
    soundOff:'Off',
    voiceSpeed:'Speech speed',
    normal:'Normal',
    fast:'Fast',
    slow:'Slow',
    volume:'Volume',
    low:'Low',
    medium:'Medium',
    high:'High'
  }
}

export function mountCharacterChatWidget(ctx){
  document.querySelector('.char-chat-launcher')?.remove()

  let open=false
  let showSettings=false
  let showEmotionSettings=false
  let sending=false
  let statusText=''
  let idleEnabled=true
  let soundEnabled=true
  let voiceSpeed='normal'
  let voiceVolume='medium'
  const history=[]

  const root=div('char-chat-launcher')
  const panel=attr(div('char-chat-panel'),{
    role:'dialog',
    'aria-label':'Character chat'
  })
  panel.hidden=true

  const toggleBtn=attr(
    button('',()=>{open=!open;if(!open)stopSpeaking(ctx);render()},'MessageCircle','char-chat-bubble-btn'),
    {'aria-expanded':'false','aria-label':'Konuştur'}
  )

  const getLang=()=>getProfile(ctx.s).language==='en'?'en':'tr'

  function renderPanel(){
    const lang=getLang()
    const t=LABELS[lang]
    const profile=getProfile(ctx.s)
    const charName=profile.name||t.title

    toggleBtn.setAttribute('aria-expanded',String(open))
    toggleBtn.setAttribute('aria-label',t.open)
    toggleBtn.title=t.open
    root.classList.toggle('open',open)
    panel.hidden=!open
    if(!open)return

    const head=div('char-chat-head',
      div('char-chat-head-meta',
        div('char-chat-title-row',span('char-chat-dot'+(sending?' busy':'')),h('strong','',charName)),
        span('char-chat-sub',t.subtitle)
      ),
      div('char-chat-head-actions',
        button('',()=>{showSettings=!showSettings;showEmotionSettings=false;renderPanel()},'Settings','char-chat-icon-btn',t.settings),
        button('',()=>{showEmotionSettings=!showEmotionSettings;showSettings=false;renderPanel()},'Smile','char-chat-icon-btn',t.emotion),
        button('',()=>{open=false;stopSpeaking(ctx);renderPanel()},'X','char-chat-icon-btn','Close')
      )
    )

    const cfg=loadLlmConfig()
    const endpointInput=attr(h('input','studio-input'),{
      type:'text',
      value:cfg.endpoint||'',
      placeholder:'http://localhost:11434/v1/chat/completions',
      'aria-label':t.endpoint
    })
    const modelInput=attr(h('input','studio-input'),{
      type:'text',
      value:cfg.model||'gpt-4o-mini',
      placeholder:'gpt-4o-mini',
      'aria-label':t.model
    })
    const keyInput=attr(h('input','studio-input'),{
      type:'password',
      value:cfg.apiKey||'',
      placeholder:'sk-…',
      'aria-label':t.apiKey
    })
    
    // Emotion selection UI
    const emotionButtons = Object.entries(EMOTIONS).map(([key, emotionData])=>{
      const label = emotionData.label[lang]
      const isActive = getEmotion() === key
      return button(label, ()=>{
        setEmotion(key)
        if(open)startIdleAnimation(ctx, key)
        renderPanel()
      }, 'Smile', isActive ? 'char-chat-emotion-btn active' : 'char-chat-emotion-btn')
    })
    
    const settingsBox=showSettings
      ?div('char-chat-settings',
          div('studio-field',span('studio-label',t.endpoint),endpointInput),
          div('char-chat-cfg-row',
            div('studio-field',span('studio-label',t.model),modelInput),
            div('studio-field',span('studio-label',t.apiKey),keyInput)
          ),
          div('studio-actions',
            button(t.save,()=>{
              saveLlmConfig({
                endpoint:endpointInput.value.trim(),
                model:modelInput.value.trim()||'gpt-4o-mini',
                apiKey:keyInput.value.trim()
              })
              statusText=t.saved
              showSettings=false
              renderPanel()
            },'Save','primary small')
          )
        )
      :null

    const emotionSettingsBox=showEmotionSettings
      ?div('char-chat-emotion-settings',
          div('char-chat-emotion-grid', ...emotionButtons),
          div('char-chat-emotion-options',
            div('studio-field',
              span('studio-label', t.idleAnim),
              div('char-chat-toggle-group',
                button(t.idleOn, ()=>{idleEnabled=true;if(open)startIdleAnimation(ctx, getEmotion());renderPanel()}, idleEnabled?'char-chat-toggle active':'char-chat-toggle'),
                button(t.idleOff, ()=>{idleEnabled=false;stopIdleAnimation(ctx);renderPanel()}, !idleEnabled?'char-chat-toggle active':'char-chat-toggle')
              )
            ),
            div('studio-field',
              span('studio-label', t.voiceSpeed),
              div('char-chat-toggle-group',
                button(t.slow, ()=>{voiceSpeed='slow';renderPanel()}, voiceSpeed==='slow'?'char-chat-toggle active':'char-chat-toggle'),
                button(t.normal, ()=>{voiceSpeed='normal';renderPanel()}, voiceSpeed==='normal'?'char-chat-toggle active':'char-chat-toggle'),
                button(t.fast, ()=>{voiceSpeed='fast';renderPanel()}, voiceSpeed==='fast'?'char-chat-toggle active':'char-chat-toggle')
              )
            ),
            div('studio-field',
              span('studio-label', t.volume),
              div('char-chat-toggle-group',
                button(t.low, ()=>{voiceVolume='low';renderPanel()}, voiceVolume==='low'?'char-chat-toggle active':'char-chat-toggle'),
                button(t.medium, ()=>{voiceVolume='medium';renderPanel()}, voiceVolume==='medium'?'char-chat-toggle active':'char-chat-toggle'),
                button(t.high, ()=>{voiceVolume='high';renderPanel()}, voiceVolume==='high'?'char-chat-toggle active':'char-chat-toggle')
              )
            )
          )
        )
      :null

    const log=div('char-chat-log',
      ...(history.length
        ?history.map(m=>div('studio-chat-bubble '+(m.role==='assistant'?'bot':'user'),m.text))
        :[info(t.empty)])
    )

    const msgInput=attr(h('textarea','char-chat-input'),{
      rows:2,
      placeholder:t.placeholder,
      'aria-label':t.placeholder
    })

    const send=async()=>{
      if(sending)return
      const text=msgInput.value.trim()
      if(!text){msgInput.focus();return}
      sending=true
      statusText=t.thinking
      
      // Detect emotion from message
      const { speakReply } = await import('./character-chat.js')
      const detectedEmotion = speakReply.detectEmotionFromText ? speakReply.detectEmotionFromText(text, lang) : 'neutral'
      
      history.push({role:'user',text,emotion:detectedEmotion})
      renderPanel()
      try{
        const {reply,source,emotion:responseEmotion}=await generateCharacterReply(ctx,text,history)
        const finalEmotion = responseEmotion || detectedEmotion
        setEmotion(finalEmotion)
        
        if(reply){
          history.push({role:'assistant',text:reply,emotion:finalEmotion})
          speakReply(ctx,reply,{lang,emotion:finalEmotion,onDone:()=>{statusText='';if(open)statusEl.textContent=''}})
          statusText=source==='llm'?t.speakingLlm:t.speakingLocal
          
          // Start idle animation with the emotion from the response
          if(idleEnabled)startIdleAnimation(ctx, finalEmotion)
        }else{
          statusText=''
        }
      }catch(err){
        statusText=err?.message||'Error'
      }finally{
        sending=false
        renderPanel()
      }
    }

    msgInput.onkeydown=e=>{
      if(e.key==='Enter'&&!e.shiftKey){
        e.preventDefault()
        send()
      }
    }

    const sendBtn=button(t.send,send,'Sparkles','primary small')
    sendBtn.disabled=sending
    const stopBtn=button(t.stop,()=>{
      stopSpeaking(ctx)
      stopIdleAnimation(ctx)
      statusText=t.stopped
      statusEl.textContent=statusText
    },'','secondary small')

    const statusEl=div('char-chat-status',statusText)
    const compose=div('char-chat-compose',
      msgInput,
      div('char-chat-compose-actions',stopBtn,sendBtn)
    )

    panel.replaceChildren(head,showEmotionSettings?emotionSettingsBox:null,showSettings?settingsBox:null,log,statusEl,compose)
    log.scrollTop=log.scrollHeight
    if(!showSettings&&!showEmotionSettings&&!sending)setTimeout(()=>msgInput.focus(),0)
  }

  function render(){
    renderPanel()
  }

  root.append(panel,toggleBtn)
  document.body.append(root)
  render()
  
  // Start idle animation when widget is opened
  if(idleEnabled)startIdleAnimation(ctx, getEmotion())

  return {
    root,
    open:()=>{open=true;render();if(idleEnabled)startIdleAnimation(ctx, getEmotion())},
    close:()=>{open=false;stopSpeaking(ctx);stopIdleAnimation(ctx);render()},
    dispose:()=>{stopSpeaking(ctx);stopIdleAnimation(ctx);root.remove()}
  }
}
