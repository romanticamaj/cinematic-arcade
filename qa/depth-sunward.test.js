import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run} from './arcade.mjs'
import {cruise} from './route-sunward.mjs'
import {modes} from '../arcade/pace.js'
import {tidal,courses,rules,gusts,stageLength,stageNames,splits,surface} from '../games/tidal.js'

// Every case drives the real cabinet session with the keys a player has.
// Runs are cached: the simulation is deterministic, so one drive answers several questions.
const cache=new Map()
const styles={
 line:{},                                   // the reference line: gold gates, wall, turbo
 daring:{graze:true},                       // the same, brushing past traffic
 cautious:{line:0,boost:false,high:false},  // cyan gates, no turbo
 blind:{line:-1,high:false}                 // dodges traffic but never lines up a gate
}
function drive(mode,style='line'){
 const key=mode+style
 if(!cache.has(key))cache.set(key,cruise(run('sunward',mode),styles[style]))
 return cache.get(key)
}
// The same drive, sampled every 0.1 s.
function logged(mode,style='line'){
 const g=run('sunward',mode),wait=g.wait,log=[]
 g.wait=(seconds,keys)=>{wait(seconds,keys);log.push({...g.session.state,stats:g.stats,cue:g.cue,clock:g.time})}
 cruise(g,styles[style])
 return {g,log}
}
const facts=g=>g.result[4]
const outcome=g=>({mode:g.mode,won:g.result[3],score:g.result[2]})
const battery=g=>Number(g.stats.match(/電量 (\d+)/)[1])
const feat=id=>tidal.feats.find(f=>f.id===id)

test('sunward · three difficulties string three different journeys',()=>{
 assert.deepEqual(courses.map(c=>c.length),[3,4,5])
 assert.deepEqual(courses,[['station','coast','harbor'],['station','coast','rain','harbor'],['station','coast','rain','night','harbor']])
 assert.ok(courses.flat().every(kind=>stageNames[kind]))
 for(const key of ['start','extend','need','rivalFrom','pace'])assert.equal(new Set(rules.map(r=>r[key])).size,3,key)
 assert.deepEqual(rules.map(r=>r.duel),[false,false,true])
 const runs=modes.map(m=>drive(m))
 for(const [d,g] of runs.entries()){
   assert.equal(g.result[0],'抵達日落港')
   assert.equal(facts(g).acts,courses[d].length)
   assert.equal(facts(g).stage,courses[d].length)
   assert.equal(g.session.state.total,courses[d].length*stageLength)
   assert.ok(g.time>35&&g.time<150,g.mode+' '+g.time)
 }
 // A longer road, not just a shorter clock: each step up adds at least ten seconds of driving.
 assert.ok(runs[1].time-runs[0].time>10&&runs[2].time-runs[1].time>10,runs.map(g=>g.time).join())
 assert.ok(runs[0].result[2]<runs[1].result[2]&&runs[1].result[2]<runs[2].result[2])
})

test('sunward · each checkpoint opens the next act, extends the clock and tops up the battery',()=>{
 for(const [d,mode] of modes.entries()){
   const {g,log}=logged(mode),rule=rules[d],course=courses[d]
   assert.equal(g.count('section'),course.length-2)
   assert.equal(g.count('rush'),1)
   assert.equal(g.learned,true)
   for(let stage=1;stage<course.length;stage++){
     const i=log.findIndex(row=>row.stage===stage),before=log[i-1],after=log[i]
     assert.ok(before.d<stage*stageLength&&after.d>=stage*stageLength,mode+' stage '+stage)
     assert.equal(after.kind,course[stage])
     // The clock gains the extension, less the 0.1 s that passed between the two samples and any gate bonus.
     assert.ok(Math.abs(after.time-before.time-rule.extend+.1)<.05,mode+' clock '+(after.time-before.time))
     assert.match(log.slice(i,i+12).map(row=>row.cue).join('|'),new RegExp(stage===course.length-1?'終點衝刺 · 電量全滿 · \\+'+rule.extend+' 秒':'檢查點 · '+stageNames[course[stage]]+' · \\+'+rule.extend+' 秒'))
   }
   const sprint=log.find(row=>row.kind==='harbor')
   assert.ok(sprint.battery>=99,'the last stage starts on a full battery')
   // The rival arrives with its stage: the last one in practice, the second in arcade, the start line in expert.
   const arrives=log.find(row=>row.rival)
   assert.equal(arrives.stage,rule.rivalFrom)
   if(rule.rivalFrom)assert.ok(g.count('rival')>0,'its arrival is announced')
   assert.equal(run('sunward',mode).session.state.rival,rule.rivalFrom===0)
 }
})

