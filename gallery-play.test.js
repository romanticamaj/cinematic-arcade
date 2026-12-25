import {test} from 'node:test'
import assert from 'node:assert/strict'
import {T} from './games/stage.js'
import {tunnel,vault} from './games/depth.js'
import {crystal} from './games/crystal.js'
import {tideway} from './games/tideway.js'
import {foundry} from './games/foundry.js'

function play(game){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.08,120)
 const state={scene,tone(){},learn(){},finish(){},stats(v){state.hud=v},cue(v){state.hint=v}}
 const session=game.create({scene,camera,api:state})
 session.reset()
 state.press=session.press
 state.step=(frames=1,...buttons)=>{
   const held=new Set(buttons)
   for(let i=0;i<frames;i++)session.update(1/60,true,held)
 }
 return state
}

test('Echo: one slow charge per return and a successful early catch restores it',()=>{
 const g=play(tunnel)
 g.press('action')
 g.step(73)
 g.press('action');g.press('action');g.step()
 assert.match(g.hud,/慢放 1/)
 assert.equal(g.hint,'慢放中')
 g.step(24,'left','alt')
 for(let i=0;i<120&&!g.hud.includes('1/7');i++)g.step(1,'alt')
 assert.match(g.hud,/1\/7.*慢放 2.*200 分/)
})

test('Prism: two alternating cores let the next shot penetrate the shell',()=>{
 const g=play(vault)
 const shoot=()=>{g.press('action');g.step(16)}
 const turn=()=>{g.press('alt');g.step(19,'right');g.step(28)}
 shoot();assert.match(g.hud,/0\/8/)
 shoot();turn();shoot();shoot()
 assert.match(g.hint,/貫穿就緒/)
 turn();shoot()
 assert.match(g.hud,/3\/8/)
})

test('Bloom: cross-ring clears grant two extra seconds and start a streak',()=>{
 const g=play(crystal)
 g.press('up');g.press('action');g.step()
 assert.match(g.hud,/萌芽 3\/24.*95s$/)
 g.press('down');g.press('right');g.press('action');g.step()
 assert.match(g.hud,/萌芽 6\/24.*97s　連開 2$/)
 assert.match(g.hint,/雙環開花　加 2 秒/)
})

test('Drift: taking the opposite route repairs damage but carries and delivers no ore',()=>{
 const g=play(foundry),ship=g.scene.getObjectByName('Winch')
 g.step(230)
 assert.match(g.hud,/船體 4/)
 ship.position.set(-2,-4,-41)
 g.step()
 assert.match(g.hud,/^礦芯 0\/8　船體 5　載運 0　走廊 1\/4$/)
 assert.equal(g.hint,'船體修復')
})

test('Tideway: the pink lantern restores freeze once per crossing',()=>{
 const g=play(tideway)
 const cars=g.scene.children.filter(o=>o.name==='traffic')
 for(let i=0;i<1800;i++){
   g.step()
   if(cars.every(o=>Math.abs(o.position.x)>1.12))break
 }
 g.press('action')
 const hop=key=>{g.press(key);g.step(12)}
 for(let i=0;i<5;i++)hop('up')
 hop('right')
 assert.doesNotMatch(g.hud,/就緒/)
 hop('right')
 assert.match(g.hud,/凝時 就緒/)
 assert.match(g.hint,/120 分/)
 g.press('action');hop('left');hop('right')
 assert.doesNotMatch(g.hud,/就緒/)
})
