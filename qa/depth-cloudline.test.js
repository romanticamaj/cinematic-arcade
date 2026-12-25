import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run} from './arcade.mjs'
import {routes} from './routes.mjs'
import {rhythm,charts,chart,programme} from '../games/cloudline.js'
import {modes,rhythmRules,plan} from '../arcade/pace.js'

const beat=60/112
const at=b=>3+b*beat
const precise={practice:.104,arcade:.076,expert:.055}
const score=g=>Number(g.stats.split('　')[0])
// Plays a chart the way a person would: optional lateness, skipped notes, short holds.
function perform(mode,{offset=0,skip=0,short=false,cyan=false,until=Infinity,fps=120}={}){
 const g=run('cloudline',mode,fps),down=new Map()
 const keys=()=>{
   for(const [key,end] of down)if(g.time>=end)down.delete(key)
   return [...down.keys()]
 }
 let n=0
 for(const note of charts[mode]){
   if(note.beat>=until)break
   if(skip&&++n%skip===0)continue
   while(g.time<note.time+offset-1e-6)g.tick(keys())
   const lane=cyan&&note.ring?2-note.lane:note.lane
   g.press('lane'+lane)
   down.set('lane'+lane,note.time+(note.hold&&!short?note.hold*beat+.03:.09))
 }
 if(until===Infinity)while(!g.result&&g.time<charts[mode].at(-1).time+3)g.tick(keys())
 else while(g.time<at(until)-.25)g.tick(keys())
 return g
}
const facts=g=>g.result[4]

test('cloudline · three charts are different songs cut from one 112 BPM loop',()=>{
 assert.deepEqual(modes.map(m=>programme[m].length),[3,4,5])
 assert.deepEqual(modes.map(m=>charts[m].length),[97,144,246])
 assert.equal(chart,charts.arcade)
 for(const [i,mode] of modes.entries()){
   const notes=charts[mode]
   assert.ok(rhythmRules[i].hits<notes.length&&rhythmRules[i].hits>notes.length/2)
   assert.match(plan('cloudline',mode),new RegExp('命中 '+rhythmRules[i].hits+' 拍'))
   // Every note sits on the half-beat grid of the soundtrack and inside its own section.
   for(const note of notes){
     assert.ok(Math.abs(note.beat*2-Math.round(note.beat*2))<1e-9)
     assert.ok(Math.abs(note.time-at(note.beat))<1e-9)
     assert.equal(note.section,Math.floor(note.beat/32))
     assert.ok(note.beat<programme[mode].length*32)
   }
   assert.equal(new Set(notes.map(n=>n.beat+':'+n.lane)).size,notes.length)
   // Nothing else lands in a lane while it is being held.
   for(const head of notes.filter(n=>n.hold))for(const other of notes){
     if(other!==head&&other.lane===head.lane)assert.ok(other.beat<head.beat||other.beat>=head.beat+head.hold+.24,mode+' '+head.beat)
   }
   for(const ring of notes.filter(n=>n.ring)){
     assert.notEqual(ring.lane,1)
     assert.equal(notes.filter(n=>n.beat===ring.beat).length,1)
   }
 }
 const has=(mode,test)=>charts[mode].some(test)
 const offbeat=n=>n.beat%1!==0
 assert.equal(has('practice',offbeat),false)
 assert.equal(has('practice',n=>n.slide),false)
 assert.ok(has('practice',n=>n.pair)&&has('practice',n=>n.hold===2))
 assert.ok(has('arcade',offbeat)&&has('arcade',n=>n.slide)&&!has('arcade',n=>n.fast))
 assert.ok(has('expert',n=>n.fast)&&has('expert',n=>n.slide&&n.hold===.5))
 assert.equal(charts.expert.filter(n=>n.beat===159).length,3)
 // The arcade verse is still the original opening phrase.
 assert.deepEqual(charts.arcade.filter(n=>n.beat<8).map(n=>n.lane),[0,1,2,1,0,2,1,2])
 assert.equal(charts.arcade.filter(n=>n.beat<32).length,34)
})

