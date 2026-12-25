import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run} from './arcade.mjs'
import {driftRoute} from './route-drift.mjs'
import {modes} from '../arcade/pace.js'
import {foundry,course,sections,quotas,loadValue} from '../games/foundry.js'

// Every case drives the real cabinet session through the same inputs a player has.
const fly=(mode,style,fps=60)=>{const g=run('drift',mode,fps);driftRoute(g,style);return g}
const tug=g=>g.scene.getObjectByName('Winch').position
const named=(g,name)=>g.scene.children.filter(o=>o.name===name)
const marks=(g,kind)=>named(g,'Gate').filter(m=>m.userData.kind===kind).sort((a,b)=>b.position.z-a.position.z)
const facts=g=>g.result[4]
const daring={graze:true,sling:true}
// Push the stick toward a point until `done`, without any planning.
function steer(g,target,done,keys=[]){
 const p=tug(g)
 for(let i=0;i<4000&&!g.result&&!done();i++){
   const {x,y}=target()
   g.tick([...keys,...(Math.abs(x-p.x)>.3?[x>p.x?'right':'left']:[]),...(Math.abs(y-p.y)>.3?[y>p.y?'up':'down']:[])])
 }
}

test('drift · the three difficulties chain different sections, hazards and quotas',()=>{
 const shape=d=>sections[d].map(s=>s.kind+s.gates).join()
 assert.equal(new Set([0,1,2].map(shape)).size,3)
 assert.deepEqual(sections.map(list=>list.length),[3,4,5])
 assert.deepEqual(sections.map(list=>list.map(s=>s.kind)),[['wall','press','escape'],['wall','press','arm','escape'],['wall','press','arm','mixed','escape']])
 for(const [d,mode] of modes.entries()){
   const slots=course(d),kinds=new Set(slots.map(s=>s.kind))
   const ores=slots.filter(s=>s.section<sections[d].length-1&&s.kind!=='furnace').length
   assert.equal(slots.at(-1).kind,'exit')
   assert.equal(slots.filter(s=>s.kind==='furnace').length,sections[d].length-1)
   assert.ok(quotas[d]<ores&&quotas[d]>ores/2,mode+' quota must need both sides of the route')
   assert.equal(kinds.has('arm'),d>0)
   assert.equal(slots.some(s=>s.slag>0),d>0)
   assert.equal(slots.some(s=>s.slag>1),d>1)
   // Slag never drifts across the approach to a smelter mouth or the exit.
   assert.ok(slots.every(s=>!s.slag||(s.kind!=='furnace'&&s.kind!=='exit'&&s.n>0)))
   assert.equal(slots[0].z,-39)
   assert.ok(slots.every((s,i)=>!i||s.z===slots[i-1].z-44))
 }
 assert.deepEqual(quotas,[4,8,14])
})

test('drift · a clean route takes clearly different time on each difficulty and never fills more than four HUD columns',()=>{
 const times=modes.map(mode=>{
   const g=run('drift',mode),tick=g.tick
   g.tick=(...a)=>{
     tick(...a)
     assert.ok(g.stats.split('　').length<=4,g.stats)
     assert.ok(!/\p{Extended_Pictographic}/u.test(g.stats+g.cue))
   }
   driftRoute(g)
   assert.equal(g.result[3],true)
   return g.time
 })
 assert.ok(times[0]>45&&times[2]<170,times.join())
 assert.ok(times[1]-times[0]>10&&times[2]-times[1]>10,times.join())
})

test('drift · ore rides on the tug until a smelter mouth banks it and opens the next section',()=>{
 const g=run('drift','arcade')
 assert.match(g.stats||'',/^$/)
 driftRoute(g,{until:g=>g.stats.includes('爐口')})
 assert.equal(g.stats,'礦芯 0/8　船體 5　載運 4　爐口')
 assert.equal(g.count('gate'),0)
 driftRoute(g,{until:g=>g.stats.includes('衝壓')})
 assert.equal(g.stats,'礦芯 4/8　船體 5　載運 0　衝壓 1/4')
 assert.equal(g.count('gate'),1)
 assert.equal(g.count('section'),1)
 let seen=''
 for(let i=0;i<240&&!seen;i++){driftRoute(g,{until:()=>true});if(g.cue.includes('第二區'))seen=g.cue}
 assert.equal(seen,'第二區　衝壓機廊')
 // Four at once is worth more than four single trips.
 assert.equal(loadValue(4),2600)
 assert.ok(loadValue(4)>4*loadValue(1))
})

