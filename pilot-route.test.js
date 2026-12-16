import test from 'node:test'
import assert from 'node:assert/strict'
import {Pilot,forward} from './public/pilot.js'

test('guided boost threads all gates and returns to fleet tracking',()=>{
  const p=new Pilot()
  for(let i=0;i<420&&!p.gates[2].done;i++)p.step(1/120,{boost:true,track:true})
  assert.equal(p.score,1500)
  assert.equal(p.charge,6)
  assert.ok(p.immune>1)
  p.step(1/120,{track:true})
  assert.equal(p.route,null)
  for(let i=0;i<730;i++)p.step(1/120,{})
  assert.equal(p.charge,0)
})

test('charged kills score twice the normal value',()=>{
  const p=new Pilot()
  p.charge=1
  p.shots.push({friend:true,p:p.enemies[0].p.clone(),v:forward.clone(),life:1})
  p.step(1/120,{})
  assert.equal(p.score,200)
})
