import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run,games} from './arcade.mjs'
import {clearRoute} from './routes.mjs'
import {Pilot,medals} from '../public/pilot.js'
import {judge} from '../arcade/merit.js'

// Balance floor: a run with no skill in it must not be rewarded, and a competent one must be.
const modes=['practice','arcade','expert']
const cabinet=['echo','prism','drift','night-shift','tideway','sunward','bloom','redline-orbit','cloudline']
const rng=s=>()=>(s=Math.imul(s^s>>>15,2246822507)+0x9e3779b9|0,((s^s>>>13)>>>0)/4294967296)

for(const id of cabinet)test(id+' · button mashing never clears any difficulty',()=>{
 for(const mode of modes)for(let seed=1;seed<=6;seed++){
   const g=run(id,mode),next=rng(seed*7919)
   const keys=(games[id].buttons||[]).map(b=>b[0]).concat(['left','right','up','down','action'])
   while(!g.result&&g.time<400){g.press(keys[Math.floor(next()*keys.length)]);g.wait(.12+next()*.5)}
   assert.ok(g.result,id+' '+mode+' never ended')
   assert.equal(!!g.result[3],false,id+' '+mode+' seed '+seed+' cleared by mashing')
 }
})

for(const id of cabinet)test(id+' · leaving the controls alone ends in a loss with no medal',()=>{
 for(const mode of modes){
   const g=run(id,mode)
   // Echo waits for a serve as long as the player likes, so its idle run serves and does nothing else.
   if(id==='echo')while(!g.result&&g.time<400){g.press('action');g.wait(1.5)}
   else g.wait(400)
   assert.ok(g.result,id+' '+mode+' never ended')
   assert.equal(!!g.result[3],false)
   const {tier}=judge(games[id],{won:false,score:g.result[2],mode},g.result[4]||{})
   assert.ok(tier<1)
 }
})

for(const id of cabinet)test(id+' · the reference route earns at least bronze on every difficulty',()=>{
 for(const mode of modes){
   const g=clearRoute(id,mode,60)
   assert.ok(g.result?.[3],id+' '+mode+' route did not clear')
   const {tier}=judge(games[id],{won:true,score:g.result[2],mode},g.result[4]||{})
   assert.ok(tier>=1,id+' '+mode+' score '+g.result[2]+' earns no medal')
 }
})

test('starfall · standing still loses, and holding fire without moving earns no medal',()=>{
 for(const mode of modes){
   const idle=new Pilot(()=>{},mode)
   while(idle.time<400&&!idle.over&&!idle.hold)idle.step(1/60,{})
   assert.equal(!!idle.won,false,mode+' idle')
   const turret=new Pilot(()=>{},mode)
   while(turret.time<400&&!turret.over&&!turret.hold)turret.step(1/60,{fire:true,track:true})
   const {tier}=judge({medals},{won:!!turret.won,score:turret.score,mode},turret.facts())
   assert.ok(tier<1,mode+' turret score '+turret.score)
   if(mode!=='practice')assert.equal(!!turret.won,false,mode+' turret cleared')
 }
})
