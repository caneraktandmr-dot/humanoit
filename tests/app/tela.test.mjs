import assert from 'node:assert/strict'
import {createServer,request as httpRequest} from 'node:http'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {test} from 'node:test'
import {telaImageBody,telaVideoBody} from '../../src/app/tela-client.js'
import {keyStore} from '../../services/api-keys.mjs'
import {telaMiddleware} from '../../services/tela.mjs'

test('image bodies pass only documented Tela fields',()=>{
  assert.deepEqual(telaImageBody({prompt:'  Portrait  ',size:'736x1024',seed:42,steps:12,n:2,
    responseFormat:'url',upscaler:'relayvsr',model:'ideogram',unknown:'ignored'}),
  {prompt:'Portrait',size:'736x1024',model:'ideogram',upscaler:'relayvsr',response_format:'url',seed:42,steps:12,n:2})
  assert.deepEqual(telaImageBody({prompt:'Portrait'}),{prompt:'Portrait'})
})

test('image bodies reject missing or invalid values',()=>{
  assert.throws(()=>telaImageBody({}),/prompt is required/)
  assert.throws(()=>telaImageBody({prompt:'x',size:'large'}),/736x1024/)
  assert.throws(()=>telaImageBody({prompt:'x',n:11}),/n must be/)
  assert.throws(()=>telaImageBody({prompt:'x',responseFormat:'png'}),/b64_json or url/)
})

test('video bodies keep frames, seed, audio and model',()=>{
  assert.deepEqual(telaVideoBody({prompt:'Waves',frames:73,seed:7,audio:'generate',size:'736x1024'}),
    {prompt:'Waves',size:'736x1024',audio:'generate',frames:73,seed:7})
  assert.throws(()=>telaVideoBody({prompt:'x',frames:0}),/frames must be/)
})

async function listen(server){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  return 'http://127.0.0.1:'+server.address().port
}

function call(url,path,{method='GET',headers={},body}={}){
  return new Promise((resolve,reject)=>{
    const req=httpRequest(url+path,{method,headers},res=>{
      const chunks=[]
      res.on('data',chunk=>chunks.push(chunk))
      res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks)}))
    })
    req.on('error',reject)
    if(body!==undefined)req.write(body)
    req.end()
  })
}

test('Tela bridge stays local, injects the saved key and forwards documented routes',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'humanoit-tela-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const store=keyStore(dir)
  store.save({tela:'secret-key'})
  const calls=[]
  const fake=createServer((req,res)=>{
    const chunks=[]
    req.on('data',chunk=>chunks.push(chunk))
    req.on('end',()=>{
      calls.push({url:req.url,auth:req.headers.authorization,body:Buffer.concat(chunks).toString()})
      if(req.url==='/health')return res.end(JSON.stringify({status:'ok',version:'test'}))
      if(req.url==='/v1/images/generations')return res.end(JSON.stringify({data:[{b64_json:'AA=='}]}))
      if(req.url==='/v1/videos'){res.statusCode=202;return res.end(JSON.stringify({id:'vid_1',status:'queued'}))}
      if(req.url==='/v1/videos/vid_1')return res.end(JSON.stringify({id:'vid_1',status:'completed'}))
      if(req.url==='/v1/videos/vid_1/content'){
        res.setHeader('Content-Type','video/mp4')
        return res.end(Buffer.from([0,1,2,3]))
      }
      res.statusCode=404
      res.end('{}')
    })
  })
  const origin=await listen(fake)
  t.after(()=>fake.close())
  const bridge=createServer(telaMiddleware(store,origin))
  const url=await listen(bridge)
  t.after(()=>bridge.close())
  const originHeader={Origin:url,'X-Humanoit':'tela'}

  assert.equal((await call(url,'/status')).status,403)
  const status=await call(url,'/status',{headers:{'X-Humanoit':'tela'}})
  assert.equal(status.status,200)
  assert.deepEqual(JSON.parse(status.body),{available:true,enabled:true,health:{status:'ok',version:'test'}})

  const image=await call(url,'/images',{method:'POST',headers:{...originHeader,'Content-Type':'application/json'},
    body:JSON.stringify({prompt:'Portrait',seed:42})})
  assert.equal(image.status,200)
  assert.deepEqual(JSON.parse(image.body),{data:[{b64_json:'AA=='}]})
  assert.equal(calls.at(-1).auth,'Bearer secret-key')
  assert.deepEqual(JSON.parse(calls.at(-1).body),{prompt:'Portrait',seed:42})

  const video=await call(url,'/videos',{method:'POST',headers:{...originHeader,'Content-Type':'application/json'},
    body:JSON.stringify({prompt:'Waves'})})
  assert.equal(video.status,202)
  const poll=await call(url,'/videos/vid_1',{headers:{'X-Humanoit':'tela'}})
  assert.equal(JSON.parse(poll.body).status,'completed')
  const content=await call(url,'/videos/vid_1/content',{headers:{'X-Humanoit':'tela'}})
  assert.equal(content.headers['content-type'],'video/mp4')
  assert.deepEqual([...content.body],[0,1,2,3])

  const before=calls.length
  store.save({telaEnabled:false})
  assert.equal((await call(url,'/images',{method:'POST',headers:{...originHeader,'Content-Type':'application/json'},
    body:'{}'})).status,403)
  assert.equal(calls.length,before)
})

test('status reports a stopped Tela server without failing',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'humanoit-tela-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const closed=createServer()
  const origin=await listen(closed)
  await new Promise(resolve=>closed.close(resolve))
  const bridge=createServer(telaMiddleware(keyStore(dir),origin))
  const url=await listen(bridge)
  t.after(()=>bridge.close())
  const status=await call(url,'/status',{headers:{'X-Humanoit':'tela'}})
  assert.equal(status.status,200)
  const body=JSON.parse(status.body)
  assert.equal(body.available,false)
  assert.match(body.error,/not running/)
})
