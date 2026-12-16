import {inkPad} from './ink-pad.js'
inkPad(document.querySelector('#controls,#touch-controls'))
// Keep the specular reflection over the pointer without animating the WebGL scene.
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const notes=document.getElementById('notes')
notes?.addEventListener('toggle',()=>{
 if(notes.open)notes.scrollIntoView({block:'nearest'})
})
const surfaces='button,#era-play,#watch,#sheet,#stamps a,.card nav a,.terminal nav a'
function reflect(event){
 if(motion.matches)return
 const target=event.target.closest?.(surfaces)
 if(!target||target.disabled)return
 const rect=target.getBoundingClientRect()
 target.style.setProperty('--light-x',Math.round(event.clientX-rect.left)+'px')
 target.style.setProperty('--light-y',Math.round((event.clientY-rect.top)*.5-rect.height*.2)+'px')
}
document.addEventListener('pointermove',event=>{
 if(event.pointerType==='mouse')reflect(event)
},{passive:true})
document.addEventListener('pointerdown',reflect,{passive:true})
document.addEventListener('pointerout',event=>{
 const target=event.target.closest?.(surfaces)
 if(!target||target.contains(event.relatedTarget))return
 target.style.removeProperty('--light-x')
 target.style.removeProperty('--light-y')
})