test('sunward · rain halves the grip and blows across the road, night sends cars the wrong way',()=>{
 const practice=logged('practice').log,arcade=logged('arcade').log,expert=logged('expert').log
 assert.ok(practice.every(row=>row.grip===1&&row.gust===0&&row.oncoming===0))
 for(const [d,log] of [[1,arcade],[2,expert]]){
   const wet=log.filter(row=>row.kind==='rain')
   assert.ok(wet.length>100&&wet.slice(1).every(row=>row.grip===.5))
   assert.ok(log.filter(row=>row.kind!=='rain').slice(1).every(row=>row.grip===1||row.d%stageLength<1))
   for(const [from,to,direction] of gusts){
     const inside=wet.filter(row=>row.d%stageLength>from+1&&row.d%stageLength<to-1)
     assert.ok(inside.length>5&&inside.every(row=>row.gust===direction*(6+d)),'gust '+from)
   }
   // The cue names the wind and the correction.
   assert.ok(wet.some(row=>row.cue==='陣風向右吹 · 往左修'))
   const calm=wet.filter(row=>gusts.every(([from,to])=>row.d%stageLength<from-1||row.d%stageLength>to+1))
   assert.ok(calm.length>5&&calm.every(row=>row.gust===0))
 }
 assert.ok(arcade.every(row=>row.oncoming===0),'arcade has no night stage')
 assert.ok(expert.filter(row=>row.kind==='night').some(row=>row.oncoming>0))
 assert.ok(expert.filter(row=>row.kind==='station'||row.kind==='coast').every(row=>row.oncoming===0))
})

test('sunward · a fork pays for the gate you choose and a centred pass pays more',()=>{
 for(const [d,mode] of modes.entries()){
   const forks=courses[d].length-1
   const gold=drive(mode),cyan=drive(mode,'cautious'),none=drive(mode,'blind')
   assert.equal(facts(gold).gold,forks)
   assert.equal(facts(gold).cyan,0)
   assert.equal(gold.count('gold'),forks)
   assert.equal(facts(gold).perfect,gold.count('perfect'))
   assert.ok(facts(gold).perfect>=forks-1)
   assert.equal(facts(cyan).cyan,forks)
   assert.equal(cyan.count('cyan'),forks)
   assert.equal(facts(cyan).gold,0)
   // Missing the rings ends the run as soon as the quota is out of reach.
   assert.equal(none.result[0],'過門數不足')
   assert.equal(none.result[3],false)
   assert.equal(none.count('blocked'),forks-rules[d].need+1)
   assert.ok(none.session.state.d<courses[d].length*stageLength)
   assert.match(gold.stats,new RegExp('^門 '+forks+'/'+rules[d].need+'　'))
 }
 // One gold ring, hit dead centre by hand: 350 for the ring, 150 for the bullseye, 40 battery.
 const g=run('sunward','practice'),car=g.scene.getObjectByName('Vector').position
 let seen=''
 while(!g.result&&g.session.state.cleared<1){
   const d=Math.max(0,-car.z),error=surface(d,d>112?splits[0][1]:0).x-car.x
   g.wait(.1,Math.abs(error)<.5?[]:[error>0?'right':'left'])
   if(g.cue.includes('磁軌'))seen=g.cue
 }
 assert.equal(g.count('gold'),1)
 assert.equal(g.count('perfect'),1)
 assert.match(seen,/磁軌 \+350 分 · 電量 \+40 · 正中 \+150/)
 assert.equal(g.session.state.chain,2)
 assert.equal(g.session.state.battery,100)
})

test('sunward · grazing traffic builds the chain and a crash throws it away',()=>{
 for(const mode of modes){
   const safe=drive(mode),daring=drive(mode,'daring')
   assert.ok(facts(daring).pass>=facts(safe).pass,mode)
   assert.ok(daring.result[2]>safe.result[2]+500,mode+' '+daring.result[2]+' vs '+safe.result[2])
   assert.equal(facts(daring).maxChain,5)
   assert.equal(daring.count('pass'),facts(daring).pass+facts(daring).overtakes)
 }
 // A graze charges 26 and multiplies; the first one is worth 120.
 const {log}=logged('arcade','daring')
 const i=log.findIndex(row=>row.pass===1)
 assert.ok(log[i].chain===log[i-1].chain+1)
 assert.ok(log.some(row=>/擦身充電 \+\d+ · 連段 ×\d/.test(row.cue)))
 // No steering at all: the car meets traffic head on, loses 1.3 s and drops to a crawl.
 const g=run('sunward','arcade')
 let last=g.session.state
 while(!g.result&&!g.count('damage')){last=g.session.state;g.tick()}
 const hit=g.session.state
 assert.equal(hit.crashes,1)
 assert.equal(hit.chain,1)
 assert.equal(hit.speed<10,true)
 assert.ok(last.time-hit.time>1.3&&last.time-hit.time<1.34)
 assert.equal(g.cue,'擦撞　−1.3 s')
})

