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
  applySnapshot,
  captureSnapshot,
  compareSnapshots,
  exportCharacterCard,
  extractPaletteFromFile,
  generateLineup,
  getSnapshots,
  importCharacterCard,
  importFormaReference
} from './studio-extensions.js'
import {applyUiLocale} from './locale-tr.js'
import {applyCharacterPrompt} from './prompt-sculpt.js'
import {attr,button,div,download,h,info,span} from './ui.js'

const EXTRA_LABELS={
  tr:{
    compare:'A/B Kıyas',
    image:'Görselden',
    lineup:'Lineup',
    bridge:'Köprü & Kart',
    saveA:'A olarak kaydet',
    saveB:'B olarak kaydet',
    loadA:'A yükle',
    loadB:'B yükle',
    noSlots:'Önce mevcut karakteri A veya B slotuna kaydet.',
    imageHint:'Bir portre veya referans görsel yükle; baskın ten, saç, göz ve dudak renkleri çıkarılıp güvenle uygulanır.',
    pickImage:'Görsel seç',
    applyPalette:'Renkleri uygula',
    lineupHint:'Aynı karakterden 3 farklı sürüm oluştur; önizleme puanlarına göre beğendiğini tek tıkla uygula.',
    rebuildLineup:'Yeniden üret',
    applyBtn:'Uygula',
    formaTitle:'Forma → Humanoit JSON köprüsü',
    formaHint:'Forma referans JSON’unu yapıştır veya dosya seç; poz, ışık, kamera açısı ve etiketler otomatik aktarılır.',
    formaApply:'Forma JSON aktar',
    cardTitle:'Karakter Kartı JSON dışa / içe aktarma',
    cardHint:'İsim, notlar, bağlantılar, ortam, görsel dil ve tüm karakter değerlerini tek .json dosyası olarak paylaş.',
    cardExport:'Kartı indir (.json)',
    cardImport:'Kart içe aktar (.json)',
    uiLocale:'Ana editör menü dili',
    uiTr:'Türkçe menü',
    uiEn:'English menu'
  },
  en:{
    compare:'A/B Compare',
    image:'From Image',
    lineup:'Lineup',
    bridge:'Bridge & Card',
    saveA:'Save to A',
    saveB:'Save to B',
    loadA:'Load A',
    loadB:'Load B',
    noSlots:'Save the current character into slot A or B first.',
    imageHint:'Upload a portrait or reference image to extract dominant skin, hair, eye, and lip tones safely.',
    pickImage:'Choose image',
    applyPalette:'Apply palette',
    lineupHint:'Generate 3 variations of the current character with harmony scores and apply your favorite.',
    rebuildLineup:'Regenerate',
    applyBtn:'Apply',
    formaTitle:'Forma → Humanoit JSON bridge',
    formaHint:'Paste a Forma reference JSON or choose a file to apply pose, lighting, angle, and tags.',
    formaApply:'Import Forma JSON',
    cardTitle:'Character Card JSON export / import',
    cardHint:'Share name, notes, connections, scene, visuals, and full character values as one portable .json file.',
    cardExport:'Download card (.json)',
    cardImport:'Import card (.json)',
    uiLocale:'Main editor menu language',
    uiTr:'Turkish menu',
    uiEn:'English menu'
  }
}

const tabOrder=['profile','harmony','compare','image','lineup','connections','visual','interact','culture','bridge']

export function openStudioDialog(ctx,initialTab='profile'){
  document.querySelector('.studio-suite-backdrop')?.remove()
  let activeTab=tabOrder.includes(initialTab)?initialTab:'profile'
  let notice=''
  let lastPalette=null
  let lineupItems=null

  const backdrop=div('prompt-sculpt-backdrop studio-suite-backdrop')
  const card=attr(div('prompt-sculpt-card studio-suite-card'),{
    role:'dialog',
    'aria-modal':'true',
    'aria-label':'Character Studio'
  })
  const close=()=>{backdrop.remove();window.removeEventListener('keydown',onKey)}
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
    const grid=div('studio-card-grid',...lineupItems.map(item=>{
      const cardEl=div('studio-choice studio-lineup-card',
        div('studio-choice-title',`${item.title} · ${item.harmony}/100`),
        div('studio-choice-note',item.summary),
        div('studio-mini-swatches',...item.swatches.map(hex=>attr(div('studio-mini-dot'),{style:`background:${hex}`}))),
        button(ext.applyBtn,async()=>{
          await applyLineupItem(ctx,item)
          flash(`${copy.applied}: ${item.title}`)
          render()
        },'Sparkles','primary small')
      )
      return cardEl
    }))
    return div('studio-section',
      info(ext.lineupHint),
      div('studio-actions',button(ext.rebuildLineup,()=>{lineupItems=generateLineup(ctx);render()},'RotateCcw','secondary small')),
      grid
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
        button(ext.cardImport,()=>cardFile.click(),'Upload','secondary small')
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
