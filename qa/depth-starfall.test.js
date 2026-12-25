import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,PerspectiveCamera,Vector3} from 'three'
import {Pilot,campaigns,medals,feats,bossNames,powerNames} from '../public/pilot.js'
import {Theatre} from '../public/theatre.js'
import {sortie} from './routes.mjs'
import {modes} from '../arcade/pace.js'
import cues from '../soundtrack/cues.json' with {type:'json'}

// Reference lines are expensive. Fly each one once.
const flown=new Map()
function fly(mode,style='plain',fps=60){
 const key=[mode,style,fps].join()
 if(!flown.has(key)){
   const log=[]
   const gates=p=>p.stageTime<4&&!p.boss&&p.gates.some(g=>!g.done)?{boost:true,track:true,yaw:0,pitch:0}:null
   const options={
     plain:{hunt:false},
     hunter:{},
     held:{hold:true},
     rings:{also:gates},
     still:{also:()=>({side:0,lift:0,thrust:0})}
   }[style]
   const p=sortie(mode,fps,{...options,event:(type,at,extra)=>log.push([type,extra])})
   flown.set(key,{p,log,facts:p.facts(),run:{won:p.won,score:p.score,mode}})
 }
 return flown.get(key)
}
// Jump to a stage on a fresh pilot. Health is raised so a probe can watch one rule at a time.
function at(mode,stage,event=()=>{}){
 const p=new Pilot(event,mode)
 while(p.wave<stage)p.spawn()
 p.health=100;p.attack=1e9
 return p
}
const run=(p,seconds,input={},each)=>{
 for(let i=0;i<seconds*120&&!p.over;i++){p.step(1/120,input);each?.()}
}
const strike=(p,target)=>{
 p.shots.push({friend:true,p:target.p.clone(),v:new Vector3(),life:1})
 p.step(1/120,{})
}
const skipIntro=p=>{while(p.intro>0)p.step(1/120,{})}
const feature=plan=>Object.keys(plan).filter(k=>k!=='name'&&k!=='saucer'&&k!=='rows'&&k!=='final').sort().join('+')||'rows'

test('starfall · every campaign has six or more waves, a mid boss and a final boss, and each wave adds something',()=>{
 for(const mode of modes){
   const plans=campaigns[mode]
   const waves=plans.filter(p=>!p.boss),bosses=plans.filter(p=>p.boss)
   assert.ok(waves.length>=6,mode)
   assert.deepEqual(bosses.map(p=>p.boss),[1,2])
   assert.equal(plans.at(-1).final,true)
   const middle=plans.findIndex(p=>p.boss===1)
   assert.ok(middle>=3&&middle<plans.length-3,'mid boss sits inside the campaign')
   assert.equal(new Set(plans.map(p=>p.name)).size,plans.length)
   // No two waves of one campaign rely on the same set of mechanics.
   assert.equal(new Set(waves.map(feature)).size,waves.length,mode+' '+waves.map(feature))
   assert.ok(waves.every(p=>p.saucer?.length),'a mystery saucer visits every wave')
 }
})

test('starfall · the three modes differ in structure, not only in numbers',()=>{
 const shape=mode=>campaigns[mode].map(p=>[p.name,feature(p),p.rows||0,p.split||0,p.gens||0,p.rocks||0].join(':')).join(' | ')
 assert.equal(new Set(modes.map(shape)).size,3)
 assert.equal(campaigns.practice[0].rows,3);assert.equal(campaigns.arcade[0].rows,4)
 assert.equal(campaigns.expert[0].wings,true)
 assert.ok(campaigns.expert.some(p=>p.split&&p.gens&&p.rocks),'only expert has the combined assault')
 assert.ok(!campaigns.practice.some(p=>p.drift)&&campaigns.arcade.some(p=>p.drift))
 // Boss phase counts and whole attacks depend on the mode.
 const phases=mode=>[4,8].map(stage=>at(mode,stage).boss.phases)
 assert.deepEqual(modes.map(phases),[[2,2],[2,3],[3,4]])
 const pods=mode=>[4,8].map(stage=>at(mode,stage).enemies.filter(e=>e.kind==='pod').length)
 assert.deepEqual(modes.map(pods),[[3,2],[4,2],[4,4]])
 const times=modes.map(mode=>fly(mode).facts.time)
 assert.ok(times[0]+15<times[1]&&times[1]+8<times[2],times.join())
})

