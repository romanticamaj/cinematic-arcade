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

test('redline can be won by parrying and countering for two rounds',()=>{
  const game=setup(orbit)
  let last=''
  for(let i=0;i<5000&&!game.result;i++){
    if(game.cue==='現在格擋'&&last!==game.cue)game.press('parry')
    if(game.cue.includes('出拳'))game.press('hit')
    last=game.cue
    game.tick()
  }
  assert.ok(game.result)
  assert.match(game.result[1],/^2 : 0/)
})

test('cloudline registers on-beat input and completes its full track',()=>{
  const game=setup(rhythm)
  game.tick(3)
  game.press('lane0')
  game.tick(.01)
  assert.match(game.stats,/100/)
  assert.match(game.cue,/PERFECT/)
  for(let i=0;i<2000&&!game.result;i++)game.tick()
  assert.match(game.result[1],/1\/70/)
})
