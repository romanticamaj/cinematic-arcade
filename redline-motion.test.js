import {test} from 'node:test'
import assert from 'node:assert/strict'
import {T} from './games/stage.js'
import {orbit} from './games/redline.js'

function match(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera()
  let hud
  const session=orbit.create({scene,camera,api:{tone(){},stats(s){hud=s},cue(){}}})
  const blue=scene.getObjectByName('TideRig'),red=scene.getObjectByName('KilnRig')
  const flash=scene.getObjectByName('KnuckleFlash')
  const world=name=>blue.getObjectByName(name).getWorldPosition(new T.Vector3())
  const tick=(dt,keys=[])=>session.update(dt,true,new Set(keys))
  tick(0)
  return {tick,blue,red,camera,world,flash,get hud(){return hud},press:session.press}
}
test('80 ms frames show near-side jab, flash and retraction in order',()=>{
  const m=match()
  for(let i=0;i<4;i++)m.tick(.08)
  m.press('hit')
  m.tick(.08)
  assert.equal(m.flash.visible,false)
  m.tick(.08)
  assert.match(m.hud,/對手 96%/)
  assert.ok(m.flash.visible)
  const tip=m.world('LeadContact')
  const local=m.red.getObjectByName('Chest').worldToLocal(tip.clone())
  assert.ok(local.distanceTo(new T.Vector3(0,.405,.227))<.23)
  assert.ok(m.flash.position.distanceTo(m.camera.position)<tip.distanceTo(m.camera.position))
  assert.ok(m.world('LeadElbow').distanceTo(m.camera.position)<m.world('RearElbow').distanceTo(m.camera.position))
  m.tick(.08)
  assert.ok(m.blue.worldToLocal(m.world('LeadContact')).z<.94)
  m.tick(.08)
  assert.equal(m.flash.visible,false)
  assert.match(m.hud,/對手 96%/)
})
test('a missed jab makes no contact flash at low refresh',()=>{
  const m=match()
  m.press('hit')
  for(let i=0;i<4;i++){
    m.tick(.08,['left'])
    assert.equal(m.flash.visible,false)
    assert.match(m.hud,/對手 100%/)
  }
})
test('dodge slides and moves the feet before reaching the same final angle',()=>{
  for(const fps of [30,60,120]){
    const m=match()
    m.press('dodge')
    m.tick(1/fps)
    assert.ok(m.blue.position.x<0&&m.blue.position.x>-.18)
    assert.ok(m.blue.getObjectByName('LeadFoot').position.y>.079)
    for(let i=1;i<fps/5;i++)m.tick(1/fps)
    assert.ok(Math.abs(Math.atan2(m.blue.position.x,m.blue.position.z)+.32)<1e-6)
  }
})
