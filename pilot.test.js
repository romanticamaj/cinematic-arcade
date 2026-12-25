import test from 'node:test'
import assert from 'node:assert/strict'
import {Pilot,forward} from './public/pilot.js'
function fly(p,seconds,input={}){
  for(let i=0;i<seconds*120;i++)p.step(1/120,input)
}
test('boost consumes energy, brake slows the ship',()=>{
  const p=new Pilot()
  p.health=60
  fly(p,1.3,{boost:true})
  assert.ok(p.pos.z < -300)
  assert.equal(p.health,60);assert.ok(p.energy<70)
  fly(p,.5,{brake:true})
  assert.ok(p.vel.length()<4)
})
test('drift preserves momentum in a turn',()=>{
  const p=new Pilot()
  fly(p,1,{thrust:1})
  const before=p.vel.clone()
  fly(p,.7,{yaw:1,drift:true})
  assert.ok(p.vel.equals(before));assert.ok(forward.clone().applyQuaternion(p.q).x>.85)
})
test('roll, pitch, thrust and lateral control',()=>{
  const p=new Pilot()
  fly(p,.7,{flip:true})
  assert.ok(p.pos.x>20);assert.ok(Math.abs(p.q.w)>.999)
  fly(p,.4,{pitch:1,roll:1})
  assert.ok(forward.clone().applyQuaternion(p.q).y>.35)
})
test('formation has four rows and moves laterally as it approaches',()=>{
  const p=new Pilot()
  assert.equal(p.enemies.length,28)
  fly(p,1)
  assert.ok(p.enemies[0].p.z>-600)
  assert.ok(p.enemies[0].p.x>-222)
  assert.ok(Math.abs(p.enemies[1].p.x-p.enemies[0].p.x-74)<1e-9)
})
test('shield intercepts shots from either side',()=>{
  for(const friend of [true,false]){
    const p=new Pilot(),count=p.blocks.length,b=p.blocks[5]
    p.shots.push({p:b.clone(),v:forward.clone().multiplyScalar(friend?940:-185),friend,life:1})
    fly(p,.05)
    assert.ok(p.blocks.length<count)
    assert.equal(p.shots.length,0)
  }
})
test('tracking and firing clear first wave and restore cover',()=>{
  const p=new Pilot()
  p.blocks.pop()
  for(let i=0;i<120*50&&p.wave===1;i++)p.step(1/120,{track:true,fire:true})
  // 4900 for the hulls, plus 340 from the chains kept between seven hits taken standing still.
  assert.equal(p.wave,2);assert.equal(p.kills,28);assert.equal(p.hits,7);assert.equal(p.score,4900+340)
  assert.equal(p.blocks.length,new Pilot().blocks.length)
})
test('fatal damage stops the simulation',()=>{
  const p=new Pilot()
  p.hurt(100);fly(p,2,{boost:true})
  assert.ok(p.over);assert.equal(p.pos.z,0)
})



