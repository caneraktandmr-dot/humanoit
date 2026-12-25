import {
  ARCHETYPES,
  CULTURE_CONTEXTS,
  ENVIRONMENTS,
  INTERACTIONS,
  RELATION_TYPES,
  STUDIO_COPY,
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
} from './character-studio.js'
import {
  applyExtractedPalette,
  applyLineupItem,
  applyRecipe,
  applySnapshot,
  buildShareBundle,
  captureLineupPreviews,
  captureSnapshot,
  compareSnapshots,
  deleteRecipe,
  exportCharacterCard,
  extractPaletteFromFile,
  generateLineup,
  getSnapshots,
  importCharacterCard,
  importFormaReference,
  listRecipes,
  saveRecipe
} from './studio-extensions.js'
import {
  generateCharacterReply,
  loadLlmConfig,
  saveLlmConfig,
  speakReply,
  stopSpeaking
} from './character-chat.js'
import {applyUiLocale} from './locale-tr.js'
import {applyCharacterPrompt} from './prompt-sculpt.js'
import {attr,button,div,download,h,info,span} from './ui.js'

const EXTRA_LABELS={
  tr:{
    compare:'A/B Kıyas',
    image:'Görselden',
    lineup:'Lineup',
    recipes:'Tarifler',
    chat:'Konuştur',
    bridge:'Köprü & Kart',
    saveA:'A olarak kaydet',
    saveB:'B olarak kaydet',
    loadA:'A yükle',
    loadB:'B yükle',
    noSlots:'Önce mevcut karakteri A veya B slotuna kaydet.',
    imageHint:'Bir portre veya referans görsel yükle; baskın ten, saç, göz ve dudak renkleri çıkarılıp güvenle uygulanır.',
    pickImage:'Görsel seç',
    applyPalette:'Renkleri uygula',
    lineupHint:'Aynı karakterden 3 farklı sürüm oluştur; istersen 3D Önizle ile her birinin gerçek sahne karesini çek.',
    rebuildLineup:'Yeniden üret',
    renderLineup:'3D Önizle',
    applyBtn:'Uygula',
    recipesHint:'Sık kullandığın prompt tariflerini isim vererek sakla ve tek tıkla geri çağır.',
    recipeName:'Tarif adı',
    recipePrompt:'Prompt metni',
    recipeSave:'Tarifi kaydet',
    noRecipes:'Henüz kayıtlı tarif yok.',
    chatHint:'Karakterinle sohbet et; sesli yanıt ve canlı yüz mimiği otomatik tetiklenir. İstersen kendi OpenAI-uyumlu LLM adresini (ör. Ollama / OpenAI) bağlayabilirsin.',
    chatPlaceholder:'Karaktere bir şey yaz…',
    chatSend:'Gönder & Konuştur',
    chatStop:'Durdur',
    llmEndpoint:'LLM Endpoint (isteğe bağlı)',
    llmModel:'Model',
    llmKey:'API Anahtarı (yerel)',
    llmSave:'Ayarları kaydet',
    formaTitle:'Forma → Humanoit JSON köprüsü',
    formaHint:'Forma referans JSON’unu yapıştır veya dosya seç; poz, ışık, kamera açısı ve etiketler otomatik aktarılır.',
    formaApply:'Forma JSON aktar',
    cardTitle:'Karakter Kartı & Paylaşım Paketi',
    cardHint:'İsim, notlar, bağlantılar, ortam, görsel dil ve tüm karakter değerlerini .json kartı veya .zip paylaşım paketi (JSON + CSV + PNG) olarak indir.',
    cardExport:'Kartı indir (.json)',
    cardImport:'Kart içe aktar (.json)',
    bundleExport:'Paylaşım paketi (.zip)',
    uiLocale:'Ana editör menü dili',
    uiTr:'Türkçe menü',
    uiEn:'English menu'
  },
  en:{
    compare:'A/B Compare',
    image:'From Image',
    lineup:'Lineup',
    recipes:'Recipes',
    chat:'Talk (LLM)',
    bridge:'Bridge & Card',
    saveA:'Save to A',
    saveB:'Save to B',
    loadA:'Load A',
    loadB:'Load B',
    noSlots:'Save the current character into slot A or B first.',
    imageHint:'Upload a portrait or reference image to extract dominant skin, hair, eye, and lip tones safely.',
    pickImage:'Choose image',
    applyPalette:'Apply palette',
    lineupHint:'Generate 3 variations of the current character; click 3D Preview to capture real rendered thumbnails.',
    rebuildLineup:'Regenerate',
    renderLineup:'3D Preview',
    applyBtn:'Apply',
    recipesHint:'Save your favorite prompts as named recipes and reuse them in one click.',
    recipeName:'Recipe name',
    recipePrompt:'Prompt text',
    recipeSave:'Save recipe',
    noRecipes:'No saved recipes yet.',
    chatHint:'Chat with your character with spoken voice and live lip motion. Optionally connect any OpenAI-compatible LLM endpoint (e.g. Ollama / OpenAI).',
    chatPlaceholder:'Say something to your character…',
    chatSend:'Send & Speak',
    chatStop:'Stop',
    llmEndpoint:'LLM Endpoint (optional)',
    llmModel:'Model',
    llmKey:'API Key (local)',
    llmSave:'Save settings',
    formaTitle:'Forma → Humanoit JSON bridge',
    formaHint:'Paste a Forma reference JSON or choose a file to apply pose, lighting, angle, and tags.',
    formaApply:'Import Forma JSON',
    cardTitle:'Character Card & Share Bundle',
    cardHint:'Download as a portable .json card or full .zip share bundle (JSON + measurements CSV + preview PNG).',
    cardExport:'Download card (.json)',
    cardImport:'Import card (.json)',
    bundleExport:'Share bundle (.zip)',
    uiLocale:'Main editor menu language',
    uiTr:'Turkish menu',
    uiEn:'English menu'
  }
}

