import {test} from 'node:test'
import assert from 'node:assert/strict'
import {archive} from '../arcade/archive.js'
import {chooseMode,coach,exitAction,modes} from '../arcade/pace.js'
import {phaseAfter} from '../arcade/inputs.js'
import {checksFor,cases} from './cases.js'
import {run} from './arcade.mjs'

test('playtest handbook · every title has 10 specific and 6 shared tests for each device',()=>{
 assert.deepEqual(Object.keys(cases).sort(),archive.map(e=>e.id).sort())
 for(const device of ['keys','touch'])for(const {id} of archive){
   const rows=checksFor(device,id)
   assert.equal(cases[id].length,10)
   assert.equal(rows.length,16)
   assert.equal(new Set(rows.map(row=>row[0])).size,16,id)
   assert.ok(rows.every(row=>row.length===3&&row.every(text=>text.trim().length>0)))
   assert.ok(!/\p{Extended_Pictographic}/u.test(rows.flat().join('')))
 }
 assert.match(checksFor('keys','starfall')[1][1],/方向鍵/)
 assert.match(checksFor('touch','starfall')[1][1],/搖桿/)
})
test('pause · a run keeps its difficulty until a confirmed exit or a result',()=>{
 for(const phase of ['ready','play','pause','over']){
   for(const from of modes)for(const next of modes){
     assert.equal(chooseMode(phase,from,next),['ready','over'].includes(phase)?next:from)
     assert.equal(chooseMode(phase,from,'invalid'),from)
   }
   assert.equal(phaseAfter(phase,exitAction(phase,false)),phase)
   assert.equal(phaseAfter(phase,exitAction(phase,true)),phase==='pause'?'ready':phase)
 }
})
test('coach · style opportunities in practice, emergencies in arcade and neither in expert',()=>{
 let mode='practice'
 const buttons=['action','dodge','pulse','lane0','lane2','lock','roll'].map(key=>({
   dataset:key==='lock'?{}:key==='roll'?{action:key}:{key},id:'touch-'+key,
   toggleAttribute(name,value){assert.equal(name,'data-guide');this.lit=value}
 }))
 const paint=coach({querySelectorAll:()=>buttons},()=>mode)
 const active=()=>buttons.filter(el=>el.lit).map(el=>el.id.slice(6))
 for(const key of ['lock','roll','action','lane0 lane2']){
   paint(key);assert.deepEqual(active(),key.split(' '))
 }
 mode='arcade'
 paint('action');assert.deepEqual(active(),[])
 for(const key of ['pulse','dodge','roll']){
   paint(key);assert.deepEqual(active(),[key])
 }
 mode='expert';paint('roll')
 assert.deepEqual(active(),[])
})

for(const [id,expected,seconds] of [
 ['echo','action',.05],['prism','alt',.4],['drift','action',1.2],
 ['sunward','action',.1],['bloom','action',.1],['night-shift','pulse',15],
 ['redline-orbit','parry',1.25],['cloudline','lane0',2.9],['tideway','up',1]
]){
 test(id+' · a visible opportunity suggests a real action without playing it',()=>{
   const g=run(id,'practice')
   if(id==='bloom')g.press('up')
   if(id==='prism')g.press('right')
   while(g.suggested!==expected&&g.time<seconds)g.tick()
   assert.equal(g.suggested,expected)
   assert.equal(g.count(({echo:'serve',prism:'layer',drift:'link',sunward:'boost',bloom:'seed',
     'night-shift':'pulse','redline-orbit':'guard',cloudline:'exact',tideway:'hop'})[id]),0)
 })
}