test('starfall · the reference line clears the whole campaign in every mode and reports true facts',()=>{
 for(const mode of modes){
   const {p,facts,log}=fly(mode)
   assert.ok(p.won&&p.hold&&!p.over,mode)
   assert.equal(facts.won,true);assert.equal(facts.endless,false)
   assert.equal(facts.cleared,campaigns[mode].length);assert.equal(facts.wave,campaigns[mode].length)
   assert.equal(facts.bosses,2)
   assert.equal(facts.kills,log.filter(([type,kind])=>type==='kill'&&kind!=='saucer').length)
   assert.equal(facts.damage,log.filter(([type])=>type==='hit').length)
   assert.equal(facts.grazes,log.filter(([type])=>type==='graze').length)
   assert.equal(facts.pickups,log.filter(([type])=>type==='pickup').length)
   assert.equal(facts.maxStreak,p.maxStreak);assert.ok(facts.maxStreak>=20)
   assert.ok(facts.time>60&&facts.time<170&&facts.time<=p.time)
   for(const [key,value] of Object.entries(facts)){
     assert.ok(typeof value==='boolean'||Number.isFinite(value),key)
   }
   assert.ok(p.score>=medals[mode][0])
 }
})

test('starfall · display-rate decisions with frozen steering still win at 30, 60 and 120 Hz',()=>{
 for(const mode of modes)for(const fps of [30,60,120]){
   const {p,facts}=fly(mode,'held',fps)
   assert.ok(p.won&&facts.bosses===2,[mode,fps,p.pattern,p.health].join())
   assert.ok(facts.time<170)
 }
})

test('starfall · dive squads leave formation, an intercept pays double and a ram costs hull',()=>{
 const diver=p=>p.enemies.find(e=>e.dive)
 const p=at('arcade',2)
 assert.equal(p.pattern,'俯衝突襲')
 run(p,4.8,{},()=>{p.shots=[]})
 assert.equal(diver(p),undefined,'the squad waits before the first dive')
 while(!diver(p)&&p.stageTime<6)p.step(1/120,{})
 const e=diver(p),home=p.slot(e,new Vector3())
 run(p,.8,{},()=>{p.shots=[]})
 assert.ok(e.p.distanceTo(p.pos)<home.distanceTo(p.pos)-60,'closing on the pilot')
 const value=100+e.row*50
 strike(p,e)
 assert.equal(p.score,value*2);assert.equal(p.intercepts,1)
 const still=p.enemies.find(o=>o.row===e.row&&!o.dive)
 strike(p,still)
 assert.equal(p.score,value*3)
 // Left alone, the same dive ends in a collision.
 const q=at('arcade',2)
 while(!q.hits&&q.stageTime<12){q.step(1/120,{});q.shots=[];q.immune=0}
 assert.equal(q.health,100-16);assert.equal(q.hits,1);assert.equal(q.kills,0)
 assert.equal(q.enemies.length,20)
 // Expert sends pairs, practice a single slow ship.
 const pair=at('expert',2)
 while(!diver(pair))pair.step(1/120,{})
 assert.equal(pair.enemies.filter(o=>o.dive).length,2)
})

test('starfall · the mystery saucer is optional, pays 1000 and drops a power-up that homes in',()=>{
 const log=[]
 const p=at('arcade',1,(type,_,extra)=>log.push([type,extra]))
 while(!p.saucer&&p.stageTime<9)p.step(1/120,{})
 assert.ok(Math.abs(p.stageTime-7)<.02)
 assert.equal(p.focus().kind,'ship','the lock stays on the fleet until the pilot looks up')
 for(let i=0;i<2;i++)strike(p,p.saucer)
 assert.equal(p.score,0);assert.equal(p.saucer.hp,1)
 strike(p,p.saucer)
 assert.equal(p.saucer,null);assert.equal(p.saucers,1);assert.equal(p.score,1000)
 assert.deepEqual(p.pickups.map(o=>o.type),['spread'])
 assert.equal(p.enemies.length,28)
 run(p,8,{})
 assert.equal(p.pickupsTaken,1);assert.ok(p.spread>0);assert.equal(p.score,1200)
 assert.deepEqual(log.filter(([type])=>['saucer','drop','pickup'].includes(type)),[['saucer',undefined],['drop','spread'],['pickup','spread']])
 // Ignored, it simply leaves.
 const q=at('arcade',1)
 run(q,22,{})
 assert.equal(q.saucer,null);assert.equal(q.saucers,0);assert.equal(q.sent,1);assert.equal(q.score,0)
})

