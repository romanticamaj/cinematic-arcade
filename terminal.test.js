import {test} from 'node:test'
import assert from 'node:assert/strict'
import {T} from './games/stage.js'
import {echo,prism} from './games/court.js'
import {drift} from './games/drift.js'
import {sunward} from './games/sunward.js'
import {bloom,blooms} from './games/bloom.js'
import {tideway} from './games/tideway.js'
import {archive} from './arcade/archive.js'

function run(game){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.08,120)
 let stats='',cue='',result,t=0,learned=false
 const session=game.create({scene,camera,api:{
   stats:x=>stats=x,cue:x=>cue=x,tone(){},learn(){learned=true},finish:(...args)=>result=args
 }})
 session.reset()
 return {scene,session,press:session.press,
  tick(held=[],dt=1/60){if(!result){t+=dt;session.update(dt,true,new Set(held),t)}},
  get stats(){return stats},get cue(){return cue},get result(){return result},get learned(){return learned}}
}
test('ten chronological stations have unique destinations, design, audio and sources',()=>{
 assert.equal(archive.length,10)
 assert.equal(new Set(archive.map(x=>x.href)).size,10)
 archive.forEach((e,i)=>{assert.ok(e.year>(archive[i-1]?.year||0));assert.ok(e.sound&&e.design&&e.goal&&e.insight&&e.source.startsWith('https://'))})
})
for(const game of [echo,prism])test(game.title+' returns edge shots, earns its stamp and reaches a final score',()=>{
 const g=run(game)
 const ball=g.scene.getObjectByName('Resonator').position
 const bat=g.scene.getObjectByName('Baton').position
 let previous=ball.z
 for(let i=0;i<60*200&&!g.result;i++){
   g.press('action')
   const aim=ball.x+(previous<ball.z&&ball.z>1?.85*Math.sin(i*.021):0)
   previous=ball.z
   if(g.stats.includes('4/4')||g.stats.includes('曲球就緒'))g.press('alt')
   g.tick(Math.abs(aim-bat.x)<.12?[]:[aim>bat.x?'right':'left'])
 }
 assert.ok(g.learned,g.stats)
 assert.ok(g.result?.[2]>0,g.stats)
 assert.equal(g.result[0],game===echo?'訊號送達':'金庫開啟',g.result.join())
})
test('Drift: aim with inertia, collect ore and reach extraction',()=>{
 const g=run(drift)
 const ship=g.scene.getObjectByName('Mantis')
 for(let i=0;i<60*140&&!g.result;i++){
   const targets=g.scene.children.filter(o=>['ore','rock'].includes(o.name))
   const dist=o=>ship.position.distanceTo(o.position)
   const rank=o=>dist(o)+(o.name==='ore'?-6:0)
   targets.sort((a,b)=>rank(a)-rank(b))
   const goal=targets[0],v=goal.position.clone().sub(ship.position)
   const error=-Math.atan2(v.x,-v.z)-ship.rotation.y
   const angle=Math.atan2(Math.sin(error),Math.cos(error))
   const h=Math.abs(angle)<.04?[]:[angle>0?'left':'right']
   if(goal.name==='ore'&&dist(goal)<3.2)g.press('alt')
   if(Math.abs(angle)<.14)h.push('action')
   h.push(goal.name==='ore'&&Math.abs(angle)<.42&&dist(goal)>1?'up':'down')
   g.tick(h)
 }
 assert.ok(g.learned)
 assert.equal(g.result?.[0],'鑄場重啟',g.stats)
})
test('Tideway: time stops, carry and correct landings deliver all three lanterns',()=>{
 const g=run(tideway)
 const pip=g.scene.getObjectByName('Pip')
 let n=0
 const advance=frames=>{for(let j=0;j<frames;j++)g.tick()}
 advance(1)
 for(let i=0;i<5400&&!g.result;i++){
   const row=Math.round(6-pip.position.z)
   if(row===0)n=Number(g.stats.match(/送達 (\d)/)[1])
   if(row>=11){
     const delta=[-3,3,0][n]-pip.position.x
     g.press(Math.abs(delta)<.55?'up':delta>0?'right':'left')
     advance(12);i+=11;continue
   }
   const road=row<5
   if(row===0||row===5){
     const lanes=g.scene.children.filter(o=>o.name===(road?'traffic':'raft'))
     const at=x=>road?lanes.every(o=>Math.abs(x-o.position.x)>1.12):
       [6,7,8,9,10].every(k=>lanes.some(o=>o.position.z===6-k&&Math.abs(x-o.position.x)<1.68))
     if(g.stats.includes('就緒')&&at(pip.position.x)){
       g.press('action')
       for(let k=0;k<(road?5:6);k++){g.press('up');advance(12);i+=12}
     }else if(i%120===0){
       g.press(pip.position.x>=3?'left':'right');advance(12);i+=11
     }else g.tick()
   }else g.tick()
 }
 assert.ok(g.learned,g.stats)
 assert.equal(g.result?.[0],'燈塔點亮',g.stats)
})
test('Sunward: change radio, navigate traffic and cross both forks',()=>{
 const g=run(sunward)
 g.press('alt');assert.equal(g.session.intensity,1)
 const car=g.scene.getObjectByName('Comet')
 for(let i=0;i<60*80&&!g.result;i++){
   const cars=g.scene.children.filter(o=>o.name==='Traffic'&&o.position.z<6.4&&o.position.z> -11).sort((a,b)=>b.position.z-a.position.z)
   const lane=car.position.x>1?3:car.position.x< -1?-3:0
   const obstacle=cars[0]?.position.x
   const aim=Math.abs(lane-obstacle)<1.9?(lane===0?(obstacle>0?-3:3):0):lane
   const dx=aim-car.position.x
   g.press('action')
   g.tick(Math.abs(dx)<.14?[]:[dx<0?'left':'right'])
 }
 assert.ok(g.learned)
 assert.equal(g.result?.[0],'抵達日落港',g.stats)
})
test('Bloom: count intersecting straight triples once',()=>{
 const g=Array.from({length:6},()=>[])
 for(let i=0;i<3;i++)g[i].push({kind:1})
 g[1].push({kind:1},{kind:1})
 assert.equal(blooms(g).size,5)
})
test('Bloom: rotate and swap pairs to grow 36 crystals on a known seed',t=>{
 t.mock.method(Math,'random',(()=>{let j=0;return ()=>j++%2?.3:.01})())
 const g=run(bloom)
 for(let i=0;i<18&&!g.result;i++){
   g.press('up')
   g.press('alt')
   for(let j=0;j<2-i%3;j++)g.press('left')
   g.press('action');g.tick()
 }
 assert.ok(g.learned)
 assert.equal(g.result?.[0],'溫室甦醒',g.stats)
})
