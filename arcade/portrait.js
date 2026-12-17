import * as T from 'three'
import {snapshot,cutout,sticker} from './cutout.js'

export function portrait(scene,roles){
 const trigger=document.createElement('button')
 trigger.id='portrait'
 document.querySelector('#menu .mast span').replaceWith(trigger)
 const dialog=document.createElement('dialog')
 dialog.id='casting'
 dialog.setAttribute('aria-labelledby','casting-title')
 dialog.innerHTML=`
 <div class="pc-head"><small>CINEMATIC ARCADE　 /　CAST</small><button id="pc-close">返回</button></div>
 <div class="pc-body">
   <div class="pc-frame">
    <svg viewBox="0 0 120 120" width="130" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
     <path d="M11 35V11h24m50 0h24v24m0 50v24H85m-50 0H11V85"/>
     <circle cx="60" cy="44" r="20"/><path d="M25 97q3-26 35-26t35 26"/>
    </svg>
    <video playsinline muted hidden></video><canvas width="512" height="512" hidden></canvas>
   </div>
   <div class="pc-form">
    <h2 id="casting-title">照片入戲</h2>
    <p id="pc-status" role="status"></p>
    <div class="pc-row"><button id="pc-camera">拍照</button><button id="pc-pick">選擇照片</button></div>
    <input type="file" accept="image/*" hidden>
    <div class="pc-row" id="pc-framing" role="group" aria-label="照片裁切"><button>頭像</button><button>完整人像</button></div>
    <div class="pc-row" id="pc-roles" role="group" aria-label="分配角色"></div>
    <button id="pc-use" disabled>套用照片</button>
    <div class="pc-row"><button id="pc-hide">隱藏照片</button><button id="pc-remove">移除照片</button></div>
    <p class="pc-note">照片只在本頁處理，不上傳、不儲存。也可以返回直接玩。</p>
   </div>
 </div>`
 document.body.append(dialog)
 const get=s=>dialog.querySelector(s)
 const video=get('video'),file=get('input'),preview=get('canvas')
 const status=get('#pc-status'),use=get('#pc-use'),cam=get('#pc-camera')
 const framing=get('#pc-framing')
 let crop=false,framed=false
 const image=()=>crop&&draft.head||draft.body
 const hide=get('#pc-hide'),remove=get('#pc-remove'),list=get('#pc-roles')
 const initial='拍一張單人半身照，或從相簿選照片。選好後會自動去背。'
 let stream,job=0,busy=false,photo,draft,role=0,choice=0,visible=false,sprite
 const eye=document.createElement('button')
 eye.id='photo-eye'
 eye.innerHTML='<svg aria-hidden="true" width="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="strike" d="M3 3L21 21"/></svg>'
 document.body.append(eye)
 function sync(){
   trigger.textContent=photo?(visible?'管理照片':'照片已隱藏'):'照片入戲'
   eye.hidden=!photo
   eye.setAttribute('aria-label',visible?'隱藏照片':'顯示照片')
   eye.setAttribute('aria-pressed',String(visible))
   hide.textContent=visible?'隱藏照片':'顯示照片'
   hide.hidden=remove.hidden=!photo
   use.disabled=!draft||busy||!!stream
   cam.textContent=stream?'拍下這張':'拍照'
   cam.disabled=busy
   video.hidden=!stream
   preview.hidden=!draft||!!stream
   for(const [i,b] of [...list.children].entries())b.setAttribute('aria-pressed',String(i===choice))
   framing.hidden=!draft?.head
   framing.children[0].setAttribute('aria-pressed',String(crop))
   framing.children[1].setAttribute('aria-pressed',String(!crop))
   const ctx=preview.getContext('2d')
   ctx.clearRect(0,0,512,512)
   if(draft)ctx.drawImage(sticker(image(),choice),0,0)
 }
 function stop(){
   stream?.getTracks().forEach(t=>t.stop())
   stream=null;video.srcObject=null
 }
 function cancel(){
   job++;busy=false;stop();file.value=''
 }
 function release(){
   if(!sprite)return
   scene.remove(sprite)
   sprite.material.map.dispose();sprite.material.dispose()
   sprite=null
 }
 function close(){
   cancel();draft=null;sync();dialog.close()
 }
 function toggle(){
   visible=!visible
   if(sprite)sprite.visible=false
   sync()
 }
 eye.onclick=()=>{toggle();eye.blur()}
 hide.onclick=()=>{toggle();close()}
 remove.onclick=()=>{release();photo=null;visible=false;close()}
 use.onclick=()=>{
   if(use.disabled)return
   release()
   role=choice;photo=draft;visible=true;framed=crop
   const map=new T.CanvasTexture(sticker(image(),role))
   map.colorSpace=T.SRGBColorSpace
   sprite=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false,toneMapped:false}))
   sprite.name='PhotoCast';sprite.renderOrder=990
   sprite.visible=false;scene.add(sprite)
   close()
 }
 framing.children[0].onclick=()=>{crop=true;sync()}
 framing.children[1].onclick=()=>{crop=false;sync()}
 for(const [i,item] of roles.entries()){
   const b=document.createElement('button')
   b.textContent=item.label
   b.onclick=()=>{choice=i;sync()}
   list.append(b)
 }
 list.hidden=roles.length===1
 trigger.onclick=()=>{
   choice=role;draft=photo;crop=framed
   status.textContent=photo?'可更換照片、隱藏或移除。':initial
   sync();dialog.showModal();dialog.scrollTop=0
 }
 get('#pc-close').onclick=close
 dialog.oncancel=e=>{e.preventDefault();close()}
 addEventListener('pagehide',()=>{
   if(dialog.open)close()
   release();photo=null;visible=false;sync()
 })
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&dialog.open&&(stream||busy)){
     cancel();status.textContent='已停止拍攝或處理，請重新選擇。';sync()
   }
 })
 async function process(source){
   cancel()
   const id=job,valid=()=>id===job&&dialog.open
   busy=true;draft=null;sync()
   status.textContent='正在裝置上去背，首次使用需載入模型…'
   try{
     const input=await source()
     if(!valid())return
     const result=await cutout(input,valid)
     if(!valid())return
     draft=result;crop=!!result?.head
     status.textContent=result?'去背完成。確認預覽後套用照片。':'沒有辨識到人物。請換一張清晰、光線明亮的半身照。'
   }catch(e){
     if(valid())status.textContent=e.message==='decode'?'無法讀取照片，請改用 JPG、PNG 或 WebP。':'去背失敗，請確認連線後重試，或返回直接玩。'
   }finally{if(valid()){busy=false;sync()}}
 }
 get('#pc-pick').onclick=()=>{
   cancel();sync();status.textContent=initial;file.removeAttribute('capture');file.click()
 }
 file.onchange=()=>{
   const image=file.files[0]
   if(!image)return
   process(async()=>{
     const url=URL.createObjectURL(image)
     try{
       const img=new Image();img.src=url
       await img.decode()
       return snapshot(img)
     }catch{throw Error('decode')}finally{URL.revokeObjectURL(url)}
   })
 }
 cam.onclick=async()=>{
   if(stream){
     if(video.readyState>=2){const shot=snapshot(video);process(()=>shot)}
     return
   }
   if(!navigator.mediaDevices?.getUserMedia){
     file.setAttribute('capture','user');file.click();return
   }
   cancel()
   const id=job
   busy=true;sync();status.textContent='請允許使用相機。'
   try{
     const camera=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false})
     if(id!==job){camera.getTracks().forEach(t=>t.stop());return}
     stream=camera;video.srcObject=stream;sync()
     await video.play()
     if(id===job)status.textContent='將頭和肩膀放在畫面中央。'
   }catch{
     if(id===job){stop();status.textContent='無法使用相機，請開啟相機權限或從相簿選擇。'}
   }finally{if(id===job){busy=false;sync()}}
 }
 sync()
 const local=new T.Vector3()
 function update(camera){
   if(!sprite||!visible)return
   camera.updateMatrixWorld()
   const item=roles[role]
   sprite.visible=item.place(sprite.position,camera)!==false
   const distance=-local.copy(sprite.position).applyMatrix4(camera.matrixWorldInverse).z
   if(distance<=camera.near){sprite.visible=false;return}
   const span=distance*2/camera.projectionMatrix.elements[5]*Math.min(1,camera.aspect)
   sprite.scale.setScalar(T.MathUtils.clamp(item.size,span*.096,span*.215))
 }
 return {update,get open(){return dialog.open}}
}

export function anchor(node,height,size,label='主角'){
 return {label,size,place(point){node.localToWorld(point.set(0,height,0))}}
}
