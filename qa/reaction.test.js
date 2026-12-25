import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run} from './arcade.mjs'
import {tracking} from '../arcade/flight-input.js'
import {Pilot} from '../public/pilot.js'
import {charts} from '../games/cloudline.js'
import {modes,rhythmRules} from '../arcade/pace.js'

// Only react after the on-screen instruction. Never read the opponent's timers.
function box(mode,fps,lag){
 const g=run('redline-orbit',mode,fps)
 let prev='',fire=0
 const plan=[]
 while(!g.result&&g.time<180){
   if(g.cue!==prev){
     const key={'現在格擋':'parry','現在閃身':'dodge'}[g.cue]||(g.cue.includes('出拳')&&!prev.includes('出拳')?'hit':'')
     if(key)plan.push({key,at:g.time+lag})
   }
   if(plan[0]?.at<=g.time+1e-6){const {key}=plan.shift();g.press(key);if(key==='hit')fire=1}
   prev=g.cue
   if(!prev.includes('出拳'))fire=0
   g.tick(fire?['hit']:[])
 }
 return g
}

function chaseBall(mode,fps,delay){
 const g=run('echo',mode,fps)
 g.press('action')
 let target=g.scene.getObjectByName('Intercept'),telegraph=false,ready=0
 const pad=g.scene.getObjectByName('Baton')
 while(!g.result&&g.time<120){
   if(target.visible&&!telegraph)ready=g.time+delay
   telegraph=target.visible
   if(g.cue.includes('漏接'))g.press('action')
   const delta=Math.atan2(target.position.x,-target.position.y)-pad.rotation.z
   const turn=Math.atan2(Math.sin(delta),Math.cos(delta))
   const move=telegraph&&g.time>=ready&&Math.abs(turn)>.19
   g.wait(.085,move?[turn>0?'right':'left']:[])
 }
 return g
}

for(const fps of [30,60,120]){
 test('Redline · tolerate delayed guards at '+fps+' Hz without removing the timing challenge',()=>{
   for(const [i,mode] of modes.entries()){
     const g=box(mode,fps,[.4,.3,.2][i])
     assert.equal(g.result?.[3],true,mode+' '+g.stats)
     assert.ok(g.count('critical')>=4)
   }
   assert.equal(box('arcade',fps,.4).result[3],false)
 })
 test('Echo · delayed pursuit with corrections every 85 ms at '+fps+' Hz',()=>{
   for(const [i,mode] of modes.entries()){
     const g=chaseBall(mode,fps,[.6,.4,.2][i])
     assert.equal(g.result?.[3],true,mode+' '+g.stats)
     assert.equal(g.count('damage'),0)
   }
 })
}

for(const [i,mode] of modes.entries()){
 test('Cloudline · '+mode+' · play just enough, one short, and mash all three keys on every beat',()=>{
   const {hits,accuracy}=rhythmRules[i]
   for(const n of [hits-1,hits,Infinity]){
     const g=run('cloudline',mode)
     let done=0
     for(const [at,note] of charts[mode].entries()){
       if(done>=n)break
       g.wait(note.time-g.time)
       if(n===Infinity)for(const lane of [0,1,2])g.press('lane'+lane)
       else g.press('lane'+note.lane)
       // Chords share one instant, so never hold past the next note.
       const next=charts[mode][at+1]?.time??Infinity
       g.wait(Math.max(0,Math.min(.2,next-g.time)),['lane'+note.lane])
       done++
     }
     g.wait(40)
     assert.equal(g.result[3],n===hits,g.result.join())
     if(n===Infinity){
       assert.match(g.result[0],new RegExp('準度未達 '+accuracy+'%'))
       assert.match(g.result[1],/準度 33%/)
     }else if(n<hits)assert.match(g.result[0],/還差 1 拍/)
   }
 })
}
test('Starfall · manual aim temporarily overrides a held lock, strafing preserves it',()=>{
 for(const direction of ['left','right','up','down']){
   const keys=new Set(['lock',direction])
   assert.equal(tracking(keys,null,false),false)
   keys.delete(direction);keys.add('strafeR')
   assert.equal(tracking(keys,null,false),true)
   assert.equal(tracking(keys,{yaw:.8,pitch:0},false),false)
 }
})
test('Starfall · aim assistance alone cannot survive three waves on arcade or expert',()=>{
 for(const mode of ['arcade','expert']){
   const p=new Pilot(()=>{},mode)
   while(!p.over&&p.time<75)p.step(1/120,{fire:true,track:true})
   assert.ok(p.over&&p.wave<4)
 }
})
