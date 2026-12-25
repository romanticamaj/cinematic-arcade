import {run} from './arcade.mjs'
import {cruise} from './route-sunward.mjs'
import {ferry} from './route-tideway.mjs'
import {charts} from '../games/cloudline.js'
import {pilot as nightShiftRoute} from './route-night-shift.mjs'
import {Pilot,incoming} from '../public/pilot.js'
import {bloomRoute} from './route-bloom.mjs'
import {driftRoute} from './route-drift.mjs'

// Strategies issue the same actions as the player, never write to the world.
// They establish feasibility. They are not a substitute for human difficulty ratings.
export const routes={
 echo(g){
   const pad=g.scene.getObjectByName('Baton'),aim=g.scene.getObjectByName('Intercept')
   g.press('action')
   while(!g.result&&g.time<160){
     if(g.cue.includes('發球'))g.press('action')
     const d=Math.atan2(aim.position.x,-aim.position.y)-pad.rotation.z
     const turn=Math.atan2(Math.sin(d),Math.cos(d))
     g.tick(aim.visible&&Math.abs(turn)>.2?[turn>0?'right':'left']:[])
   }
 },
 prism(g){
   // Read the cue for each panel; follow the gold weak spot once the heart drops.
   const seat=g.scene.getObjectByName('Baton'),weak=g.scene.getObjectByName('Weak point')
   const face=o=>Math.round(Math.atan2(o.position.x,o.position.z)*4/Math.PI)
   const taken=()=>g.count('core')+g.count('pierce')
   let flipped=false
   g.wait(.05)
   while(!g.result&&g.time<160){
     const cue=g.cue
     if(/擊破|貫穿核心|貫穿破綻|鉚釘|再次|破綻就位/.test(cue)){
       const before=taken()
       g.press('action');g.wait(.3)
       if(taken()>before&&!weak.visible){g.press('right');g.wait(.26);flipped=false}
     }else if(/追上/.test(cue)){
       const turn=((face(weak)-face(seat))%8+12)%8-4
       g.press(turn>0||turn===-4?'right':'left');g.wait(.26)
     }else if(/另一層/.test(cue)){g.press('alt');g.wait(.25)}
     else if(/尋找|清空|微光/.test(cue)){
       if(flipped){g.press('right');g.wait(.26)}
       else{g.press('alt');g.wait(.25)}
       flipped=!flipped
     }else g.wait(.05)
   }
 },
 drift(g){driftRoute(g)},
 // The reference line: every gold gate, the wall after it, clean lane changes and turbo on a full battery.
 sunward(g){cruise(g)},
 bloom(g){bloomRoute(g)},
 'night-shift'(g){nightShiftRoute(g)},
 'redline-orbit'(g){
   // Answer each strike as its ring closes: block, sidestep, or jab to stuff a grab. Then hold the combo.
   let prev=''
   while(!g.result&&g.time<165){
     if(g.cue!==prev){
       if(g.cue==='現在格擋')g.press('parry')
       if(g.cue==='現在閃身')g.press('dodge')
       if(g.cue.includes('出拳')&&!prev.includes('出拳'))g.press('hit')
     }
     prev=g.cue
     g.tick(g.cue.includes('出拳')?['hit']:[])
   }
 },
 cloudline(g){
   // Play the chart for this difficulty: gold rings, chords together, holds and slide heads to their ends.
   const notes=charts[g.mode],down=new Map()
   const keys=()=>{
     for(const [key,until] of down)if(g.time>=until)down.delete(key)
     return [...down.keys()]
   }
   for(const note of notes){
     while(g.time<note.time-1e-6)g.tick(keys())
     const action='lane'+note.lane
     g.press(action)
     down.set(action,note.time+(note.hold?note.hold*60/112+.03:.09))
   }
   while(!g.result&&g.time<notes.at(-1).time+3)g.tick(keys())
 },
 // The reference crossing: wait on safe ground for a clear column, freeze, hop through. Pearls are left alone.
 tideway(g){
   ferry({scene:g.scene,press:g.press,wait:g.wait,get stats(){return g.stats},over:()=>!!g.result,time:()=>g.time})
 }
}

// Starfall keeps its own simulation at a fixed 120 Hz step, as the shell does.
// The autopilot circles a station point so aimed fire falls behind, tracks and fires.
// Its decisions (roll now, break lock to hunt a saucer) are taken at the display rate.
// With hold, the analog steering is also frozen between display frames.
export function sortie(mode,fps=60,{limit=320,stop=p=>p.hold,hunt=true,hold=false,also,event=()=>{}}={}){
 const p=new Pilot(event,mode)
 let next=0,roll=false,chase=false,input={}
 const steer=()=>{
   const a=p.time*.55
   const want=p.pos.clone().set(Math.cos(a)-p.pos.x/260,Math.sin(a)-(p.pos.y-190)/260,-p.pos.z/120)
     .applyQuaternion(p.q.clone().invert())
   const keys={track:true,fire:true,side:want.x,lift:want.y,thrust:-want.z}
   // A mystery saucer is optional: steer by hand until the lock picks it up.
   if(chase&&p.saucer&&p.focus()!==p.saucer){
     const at=p.saucer.p.clone().sub(p.pos).applyQuaternion(p.q.clone().invert()).normalize()
     Object.assign(keys,{track:false,yaw:Math.max(-1,Math.min(1,at.x*6)),pitch:Math.max(-1,Math.min(1,at.y*6))})
   }
   return Object.assign(keys,also?.(p))
 }
 while(p.time<limit&&!p.over&&!stop(p)){
   const sample=p.time>=next
   if(sample){
     next+=1/fps
     roll=incoming(p)<.22&&p.dash<=0
     chase=hunt&&!!p.saucer
   }
   if(sample||!hold)input=steer()
   input.flip=roll;roll=false
   p.step(1/120,input)
 }
 return p
}
export function clearRoute(id,mode,fps,seed){
 if(id==='starfall'){
   // The reference line leaves saucers alone. Hunting, gates and grazing are covered in qa/depth-starfall.test.js.
   const p=sortie(mode,fps,{hunt:false})
   return {time:p.time,facts:p.facts(),result:[p.pattern,p.wave+' 波',p.score,p.won&&p.hold]}
 }
 const g=run(id,mode,fps,1.6,seed)
 routes[id](g)
 return g
}
