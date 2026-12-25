// Lightweight runtime TR/EN label switcher for top-level editor tabs and chrome.
// Preserves original English text in data-i18n-en so switching back is exact.
const TR_MAP=Object.freeze({
  Body:'Vücut',
  Face:'Yüz',
  Eyes:'Gözler',
  Hair:'Saç',
  Hands:'Eller',
  Feet:'Ayaklar',
  Style:'Stil',
  Clothing:'Kıyafet',
  Pose:'Poz',
  Dynamics:'Dinamik',
  Animation:'Animasyon',
  Presets:'Hazırlar',
  'Reset all':'Tümünü sıfırla',
  Prompt:'Prompt',
  Studio:'Stüdyo',
  Randomize:'Rastgele',
  Save:'Kaydet',
  'Fit body':'Vücudu sığdır',
  'Frame both eyes':'İki gözü odakla'
})

const STORAGE_KEY='humanoit.ui.locale'

export function getUiLocale(){
  try{return localStorage.getItem(STORAGE_KEY)==='tr'?'tr':'en'}catch{return 'en'}
}

export function applyUiLocale(locale='en',root=typeof document!=='undefined'?document:null){
  const next=locale==='tr'?'tr':'en'
  try{if(typeof localStorage!=='undefined')localStorage.setItem(STORAGE_KEY,next)}catch{}
  if(!root?.querySelectorAll)return next
  root.documentElement?.setAttribute?.('data-ui-locale',next)
  const nodes=root.querySelectorAll('.nav button, .checkpoint button, .rail-footer button, .rail-title h2')
  for(const el of nodes){
    const walker=root.createTreeWalker?.(el,4 /* NodeFilter.SHOW_TEXT */)
    if(!walker)continue
    let node
    while((node=walker.nextNode())){
      const trimmed=node.nodeValue.trim()
      if(!trimmed)continue
      if(next==='tr'){
        const mapped=TR_MAP[trimmed]
        if(mapped){
          if(!el.dataset.i18nOrig)el.dataset.i18nOrig=trimmed
          node.nodeValue=node.nodeValue.replace(trimmed,mapped)
        }
      }else if(el.dataset.i18nOrig){
        const trVal=TR_MAP[el.dataset.i18nOrig]
        if(trVal&&trimmed===trVal){
          node.nodeValue=node.nodeValue.replace(trVal,el.dataset.i18nOrig)
        }
      }
    }
  }
  return next
}
