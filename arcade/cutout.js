// Only model files are fetched. Pixels stay in this page and never enter a URL.
let pending,faceTask
async function embeddedFiles(){
 const data=document.getElementById('embedded-vision')
 if(!data)return {}
 const blobs={}
 for(const [name,bytes] of Object.entries(JSON.parse(data.textContent))){
   if(!name.includes('.'))continue
   const raw=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))
   const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))
   const type=name.endsWith('js')?'text/javascript':name.endsWith('wasm')?'application/wasm':'application/octet-stream'
   blobs[name]=URL.createObjectURL(new Blob([await new Response(stream).arrayBuffer()],{type}))
 }
 return blobs
}
async function runtime(){
 const filesInPage=await embeddedFiles()
 const base=new URL('portrait/',document.baseURI)
 const url=name=>filesInPage[name]||new URL(name,base).href
 const {ImageSegmenter,FaceDetector,FilesetResolver}=await import(url('vision_bundle.mjs'))
 const files=filesInPage['vision_bundle.mjs']?{
   wasmLoaderPath:url('vision_wasm_internal.js'),wasmBinaryPath:url('vision_wasm_internal.wasm')
 }:await FilesetResolver.forVisionTasks(base.href.slice(0,-1))
 const segmenter=await ImageSegmenter.createFromOptions(files,{
   baseOptions:{modelAssetPath:url('selfie.tflite'),delegate:'CPU'},
   runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false
 })
 return {segmenter,detect:()=>FaceDetector.createFromOptions(files,{
   baseOptions:{modelAssetPath:url('face.tflite'),delegate:'CPU'},
   runningMode:'IMAGE',minDetectionConfidence:.55
 })}
}
export function snapshot(source){
 const w=source.videoWidth||source.naturalWidth||source.width
 const h=source.videoHeight||source.naturalHeight||source.height
 if(!w||!h)throw Error('empty')
 const scale=Math.min(1,1024/Math.max(w,h))
 const c=document.createElement('canvas')
 c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale))
 c.getContext('2d').drawImage(source,0,0,c.width,c.height)
 return c
}
export async function cutout(canvas,valid){
 pending??=runtime().catch(e=>{pending=null;throw e})
 const model=await pending
 if(!valid())return
 const {width:w,height:h}=canvas,ctx=canvas.getContext('2d')
 const pixels=ctx.getImageData(0,0,w,h)
 // Optional face framing, never recognition. The plain cutout remains available.
 let box
 try{
   faceTask??=model.detect().catch(e=>{faceTask=null;throw e})
   const detector=await faceTask
   if(!valid())return
   box=detector.detect(canvas).detections.map(d=>d.boundingBox).sort((a,b)=>b.width-a.width)[0]
 }catch{}
 const result=model.segmenter.segment(canvas)
 let left=w,top=h,right=0,bottom=0,count=0
 try{
   const mask=result.confidenceMasks[0]
   const alpha=mask.getAsFloat32Array()
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const i=(y*w+x)*4+3
     const p=alpha[Math.floor(y*mask.height/h)*mask.width+Math.floor(x*mask.width/w)]
     const a=Math.min(1,Math.max(0,(p-.32)/.52))
     pixels.data[i]*=a*a*(3-2*a)
     if(pixels.data[i]<96)continue
     left=Math.min(left,x);right=Math.max(right,x)
     top=Math.min(top,y);bottom=Math.max(bottom,y);count++
   }
 }finally{result.close()}
 if(count<w*h*.017||right-left<8||bottom-top<8)return null
 ctx.putImageData(pixels,0,0)
 const out=document.createElement('canvas')
 const pad=Math.ceil(.015*Math.max(w,h))
 out.width=right-left+1+2*pad;out.height=bottom-top+1+2*pad
 out.getContext('2d').drawImage(canvas,pad-left,pad-top)
 let head
 if(box&&box.width>=20){
   const {originX:x,originY:y,width,height}=box
   const size=Math.round(Math.max(width,height)*1.57)
   head=document.createElement('canvas')
   head.width=head.height=size
   const brush=head.getContext('2d')
   brush.beginPath()
   brush.ellipse(.5*size,.5*size,.49*size,.5*size,0,0,2*Math.PI)
   brush.clip()
   brush.drawImage(canvas,Math.round(.5*size-x-width/2),Math.round(.5*size-y-height*.36))
 }
 return {body:out,head}
}

// White keyline like a die-cut sticker, with a role-coloured backing.
export function sticker(photo,rival){
 const c=document.createElement('canvas')
 c.height=c.width=512
 const ctx=c.getContext('2d'),scale=456/Math.max(photo.width,photo.height)
 const w=scale*photo.width,h=scale*photo.height
 const draw=(x,y)=>ctx.drawImage(photo,256-w/2+x,256-h/2+y,w,h)
 for(let i=0;i<20;i++)draw(10*Math.cos(i*Math.PI/10),10*Math.sin(i*Math.PI/10))
 ctx.globalCompositeOperation='source-in'
 ctx.fillStyle=rival?'#ff9966':'#fff1cc';ctx.fillRect(0,0,512,512)
 ctx.globalCompositeOperation='source-over'
 draw(0,0)
 return c
}
