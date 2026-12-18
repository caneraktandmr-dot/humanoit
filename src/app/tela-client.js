// Browser client for the optional local Tela server. Requests go through
// services/tela.mjs, so the saved API key never reaches the page.
const base='/api/tela'
const headers={'X-Humanoit':'tela'}

function requiredText(value,label){
  if(typeof value!=='string'||!value.trim())throw Error(label+' is required.')
  return value.trim()
}
function optionalText(value){
  return typeof value==='string'&&value.trim()?value.trim():undefined
}
function optionalSize(value){
  if(value===undefined||value===null||value==='')return undefined
  if(typeof value!=='string'||!/^\d{2,5}x\d{2,5}$/.test(value))throw Error('Size must look like 736x1024.')
  return value
}
function optionalInteger(value,label,min,max){
  if(value===undefined||value===null||value==='')return undefined
  const number=Number(value)
  if(!Number.isInteger(number)||number<min||number>max)
    throw Error(label+' must be a whole number from '+min+' to '+max+'.')
  return number
}

// Only documented tela serve fields are passed through. Unknown options
// are ignored instead of being forwarded to the server.
export function telaImageBody(options={}){
  const body={prompt:requiredText(options.prompt,'A prompt')}
  const size=optionalSize(options.size)
  const model=optionalText(options.model)
  const upscaler=optionalText(options.upscaler)
  if(size)body.size=size
  if(model)body.model=model
  if(upscaler)body.upscaler=upscaler
  if(options.responseFormat!==undefined){
    if(!['b64_json','url'].includes(options.responseFormat))
      throw Error('Response format must be b64_json or url.')
    body.response_format=options.responseFormat
  }
  for(const [key,min,max] of [['seed',0,4294967295],['steps',1,200],['n',1,10]]){
    const value=optionalInteger(options[key],key,min,max)
    if(value!==undefined)body[key]=value
  }
  return body
}

export function telaVideoBody(options={}){
  const body={prompt:requiredText(options.prompt,'A prompt')}
  const size=optionalSize(options.size)
  const audio=optionalText(options.audio)
  const model=optionalText(options.model)
  if(size)body.size=size
  if(audio)body.audio=audio
  if(model)body.model=model
  const frames=optionalInteger(options.frames,'frames',1,1000)
  const seed=optionalInteger(options.seed,'seed',0,4294967295)
  if(frames!==undefined)body.frames=frames
  if(seed!==undefined)body.seed=seed
  return body
}

async function request(path,init={}){
  const response=await fetch(base+path,{...init,
    headers:{...headers,...(init.body?{'Content-Type':'application/json'}:{})},
    cache:'no-store',redirect:'error'})
  const type=response.headers.get('content-type')||''
  const data=type.includes('application/json')?await response.json().catch(()=>null):null
  if(!response.ok)throw Error(data?.error?.message||data?.error||('Tela request failed ('+response.status+').'))
  return data
}

export const telaStatus=()=>request('/status')
export const telaImage=options=>request('/images',{method:'POST',body:JSON.stringify(telaImageBody(options))})
export const telaVideo=options=>request('/videos',{method:'POST',body:JSON.stringify(telaVideoBody(options))})
export const telaVideoStatus=id=>request('/videos/'+encodeURIComponent(requiredText(id,'A video id')))
