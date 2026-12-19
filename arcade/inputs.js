// Each input source owns its own latch. A click entirely between frames
// survives until simulation time has consumed the minimum press duration.
export function transition(state,event){
 if(event==='down')return 'held'
 if(event==='up')return state==='held'?'tap':state==='seen'?'idle':state
 if(event==='sample')return state==='held'?'seen':state==='tap'?'idle':state
 return 'idle'
}
export class Inputs {
 slots=new Map()
 down(id,key,min=.065){
   // A released tap must not cancel a deliberate reversal before the next frame.
   const opposite={up:'down',down:'up',left:'right',right:'left',rise:'dive',dive:'rise',strafeL:'strafeR',strafeR:'strafeL',forward:'reverse',reverse:'forward'}
   for(const [other,slot] of this.slots)if(slot.state==='tap'&&slot.key===opposite[key])this.cancel(other)
   this.slots.set(id,{key,left:min,state:transition('idle','down')})
 }
 up(id){
   const slot=this.slots.get(id)
   if(!slot)return
   slot.state=transition(slot.state,'up')
   if(slot.state==='idle')this.cancel(id)
 }
 cancel(id){this.slots.delete(id)}
 reset(){this.slots.clear()}
 sample(dt){
   const held=new Set()
   for(const [id,slot] of this.slots){
     held.add(slot.key)
     if((slot.left-=dt)<=0){
       slot.state=transition(slot.state,'sample')
       if(slot.state==='idle')this.cancel(id)
     }
   }
   return held
 }
}
// Camera azimuth is clockwise from +Z. Quantize the *visible* heading,
// including a turn still in progress, not the requested final camera angle.
export function screenHeading(index,yaw){
 return ((index-Math.round(yaw/(Math.PI/2)))%4+4)%4
}
export function wrapIndex(i,size){return ((i%size)+size)%size}
export function phaseAfter(phase,event){
 if(phase==='pause'&&event==='leave')return 'ready'
 if(event==='start'&&['ready','pause','over'].includes(phase))return 'play'
 if(event==='pause'&&phase==='pause')return 'play'
 if(phase==='play'){
   if(event==='finish')return 'over'
   if(event==='pause'||event==='hide')return 'pause'
 }
 return phase
}