test('cloudline · each section is announced on its first bar and the run ends after the last',()=>{
 for(const [i,mode] of modes.entries()){
   const g=run('cloudline',mode)
   const seen=[],tick=g.tick
   g.tick=keys=>{
     tick(keys)
     const b=(g.time-3)/beat
     if(b>-.9&&b<0&&g.cue.startsWith(programme[mode][0][0])&&!seen.length)seen.push(0)
     if(b>0&&b%32<2.5){
       const part=Math.floor(b/32)
       if(part<programme[mode].length&&g.cue===programme[mode][part].join(' · ')&&!seen.includes(part))seen.push(part)
     }
   }
   routes.cloudline(g)
   assert.deepEqual(seen,programme[mode].map((_,k)=>k))
   assert.equal(g.count('section'),programme[mode].length-1)
   const starts=g.events.filter(([,name])=>name==='section').map(([time])=>time)
   starts.forEach((time,k)=>assert.ok(Math.abs(time-at(32*(k+1)))<.02))
   assert.ok(Math.abs(g.time-(at(programme[mode].length*32)+.55))<.03)
   assert.equal(facts(g).sections,[3,4,5][i])
 }
})

test('cloudline · a chord pays only when both lanes are struck together',()=>{
 const both=run('cloudline')
 both.wait(at(32)-both.time)
 both.press('lane0');both.press('lane2');both.tick()
 assert.match(both.cue,/雙押 \+120/)
 assert.equal(score(both),320)
 assert.match(both.stats,/連擊 2 /)
 assert.equal(both.count('collect'),1)
 const one=run('cloudline')
 one.wait(at(32)-one.time)
 one.press('lane0');one.wait(.3)
 assert.equal(score(one),100)
 assert.match(one.stats,/連擊 0 /)
 assert.equal(one.count('collect'),0)
 assert.equal(one.cue,'MISS')
 const bar=both.scene.getObjectByName('ChordBar')
 const preview=run('cloudline')
 preview.wait(at(32)-.5)
 assert.ok(preview.scene.children.some(o=>o.name==='ChordBar'&&o.visible))
 assert.ok(bar)
})

test('cloudline · a slide needs its head held and its far end struck',()=>{
 const good=run('cloudline')
 good.wait(at(64)-good.time)
 good.press('lane0');good.tick(['lane0'])
 assert.equal(good.cue,'按住 · 滑向另一側')
 assert.ok(good.scene.children.some(o=>o.name==='SlideRail'&&o.visible))
 good.wait(at(65.5)+.03-good.time,['lane0'])
 good.wait(at(66)-good.time)
 good.press('lane2');good.tick()
 assert.match(good.cue,/滑軌 \+150/)
 assert.equal(score(good),350)
 assert.equal(good.count('relay'),1)
 const early=run('cloudline')
 early.wait(at(64)-early.time)
 early.press('lane0');early.wait(.2,['lane0']);early.wait(.1)
 assert.equal(early.cue,'太早放開')
 assert.match(early.stats,/連擊 0 /)
 early.wait(at(66)-early.time)
 early.press('lane2');early.tick()
 assert.equal(score(early),200)
 assert.equal(early.count('relay'),0)
 assert.doesNotMatch(early.cue,/滑軌 \+/)
})

test('cloudline · a two-beat hold pays double and banks a shield that eats one miss',()=>{
 const g=run('cloudline')
 g.wait(at(36)-g.time)
 g.press('lane1');g.wait(2*beat+.03,['lane1'])
 assert.equal(score(g),100+240)
 assert.match(g.stats,/護盾/)
 assert.ok(g.scene.getObjectByName('ShieldHalo').visible)
 g.wait(at(38)-g.time);g.press('lane0');g.tick()
 assert.match(g.stats,/連擊 2 /)
 g.wait(.4)
 assert.equal(g.count('absorb'),1)
 assert.match(g.stats,/連擊 2 /)
 assert.doesNotMatch(g.stats,/護盾/)
 const drop=run('cloudline')
 drop.wait(at(36)-drop.time)
 drop.press('lane1');drop.wait(beat,['lane1']);drop.wait(.1)
 assert.equal(score(drop),100)
 assert.match(drop.stats,/連擊 0 /)
 assert.doesNotMatch(drop.stats,/護盾/)
})