test('starfall · each power-up changes the ship and the drop order depends on the mode',()=>{
 const give=(p,type)=>{p.pickups.push({p:p.pos.clone(),type,age:0});p.step(1/120,{})}
 const shotsIn=(p,seconds)=>{let n=0;p.event=type=>{n+=type==='fire'};run(p,seconds,{fire:true});return n}
 const plain=shotsIn(at('arcade',1),1)
 const fast=at('arcade',1);give(fast,'rapid')
 assert.equal(fast.rapid,12)
 assert.ok(shotsIn(fast,1)>=plain+4)
 const wide=at('arcade',1);give(wide,'spread')
 wide.cool=0;wide.step(1/120,{fire:true})
 assert.equal(wide.shots.filter(s=>s.friend).length,3)
 assert.equal(new Set(wide.shots.map(s=>s.v.x.toFixed(2))).size,3)
 const safe=at('arcade',1);give(safe,'shield')
 safe.streak=9;safe.window=3
 safe.hurt(14)
 assert.equal(safe.health,100);assert.equal(safe.guard,0);assert.equal(safe.streak,9);assert.equal(safe.hits,0)
 safe.immune=0;safe.hurt(14)
 assert.equal(safe.health,86);assert.equal(safe.streak,0);assert.equal(safe.hits,1)
 const worn=at('arcade',1);worn.health=50;give(worn,'repair')
 assert.equal(worn.health,80)
 const order=mode=>{const p=at(mode,1);for(let i=0;i<6;i++)p.drop(p.pos);return p.pickups.map(o=>o.type)}
 assert.equal(order('practice')[0],'shield');assert.equal(order('arcade')[0],'spread');assert.equal(order('expert')[0],'rapid')
 assert.ok(!order('expert').includes('shield'))
 for(const type of new Set(modes.flatMap(order)))assert.ok(powerNames[type],type)
})

test('starfall · splitters break into shards that must also be cleared',()=>{
 for(const [mode,count,shards] of [['practice',6,2],['arcade',8,2],['expert',10,3]]){
   const p=at(mode,5)
   assert.equal(p.pattern,'分裂群')
   assert.deepEqual(p.enemies.map(e=>e.kind),Array(count).fill('splitter'))
   const first=p.enemies[0]
   strike(p,first)
   assert.equal(first.hp,1);assert.equal(p.enemies.length,count)
   strike(p,first)
   assert.equal(p.score,200)
   assert.equal(p.enemies.filter(e=>e.kind==='shard').length,shards)
   assert.equal(p.enemies.length,count-1+shards)
   for(const e of p.enemies.filter(o=>o.kind==='splitter')){strike(p,e);strike(p,e)}
   assert.equal(p.enemies.length,count*shards)
   assert.ok(!(p.delay>0),'the wave stays open while shards remain')
   run(p,1,{},()=>{p.shots=[]})
   const spread=p.enemies.map(e=>e.p.x.toFixed(0))
   assert.ok(new Set(spread).size>count,'shards fan out from the wreck')
   while(p.enemies.length)strike(p,p.enemies[0])
   assert.ok(p.delay>2.4&&p.delay<=2.5);assert.equal(p.kills,count*(1+shards))
 }
})

test('starfall · shield generators protect the fleet until they are destroyed',()=>{
 for(const [mode,stage,gens] of [['practice',6,2],['arcade',6,3],['expert',3,2]]){
   const log=[]
   const p=at(mode,stage,type=>log.push(type))
   p.step(1/120,{})
   const ships=p.enemies.filter(e=>e.kind==='ship')
   assert.equal(p.enemies.filter(e=>e.kind==='gen').length,gens)
   assert.ok(ships.every(e=>e.shielded))
   strike(p,ships[0])
   assert.equal(p.enemies.length,ships.length+gens);assert.equal(p.score,0);assert.equal(p.blockedShots,1)
   assert.equal(log.at(-1),'shield')
   assert.equal(p.focus().kind,'gen','tracking skips shielded hulls')
   p.charge=60
   for(const gen of p.enemies.filter(e=>e.kind==='gen'))while(p.enemies.includes(gen))strike(p,gen)
   assert.equal(log.filter(type=>type==='break').length,1)
   p.charge=0;p.step(1/120,{})
   assert.ok(ships.every(e=>!e.shielded))
   const before=p.enemies.length
   const soft=ships.find(e=>e.hp===1)
   strike(p,soft)
   assert.equal(p.enemies.length,before-1)
 }
})

