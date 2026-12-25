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
       assert.ok(g.time>1&&g.time<170)
       if(id==='sunward'){assert.equal(g.count('gold'),modes.indexOf(mode)+2);assert.equal(g.count('damage'),0);assert.equal(g.result[4].beatRival,true)}
       if(id==='drift'||id==='night-shift')assert.equal(g.count('damage'),0)
       if(id==='cloudline'){
         assert.equal(g.count('exact'),{practice:97,arcade:144,expert:246}[mode])
         assert.equal(g.count('drop')+g.count('absorb'),0)
         assert.equal(g.count('section'),{practice:2,arcade:3,expert:4}[mode])
       }
       if(id==='redline-orbit'){
         assert.equal(g.count('damage'),0)
         assert.equal(g.count('round'),{practice:1,arcade:2,expert:3}[mode])
       }
       if(id==='tideway'){assert.equal(g.count('lantern'),modes.indexOf(mode)+3);assert.equal(g.count('water')+g.count('damage'),0)}
       if(id==='starfall')assert.deepEqual([g.facts.cleared,g.facts.bosses,g.facts.damage,g.facts.won],[8,2,0,true])
       times.push(g.time);scores.push(g.result[2])
     }
     assert.ok(Math.max(...times)-Math.min(...times)<=.5,'timing spread '+times.join(', '))
     assert.ok(Math.min(...scores)>=.95*Math.max(...scores),'score spread '+scores.join(', '))
   })
 }
}
