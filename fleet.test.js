import test from 'node:test'
import assert from 'node:assert/strict'
import {Fleet} from './public/fleet.js'
function run(g,n,move=0,fire=false){
  for(let i=0;i<n;i++)g.step(1/120,move,fire)
}
test('formation reverses and descends',()=>{
  const g=new Fleet()
  run(g,500)
  assert.equal(g.direction,-1)
  assert.equal(g.enemies[0].y,167)
})
test('both sides can break cover',()=>{
  for(const v of [-900,280]){
    const g=new Fleet()
    const before=g.blocks.length
    g.shots.push({x:174,y:v<0?730:610,v})
    run(g,30)
    assert.ok(g.blocks.length<before)
    assert.equal(g.shots.length,0)
  }
})
test('clear a wave and rebuild',()=>{
  const g=new Fleet()
  g.shots=g.enemies.map(e=>({x:e.x,y:e.y+8,v:-900}))
  run(g,1)
  assert.equal(g.score,900)
  run(g,180)
  assert.equal(g.wave,2)
  assert.equal(g.enemies.length,36)
  assert.equal(g.score,900)
})
test('invulnerability and last life',()=>{
  const g=new Fleet()
  for(let i=0;i<3;i++){
    g.immune=0
    g.shots=Array.from({length:2},()=>({x:600,y:769,v:300}))
    run(g,1)
    assert.equal(g.lives,2-i)
  }
  assert.ok(g.over)
})
test('idle run ends, controls stop at edge',()=>{
  const g=new Fleet(()=>{},()=>.5)
  run(g,20000,1)
  assert.equal(g.x,1168)
  assert.ok(g.over)
})
