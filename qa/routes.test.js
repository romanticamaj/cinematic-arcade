import {test} from 'node:test'
import assert from 'node:assert/strict'
import {games} from './arcade.mjs'
import {clearRoute} from './routes.mjs'
import {modes,recordFor,plan} from '../arcade/pace.js'

for(const id of [...Object.keys(games),'starfall']){
 test(id+' · three distinct contracts and isolated records',()=>{
   assert.equal(new Set(modes.map(m=>plan(id,m))).size,3)
   assert.equal(new Set(modes.map(m=>recordFor(id,m))).size,3)
   assert.equal(recordFor(id,'arcade'),id)
 })
 for(const mode of modes){
   test(id+' · '+mode+' · feasible at 30, 60 and 120 Hz',()=>{
     const times=[],scores=[]
     for(const fps of [30,60,120]){
       const g=clearRoute(id,mode,fps)
       assert.ok(g.result?.[3],JSON.stringify({id,mode,fps,stats:g.stats,cue:g.cue,result:g.result}))
       assert.ok(g.result[2]>0&&Number.isFinite(g.result[2]))
       assert.ok(g.time>1&&g.time<130)
       if(id==='sunward')assert.equal(g.count('gold'),3)
       if(id==='drift'||id==='night-shift')assert.equal(g.count('damage'),0)
       if(id==='cloudline')assert.equal(g.count('exact'),mode==='practice'?64:70)
       if(id==='tideway')assert.equal(g.count('lantern'),mode==='practice'?1:3)
       if(id==='starfall')assert.equal(g.result[2],3*4900)
       times.push(g.time);scores.push(g.result[2])
     }
     assert.ok(Math.max(...times)-Math.min(...times)<=.5,'timing spread '+times.join(', '))
     assert.ok(Math.min(...scores)>=.95*Math.max(...scores),'score spread '+scores.join(', '))
   })
 }
}
