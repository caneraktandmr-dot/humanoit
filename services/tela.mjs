import {keyStore} from './api-keys.mjs'

// Optional bridge to a local Tela inference server (integrations/tela).
// Tela listens on loopback only by default. The API key stays on this
// machine: the browser sends no key and never sees the saved one.
const defaultOrigin='http://127.0.0.1:8765'
const bodyLimit=1<<20
const localHost=/^(127\.0\.0\.1|localhost|\[::1\])(:\d{1,5})?$/i

function settings(store){
  const data=store.read()
  return {enabled:store.status().telaEnabled!==false,key:data.tela}
}

async function forward(res,origin,path,{key,body,method='GET'}={}){
  const response=await fetch(origin+path,{
    method,
    headers:{...(body!==undefined?{'Content-Type':'application/json'}:{}),...(key?{Authorization:'Bearer '+key}:{})},
    body,
    signal:AbortSignal.timeout(120000)
  })
  res.statusCode=response.status
  res.setHeader('Content-Type',response.headers.get('content-type')||'application/json')
  res.end(Buffer.from(await response.arrayBuffer()))
}

export function telaMiddleware(store=keyStore(),origin=defaultOrigin){
  return async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Type','application/json')
    const fail=(code,error)=>{res.statusCode=code;res.end(JSON.stringify({error}))}
    const {host}=req.headers,requestOrigin=req.headers.origin
    // The custom header forces a CORS preflight, so another site cannot
    // spend GPU time on this machine with a simple form post.
    const isLocal=localHost.test(host||'')&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
    const sameOrigin=requestOrigin===(req.socket.encrypted?'https://':'http://')+host
    if(!isLocal||req.headers['x-humanoit']!=='tela'||(!sameOrigin&&(requestOrigin||req.method!=='GET')))
      return fail(403,'Local editor access only.')
    const {enabled,key}=settings(store)
    const path=req.url||'/'
    try{
      if(req.method==='GET'&&path==='/status'){
        try{
          const response=await fetch(origin+'/health',{signal:AbortSignal.timeout(3000)})
          const health=await response.json().catch(()=>null)
          return res.end(JSON.stringify({available:response.ok,enabled,
            ...(enabled?{}:{error:'Tela is turned off in Settings.'}),health}))
        }catch{
          return res.end(JSON.stringify({available:false,enabled,error:'Tela server is not running at '+origin+'.'}))
        }
      }
      if(!enabled)return fail(403,'Tela is turned off in Settings.')
      async function readBody(){
        const chunks=[]
        let size=0
        for await(const chunk of req){
          size+=chunk.length
          if(size>bodyLimit)return fail(413,'Request too large.')
          chunks.push(chunk)
        }
        try{return JSON.parse(Buffer.concat(chunks))}catch{return fail(400,'Invalid JSON.')}
      }
      if(req.method==='POST'&&(path==='/images'||path==='/videos')){
        const body=await readBody()
        if(body===undefined)return
        return await forward(res,origin,path==='/images'?'/v1/images/generations':'/v1/videos',
          {method:'POST',key,body:JSON.stringify(body)})
      }
      const video=/^\/videos\/([A-Za-z0-9_-]+)(\/content)?$/.exec(path)
      if(req.method==='GET'&&video)
        return await forward(res,origin,'/v1/videos/'+video[1]+(video[2]||''),{key})
      return fail(404,'Unknown Tela request.')
    }catch{
      return fail(502,'Tela server is not reachable at '+origin+'. Start it with tela serve.')
    }
  }
}

function setup(server){
  server.middlewares.use('/api/tela',telaMiddleware())
}
export const telaService={name:'humanoit-tela',configureServer:setup,configurePreviewServer:setup}