test('starfall · the asteroid belt blocks fire from both sides, hides a gold rock and can hit the ship',()=>{
 const p=at('arcade',7)
 assert.equal(p.pattern,'隕石帶');assert.equal(p.rocks.length,10)
 assert.ok(p.rocks.some(r=>r.v.z>0),'some rocks drift at the pilot')
 assert.ok(at('practice',7).rocks.every(r=>r.v.z===0)&&at('practice',7).rocks.length===6)
 const rock=p.rocks.find(r=>!r.gold&&r.hp===2)
 for(const friend of [true,false]){
   p.shots=[{friend,p:rock.p.clone(),v:new Vector3(),life:1}]
   p.step(1/120,{})
   assert.equal(p.shots.length,0)
 }
 assert.equal(rock.hp,1);assert.equal(p.rocks.length,10);assert.equal(p.health,100)
 strike(p,rock)
 assert.equal(p.rocks.length,9);assert.equal(p.score,30)
 const gold=p.rocks.find(r=>r.gold)
 while(p.rocks.includes(gold))strike(p,gold)
 assert.equal(p.score,180);assert.equal(p.pickups.length,1)
 const near=p.rocks[0]
 near.p.copy(p.pos);near.v.set(0,0,0)
 p.step(1/120,{})
 assert.equal(p.health,88);assert.equal(p.rocks.length,7);assert.equal(p.hits,1)
 assert.equal(p.enemies.length,21,'rocks are not part of the fleet')
})

test('starfall · kill chains multiply score, a hit resets them, grazes and late rolls pay for the risk',()=>{
 const p=at('arcade',1)
 const expected=[[0,1],[3,1],[4,1.25],[11,1.5],[24,2.5],[80,2.5]]
 for(const [streak,mult] of expected){p.streak=streak;assert.equal(p.mult(),mult)}
 p.streak=7;p.window=3
 strike(p,p.enemies[0])
 assert.equal(p.score,150);assert.equal(p.maxStreak,8)
 p.hurt(10)
 assert.equal(p.streak,0);assert.equal(p.mult(),1)
 // A shot that passes inside 30 units without touching the hull is one graze.
 const pass=(offset,flip)=>{
   const q=at('arcade',1)
   q.streak=4;q.window=1
   if(flip)q.step(1/120,{flip:true})
   q.shots.push({p:q.pos.clone().add(new Vector3(offset,0,flip?-20:-100)),v:new Vector3(0,0,200),life:5})
   run(q,1.2,{})
   return q
 }
 const close=pass(20)
 assert.equal(close.grazes,1);assert.equal(close.score,Math.round(50*1.25));assert.equal(close.health,100)
 assert.ok(close.window>1.5,'a graze keeps the chain alive')
 const wide=pass(50)
 assert.equal(wide.grazes,0);assert.equal(wide.score,0)
 const struck=pass(0)
 assert.equal(struck.grazes,0);assert.equal(struck.health,86);assert.equal(struck.streak,0)
 const rolled=pass(0,true)
 assert.equal(rolled.grazes,1);assert.equal(rolled.score,Math.round(100*1.25));assert.equal(rolled.health,100)
 // Clearing a wave untouched adds a mode-scaled bonus.
 for(const [mode,bonus] of [['practice',300],['arcade',600],['expert',1000]]){
   const q=at(mode,1)
   while(q.enemies.length>1)q.enemies.pop()
   strike(q,q.enemies[0])
   assert.equal(q.score,100+bonus);assert.equal(q.perfect,1)
 }
})

