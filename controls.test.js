import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Inputs,screenHeading} from './arcade/inputs.js'
import {flight,flightAxes} from './arcade/flight-input.js'
import {T} from './games/stage.js'
import {vault,tunnel} from './games/depth.js'
import {tideway} from './games/tideway.js'

test('quick taps survive until sampled and expire on the simulation clock',()=>{
 for(const fps of [12,30,60,90,120,144]){
   const i=new Inputs()
   i.down(1,'fire');i.up(1)
   assert.ok(i.sample(0).has('fire'))
   let frames=0
   while(i.sample(1/fps).has('fire'))assert.ok(++frames<=fps)
   assert.ok(frames/fps>=.065 && frames/fps<.065+1/fps)
 }
})
test('cancelling a finger leaves its sibling active, reset also clears pending taps',()=>{
 const i=new Inputs()
 i.down(1,'left');i.down(2,'left');i.cancel(1)
 assert.deepEqual([...i.sample(.1)],['left'])
 i.up(2);assert.equal(i.sample(.1).size,0)
 i.down(2,'right');i.up(2);i.reset()
 assert.equal(i.sample(.1).size,0)
})
test('grid input has maximal dot product with the visible camera axis throughout a turn',()=>{
 for(let deg=-720;deg<=720;deg++){
   const a=deg*Math.PI/180
   for(let d=0;d<4;d++){
     const heading=screenHeading(d,a)
     const projection=Math.cos(a+(heading-d)*Math.PI/2)
     assert.ok(projection>=Math.SQRT1_2-1e-10)
   }
 }
})
test('flight input axes, opposing keys, stick override and lock fallback',()=>{
 const move=(keys,stick=null)=>flightAxes(new Set(keys.map(k=>flight[k])),new Set(),stick,true,false)
 assert.equal(move(['KeyA']).side,-1)
 assert.equal(move(['KeyD']).side,1)
 assert.equal(move(['KeyW','KeyS']).thrust,0)
 assert.equal(move(['KeyR']).lift,1)
 assert.equal(move(['KeyC']).lift,-1)
 assert.equal(move(['KeyQ']).roll,1)
 assert.equal(move(['KeyE']).roll,-1)
 assert.equal(move([]).track,true)
 const steer=move(['ArrowLeft'],{yaw:.8,pitch:-.6})
 assert.equal(steer.track,false);assert.equal(steer.yaw,.8);assert.equal(steer.pitch,-.6)
})
function play(game){
 const camera=new T.PerspectiveCamera(52,1,.08,120)
 const notices=[]
 const api={tone(){},cue(){},stats(){},finish(){},learn(){},feedback:text=>notices.push(text)}
 const session=game.create({scene:new T.Scene(),camera,api})
 session.reset()
 return {camera,notices,...session,tick(n=1,...keys){
   while(n-->0)session.update(1/60,true,new Set(keys))
 }}
}
test('Prism taps settle exactly one panel away and reverse, a held turn repeats',()=>{
 const g=play(vault)
 const face=()=>Math.atan2(g.camera.position.x,g.camera.position.z)*4/Math.PI
 g.press('right');g.tick(4,'right');g.tick(45)
 assert.ok(Math.abs(face()-1)<.001)
 g.press('left');g.tick(45)
 assert.ok(Math.abs(face())<.001)
 g.press('left');g.tick(28,'left');g.tick(45)
 assert.ok(Math.abs(face()+2)<.001)
 g.press('alt');g.press('action');assert.match(g.notices.pop(),/換層/)
 g.tick(25);g.press('action');g.press('action');assert.match(g.notices.pop(),/冷卻/)
})
test('Echo outgoing ball and Tideway bounds and cooldown give explicit feedback',()=>{
 const e=play(tunnel)
 e.press('action');e.press('action');assert.match(e.notices.pop(),/回程/)
 const t=play(tideway)
 t.press('down');t.cancelInput();t.tick();assert.equal(t.notices.length,0)
 t.press('down');t.tick();assert.match(t.notices.pop(),/邊界/)
 t.press('action');t.press('action');assert.match(t.notices.pop(),/冷卻/)
})
