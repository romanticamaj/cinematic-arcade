import {test} from 'node:test'
import assert from 'node:assert/strict'
import {T} from './games/stage.js'
import {drive,surface,tidal,splits} from './games/tidal.js'
import {foundry,reach,sling} from './games/foundry.js'
import {tunnel,vault} from './games/depth.js'
import {crystal,clearCrystal} from './games/crystal.js'
import {Pilot} from './public/pilot.js'
function fixture(game){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.08,120)
 let result,learned=false,stats,clock=0,cue=''
 const session=game.create({scene,camera,api:{tone(){},stats:x=>stats=x,cue:x=>cue=x,learn(){learned=true},finish:(...args)=>result=args}})
 session.update(.01,false,new Set(),0)
 session.reset()
 return {session,scene,press:session.press,get learned(){return learned},get result(){return result},get stats(){return stats},get cue(){return cue},
  tick(h=[],dt=1/60){
    clock+=dt
    if(!result)session.update(dt,true,new Set(h),clock)
    assert.ok(camera.position.toArray().every(Number.isFinite))
  }}
}
test('wall ride: one entry, steering, coasting and braking diverge',()=>{
 const runs=[[1,false],[0,false],[0,true]].map(([turn,brake])=>{
   const s={d:280,u:24,speed:41,dx:0,boost:0,high:0}
   for(let i=0;i<75;i++)drive(s,turn,brake,1/60)
   return surface(s.d,s.u).y
 })
 assert.ok(runs[0]>runs[1]&&runs[1]>runs[2]+3,runs.join())
 assert.ok(surface(320,27).y>12)
 assert.ok(surface(320,-9).y<2)
})
test('complete three tidal sectors on the high line',()=>{
 const f=fixture(tidal)
 f.press('alt');assert.equal(f.session.intensity,1)
 const car=f.scene.getObjectByName('Vector')
 for(let i=0;i<4000&&!f.result;i++){
   if(i%290===0)f.press('action')
   const d=Math.max(0,-car.position.z)
   const goal=surface(d,splits[Math.min(2,Math.floor(d/600))][1])
   const error=goal.x-car.position.x
   f.tick(Math.abs(error)<.45?[]:error>0?['right']:['left'])
 }
 assert.ok(f.learned)
 assert.match(f.stats,/^門 3\/2　/)
 assert.equal(f.result?.[0],'抵達日落港',f.stats)
})
test('foundry: height changes collection, cable pulls without removing tangential motion',()=>{
 const v=(...p)=>new T.Vector3(...p)
 assert.equal(reach(v(2,-4,1),v(2,4,1),2),false)
 const vel=v(0,1,0)
 sling(v(0,0,0),vel,v(12,0,0),.1)
 assert.ok(vel.x>0&&vel.y===1)
})
test('foundry: pilot alternate gaps, feed the smelters past quota and escape the collapse',()=>{
 const f=fixture(foundry),p=f.scene.getObjectByName('Winch').position
 for(let i=0;i<5400&&!f.result;i++){
   const target=f.scene.children.find(o=>o.name==='Ore'&&o.position.z>=p.z-44&&o.position.z<=p.z)?.position
   if(!target){f.tick();continue}
   const x=target.x-p.x,y=target.y-p.y,h=[]
   if(Math.abs(x)>.3)h.push(x>0?'right':'left')
   if(Math.abs(y)>.3)h.push(y>0?'up':'down')
   f.tick(h)
 }
 assert.equal(f.result?.[0],'鑄場重啟',f.stats)
 assert.ok(f.result[4].delivered>=8&&f.result[4].acts===4,f.stats)
 assert.ok(f.learned)
})
test('vault: break alternating targets on two elevations',()=>{
 const f=fixture(vault)
 const wait=(n,h)=>{for(let i=0;i<n;i++)f.tick(h)}
 for(let j=0;j<8;j++){
   if(j){f.press('alt');wait(19,['right']);wait(28)}
   f.press('action');wait(18);f.press('action');wait(18)
 }
 assert.match(f.stats,/鏡環 0\/8/,f.stats)
 assert.match(f.cue,/第 二 環/)
 assert.equal(f.result,undefined)
 assert.ok(f.learned)
})
test('echo: intercept every act of angled returns, break the Aperture and collect an edge hit',()=>{
 const f=fixture(tunnel)
 const bat=f.scene.getObjectByName('Baton')
 const target=f.scene.children.find(o=>o.geometry?.parameters?.radius===.62)
 f.press('action')
 for(let i=0;i<4800&&!f.result;i++){
   const d=Math.atan2(target.position.x,-target.position.y)-bat.rotation.z
   const a=Math.atan2(Math.sin(d),Math.cos(d))
   f.tick(target.visible&&Math.abs(a)>.38?[a>0?'right':'left']:[])
 }
 assert.equal(f.result?.[0],'訊號送達',f.stats)
 assert.match(f.stats,/光圈 1[67]\/18/)
 assert.equal(f.result[4].damage,0)
 assert.ok(f.learned)
})
test('crystal: triplets wrap around the tower seam and work at different heights',()=>{
 const grid=Array.from({length:8},()=>[])
 for(const x of [7,0,1])grid[x].push({color:0})
 assert.equal(clearCrystal(grid).size,3)
 const f=fixture(crystal)
 f.press('up');f.press('action');f.tick()
 assert.ok(f.learned)
})
test('flight ring awards one repair for actual passage',()=>{
 const p=new Pilot(),gate=p.gates[0]
 p.pos.copy(gate.p);p.health=52
 p.step(.01,{});p.step(.01,{})
 assert.equal(p.health,67)
 assert.equal(p.score,500)
})
