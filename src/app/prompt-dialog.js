import {applyCharacterPrompt} from './prompt-sculpt.js'
import {randomizePanel} from './randomize-panel.js'
import {attr,button,div,h,info,span} from './ui.js'

const examples=[
  '172 cm uzun boylu, ince bel 61 cm, dalgalı bakır saçlı, yeşil gözlü, açık tenli çilli, gülümseyen, Heather kombini, sıcak ışık',
  '164 cm minyon, kıvrımlı, siyah küt saçlı, koyu gözlü, doğal dudaklı, Tour kombini, gece ışığı',
  'Atletik, geniş omuzlu, sarı at kuyruğu saçlı, mavi parlak gözlü, bronz tenli, kırmızı ruj, Midnight kombini, dramatik ışık'
]

export function openPromptDialog(ctx){
  document.querySelector('.prompt-sculpt-backdrop')?.remove()
  const backdrop=div('prompt-sculpt-backdrop')
  const card=attr(div('prompt-sculpt-card'),{role:'dialog','aria-modal':'true','aria-label':'Prompt ile karakter oluştur'})
  const close=()=>backdrop.remove()
  backdrop.onclick=e=>{if(e.target===backdrop)close()}
  const onKey=e=>{if(e.key==='Escape'){close();window.removeEventListener('keydown',onKey)}}
  window.addEventListener('keydown',onKey)

  const input=attr(h('textarea','prompt-sculpt-input'),{
    rows:4,
    placeholder:'Örn: 170 cm boy, ince bel 62 cm, dalgalı kestane saç, yeşil göz, açık ten çilli, gülümseyen ifade, Heather kombini, sıcak ışık…'
  })
  const result=div('prompt-sculpt-result')
  const status=info('Türkçe veya İngilizce ayrıntılı tarif yaz: boy/ölçüler, saç rengi ve kesimi, göz, kaş, ten, dudak, ifade, poz, kıyafet, ışık ve animasyon desteklenir. Geri almak için Undo (Ctrl+Z).')
  const applyBtn=button('Uygula',async()=>{
    const text=input.value.trim()
    if(!text){input.focus();return}
    applyBtn.disabled=true
    try{
      const {applied,message}=await applyCharacterPrompt(ctx,text)
      result.replaceChildren(
        div('prompt-sculpt-summary',message),
        ...(applied.length?[div('prompt-sculpt-tags',...applied.map(item=>span('prompt-sculpt-tag',item)))]:[])
      )
    }catch(e){ctx.error(e)}
    finally{applyBtn.disabled=false}
  },'Sparkles','primary')

  const randomizeBtn=button('Rastgele',async()=>{
    randomizeBtn.disabled=true
    try{
      await randomizePanel(ctx)
      result.replaceChildren(div('prompt-sculpt-summary',`Rastgele varyasyon uygulandı (${ctx.tab||'aktif panel'}). Geri almak için Undo (Ctrl+Z).`))
    }catch(e){ctx.error(e)}
    finally{randomizeBtn.disabled=false}
  },'Sparkles','secondary small','Aktif panel için dengeli bir rastgele varyasyon üretir.')

  const chips=div('prompt-sculpt-chips',...examples.map((text,i)=>
    button(`Örnek ${i+1}`,()=>{input.value=text;input.focus()},'','secondary small')
  ))

  card.append(
    div('prompt-sculpt-head',h('h3','','Prompt ile şekillendir'),button('Kapat',close,'X','link')),
    status,
    input,
    div('prompt-sculpt-actions',chips,div('prompt-sculpt-buttons',randomizeBtn,button('Temizle',()=>{input.value='';result.replaceChildren();input.focus()},'','secondary small'),applyBtn)),
    result
  )
  backdrop.append(card)
  document.body.append(backdrop)
  input.focus()
}
