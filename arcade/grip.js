// Handheld preferences. Layout is driven by attributes on the control deck, so
// the Three.js ink pass redraws from the same rectangles the fingers touch.
export const defaults={hand:'right',size:'m',haptics:true,reach:true}
export const sizes={s:.86,m:1,l:1.16}
export function normalize(value){
 const v=value&&typeof value==='object'?value:{}
 return {
   hand:v.hand==='left'?'left':'right',
   size:Object.hasOwn(sizes,v.size)?v.size:'m',
   haptics:v.haptics!==false,
   reach:v.reach!==false
 }
}
const key='arcade.grip'
export function load(store=globalThis.localStorage){
 try{return normalize(JSON.parse(store.getItem(key)))}catch{return {...defaults}}
}
export function save(prefs,store=globalThis.localStorage){
 const clean=normalize(prefs)
 try{store.setItem(key,JSON.stringify(clean))}catch{}
 return clean
}
// Short pulses only. A long buzz masks the next beat on a rhythm chart.
export const pulses={tap:8,confirm:[10,30,10],hit:14,hurt:[38,24,38],win:[18,40,18,40,60],lose:[70]}
const hurt=new Set(['damage','hurt','crash','lost','blocked','fall','splash','miss'])
const good=new Set(['gold','exact','lantern','core','combo','perfect','bonus','unlock','clear'])
export function pulseFor(sound){return hurt.has(sound)?'hurt':good.has(sound)?'hit':null}
// Only a device held in the hand vibrates. On a desktop with a touchscreen the call does nothing useful,
// and on one Windows machine it coincided with a dropped half second of frames.
const handheld=()=>globalThis.matchMedia?globalThis.matchMedia('(pointer: coarse)').matches:true
export function buzz(kind,prefs,nav=globalThis.navigator,held=handheld()){
 if(!held||!prefs?.haptics||!nav?.vibrate||!pulses[kind])return false
 try{return nav.vibrate(pulses[kind])!==false}catch{return false}
}
// Nearest control whose padded rectangle contains the point. Fingers land low
// and outside small keys, so a near miss still counts for the closest one.
export function nearest(x,y,rects,slop=18){
 let best=null,distance=Infinity
 for(const item of rects){
   const {left,top,right,bottom}=item.rect
   const dx=Math.max(left-x,0,x-right),dy=Math.max(top-y,0,y-bottom)
   const d=Math.hypot(dx,dy)
   if(d<=slop&&d<distance){best=item;distance=d}
 }
 return best
}
// Where a floating stick may rest so the whole ring stays on screen.
export function anchor(x,y,radius,bounds){
 const cx=Math.min(Math.max(x,bounds.left+radius),Math.max(bounds.left+radius,bounds.right-radius))
 const cy=Math.min(Math.max(y,bounds.top+radius),Math.max(bounds.top+radius,bounds.bottom-radius))
 return {x:cx,y:cy}
}
export function apply(prefs,root,body=globalThis.document?.body){
 if(root){root.dataset.hand=prefs.hand;root.dataset.size=prefs.size}
 if(body){body.dataset.hand=prefs.hand;body.style.setProperty('--grip',String(sizes[prefs.size]))}
}
let lock=null,wanted=false,pending=null
// Calls can overlap while a request is still pending, so the latest wish is settled after every await.
export async function awake(on,nav=globalThis.navigator){
 wanted=!!on
 if(pending)await pending
 try{
   if(wanted&&!lock&&nav?.wakeLock){
     pending=nav.wakeLock.request('screen')
     const got=await pending
     pending=null
     got.addEventListener?.('release',()=>{if(lock===got)lock=null})
     if(wanted)lock=got
     else await got.release()
   }else if(!wanted&&lock){const held=lock;lock=null;await held.release()}
 }catch{pending=null;lock=null}
 return !!lock
}