test('sunward · the turbo spends 30 battery and refuses below that',()=>{
 const g=run('sunward','expert')
 g.wait(.5)
 assert.equal(battery(g),70)
 const cruising=g.session.state.speed
 g.press('action');g.wait(.1)
 assert.equal(battery(g),40)
 assert.match(g.stats,/電量 40/)
 g.press('action');g.wait(.1)
 assert.equal(battery(g),40,'a second press while the turbo burns is refused')
 g.wait(.4)
 assert.ok(g.session.state.speed>cruising+8)
 g.wait(1.1);g.press('action');g.wait(.1)
 assert.equal(battery(g),10)
 g.wait(1.6);g.press('action');g.wait(.1)
 assert.equal(g.count('boost'),2)
 assert.equal(g.feedback,'加速需要 30 電量')
 assert.equal(facts(drive('arcade')).boosts,drive('arcade').count('boost'))
 assert.equal(facts(drive('arcade','cautious')).boosts,0)
})

test('sunward · the rival must be beaten to the harbour on expert only',()=>{
 // Without the turbo the rival wins the sprint: a lost run on expert, a slower finish elsewhere.
 const slowArcade=drive('arcade','cautious'),slowExpert=drive('expert','cautious')
 assert.equal(slowArcade.result[3],true)
 assert.equal(facts(slowArcade).beatRival,false)
 assert.equal(slowExpert.result[0],'對手先抵港')
 assert.equal(slowExpert.result[3],false)
 assert.equal(facts(slowExpert).beatRival,false)
 assert.ok(facts(slowExpert).left>0,'the duel was lost with time still on the clock')
 assert.ok(slowExpert.session.state.rivalDone)
 for(const mode of modes){
   const g=drive(mode)
   assert.equal(facts(g).beatRival,true)
   assert.ok(facts(g).overtakes>=1)
   assert.match(g.result[1],/領先對手 \+1200/)
 }
 assert.doesNotMatch(slowArcade.result[1],/領先對手/)
 // Sitting in the slipstream is counted and charges the battery.
 const {log}=logged('expert')
 assert.ok(log[0].rival&&log[0].gap>0)
 assert.ok(log.some(row=>row.draft===5))
 assert.ok(facts(drive('expert')).draft>0)
})

test('sunward · facts describe the run that was driven',()=>{
 for(const [d,mode] of modes.entries())for(const style of ['line','daring','cautious']){
   const g=drive(mode,style),f=facts(g)
   assert.ok(Object.values(f).every(v=>typeof v==='boolean'||Number.isFinite(v)),JSON.stringify(f))
   assert.equal(f.acts,courses[d].length)
   assert.equal(f.gates,f.gold+f.cyan)
   assert.equal(f.gold,g.count('gold'))
   assert.equal(f.cyan,g.count('cyan'))
   assert.equal(f.perfect,g.count('perfect'))
   assert.equal(f.crashes,g.count('damage'))
   assert.equal(f.boosts,g.count('boost'))
   assert.equal(f.pass+f.overtakes,g.count('pass'))
   assert.ok(f.oncoming<=f.pass)
   assert.ok(f.maxChain>=1&&f.maxChain<=5)
   assert.ok(Math.abs(f.time-g.time)<.2)
   assert.equal(f.left>0,g.result[3]||g.result[0]==='對手先抵港')
   assert.equal(g.result.length,5)
 }
 assert.ok(facts(drive('practice')).high>3,'the reference line rides the wall')
 assert.equal(facts(drive('practice','cautious')).high,0)
})