test('drift · missing the mouth keeps the load aboard, and the next smelter takes all of it',()=>{
 const g=run('drift','arcade')
 driftRoute(g,{until:g=>g.stats.includes('爐口')})
 const mouth=named(g,'Furnace').find(m=>m.visible).position
 steer(g,()=>({x:mouth.x>0?-8:8,y:mouth.y>0?-6.4:6.4}),()=>!g.stats.includes('爐口'))
 assert.equal(g.count('gate'),0)
 assert.match(g.stats,/^礦芯 0\/8　船體 5　載運 4　衝壓/)
 assert.match(g.cue,/錯過爐口/)
 driftRoute(g)
 assert.equal(g.result[3],true)
 assert.equal(facts(g).bestLoad,8)
 assert.equal(facts(g).delivered,12)
})

test('drift · ramming cargo costs hull, spills one carried ore and voids the graze',()=>{
 const g=run('drift','arcade')
 driftRoute(g,{until:g=>g.stats.includes('載運 1')})
 steer(g,()=>({x:tug(g).x,y:0}),()=>g.count('damage')>0)
 assert.equal(g.count('damage'),1)
 assert.match(g.stats,/船體 4　載運 0/)
 assert.match(g.cue,/擦撞，避開貨櫃　掉了一枚礦芯/)
 g.wait(120)
 assert.equal(g.result[3],false)
 assert.equal(facts(g).lost,1)
 assert.equal(facts(g).graze,0)
 assert.equal(facts(g).perfect,false)
 assert.equal(g.count('pass'),0)
})

test('drift · skimming a cargo edge pays a rising graze bonus that a safe line never earns',()=>{
 const safe=fly('arcade'),close=fly('arcade',{graze:true})
 assert.equal(facts(safe).graze,0)
 assert.equal(safe.count('pass'),0)
 const {graze,maxGraze,damage}=facts(close)
 assert.equal(damage,0)
 assert.ok(graze>=4&&maxGraze===graze,JSON.stringify(facts(close)))
 assert.equal(close.count('pass'),graze)
 let bonus=0
 for(let k=1;k<=graze;k++)bonus+=150*Math.min(5,k)
 assert.equal(close.result[2]-safe.result[2],bonus)
})

test('drift · collecting on the cable pays a sling bonus, and every link is released',()=>{
 const safe=fly('arcade'),swing=fly('arcade',{sling:true})
 assert.equal(facts(safe).slings,0)
 assert.equal(safe.count('link'),0)
 assert.ok(facts(swing).slings>=3,JSON.stringify(facts(swing)))
 assert.equal(swing.count('link'),swing.count('unlink'))
 assert.ok(swing.count('link')>=facts(swing).slings)
 assert.equal(facts(swing).damage,0)
 assert.ok(swing.result[2]>=safe.result[2]+200*facts(swing).slings-200)
})

test('drift · presses slide, melt arms turn and slag drifts, each hurting only on contact',()=>{
 const g=run('drift','arcade')
 driftRoute(g,{until:g=>g.stats.includes('衝壓 1')})
 const press=marks(g,'press')[1],before=press.userData.cy
 g.wait(.5)
 assert.ok(Math.abs(press.userData.cy-before)>.2&&Math.abs(press.userData.cy)<=2)
 // Chase the first drifting rock instead of avoiding it.
 driftRoute(g,{until:g=>g.stats.includes('衝壓 2')})
 const rock=named(g,'Slag').find(r=>r.visible&&r.position.z<tug(g).z)
 const x0=rock.position.x,t0=g.time
 g.wait(.25)
 assert.ok(Math.abs(Math.abs(rock.position.x-x0)-Math.abs(rock.userData.vx)*(g.time-t0))<.2)
 steer(g,()=>rock.position,()=>g.count('damage')>0||tug(g).z<rock.position.z-3)
 assert.equal(g.count('damage'),1)
 assert.match(g.cue,/飄移熔渣/)
 assert.equal(rock.visible,false)
 // The hub of a melt arm is never clear.
 driftRoute(g,{until:g=>g.stats.includes('旋臂 1')})
 const arm=marks(g,'arm').find(m=>!m.userData.passed),a0=arm.userData.angle,t1=g.time
 g.wait(.5)
 assert.ok(Math.abs(arm.userData.angle-a0-arm.userData.spin*(g.time-t1))<1e-6&&arm.userData.spin!==0)
 const hits=g.count('damage')
 steer(g,()=>({x:0,y:0}),()=>g.count('damage')>hits||tug(g).z<arm.position.z-3)
 assert.equal(g.count('damage'),hits+1)
 assert.match(g.cue,/等旋臂轉開/)
 // Practice has neither arms nor slag anywhere on its course.
 const easy=run('drift','practice'),tick=easy.tick
 easy.tick=(...a)=>{tick(...a);assert.ok(named(easy,'Slag').every(r=>!r.visible))}
 driftRoute(easy)
 assert.equal(marks(easy,'arm').length,0)
})

