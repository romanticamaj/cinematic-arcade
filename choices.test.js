import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from './games/stage.js'
import {courier} from './games/courier.js'
import {tidal} from './games/tidal.js'
import {orbit} from './games/redline.js'
import {rhythm} from './games/cloudline.js'

function session(game){
  let stats='',cue='',clock=0
  const s=game.create({scene:new T.Scene(),camera:new T.PerspectiveCamera(),api:{
    stats:x=>stats=x,cue:x=>cue=x,tone(){},finish(){},learn(){}
  }})
  s.reset()
  return {press:s.press,get stats(){return stats},get cue(){return cue},
    step(keys=[],dt=.02){clock+=dt;s.update(dt,true,new Set(keys),clock)}
  }
}

test('cloudline counts either ring once and offers a shield or points',()=>{
  for(const lane of [0,2]){
    const g=session(rhythm)
    g.step([],3+7*60/112)
    g.press('lane'+lane)
    g.step()
    assert.match(g.stats,lane===0?/100.*連擊 1.*護盾/:/280.*連擊 1/)
  }
})

test('courier reroutes an urgent delivery after picking up the first core',()=>{
  const g=session(courier)
  for(let i=0;i<10;i++)g.step(['right'])
  for(let i=0;i<45;i++)g.step()
  assert.match(g.cue,/青環急件/)
})

test('redline spends a counter charge to restore health',()=>{
  const g=session(orbit)
  for(let i=0;i<300&&!g.cue.includes('修復');i++){
    g.step()
    if(g.cue==='現在閃身')g.press('dodge')
  }
  assert.match(g.stats,/你 88%.*能量 1/)
  g.press('parry')
  g.step()
  assert.match(g.stats,/你 100%.*能量 0/)
})

test('sunward awards a separate bonus for each route',()=>{
  for(const direction of ['left','right']){
    const g=session(tidal)
    for(let i=0;i<900&&!g.cue.includes('+350 分 ·')&&!g.cue.includes('橋下 +4');i++)g.step([direction])
    assert.match(g.cue,direction==='left'?/橋下 \+4/:/磁軌 \+350 分 ·/)
  }
})