test('sunward · five feats, each earned by one drive and missed by another',()=>{
 const pass=(id,g)=>feat(id).test(facts(g),outcome(g))
 assert.deepEqual(tidal.feats.map(f=>f.id),['clean-run','chain-five','bullseye','photo-finish','night-gold'])
 for(const f of tidal.feats){
   assert.match(f.id,/^[a-z]+(-[a-z]+)*$/)
   assert.ok(f.name&&f.hint&&typeof f.test==='function')
 }
 assert.equal(pass('clean-run',drive('arcade')),true)
 assert.equal(pass('clean-run',drive('practice')),false,'practice does not count')
 assert.equal(feat('clean-run').test({...facts(drive('arcade')),crashes:1},outcome(drive('arcade'))),false)
 assert.equal(feat('clean-run').test({...facts(drive('arcade')),bumps:1},outcome(drive('arcade'))),false)
 // The risk feat: only the grazing line reaches ×5 in practice.
 assert.equal(pass('chain-five',drive('practice','daring')),true)
 assert.equal(pass('chain-five',drive('practice')),false)
 assert.equal(pass('bullseye',drive('arcade')),true)
 assert.equal(pass('bullseye',drive('practice')),false,'practice has only two rings')
 assert.equal(pass('photo-finish',drive('arcade')),true)
 assert.equal(pass('photo-finish',drive('arcade','cautious')),false)
 assert.equal(pass('photo-finish',drive('expert')),false)
 // Expert only: every ring gold, and still first into the harbour.
 assert.equal(pass('night-gold',drive('expert')),true)
 assert.equal(pass('night-gold',drive('arcade')),false)
 assert.equal(pass('night-gold',drive('expert','cautious')),false)
 assert.equal(feat('night-gold').test({...facts(drive('expert')),gold:3},outcome(drive('expert'))),false)
})

test('sunward · medals rise, bronze is any arrival and gold needs the grazing line',()=>{
 assert.deepEqual(Object.keys(tidal.medals),modes)
 for(const mode of modes){
   const [bronze,silver,gold]=tidal.medals[mode]
   assert.ok(0<bronze&&bronze<silver&&silver<gold)
   const base=drive(mode).result[2],daring=drive(mode,'daring').result[2]
   assert.ok(base>=silver&&base<gold,mode+' reference '+base)
   assert.ok(daring>=gold,mode+' daring '+daring)
   // Distance alone is worth one point a metre, so every arrival reaches bronze.
   assert.equal(bronze,courses[modes.indexOf(mode)].length*stageLength)
   assert.equal(drive(mode,'blind').result[3],false)
 }
 for(const mode of ['practice','arcade']){
   const careful=drive(mode,'cautious')
   assert.ok(careful.result[3]&&careful.result[2]>=tidal.medals[mode][0]&&careful.result[2]<tidal.medals[mode][1],mode+' '+careful.result[2])
 }
 assert.ok(tidal.medals.practice.every((v,i)=>v<=tidal.medals.arcade[i]&&tidal.medals.arcade[i]<=tidal.medals.expert[i]))
})

test('sunward · no input never arrives',()=>{
 for(const mode of modes){
   const g=run('sunward',mode)
   g.wait(170)
   assert.ok(g.result,'the run ends on its own')
   assert.equal(g.result[3],false)
   assert.equal(g.result[0],'過門數不足')
   assert.equal(facts(g).gates,0)
   assert.ok(facts(g).crashes>0)
   assert.ok(g.result[2]<tidal.medals[mode][0])
   // Holding the brake runs the clock out instead.
   const parked=run('sunward',mode)
   parked.wait(170,['down'])
   assert.equal(parked.result[3],false)
 }
})

test('sunward · reset twice returns to the start line with nothing carried over',()=>{
 for(const mode of modes){
   const fresh=run('sunward',mode),g=run('sunward',mode)
   const start=JSON.stringify(fresh.session.state)
   cruise(g,{...styles.daring,limit:31})
   assert.notEqual(JSON.stringify(g.session.state),start)
   g.session.reset();g.session.reset()
   assert.equal(JSON.stringify(g.session.state),start)
   // The second run after the reset matches a run on a new cabinet, event for event.
   const again=run('sunward',mode)
   again.session.reset();again.session.reset()
   cruise(again)
   const first=drive(mode)
   assert.deepEqual(again.result,first.result)
   assert.deepEqual(again.sounds,first.sounds)
 }
})

test('sunward · the HUD stays four short columns',()=>{
 for(const mode of modes){
   const {log}=logged(mode,'daring')
   for(const row of log){
     assert.match(row.stats,/^門 \d\/\d　電量 \d{1,3}　連段 ×[1-5]　\d{1,2}s$/)
     assert.ok(row.stats.length<=24)
   }
 }
})