test('drift · the last smelter starts a faster collapse run, and braking in it is fatal',()=>{
 const g=run('drift','arcade')
 driftRoute(g,{until:g=>g.stats.includes('熔流')})
 assert.equal(g.count('burst'),1)
 assert.match(g.cue,/鑄場崩塌/)
 assert.match(g.stats,/^礦芯 12\/8　船體 5　載運 0　熔流 \d+m$/)
 g.wait(1)
 const z=tug(g).z
 g.wait(1)
 assert.ok(z-tug(g).z>13.5,'collapse speed '+(z-tug(g).z))
 const slow=run('drift','arcade')
 driftRoute(slow,{until:g=>g.stats.includes('熔流')})
 slow.wait(20,['alt'])
 assert.deepEqual(slow.result.slice(0,1),['熔流吞沒'])
 assert.equal(slow.result[3],false)
 assert.equal(facts(slow).margin,0)
 driftRoute(g)
 assert.equal(g.result[0],'鑄場重啟')
 assert.equal(g.result[3],true)
 assert.ok(facts(g).margin>10)
 assert.equal(g.count('wave'),1)
})

test('drift · falling short of the quota ends the shift early, and the exact quota still escapes',()=>{
 const none=fly('arcade',{skip:99})
 assert.equal(none.result[0],'配額不足')
 assert.equal(none.result[3],false)
 assert.ok(none.time<40,'ended at '+none.time)
 assert.equal(facts(none).delivered,0)
 const short=fly('practice',{skip:3})
 assert.equal(short.result[0],'配額不足')
 const exact=fly('practice',{skip:2})
 assert.equal(exact.result[3],true)
 assert.equal(facts(exact).delivered,quotas[0])
 assert.ok(exact.result[2]>=foundry.medals.practice[0]&&exact.result[2]<foundry.medals.practice[1])
})

test('drift · the finish reports verifiable facts for all three difficulties',()=>{
 const expected=[{acts:3,delivered:6,salvage:2},{acts:4,delivered:12,salvage:3},{acts:5,delivered:18,salvage:5}]
 for(const [d,mode] of modes.entries()){
   const g=fly(mode),f=facts(g)
   assert.equal(g.result.length,5)
   assert.ok(Object.values(f).every(v=>typeof v==='boolean'||Number.isFinite(v)),JSON.stringify(f))
   assert.deepEqual({acts:f.acts,delivered:f.delivered,salvage:f.salvage},expected[d])
   assert.equal(f.available,f.delivered)
   assert.equal(f.ores,f.delivered+f.salvage)
   assert.equal(f.damage,0)
   assert.equal(g.count('damage'),0)
   assert.equal(f.lost,0)
   assert.equal(f.perfect,true)
   assert.equal(f.score,g.result[2])
   assert.ok(Math.abs(f.time-g.time)<.06)
   assert.equal(g.count('collect'),f.ores)
   assert.equal(g.count('gate'),sections[d].length-1)
 }
})

