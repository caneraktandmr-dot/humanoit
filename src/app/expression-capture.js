import {FaceLandmarker} from '@mediapipe/tasks-vision'
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'
import {modelBytes} from './package-install.js'
import {blendshapesToExpression} from './expression-capture-map.js'

// Camera to expression bridge. The landmark model is the same local package
// the photo alignment tools use; nothing is uploaded.
export async function startExpressionCapture(ctx,{onStatus=()=>{}}={}){
  if(!navigator.mediaDevices?.getUserMedia)throw Error('This browser cannot open a camera.')
  const stream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480,facingMode:'user'},audio:false})
  const video=document.createElement('video')
  Object.assign(video,{muted:true,playsInline:true,autoplay:true})
  video.srcObject=stream
  let landmarker,running=true,frame,last=0,touched=false
  const stop=()=>{
    if(!running)return
    running=false
    cancelAnimationFrame(frame)
    for(const track of stream.getTracks())track.stop()
    video.pause();video.srcObject=null;video.remove()
    landmarker?.close?.();landmarker=null
    // Close the drag checkpoint opened by the capture loop.
    if(touched){try{ctx.edit(()=>{},'commit')}catch{}}
    onStatus('Camera off')
  }
  try{
    await video.play()
    const modelAssetBuffer=await modelBytes('face')
    landmarker=await FaceLandmarker.createFromOptions({wasmLoaderPath,wasmBinaryPath},{
      baseOptions:{modelAssetBuffer,delegate:'CPU'},
      runningMode:'VIDEO',numFaces:1,outputFaceBlendshapes:true
    })
    const loop=now=>{
      if(!running)return
      frame=requestAnimationFrame(loop)
      if(now-last<66||video.readyState<2)return
      last=now
      try{
        const result=landmarker.detectForVideo(video,now)
        const categories=result.faceBlendshapes?.[0]?.categories
        if(!categories?.length)return
        const expression=blendshapesToExpression(categories)
        touched=true
        ctx.edit(s=>{s.head.expression=expression;s.head.rawExpression={}},'drag')
        onStatus('Tracking')
      }catch(error){
        stop()
        onStatus(error.message||String(error))
      }
    }
    frame=requestAnimationFrame(loop)
    onStatus('Camera on')
    return {video,stop}
  }catch(error){
    stop()
    throw error
  }
}