const tabOrder=['profile','harmony','compare','image','lineup','recipes','chat','connections','visual','interact','culture','bridge']

export function openStudioDialog(ctx,initialTab='profile'){
  document.querySelector('.studio-suite-backdrop')?.remove()
  let activeTab=tabOrder.includes(initialTab)?initialTab:'profile'
  let notice=''
  let lastPalette=null
  let lineupItems=null
  const chatHistory=[]

  const backdrop=div('prompt-sculpt-backdrop studio-suite-backdrop')
  const card=attr(div('prompt-sculpt-card studio-suite-card'),{
    role:'dialog',
    'aria-modal':'true',
    'aria-label':'Character Studio'
  })
  const close=()=>{stopSpeaking(ctx);backdrop.remove();window.removeEventListener('keydown',onKey)}
  backdrop.onclick=e=>{if(e.target===backdrop)close()}
  const onKey=e=>{if(e.key==='Escape')close()}
  window.addEventListener('keydown',onKey)

  const head=div('prompt-sculpt-head')
  const sub=div('studio-suite-subtitle')
  const tabBar=div('studio-suite-tabs')
  const body=div('studio-suite-body')
  const toast=div('studio-suite-toast')

  const flash=msg=>{
    notice=msg
    toast.textContent=msg
    toast.hidden=!msg
    ctx.notify?.(msg)
  }

  function renderProfile(copy,profile,lang){
    const nameInput=attr(h('input','studio-input'),{type:'text',value:profile.name,placeholder:copy.namePlaceholder})
    const notesInput=attr(h('textarea','prompt-sculpt-input studio-notes'),{rows:2,placeholder:copy.notesPlaceholder})
    notesInput.value=profile.notes

    const saveBtn=button(copy.saveProfile,()=>{
      saveProfileFields(ctx,{name:nameInput.value.trim(),notes:notesInput.value.trim()})
      flash(`${copy.applied}: ${nameInput.value.trim()||copy.tabs.profile}`)
    },'Save','secondary small')

    const promptBtn=button(copy.generatePrompt,async()=>{
      const text=buildPromptFromProfile(ctx.s)
      const res=await applyCharacterPrompt(ctx,text)
      flash(res.message)
    },'Sparkles','primary small')

    const grid=div('studio-card-grid',...ARCHETYPES.map(arch=>{
      const active=profile.archetype===arch.id
      return button('',async()=>{
        const res=await applyArchetype(ctx,arch.id)
        flash(`${arch.label[lang]} · ${res?.applied?.length||0}`)
        render()
      },'','studio-choice'+(active?' active':''))
    }))
    Array.from(grid.children).forEach((el,i)=>{
      const arch=ARCHETYPES[i]
      el.replaceChildren(
        div('studio-choice-title',arch.label[lang]),
        div('studio-choice-note',arch.summary[lang]),
        div('prompt-sculpt-tags',...arch.traits.map(t=>span('prompt-sculpt-tag',t)))
      )
    })

    return div('studio-section',
      div('studio-row',
        div('studio-field',span('studio-label',copy.nameLabel),nameInput),
        div('studio-field',span('studio-label',copy.notesLabel),notesInput)
      ),
      div('studio-actions',saveBtn,promptBtn),
      grid
    )
  }

  function renderHarmony(copy){
    const report=predictHarmony(ctx)
    const meter=(label,score)=>div('studio-meter',
      div('studio-meter-head',span('',label),span('studio-score',`${score}/100`)),
      div('studio-meter-track',attr(div('studio-meter-fill'),{style:`width:${score}%`}))
    )
    const list=report.suggestions.length
      ?div('studio-list',...report.suggestions.map(item=>div('studio-list-item',item.label)))
      :info(copy.noSuggestions)
    const applyBtn=button(copy.applyHarmony,()=>{
      const {applied}=applyHarmonySuggestions(ctx,report.suggestions)
      flash(`${copy.applied}: ${applied}`)
      render()
    },'Sparkles','primary small')
    applyBtn.disabled=!report.suggestions.length
    const refreshBtn=button(copy.refreshHarmony,()=>render(),'RotateCcw','secondary small')

    return div('studio-section',
      div('studio-meters',
        meter(copy.overallScore,report.overall),
        meter(copy.bodyScore,report.bodyScore),
        meter(copy.paletteScore,report.paletteScore),
        meter(copy.styleScore,report.styleScore)
      ),
      span('studio-label',copy.suggestionsTitle),
      list,
      div('studio-actions',refreshBtn,applyBtn)
    )
  }

  function renderCompare(copy,ext){
    const slots=getSnapshots()
    const rows=compareSnapshots(slots.A,slots.B)
    const loadA=button(ext.loadA,()=>{applySnapshot(ctx,'A');flash(`${copy.applied}: A`);render()},'','secondary small')
    const loadB=button(ext.loadB,()=>{applySnapshot(ctx,'B');flash(`${copy.applied}: B`);render()},'','secondary small')
    loadA.disabled=!slots.A
    loadB.disabled=!slots.B

    const table=rows.length
      ?div('studio-ab-table',
          div('studio-ab-row studio-ab-head',span('','Özellik'),span('',slots.A?`Slot A (${slots.A.label})`:'Slot A'),span('',slots.B?`Slot B (${slots.B.label})`:'Slot B')),
          ...rows.map(r=>div('studio-ab-row'+(r.changed?' changed':''),span('',r.label),span('',r.a),span('',r.b)))
        )
      :info(ext.noSlots)

    return div('studio-section',
      div('studio-actions',
        button(ext.saveA,()=>{captureSnapshot(ctx,'A');flash(`${copy.applied}: Slot A`);render()},'Save','primary small'),
        button(ext.saveB,()=>{captureSnapshot(ctx,'B');flash(`${copy.applied}: Slot B`);render()},'Save','primary small'),
        loadA,
        loadB
      ),
      table
    )
  }

  function renderImage(copy,ext){
    const fileInput=attr(h('input',''),{type:'file',accept:'image/*',hidden:true})
    fileInput.onchange=async()=>{
      const file=fileInput.files?.[0]
      if(!file)return
      try{
        lastPalette=await extractPaletteFromFile(file)
        flash(`${copy.applied}: ${file.name}`)
        render()
      }catch(e){flash(e.message)}
    }
    const swatchRow=lastPalette
      ?div('studio-swatch-grid',
          ...[['Ten / Skin',lastPalette.skin],['Saç / Hair',lastPalette.hair],['Göz / Eye',lastPalette.eye],['Dudak / Lip',lastPalette.lip]].map(([lbl,hex])=>
            div('studio-swatch-card',attr(div('studio-swatch-dot'),{style:`background:${hex}`}),span('',lbl),span('studio-score',hex))
          )
        )
      :null
    const applyBtn=button(ext.applyPalette,()=>{
      if(!lastPalette)return
      applyExtractedPalette(ctx,lastPalette)
      flash(copy.applied)
    },'Sparkles','primary small')
    applyBtn.disabled=!lastPalette

    return div('studio-section',
      info(ext.imageHint),
      fileInput,
      div('studio-actions',button(ext.pickImage,()=>fileInput.click(),'Image','secondary small'),applyBtn),
      ...(swatchRow?[swatchRow]:[])
    )
  }

  function renderLineup(copy,ext){
    if(!lineupItems)lineupItems=generateLineup(ctx)
    const previewBtn=button(ext.renderLineup,async()=>{
      previewBtn.disabled=true
      try{
        lineupItems=await captureLineupPreviews(ctx,lineupItems)
        flash(`${copy.applied}: ${ext.renderLineup}`)
        render()
      }catch(e){flash(e.message)}
      finally{previewBtn.disabled=false}
    },'Camera','primary small')

    const grid=div('studio-card-grid',...lineupItems.map(item=>{
      const cardChildren=[
        ...(item.thumb?[attr(h('img','studio-lineup-thumb'),{src:item.thumb,alt:item.title})]:[]),
        div('studio-choice-title',`${item.title} · ${item.harmony}/100`),
        div('studio-choice-note',item.summary),
        div('studio-mini-swatches',...item.swatches.map(hex=>attr(div('studio-mini-dot'),{style:`background:${hex}`}))),
        button(ext.applyBtn,async()=>{
          await applyLineupItem(ctx,item)
          flash(`${copy.applied}: ${item.title}`)
          render()
        },'Sparkles','primary small')
      ]
      return div('studio-choice studio-lineup-card',...cardChildren)
    }))
    return div('studio-section',
      info(ext.lineupHint),
      div('studio-actions',button(ext.rebuildLineup,()=>{lineupItems=generateLineup(ctx);render()},'RotateCcw','secondary small'),previewBtn),
      grid
    )
  }

  function renderRecipes(copy,ext){
    const nameInput=attr(h('input','studio-input'),{type:'text',placeholder:ext.recipeName})
    const promptInput=attr(h('textarea','prompt-sculpt-input studio-notes'),{rows:2,placeholder:ext.recipePrompt})
    const list=listRecipes()
    const saveBtn=button(ext.recipeSave,()=>{
      try{
        saveRecipe(nameInput.value,promptInput.value)
        nameInput.value='';promptInput.value=''
        flash(copy.applied)
        render()
      }catch(e){flash(e.message)}
    },'Save','primary small')

    const items=list.length
      ?div('studio-list',...list.map(r=>
          div('studio-link-row',
            div('studio-recipe-meta',span('studio-choice-title',r.name),div('studio-choice-note',r.prompt)),
            div('studio-actions',
              button(ext.applyBtn,async()=>{
                const res=await applyRecipe(ctx,r)
                flash(res.message)
              },'Sparkles','secondary small'),
              button(copy.remove,()=>{deleteRecipe(r.id);render()},'','link small')
            )
          )
        ))
      :info(ext.noRecipes)

    return div('studio-section',
      info(ext.recipesHint),
      div('studio-row',
        div('studio-field',span('studio-label',ext.recipeName),nameInput),
        div('studio-field',span('studio-label',ext.recipePrompt),promptInput)
      ),
      div('studio-actions',saveBtn),
      items
    )
  }

  function renderChat(copy,ext,lang){
    const cfg=loadLlmConfig()
    const endpointInput=attr(h('input','studio-input'),{type:'text',value:cfg.endpoint||'',placeholder:'http://localhost:11434/v1/chat/completions'})
    const modelInput=attr(h('input','studio-input'),{type:'text',value:cfg.model||'gpt-4o-mini',placeholder:'gpt-4o-mini'})
    const keyInput=attr(h('input','studio-input'),{type:'password',value:cfg.apiKey||'',placeholder:'sk-… (opsiyonel)'})
    const log=div('studio-chat-log',...chatHistory.map(m=>
      div('studio-chat-bubble '+(m.role==='assistant'?'bot':'user'),m.text)
    ))
    const msgInput=attr(h('textarea','prompt-sculpt-input studio-notes'),{rows:2,placeholder:ext.chatPlaceholder})

    const sendBtn=button(ext.chatSend,async()=>{
      const text=msgInput.value.trim()
      if(!text){msgInput.focus();return}
      sendBtn.disabled=true
      msgInput.value=''
      chatHistory.push({role:'user',text})
      try{
        const {reply,source}=await generateCharacterReply(ctx,text,chatHistory)
        if(reply){
          chatHistory.push({role:'assistant',text:reply})
          speakReply(ctx,reply,{lang})
          flash(source==='llm'?'LLM yanıtı seslendiriliyor…':'Yerel karakter yanıtı seslendiriliyor…')
        }
        render()
      }catch(e){flash(e.message)}
      finally{sendBtn.disabled=false}
    },'Sparkles','primary small')

    return div('studio-section',
      info(ext.chatHint),
      div('studio-chat-cfg',
        div('studio-field',span('studio-label',ext.llmEndpoint),endpointInput),
        div('studio-field',span('studio-label',ext.llmModel),modelInput),
        div('studio-field',span('studio-label',ext.llmKey),keyInput)
      ),
      div('studio-actions',
        button(ext.llmSave,()=>{
          saveLlmConfig({endpoint:endpointInput.value.trim(),model:modelInput.value.trim()||'gpt-4o-mini',apiKey:keyInput.value.trim()})
          flash(`${copy.applied}: LLM`)
        },'Save','secondary small')
      ),
      log,
      msgInput,
      div('studio-actions',sendBtn,button(ext.chatStop,()=>{stopSpeaking(ctx);flash('Durduruldu')},'','secondary small'))
    )
  }

  function renderConnections(copy,profile,lang){
    const envGrid=div('studio-card-grid compact',...ENVIRONMENTS.map(env=>
      button(env.label[lang],()=>{
        applyEnvironment(ctx,env.id)
        flash(`${copy.applied}: ${env.label[lang]}`)
        render()
      },'','studio-choice'+(profile.environment===env.id?' active':''))
    ))

    const linkName=attr(h('input','studio-input'),{type:'text',placeholder:copy.linkNamePlaceholder})
    const relSelect=h('select','studio-input')
    for(const r of RELATION_TYPES){
      relSelect.append(attr(h('option','',r.label[lang]),{value:r.id}))
    }
    const addBtn=button(copy.addLink,()=>{
      const name=linkName.value.trim()
      if(!name){linkName.focus();return}
      saveProfileFields(ctx,{connections:[...profile.connections,{name,type:relSelect.value}]})
      linkName.value=''
      render()
    },'','primary small')

    const links=profile.connections.length
      ?div('studio-list',...profile.connections.map((c,idx)=>{
          const rel=RELATION_TYPES.find(r=>r.id===c.type)?.label[lang]||c.type
          return div('studio-link-row',
            span('',`${c.name} · ${rel}`),
            button(copy.remove,()=>{
              saveProfileFields(ctx,{connections:profile.connections.filter((_,i)=>i!==idx)})
              render()
            },'','link small')
          )
        }))
      :info(copy.noLinks)

    return div('studio-section',
      span('studio-label',copy.envLabel),
      envGrid,
      div('studio-link-add',linkName,relSelect,addBtn),
      links
    )
  }

  function renderVisual(copy,profile,lang){
    const grid=div('studio-card-grid',...VISUAL_PRESETS.map(v=>{
      const btn=button('',()=>{
        applyVisualPreset(ctx,v.id)
        flash(`${copy.applied}: ${v.label[lang]}`)
        render()
      },'','studio-choice'+(profile.visualLanguage===v.id?' active':''))
      btn.replaceChildren(
        div('studio-choice-title',v.label[lang]),
        div('studio-choice-note',v.note[lang])
      )
      return btn
    }))
    return div('studio-section',info(copy.visualHint),grid)
  }

  function renderInteract(copy,profile,lang){
    const grid=div('studio-card-grid compact',...INTERACTIONS.map(act=>
      button(act.label[lang],async()=>{
        await applyInteraction(ctx,act.id)
        flash(`${copy.applied}: ${act.label[lang]}`)
        render()
      },'','studio-choice'+(profile.interaction===act.id?' active':''))
    ))
    return div('studio-section',info(copy.interactHint),grid)
  }

  function renderCulture(copy,ext,profile,lang){
    const langBar=div('studio-actions',
      span('studio-label',copy.langLabel),
      button('Türkçe',()=>{saveProfileFields(ctx,{language:'tr'});render()},'','secondary small'+(lang==='tr'?' active':'')),
      button('English',()=>{saveProfileFields(ctx,{language:'en'});render()},'','secondary small'+(lang==='en'?' active':''))
    )
    const uiLangBar=div('studio-actions',
      span('studio-label',ext.uiLocale),
      button(ext.uiTr,()=>{applyUiLocale('tr');flash(`${copy.applied}: TR`)},'','secondary small'),
      button(ext.uiEn,()=>{applyUiLocale('en');flash(`${copy.applied}: EN`)},'','secondary small')
    )
    const grid=div('studio-card-grid',...CULTURE_CONTEXTS.map(c=>{
      const btn=button('',()=>{
        applyCultureContext(ctx,c.id)
        flash(`${copy.applied}: ${c.label[lang]}`)
        render()
      },'','studio-choice'+(profile.culture===c.id?' active':''))
      btn.replaceChildren(
        div('studio-choice-title',c.label[lang]),
        div('studio-choice-note',c.note[lang])
      )
      return btn
    }))
    return div('studio-section',info(copy.cultureHint),langBar,uiLangBar,grid)
  }

  function renderBridge(copy,ext){
    const jsonInput=attr(h('textarea','prompt-sculpt-input studio-notes'),{
      rows:4,
      placeholder:'{"title":"Studio portrait","angle":"close-up","lighting":"warm","tags":["wavy","copper","smile"]}'
    })
    const formaFile=attr(h('input',''),{type:'file',accept:'.json,application/json',hidden:true})
    formaFile.onchange=async()=>{
      const file=formaFile.files?.[0]
      if(!file)return
      try{
        const text=await file.text()
        const res=await importFormaReference(ctx,text)
        flash(`${copy.applied}: ${res.title} (${res.applied.length})`)
      }catch(e){flash(e.message)}
    }

    const cardFile=attr(h('input',''),{type:'file',accept:'.json,application/json',hidden:true})
    cardFile.onchange=async()=>{
      const file=cardFile.files?.[0]
      if(!file)return
      try{
        const text=await file.text()
        const cardData=importCharacterCard(ctx,text)
        flash(`${copy.applied}: ${cardData.profile?.name||'Card'}`)
        render()
      }catch(e){flash(e.message)}
    }

    return div('studio-section',
      span('studio-label',ext.formaTitle),
      info(ext.formaHint),
      jsonInput,
      formaFile,
      div('studio-actions',
        button(ext.formaApply,async()=>{
          if(!jsonInput.value.trim()){jsonInput.focus();return}
          try{
            const res=await importFormaReference(ctx,jsonInput.value.trim())
            flash(`${copy.applied}: ${res.title} (${res.applied.length})`)
          }catch(e){flash(e.message)}
        },'Sparkles','primary small'),
        button('JSON dosya',()=>formaFile.click(),'Upload','secondary small')
      ),
      span('studio-label',ext.cardTitle),
      info(ext.cardHint),
      cardFile,
      div('studio-actions',
        button(ext.cardExport,()=>{
          const data=exportCharacterCard(ctx)
          const slug=(data.profile?.name||'character').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'character'
          download(JSON.stringify(data,null,2),`${slug}-card.json`,'application/json')
          flash(`${copy.applied}: ${slug}-card.json`)
        },'Download','secondary small'),
        button(ext.cardImport,()=>cardFile.click(),'Upload','secondary small'),
        button(ext.bundleExport,async()=>{
          try{
            const bundle=await buildShareBundle(ctx)
            download(bundle.bytes,bundle.filename,'application/zip')
            flash(`${copy.applied}: ${bundle.filename} (${bundle.included.join(', ')})`)
          }catch(e){flash(e.message)}
        },'Download','primary small')
      )
    )
  }

  function render(){
    const profile=getProfile(ctx.s)
    const lang=profile.language==='en'?'en':'tr'
    const copy=STUDIO_COPY[lang]
    const ext=EXTRA_LABELS[lang]
    const tabLabel=id=>copy.tabs[id]||ext[id]||id

    head.replaceChildren(h('h3','',copy.title),button(copy.close,close,'X','link'))
    sub.replaceChildren(info(copy.subtitle))
    tabBar.replaceChildren(...tabOrder.map(id=>
      button(tabLabel(id),()=>{activeTab=id;render()},'','studio-tab'+(activeTab===id?' active':''))
    ))

    const content=activeTab==='profile'?renderProfile(copy,profile,lang)
      :activeTab==='harmony'?renderHarmony(copy)
      :activeTab==='compare'?renderCompare(copy,ext)
      :activeTab==='image'?renderImage(copy,ext)
      :activeTab==='lineup'?renderLineup(copy,ext)
      :activeTab==='recipes'?renderRecipes(copy,ext)
      :activeTab==='chat'?renderChat(copy,ext,lang)
      :activeTab==='connections'?renderConnections(copy,profile,lang)
      :activeTab==='visual'?renderVisual(copy,profile,lang)
      :activeTab==='interact'?renderInteract(copy,profile,lang)
      :activeTab==='culture'?renderCulture(copy,ext,profile,lang)
      :renderBridge(copy,ext)
    body.replaceChildren(content)
    toast.textContent=notice
    toast.hidden=!notice
  }

  card.append(head,sub,tabBar,body,toast)
  backdrop.append(card)
  document.body.append(backdrop)
  render()
}
