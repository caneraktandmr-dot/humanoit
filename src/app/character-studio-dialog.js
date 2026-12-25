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
import {applyCharacterPrompt} from './prompt-sculpt.js'
import {attr,button,div,h,info,span} from './ui.js'

const tabOrder=['profile','harmony','connections','visual','interact','culture']

export function openStudioDialog(ctx,initialTab='profile'){
  document.querySelector('.studio-suite-backdrop')?.remove()
  let activeTab=tabOrder.includes(initialTab)?initialTab:'profile'
  let notice=''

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

  function renderHarmony(copy,lang){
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

  function renderConnections(copy,profile,lang){
    const envGrid=div('studio-card-grid compact',...ENVIRONMENTS.map(env=>{
      const btn=button(env.label[lang],()=>{
        applyEnvironment(ctx,env.id)
        flash(`${copy.applied}: ${env.label[lang]}`)
        render()
      },'','studio-choice'+(profile.environment===env.id?' active':''))
      return btn
    }))

    const linkName=attr(h('input','studio-input'),{type:'text',placeholder:copy.linkNamePlaceholder})
    const relSelect=h('select','studio-input')
    for(const r of RELATION_TYPES){
      relSelect.append(attr(h('option','',r.label[lang]),{value:r.id}))
    }
    const addBtn=button(copy.addLink,()=>{
      const name=linkName.value.trim()
      if(!name){linkName.focus();return}
      const next=[...profile.connections,{name,type:relSelect.value}]
      saveProfileFields(ctx,{connections:next})
      linkName.value=''
      render()
    },'','primary small')

    const links=profile.connections.length
      ?div('studio-list',...profile.connections.map((c,idx)=>{
          const rel=RELATION_TYPES.find(r=>r.id===c.type)?.label[lang]||c.type
          return div('studio-link-row',
            span('',`${c.name} · ${rel}`),
            button(copy.remove,()=>{
              const next=profile.connections.filter((_,i)=>i!==idx)
              saveProfileFields(ctx,{connections:next})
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
    const grid=div('studio-card-grid compact',...INTERACTIONS.map(act=>{
      return button(act.label[lang],async()=>{
        await applyInteraction(ctx,act.id)
        flash(`${copy.applied}: ${act.label[lang]}`)
        render()
      },'','studio-choice'+(profile.interaction===act.id?' active':''))
    }))
    return div('studio-section',info(copy.interactHint),grid)
  }

  function renderCulture(copy,profile,lang){
    const langBar=div('studio-actions',
      span('studio-label',copy.langLabel),
      button('Türkçe',()=>{saveProfileFields(ctx,{language:'tr'});render()},'','secondary small'+(lang==='tr'?' active':'')),
      button('English',()=>{saveProfileFields(ctx,{language:'en'});render()},'','secondary small'+(lang==='en'?' active':''))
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
    return div('studio-section',info(copy.cultureHint),langBar,grid)
  }

  function render(){
    const profile=getProfile(ctx.s)
    const lang=profile.language==='en'?'en':'tr'
    const copy=STUDIO_COPY[lang]

    head.replaceChildren(h('h3','',copy.title),button(copy.close,close,'X','link'))
    sub.replaceChildren(info(copy.subtitle))
    tabBar.replaceChildren(...tabOrder.map(id=>
      button(copy.tabs[id],()=>{activeTab=id;render()},'','studio-tab'+(activeTab===id?' active':''))
    ))

    const content=activeTab==='profile'?renderProfile(copy,profile,lang)
      :activeTab==='harmony'?renderHarmony(copy,lang)
      :activeTab==='connections'?renderConnections(copy,profile,lang)
      :activeTab==='visual'?renderVisual(copy,profile,lang)
      :activeTab==='interact'?renderInteract(copy,profile,lang)
      :renderCulture(copy,profile,lang)
    body.replaceChildren(content)
    toast.textContent=notice
    toast.hidden=!notice
  }

  card.append(head,sub,tabBar,body,toast)
  backdrop.append(card)
  document.body.append(backdrop)
  render()
}