test('starfall · mid boss: entrance, shield pods, exposed core and mode-specific phases',()=>{
 const log=[]
 const p=at('arcade',4,(type,_,extra)=>log.push([type,extra]))
 assert.equal(p.boss.name,bossNames[1]);assert.equal(p.intro,2.6)
 const start=p.pos.clone()
 run(p,2.5,{thrust:1,fire:true,boost:true})
 assert.ok(p.intro>0&&p.shots.length===0&&p.pos.distanceTo(start)<1,'nothing acts during the entrance')
 assert.ok(p.boss.p.y<300,'the flagship has descended')
 skipIntro(p)
 const core=p.boss.core,full=core.hp
 strike(p,core)
 assert.equal(core.hp,full);assert.equal(log.at(-1)[0],'shield')
 assert.equal(p.focus().kind,'pod')
 run(p,4,{},()=>{p.immune=1})
 assert.ok(p.shots.some(s=>!s.friend),'pods return fire')
 p.charge=60
 for(const pod of p.enemies.filter(e=>e.kind==='pod'))while(p.enemies.includes(pod))strike(p,pod)
 assert.deepEqual(log.filter(([type])=>type==='phase'),[['phase',2]])
 assert.equal(p.pickups.length,1,'the last pod drops a power-up')
 p.charge=0;p.immune=1;run(p,.05,{})
 assert.equal(p.boss.phase,2);assert.equal(p.boss.open,true)
 strike(p,core)
 assert.equal(core.hp,full-1)
 // Arcade closes the iris on a cycle. Practice leaves it open.
 let shut=0
 run(p,6,{},()=>{p.immune=1;shut+=!p.boss.open})
 assert.ok(shut>120&&shut<360)
 while(p.boss.open)p.step(1/120,{})
 const hp=core.hp
 strike(p,core)
 assert.equal(core.hp,hp)
 const easy=at('practice',4)
 skipIntro(easy)
 easy.enemies=easy.enemies.filter(e=>e.kind!=='pod')
 let closed=0
 run(easy,8,{},()=>{easy.immune=1;closed+=easy.boss.phase===2&&!easy.boss.open})
 assert.equal(closed,0)
 // Expert regrows two pods below 40% and launches drones.
 const hard=at('expert',4)
 skipIntro(hard)
 hard.enemies=hard.enemies.filter(e=>e.kind!=='pod')
 hard.step(1/120,{})
 hard.boss.core.hp=Math.floor(hard.boss.max*.4)
 hard.immune=1;hard.step(1/120,{})
 assert.equal(hard.boss.phase,3);assert.equal(hard.enemies.filter(e=>e.kind==='pod').length,2)
 assert.equal(hard.boss.core.shielded,true)
 hard.enemies=hard.enemies.filter(e=>e.kind!=='pod')
 let drones=0
 run(hard,9,{},()=>{hard.immune=1;drones=Math.max(drones,hard.enemies.filter(e=>e.kind==='drone').length)})
 assert.ok(drones>=1&&drones<=2)
})

test('starfall · final boss phases per mode, victory hold and the endless continuation',()=>{
 const reached=mode=>{
   const {log}=fly(mode)
   const last=log.findLastIndex(([type])=>type==='boss')
   return Math.max(1,...log.slice(last).filter(([type])=>type==='phase').map(([,n])=>n))
 }
 assert.deepEqual(modes.map(reached),[2,3,4])
 const bursts=mode=>fly(mode).log.filter(([type])=>type==='burst').length
 assert.ok(modes.every(mode=>bursts(mode)>=1))
 const {p,log}=fly('arcade','hunter')
 assert.equal(log.at(-1)[0],'win')
 assert.equal(log.filter(([type])=>type==='win').length,1)
 const frozen=[p.time,p.score,p.wave]
 run(p,1,{fire:true,boost:true})
 assert.deepEqual([p.time,p.score,p.wave],frozen,'the run waits for the pilot to choose')
 p.proceed()
 assert.ok(!p.hold&&p.endless&&p.won)
 assert.equal(p.wave,9);assert.equal(p.loop,1);assert.equal(p.pattern,campaigns.arcade[0].name)
 run(p,1,{})
 assert.ok(p.time>frozen[0])
 assert.equal(p.facts().time,fly('arcade','hunter').facts.time,'the clear time is fixed at the win')
 p.proceed()
 assert.equal(p.wave,9,'proceed only answers a hold')
 // The second visit to the final flagship is tougher and no longer ends the run.
 while(p.wave<16)p.spawn()
 assert.equal(p.boss.kind,2);assert.equal(p.boss.max,Math.round(60*1.5))
 skipIntro(p)
 p.kill(p.boss.core)
 run(p,4,{})
 assert.ok(!p.hold&&p.wave===17&&p.bosses===3)
})

