import assert from 'node:assert/strict'
import test from 'node:test'
import {T} from './games/stage.js'
import {courier} from './games/courier.js'
import {orbit} from './games/redline.js'
import {rhythm} from './games/cloudline.js'

function setup(game) {
  let stats='', cue='', result, elapsed=0
  const scene=new T.Scene(), camera=new T.PerspectiveCamera()
  const session=game.create({scene,camera,api:{
    stats:text=>{stats=text}, cue:text=>{cue=text}, finish:(...message)=>{result=message}, tone(){}
  }})
  session.reset()
  return {
    get stats(){return stats},get cue(){return cue},get result(){return result},
    press:session.press,
    tick(dt=.02,held=[]){elapsed+=dt;session.update(dt,true,new Set(held),elapsed)}
  }
}

test('the courier can collect a core after rotating the camera',()=>{
  const game=setup(courier)
  game.press('turn')
  game.press('pulse')
  for(let i=0;i<18;i++)game.tick(.02,['up'])
  assert.match(game.stats,/0\/7/)
  for(let i=0;i<20;i++)game.tick(.02,['down'])
  assert.match(game.stats,/1\/7/)
  assert.match(game.stats,/7s/)
})

test('redline can be won by answering every strike across the three-fight ladder',()=>{
  const game=setup(orbit)
  let last=''
  for(let i=0;i<8000&&!game.result;i++){
    if(game.cue==='現在格擋'&&last!==game.cue)game.press('parry')
    if(game.cue==='現在閃身'&&last!==game.cue)game.press('dodge')
    if(game.cue.includes('出拳'))game.press('hit')
    last=game.cue
    game.tick()
  }
  assert.ok(game.result)
  assert.match(game.result[1],/^3 戰全勝/)
  assert.equal(game.result[3],true)
  assert.equal(game.result[4].damage,0)
})
test('redline parrying alone cannot get past the heavy and grab fighters',()=>{
  const game=setup(orbit)
  let last=''
  for(let i=0;i<8000&&!game.result;i++){
    if(game.cue==='現在格擋'&&last!==game.cue)game.press('parry')
    if(game.cue.includes('按住出拳'))game.press('hit')
    last=game.cue
    game.tick()
  }
  assert.equal(game.result[3],false)
  assert.match(game.result[1],/^止步第 [12] 戰/)
})

test('cloudline registers on-beat input and completes its full track',()=>{
  const game=setup(rhythm)
  game.tick(3)
  game.press('lane0')
  game.tick(.01)
  assert.match(game.stats,/100/)
  assert.match(game.cue,/PERFECT/)
  for(let i=0;i<4000&&!game.result;i++)game.tick()
  assert.match(game.result[1],/1\/144/)
  assert.equal(game.result[4].sections,4)
})

test('vault crosses the first wall and has a cooldown',()=>{
  const game=setup(courier)
  game.press('vault')
  game.tick(.02,['down'])
  assert.match(game.stats,/越牆 3s/)
  assert.equal(game.cue,'越牆')
  for(let i=0;i<160;i++)game.tick()
  assert.match(game.stats,/越牆 就緒/)
})

test('parry and evade earn an overload that spends both charges',()=>{
  const game=setup(orbit)
  for(let i=0;i<300&&!game.stats.includes('超載就緒');i++){
    game.tick()
    if(game.cue==='現在格擋')game.press('parry')
    if(game.cue==='現在閃身')game.press('dodge')
  }
  assert.match(game.stats,/超載就緒/)
  game.press('burst')
  game.tick()
  assert.match(game.stats,/你 100%.*對手 68%.*能量 0\/2/)
})

test('holding through a sustain earns points and early release breaks the chain',()=>{
  for(const sustain of [true,false]){
    const game=setup(rhythm)
    game.tick(3+3*60/112)
    game.press('lane1')
    for(let i=0;i<20;i++)game.tick(.02,sustain?['lane1']:[])
    assert.match(game.stats,sustain?/220.*連擊 1/:/100.*連擊 0/)
  }
})

test('eight consecutive hits double the multiplier and an off-beat tap resets it',()=>{
  const game=setup(rhythm)
  for(const [i,lane] of [0,1,2,1,0,2,1,2].entries()){
    game.tick(i===0?3:60/112-.4)
    game.press('lane'+lane)
    for(let j=0;j<20;j++)game.tick(.02,['lane'+lane])
  }
  assert.match(game.stats,/連擊 8.*×2/)
  game.press('lane0')
  game.tick()
  assert.match(game.stats,/連擊 0.*×1/)
})
