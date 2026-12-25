// Direction and action pointers are independent, so one thumb can steer while the other fires.
import {stepRepeat} from '../arcade/repeat.js'
import {nearest,anchor} from '../arcade/grip.js'
// feel is optional: {prefs(),buzz(kind)} from the handheld settings sheet.
export function handheld(root,game,session,pointers,playing,input,feel){
 const cross=game.step||game.art==='courier'
 const rhythm=game.art==='rhythm'
 const thrust=game.art==='drift'
 const primary=document.createElement('div'),actions=document.createElement('div')
 primary.toggleAttribute('data-vertical',thrust)
 primary.className=rhythm?'cluster rhythm':cross?'cross':'stick'
 actions.className='cluster actions'
 root.replaceChildren(primary)
 if(!rhythm)root.append(actions)
 const buttons=new Map()
 const directions=['left','right','up','down']
 const keys=game.buttons.filter(([key])=>cross?!directions.includes(key):key!=='left'&&key!=='right')
 const letters=['A','B','X','Y']
 const main={courier:'pulse',orbit:'hit',bloom:'action'}[game.art]||'action'
 keys.sort(([a],[b])=>Number(b===main)-Number(a===main))
 function keycap(parent,key,text,label){
   const button=document.createElement('button')
   button.textContent=text
   button.dataset.key=key
   button.setAttribute('aria-label',label||text)
   buttons.set(key,button)
   parent.append(button)
   button.onclick=e=>{if(!e.detail&&playing()){input.down(button,key);input.up(button);session.press(key)}}
   return button
 }
 function highlight(key){
   if(!buttons.has(key))return
   buttons.get(key).toggleAttribute('data-held',[...pointers.values()].includes(key))
 }
 function set(id,key,released=false){
   const old=pointers.get(id)
   if(old===key)return
   if(key)input.down(id,key)
   else if(released)input.up(id)
   else input.cancel(id)
   if(key)pointers.set(id,key)
   else pointers.delete(id)
   highlight(old);highlight(key)
   if(key){session.press(key);feel?.buzz('tap')}
 }
 const releases=['pointerup','pointercancel','lostpointercapture']
 keys.forEach(([key,label,accessible],i)=>{
   // A touch lane shows only its side; the keyboard letter stays in the accessible name for keyboard users.
   const button=rhythm?keycap(primary,key,label.split(' · ')[0],accessible||label):keycap(actions,key,label,accessible)
   if(!rhythm)button.dataset.letter=letters[i]
   button.onpointerdown=e=>{
     if(!playing()||e.button!==0)return
     e.preventDefault()
     e.stopPropagation()
     button.setPointerCapture(e.pointerId)
     set(e.pointerId,key)
   }
   for(const type of releases)button.addEventListener(type,e=>set(e.pointerId,undefined,type==='pointerup'))
 })
 let owner=null,knob,reach
 const repeat=stepRepeat(game,key=>session.press(key))
 if(!rhythm){
   primary.setAttribute('role','group')
   primary.setAttribute('aria-label',cross?'十字方向鍵':thrust?'左右轉向，上推升高，下拉俯衝':'左右類比搖桿')
   if(cross){
     directions.forEach((key,i)=>{
       const label=game.buttons.find(([k])=>k===key)
       keycap(primary,key,game.art==='bloom'&&i>=2?label[1]:['左','右','上','下'][i],label?.[2]||label?.[1])
     })
   }else{
     knob=document.createElement('span')
     primary.append(knob)
   }
   function move(e){
     if(owner!==e.pointerId)return
     const rect=primary.getBoundingClientRect()
     const x=(e.clientX-rect.left)/rect.width*2-1
     const y=(e.clientY-rect.top)/rect.height*2-1
     const horizontal=!cross||Math.abs(x)>Math.abs(y)
     const strength=horizontal?Math.abs(x):Math.abs(y)
     if(knob){
       const vertical=thrust?y:0
       const scale=rect.width*.29/Math.max(.65,Math.hypot(x,vertical))
       knob.style.transform='translate('+x*scale+'px,'+vertical*scale+'px)'
       // A second axis lets the other thumb hold mining during a powered turn.
       if(thrust){
         session.liftStrength=Math.min(1,Math.max(0,(Math.abs(y)-.14)/.5))
         set('thrust',y<-.2?'up':y>.2?'down':undefined)
       }
     }
     const key=strength<.15?undefined:horizontal?(x>0?'right':'left'):(y>0?'down':'up')
     if(key!==pointers.get(owner))repeat.start(key)
     session.throttle=cross||!key?1:.26+.74*Math.min(1,(strength-.15)/.55)
     set(owner,key)
   }
   primary.onpointerdown=e=>{
     if(!playing()||owner!==null||e.button!==0)return
     e.preventDefault()
     owner=e.pointerId
     primary.setPointerCapture(owner)
     move(e)
   }
   if(knob){
     // A thumb that lands beside the ring brings the ring to it. Landing on the
     // ring keeps the absolute throw, so a tap on its edge still steers at once.
     reach=document.createElement('div')
     reach.className='reach'
     reach.setAttribute('aria-hidden','true')
     root.prepend(reach)
     reach.onpointerdown=e=>{
       if(!playing()||owner!==null||e.button!==0||feel?.prefs().reach===false)return
       e.preventDefault()
       e.stopPropagation()
       const rect=primary.getBoundingClientRect(),r=rect.width/2
       const spot=anchor(e.clientX,e.clientY,r,reach.getBoundingClientRect())
       primary.style.translate=(spot.x-rect.left-r)+'px '+(spot.y-rect.top-r)+'px'
       primary.toggleAttribute('data-floating',true)
       owner=e.pointerId
       primary.setPointerCapture(owner)
       move(e)
     }
   }
   primary.onpointermove=move
   for(const type of releases)primary.addEventListener(type,e=>{
     if(owner!==e.pointerId)return
     set(owner,undefined,type==='pointerup')
     release(type==='pointerup')
   })
 }
 function release(released=false){
   if(thrust)set('thrust',undefined,released)
   session.throttle=session.liftStrength=1
   repeat.reset()
   owner=null
   if(knob){
     knob.style.transform=''
     primary.style.translate=''
     primary.removeAttribute('data-floating')
   }
 }
 // A finger that lands just outside a key still presses the closest one.
 function rescue(e){
   if(!playing()||e.button!==0||e.pointerType==='mouse'||root.hidden)return
   if(e.target.closest?.('button,a,input,summary,dialog,header,.stick,.cross,.reach'))return
   const items=[...buttons].filter(([key,b])=>b.parentNode===actions||rhythm).map(([key,button])=>({key,button,rect:button.getBoundingClientRect()})).filter(i=>i.rect.width)
   const hit=nearest(e.clientX,e.clientY,items,16)
   if(!hit)return
   e.preventDefault()
   e.stopPropagation()
   hit.button.setPointerCapture(e.pointerId)
   set(e.pointerId,hit.key)
 }
 addEventListener('pointerdown',rescue,{capture:true})
 return {
   reset(){release();input.reset();pointers.clear();for(const key of buttons.keys())highlight(key)},
   tick(dt){
     repeat.tick(dt,key=>pointers.get(owner)===key)
   }
 }
}