test('starfall · medals rise, gold needs the risk mechanics and every feat can be judged both ways',()=>{
 for(const mode of modes){
   const [bronze,silver,gold]=medals[mode]
   assert.ok(bronze>0&&bronze<silver&&silver<gold)
   const plain=fly(mode).p.score,rings=fly(mode,'rings')
   assert.ok(plain>=bronze&&plain<gold,mode+' plain '+plain)
   assert.ok(rings.p.won&&rings.p.score>=gold,mode+' rings '+rings.p.score)
   assert.ok(rings.facts.gates>=12)
 }
 assert.ok(medals.practice[2]<medals.arcade[2]&&medals.arcade[2]<medals.expert[2])
 assert.equal(feats.length,5)
 assert.equal(new Set(feats.map(f=>f.id)).size,5)
 for(const f of feats){
   assert.match(f.id,/^[a-z]+(-[a-z0-9]+)*$/)
   assert.ok(f.name&&f.hint&&!/\p{Extended_Pictographic}/u.test(f.name+f.hint))
 }
 const feat=id=>feats.find(f=>f.id===id).test
 const lost={won:false,score:900,mode:'arcade'},blank=new Pilot(()=>{},'arcade').facts()
 for(const f of feats)assert.equal(f.test(blank,lost),false,f.id)
 const plain=fly('arcade'),hunter=fly('arcade','hunter'),still=fly('arcade','still'),hard=fly('expert')
 assert.equal(feat('meridian-held')(plain.facts,plain.run),true)
 assert.equal(feat('chain-storm')(plain.facts,plain.run),true)
 assert.equal(feat('chain-storm')({...plain.facts,maxStreak:23},plain.run),false)
 assert.equal(feat('saucer-hunter')(plain.facts,plain.run),false)
 assert.equal(feat('saucer-hunter')(hunter.facts,hunter.run),true)
 assert.equal(feat('graze-ace')(plain.facts,plain.run),false)
 assert.ok(still.p.won&&still.facts.grazes>=12)
 assert.equal(feat('graze-ace')(still.facts,still.run),true)
 assert.equal(feat('graze-ace')(still.facts,{...still.run,won:false}),false)
 assert.equal(feat('flawless-flagship')(plain.facts,plain.run),false,'expert only')
 assert.ok(hard.facts.flawless>=1)
 assert.equal(feat('flawless-flagship')(hard.facts,hard.run),true)
 assert.equal(feat('flawless-flagship')({...hard.facts,flawless:0},hard.run),false)
})

test('starfall · no input loses in every mode and never wins',()=>{
 for(const mode of modes){
   const p=new Pilot(()=>{},mode)
   run(p,120,{})
   assert.ok(p.over&&!p.won&&p.wave===1,mode)
   assert.equal(p.facts().won,false);assert.equal(p.score,0)
   const time=p.time
   p.step(1/120,{fire:true})
   assert.equal(p.time,time)
 }
})

test('starfall · a restart is a clean slate',()=>{
 const picture=p=>JSON.stringify([p.facts(),p.score,p.health,p.energy,p.streak,p.spread,p.rapid,p.guard,p.charge,p.intro,
   p.pattern,p.total,p.shots.length,p.pickups.length,p.rocks.length,p.blocks.length,p.saucer,p.boss,
   p.pos.toArray(),p.vel.toArray(),p.q.toArray(),p.enemies.map(e=>[e.kind,e.hp,e.p.toArray()]),p.gates.map(g=>g.done)])
 for(const mode of modes){
   const fresh=picture(new Pilot(()=>{},mode))
   const used=fly(mode,'hunter').p
   assert.notEqual(picture(used),fresh)
   const again=new Pilot(()=>{},mode),twice=new Pilot(()=>{},mode)
   assert.equal(picture(again),fresh);assert.equal(picture(twice),fresh)
   run(again,3,{fire:true,track:true});run(twice,3,{fire:true,track:true})
   assert.equal(picture(again),picture(twice))
 }
})