test('cloudline · unbroken perfects light the crown and raise every hit',()=>{
 const g=run('cloudline')
 for(const [b,lane] of [[0,0],[1,1],[2,2]]){g.wait(at(b)-g.time);g.press('lane'+lane);g.tick()}
 // The third note is struck on the upper rail, which adds 80.
 assert.equal(score(g),380)
 g.wait(at(3)-g.time);g.press('lane1');g.tick(['lane1'])
 assert.equal(score(g),505)
 assert.equal(g.scene.children.flatMap(o=>o.children).filter(o=>o.name==='CrownGem'&&o.visible).length,1)
 // A late GOOD keeps the combo but drops the streak back to nothing.
 g.wait(.76*beat,['lane1'])
 const banked=score(g)
 g.wait(at(4)+.1-g.time);g.press('lane0');g.tick()
 assert.match(g.cue,/偏晚/)
 assert.equal(score(g),banked+65)
 assert.match(g.stats,/連擊 5 /)
 g.wait(at(5)-g.time);g.press('lane2');g.tick()
 assert.equal(score(g),banked+165)
 assert.equal(g.scene.children.flatMap(o=>o.children).filter(o=>o.name==='CrownGem'&&o.visible).length,0)
})

test('cloudline · heat fills from perfects, FEVER doubles the score and a miss puts it out',()=>{
 const g=perform('arcade',{until:41})
 assert.equal(g.count('gate'),1)
 const lit=g.events.find(([,name])=>name==='gate')[0]
 assert.match(g.stats,/FEVER \d+/)
 assert.ok(g.scene.getObjectByName('FeverBloom').material.opacity>.1)
 // 34 perfects at three points each fill the gauge.
 assert.equal(charts.arcade.filter(n=>n.time<=lit+1e-6).length,34)
 const before=score(g)
 g.wait(at(41)-g.time);g.press('lane1');g.tick()
 const during=score(g)-before
 g.wait(.3)
 assert.equal(g.count('fade'),0)
 // The shield from the last hold takes the first miss. The second one ends FEVER.
 g.wait(at(42)-g.time+.3)
 assert.deepEqual([g.count('absorb'),g.count('fade')],[1,0])
 g.wait(at(43)-g.time+.3)
 assert.equal(g.count('fade'),1)
 assert.match(g.stats,/熱度 0%/)
 const cold=perform('arcade',{until:41,offset:precise.arcade+.01})
 assert.equal(cold.count('gate'),0)
 assert.match(cold.stats,/熱度 (\d+)%/)
 assert.equal(Number(cold.stats.match(/熱度 (\d+)%/)[1]),charts.arcade.filter(n=>n.beat<41).length)
 // Same combo, same note: a perfect in FEVER is worth more than twice a cool GOOD.
 const c0=score(cold)
 cold.wait(at(41)+precise.arcade+.01-cold.time);cold.press('lane1');cold.tick()
 assert.equal(score(cold)-c0,65*4)
 assert.equal(during,Math.round(100*4*2*2))
 // Left alone, FEVER burns for sixteen beats and then starts refilling from empty.
 const full=perform('arcade',{until:60})
 const start=full.events.find(([,name])=>name==='gate')[0]
 const end=full.events.find(([,name])=>name==='fade')[0]
 assert.ok(Math.abs(end-start-16*beat)<.05)
 assert.match(full.stats,/熱度 \d+%/)
})

