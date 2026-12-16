import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from './games/stage.js'
import {rhythm} from './games/cloudline.js'

const beat=60/112
function dancer(fps){
  let t=0,stats
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(50,390/844)
  const player=rhythm.create({scene,camera,api:{stats:s=>stats=s,cue(){},tone(){},finish(){}}})
  const hips=scene.getObjectByName('LyraPivot')
  return {scene,hips,get stats(){return stats},
    advance(end,keys=[]){
      while(t<end){
        const next=Math.min(end,t+1/fps)
        player.update(next-t,true,new Set(keys),next)
        t=next
      }
    },
    tap(key){player.press('lane'+key)}
  }
}
test('cloudline cuts land on the same rail across refresh rates',()=>{
  const samples=[]
  for(const fps of [30,60,120]){
    const g=dancer(fps)
    g.advance(3);g.tap(0);g.advance(3.085)
    samples.push(g.hips.position.toArray())
    g.advance(3.21)
    assert.equal(g.hips.position.x,-2.15)
    assert.ok(Math.abs(g.hips.position.z-2.5)<1e-6)
    g.advance(3+beat);g.tap(1);g.advance(3+beat+.25)
    assert.equal(g.hips.position.x,0)
    assert.ok(Math.abs(g.hips.rotation.z-Math.PI)<.05)
    g.advance(3+2*beat);g.tap(2);g.advance(3+2*beat+.22)
    assert.equal(g.hips.position.x,2.15)
    g.advance(3+3*beat);g.tap(1);g.advance(3+3*beat+.43,['lane1'])
    assert.ok(Math.abs(g.hips.rotation.z)<.05)
    assert.match(g.stats,/連擊 4.*護盾/)
  }
  assert.deepEqual(samples[0],samples[1])
  assert.deepEqual(samples[0],samples[2])
})
test('cloudline rapid opposite cuts retain their hit and intercept a new target mid-slide',()=>{
  const g=dancer(30)
  const t=3+22*beat
  g.advance(t);g.tap(2)
  g.advance(t+.13);assert.ok(g.hips.position.x>0)
  g.tap(0);g.advance(t+.32)
  assert.equal(g.hips.position.x,-2.15)
  assert.match(g.stats,/連擊 2/)
  g.advance(t+beat);g.tap(0);g.advance(t+beat+.2)
  assert.match(g.stats,/連擊 3/)
})

test('cloudline beat clearance, landing prints and a connected sustain through inversion',()=>{
  const g=dancer(60)
  const named=name=>g.scene.getObjectByName(name)
  const visible=()=>g.scene.children.filter(o=>o.name==='Beat'&&o.visible)
  g.advance(3)
  assert.ok(visible().length)
  for(const note of visible())assert.ok(new T.Box3().setFromObject(note).min.y>.125)
  g.tap(0);g.advance(3.09)
  assert.ok(named('Print0').visible)
  g.advance(3+beat);g.tap(1);g.advance(3+beat+.09)
  assert.ok(!named('Print0').visible&&!named('UpperRail').visible)
  g.advance(3+beat+.25)
  assert.ok(named('UpperRail').visible)
  assert.ok(visible().length)
  for(const note of visible())assert.ok(new T.Box3().setFromObject(note).max.y<2.18)
  const t=3+3*beat
  g.advance(t);g.tap(1);g.advance(t+.12,['lane1'])
  const strip=named('HeldRibbon')
  assert.ok(strip.visible)
  const positions=strip.geometry.attributes.position
  assert.ok(Math.abs(positions.getZ(0)-2.7)<.6)
  assert.ok(Math.abs(positions.getZ(32)-(2.7-(.76*beat-.12)*11.5))<.001)
  g.advance(t+.44,['lane1'])
  assert.ok(!strip.visible)
})