test('drift · five feats judge the facts, and scripted runs earn them',()=>{
 const {feats}=foundry
 assert.equal(feats.length,5)
 assert.equal(new Set(feats.map(f=>f.id)).size,5)
 assert.ok(feats.every(f=>/^[a-z]+(-[a-z]+)*$/.test(f.id)&&f.name&&f.hint))
 const by=id=>feats.find(f=>f.id===id).test
 const win=mode=>({won:true,score:1,mode})
 assert.equal(by('no-damage')({damage:0},win('arcade')),true)
 assert.equal(by('no-damage')({damage:0},win('practice')),false)
 assert.equal(by('no-damage')({damage:1},win('expert')),false)
 assert.equal(by('no-damage')({damage:0},{...win('arcade'),won:false}),false)
 assert.equal(by('graze-five')({graze:5},win('practice')),true)
 assert.equal(by('graze-five')({graze:4},win('expert')),false)
 assert.equal(by('full-load')({bestLoad:4},win('arcade')),true)
 assert.equal(by('full-load')({bestLoad:3},win('arcade')),false)
 assert.equal(by('sling-three')({slings:3},win('arcade')),true)
 assert.equal(by('sling-three')({slings:2},win('arcade')),false)
 assert.equal(by('clean-sweep')({delivered:18,available:18},win('expert')),true)
 assert.equal(by('clean-sweep')({delivered:12,available:12},win('arcade')),false)
 assert.equal(by('clean-sweep')({delivered:17,available:18},win('expert')),false)
 const earned=(g,mode)=>feats.filter(f=>f.test(facts(g),{won:g.result[3],score:g.result[2],mode})).map(f=>f.id)
 assert.deepEqual(earned(fly('arcade'),'arcade'),['no-damage','full-load'])
 assert.deepEqual(earned(fly('practice'),'practice'),[])
 assert.deepEqual(earned(fly('expert',daring),'expert'),['no-damage','graze-five','full-load','sling-three','clean-sweep'])
})

test('drift · medals rise, a safe clear earns silver and gold needs the risk mechanics',()=>{
 for(const mode of modes){
   const [bronze,silver,gold]=foundry.medals[mode]
   assert.ok(0<bronze&&bronze<silver&&silver<gold)
   const safe=fly(mode).result[2],bold=fly(mode,daring).result[2]
   assert.ok(safe>=silver&&safe<gold,mode+' safe '+safe)
   assert.ok(bold>=gold,mode+' daring '+bold)
 }
})

test('drift · without input the tug is lost on every difficulty',()=>{
 for(const mode of modes){
   const g=run('drift',mode)
   g.wait(120)
   assert.equal(g.result?.[3],false,mode+' '+g.stats)
   assert.ok(g.time<100)
   assert.equal(g.result[2],facts(g).score)
   assert.ok(facts(g).delivered<quotas[modes.indexOf(mode)])
 }
})

const shown=g=>{let n=0;g.scene.traverseVisible(()=>n++);return n}

test('drift · resetting twice clears the collapse, the load and every hazard',()=>{
 const g=run('drift','expert')
 driftRoute(g,{sling:true,until:g=>g.stats.includes('熔流')})
 g.wait(1.5)
 assert.equal(named(g,'Meltwall')[0].visible,true)
 g.session.reset();g.session.reset()
 g.time=0;g.result=null;g.sounds.length=0
 const fresh=run('drift','expert')
 g.tick();fresh.tick()
 assert.equal(g.stats,fresh.stats)
 assert.equal(g.stats,'礦芯 0/14　船體 5　載運 0　走廊 1/4')
 assert.equal(g.cue,fresh.cue)
 assert.ok(g.camera.position.distanceTo(fresh.camera.position)<1e-9)
 assert.equal(g.camera.fov,fresh.camera.fov)
 assert.equal(named(g,'Meltwall')[0].visible,false)
 const picture=h=>['Ore','Slag','Furnace','Exit'].map(name=>named(h,name).map(o=>[o.visible,...o.position.toArray()].join()).join(';'))
 assert.deepEqual(picture(g),picture(fresh))
 driftRoute(g);driftRoute(fresh)
 assert.deepEqual(g.result,fresh.result)
 // The cabinet keeps one session and only changes the difficulty between runs.
 for(const mode of ['practice','arcade']){
   g.mode=mode;g.session.reset();g.time=0;g.result=null;g.sounds.length=0
   const other=fly(mode)
   driftRoute(g)
   assert.deepEqual(g.result,other.result,mode)
   // Rigs beyond a shorter course stay parked and hidden, so compare what is on show.
   assert.equal(shown(g),shown(other),mode)
   assert.equal(marks(g,'arm').length,marks(other,'arm').length)
 }
})