test('cloudline · the encore scrolls faster without leaving the beat',()=>{
 const g=run('cloudline','expert')
 g.wait(at(128)-.9)
 const z=g.scene.children.filter(o=>o.name==='Beat'&&o.visible).map(o=>o.position.z)
 // 0.9 s out, a fast note is 30% farther up the lane than a normal one would be.
 assert.ok(z.some(v=>Math.abs(v-(2.7-.9*11.5*1.3))<.05),z.join())
 g.wait(at(128)-g.time)
 g.press('lane0');g.press('lane2');g.tick()
 assert.equal(g.count('exact'),2)
})

test('cloudline · the three routes differ in length, content and reported facts',()=>{
 const runs=modes.map(mode=>{const g=run('cloudline',mode);routes.cloudline(g);return g})
 const [p,a,e]=runs.map(facts)
 assert.ok(runs[0].time+10<runs[1].time&&runs[1].time+10<runs[2].time)
 assert.deepEqual([p.slideTotal,a.slideTotal,e.slideTotal],[0,12,16])
 assert.deepEqual([p.pairTotal,a.pairTotal,e.pairTotal],[9,10,21])
 assert.deepEqual([p.holdTotal,a.holdTotal,e.holdTotal],[12,8,16])
 for(const [i,g] of runs.entries()){
   const f=facts(g),notes=charts[modes[i]]
   assert.equal(g.result[3],true)
   assert.match(g.result[0],/滑道完成 · S/)
   assert.deepEqual([f.hits,f.total,f.perfects,f.maxCombo,f.maxFlow],Array(5).fill(notes.length))
   assert.deepEqual([f.misses,f.mistakes,f.absorbed,f.cyans],[0,0,0,0])
   assert.equal(f.accuracy,100)
   assert.equal(f.slides,f.slideTotal)
   assert.equal(f.doubles,f.pairTotal)
   assert.equal(f.holds,f.holdTotal)
   assert.equal(f.golds,f.rings)
   assert.equal(f.rings,notes.filter(n=>n.ring).length)
   assert.ok(f.fevers>=2&&f.feverHits>0)
   assert.equal(f.rankS,true);assert.equal(f.perfect,true)
   assert.ok(Math.abs(f.time-g.time)<.06)
   for(const value of Object.values(f))assert.ok(typeof value==='boolean'||Number.isFinite(value))
 }
 const cyan=perform('arcade',{cyan:true})
 assert.equal(facts(cyan).cyans,9);assert.equal(facts(cyan).golds,0)
 const rough=perform('arcade',{skip:5,offset:precise.arcade+.01,short:true})
 const r=facts(rough)
 assert.equal(rough.result[3],true)
 assert.equal(r.perfects,0);assert.equal(r.rankS,false);assert.equal(r.perfect,false)
 assert.equal(r.hits+r.misses,r.total)
 assert.ok(r.maxCombo<12&&r.fevers===0&&r.slides===0)
})

test('cloudline · every feat can be earned and each one can be missed',()=>{
 const by=Object.fromEntries(rhythm.feats.map(f=>[f.id,f]))
 assert.deepEqual(Object.keys(by),['full-combo','fever-twice','gold-rush','rail-master','encore-s'])
 for(const f of rhythm.feats){
   assert.match(f.id,/^[a-z]+(-[a-z]+)*$/)
   assert.ok(f.name&&f.hint&&!/\p{Extended_Pictographic}/u.test(f.name+f.hint))
 }
 const judge=(g,mode)=>rhythm.feats.filter(f=>f.test(facts(g),{won:g.result[3],score:g.result[2],mode})).map(f=>f.id)
 const route=mode=>{const g=run('cloudline',mode);routes.cloudline(g);return g}
 assert.deepEqual(judge(route('expert'),'expert'),['full-combo','fever-twice','gold-rush','rail-master','encore-s'])
 assert.deepEqual(judge(route('arcade'),'arcade'),['full-combo','fever-twice','gold-rush','rail-master'])
 // Practice has no slides, and a full combo there does not count.
 assert.deepEqual(judge(route('practice'),'practice'),['fever-twice','gold-rush'])
 const rough=perform('expert',{skip:9,offset:precise.expert+.01,short:true})
 assert.deepEqual(judge(rough,'expert'),[])
 assert.deepEqual(judge(perform('arcade',{cyan:true}),'arcade'),['full-combo','fever-twice','rail-master'])
 const won={won:true,mode:'expert',score:1}
 assert.equal(by['full-combo'].test({hits:9,total:10},won),false)
 assert.equal(by['full-combo'].test({hits:10,total:10},{...won,won:false}),false)
 assert.equal(by['fever-twice'].test({fevers:1},won),false)
 assert.equal(by['gold-rush'].test({rings:0,golds:0},won),false)
 assert.equal(by['rail-master'].test({slideTotal:12,slides:11},won),false)
 assert.equal(by['encore-s'].test({rankS:true},{...won,mode:'arcade'}),false)
 assert.equal(by['encore-s'].test({rankS:true},won),true)
})

