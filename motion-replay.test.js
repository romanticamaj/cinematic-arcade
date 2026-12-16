import {test} from 'node:test'
import assert from 'node:assert/strict'
import {T} from './games/stage.js'
import {Pilot} from './public/pilot.js'
import {foundry} from './games/foundry.js'
import {tideway} from './games/tideway.js'
import {crystal} from './games/crystal.js'

function run(game){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.08,120)
  const noop=()=>{}
  const session=game.create({scene,camera,api:{tone:noop,learn:noop,stats:noop,cue:noop,finish:noop}})
  session.reset()
  return {session,scene,tick:(held=[])=>session.update(1/60,true,new Set(held))}
}

test('Starfall rolls finish during tracking without storing a deferred rotation',()=>{
  const p=new Pilot()
  for(let i=0;i<120;i++)p.step(1/120,{track:true,flip:i===0})
  assert.equal(p.roll,0)
  const before=p.q.clone()
  p.step(1/120,{})
  assert.ok(p.q.angleTo(before)<1e-6)
})

test('Foundry impact slides over cargo; immunity cannot sink the tug into it',()=>{
  const {scene,tick}=run(foundry)
  const p=scene.getObjectByName('Winch').position
  for(let i=0;i<360;i++){
    const y=p.y
    tick(p.z< -37?['down']:[])
    assert.ok(Math.abs(y-p.y)<.3)
    if(Math.abs(p.z+39)<2.819)assert.ok(Math.abs(p.y)>=2.19)
  }
  assert.ok(p.z< -43)
})

test('Tideway reset restores the starting pose after a sideways hop',()=>{
  const {scene,session,tick}=run(tideway)
  const pip=scene.getObjectByName('Pip')
  session.press('right');tick()
  assert.notEqual(pip.rotation.y,0)
  session.reset()
  assert.equal(pip.rotation.y,0)
  assert.equal(pip.position.x,0)
})

test('Bloom holds matching stones through the landing and clears them on reset',()=>{
  const {scene,session,tick}=run(crystal)
  let count=0
  function stones(){
    count=0
    scene.traverse(o=>{if(o.isLineSegments)count++})
    return count
  }
  const initial=stones()
  session.press('up');session.press('action');tick()
  assert.equal(stones(),initial+1)
  for(let i=0;i<30;i++)tick()
  assert.equal(stones(),initial-2)
  session.reset()
  assert.equal(stones(),initial)
})

import {tunnel,vault} from './games/depth.js'
import {courier} from './games/courier.js'

test('Echo carries the ball with the paddle before a deep serve',()=>{
 const {scene,session,tick}=run(tunnel)
 const ball=scene.getObjectByName('Resonator'),bat=scene.getObjectByName('Baton')
 for(let i=0;i<32;i++)tick(['right','alt'])
 assert.ok(bat.position.z< -3.9)
 assert.ok(Math.abs(ball.position.distanceTo(bat.position)-.32)<1e-5)
 const start=ball.position.clone()
 session.press('action');tick(['alt'])
 assert.ok(start.distanceTo(ball.position)<.33)
})

test('Prism beam follows the moving seat until it cools and resets cleanly',()=>{
 const {scene,session,tick}=run(vault)
 const ray=scene.getObjectByName('Prism ray'),seat=scene.getObjectByName('Baton')
 tick()
 session.press('action')
 for(let i=0;i<6;i++){
   tick(['right'])
   assert.ok(ray.visible)
   assert.ok(ray.localToWorld(new T.Vector3(0,0,-.5)).distanceTo(seat.position)<.00001)
 }
 session.reset()
 assert.equal(ray.visible,false)
})

test('Night Shift vault reaches the other side in a continuous arc and resets midair',()=>{
 const {scene,session,tick}=run(courier)
 const fox=scene.children.find(o=>o.userData.tails)
 tick(['down']);session.press('vault')
 for(let i=0;i<11;i++)tick()
 assert.ok(fox.position.y>1.65)
 assert.ok(fox.position.z> -4.2&&fox.position.z< -3.9)
 for(let i=0;i<12;i++)tick()
 assert.equal(fox.position.z,-3)
 assert.ok(fox.position.y<.86)
 session.reset()
 tick(['down']);session.press('vault');tick()
 session.reset();tick()
 assert.equal(fox.position.z,-5)
})