test('starfall · set pieces follow the simulation without a renderer and the entrance camera returns to the seat',()=>{
 const scene=new Scene(),stage=new Theatre(scene),cam=new PerspectiveCamera(70,1.6,.25,14000)
 const seen=new Set(),seat=new Vector3()
 let pilot,frame=0,away=0,cuts=0
 const p=sortie('expert',60,{
   event:(type,where,extra)=>stage.cue(type,where,extra,pilot),
   stop(q){
     pilot=q
     if(frame++%2)return q.hold
     cam.position.copy(q.pos);cam.quaternion.copy(q.q)
     seat.copy(cam.position)
     if(stage.camera(cam,q,q.time,false)){cuts++;away=Math.max(away,cam.position.distanceTo(seat))}
     stage.update(q,q.time,1/60,cam)
     for(const o of stage.bosses.slice(1))if(o.group.visible){
       seen.add(o.group.name)
       if(!q.boss.dead)assert.ok(o.group.position.distanceTo(q.boss.p)<1e-6)
     }
     if(stage.saucer.group.visible)seen.add('Saucer')
     if(stage.relays.some(o=>o.group.visible))seen.add('Relay')
     if(stage.pods.some(o=>o.group.visible))seen.add('Pod')
     if(stage.crates.some(o=>o.group.visible))seen.add('Crate')
     for(const name of ['shards','rocks','bubbles','chunks'])if(stage[name].count)seen.add(name)
     if(stage.rings.some(r=>r.mesh.visible))seen.add('rings')
     assert.equal(stage.rocks.count,q.rocks.length)
     assert.equal(stage.bubbles.count,q.enemies.filter(e=>e.shielded&&e.kind!=='core').length)
     assert.ok(Number.isFinite(cam.position.lengthSq()+cam.quaternion.lengthSq()))
     return q.hold
   }
 })
 assert.ok(p.won)
 assert.deepEqual([...seen].sort(),['Bulwark','Crate','Meridian','Pod','Relay','Saucer','bubbles','chunks','rings','rocks','shards'].sort())
 assert.ok(cuts>250&&away>300,'two entrances, each leaving the cockpit')
 // On the last entrance frame the shot has eased back to the pilot's eye. Reduced motion never cuts away.
 const q=at('arcade',4)
 q.intro=.001
 cam.position.copy(q.pos);cam.quaternion.copy(q.q)
 assert.equal(stage.camera(cam,q,0,false),true)
 assert.ok(cam.position.distanceTo(q.pos)<.01)
 q.intro=2
 cam.position.copy(q.pos)
 assert.equal(stage.camera(cam,q,0,true),false)
 assert.ok(cam.position.equals(q.pos))
 // A sunk flagship is hidden once its break-up has played.
 const r=at('arcade',4)
 skipIntro(r)
 r.event=(type,where,extra)=>stage.cue(type,where,extra,r)
 r.kill(r.boss.core)
 for(let i=0;i<200;i++)stage.update(r,i/60,1/60,cam)
 assert.equal(stage.bosses[1].group.visible,false)
 assert.ok(stage.pieces.length>100)
})

test('starfall · the shell only plays cues that exist and writes its campaign text without emoji',()=>{
 const shell=readFileSync(new URL('../public/main.js',import.meta.url),'utf8')
 const table=shell.match(/const sounds=\{([^}]+)\}/)[1]
 const names=[...table.matchAll(/(\w+):'(\w+)'/g)]
 assert.ok(names.length>=20)
 for(const [,event,cue] of names)assert.ok(cues[cue],event+' -> '+cue)
 // Every event the simulation raises is either voiced or deliberately silent.
 const raised=new Set(modes.flatMap(mode=>fly(mode,'hunter').log.map(([type])=>type)))
 const voiced=new Set(names.map(([,event])=>event))
 for(const type of raised)assert.ok(voiced.has(type)||['end','win'].includes(type),type)
 for(const file of ['main.js','index.html','pilot.js','theatre.js']){
   const text=readFileSync(new URL('../public/'+file,import.meta.url),'utf8')
   assert.ok(!/\p{Extended_Pictographic}/u.test(text.replace(/[←©®™]/g,'')),file)
 }
 const page=readFileSync(new URL('../public/index.html',import.meta.url),'utf8')
 for(const word of ['頭目','擦彈','神秘母艦','無盡'])assert.ok(page.includes(word),word)
 assert.ok(shell.includes("endless.onclick")&&shell.includes('game.proceed()'))
})