test('cloudline · medals rise with skill: bronze for a rough pass, gold for the full route',()=>{
 for(const mode of modes){
   const [bronze,silver,gold]=rhythm.medals[mode]
   assert.ok(0<bronze&&bronze<silver&&silver<gold)
   const g=run('cloudline',mode);routes.cloudline(g)
   assert.ok(g.result[2]>=gold,mode+' route '+g.result[2])
   const rough=perform(mode,{skip:mode==='expert'?9:5,offset:precise[mode]+.01,short:true})
   assert.equal(rough.result[3],true,rough.result.join())
   assert.ok(rough.result[2]>=bronze&&rough.result[2]<silver,mode+' rough '+rough.result[2])
   // Clean timing without the streak is silver: every note late but none dropped.
   const late=perform(mode,{offset:precise[mode]+.01})
   assert.ok(late.result[2]>=silver&&late.result[2]<gold,mode+' late '+late.result[2])
 }
 assert.ok(rhythm.medals.practice[2]<rhythm.medals.arcade[2]&&rhythm.medals.arcade[2]<rhythm.medals.expert[2])
})

test('cloudline · doing nothing fails every difficulty and mistaps cannot go negative',()=>{
 for(const [i,mode] of modes.entries()){
   const g=run('cloudline',mode)
   g.wait(100)
   assert.equal(g.result[3],false)
   assert.equal(g.result[2],0)
   assert.match(g.result[0],new RegExp('還差 '+rhythmRules[i].hits+' 拍'))
   const f=facts(g)
   assert.deepEqual([f.hits,f.misses,f.fevers,f.maxCombo],[0,charts[mode].length,0,0])
 }
 const g=run('cloudline')
 g.wait(at(.5)-g.time)
 for(let i=0;i<4;i++){g.press('lane2');g.wait(.02)}
 assert.equal(score(g),0)
 assert.match(g.cue,/錯拍 −50/)
})

test('cloudline · reset twice returns a clean stage in any difficulty',()=>{
 const fresh=run('cloudline','expert',120)
 fresh.wait(1)
 const g=perform('arcade',{until:50})
 assert.ok(score(g)>1000)
 g.mode='expert'
 g.session.reset();g.session.reset()
 g.time=0;g.sounds.length=0;g.events.length=0
 for(const name of ['Beat','ChordBar','SlideRail','Tail','SafeRing','GoldRing','HitBurst','SectionGate','HeldRibbon','UpperRail'])
   assert.ok(g.scene.children.filter(o=>o.name===name).every(o=>!o.visible),name)
 for(const name of ['ShieldHalo','CrownGem'])
   assert.ok(g.scene.getObjectByName('LyraPivot').children.filter(o=>o.name===name).every(o=>!o.visible),name)
 assert.equal(g.scene.getObjectByName('FeverBloom').material.opacity,0)
 g.wait(1)
 assert.equal(g.stats,fresh.stats)
 assert.equal(g.cue,fresh.cue)
 assert.equal(g.stats,'0　連擊 0 ×1　命中 0/210　熱度 0%')
 routes.cloudline(g)
 const again=run('cloudline','expert');routes.cloudline(again)
 assert.deepEqual(g.result,again.result)
})
