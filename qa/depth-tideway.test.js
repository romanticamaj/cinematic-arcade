import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run} from './arcade.mjs'
import {ferry,wade} from './route-tideway.mjs'
import {modes} from '../arcade/pace.js'
import {tideway,layouts,voyages,gateColumns,tideAt,ebb} from '../games/tideway.js'

// Every case drives the real cabinet session with the keys a player has.
const facts=g=>g.result[4]
const outcome=g=>({mode:g.mode,won:g.result[3],score:g.result[2]})
const feat=id=>tideway.feats.find(f=>f.id===id)
const state=g=>g.session.state
const ring=g=>g.scene.getObjectByName('Next landing')
const clear=g=>ring(g).visible&&ring(g).children[0].visible
// The route's view of a cabinet. `until` lets a case take over by hand at a chosen moment.
function io(g,until=()=>false,log){
 return {scene:g.scene,press:g.press,get stats(){return g.stats},time:()=>g.time,
  over:()=>!!g.result||until(state(g)),
  wait(seconds){g.wait(seconds);log?.push({...state(g),stats:g.stats,cue:g.cue,at:g.time})}}
}
const styles={
 steady:[ferry,{}],                              // the reference crossing: freeze, then hop through
 pearls:[ferry,{pearls:true,patience:9}],        // the same, detouring for every pearl
 flowing:[wade,{}]                               // never freezes, trusts the landing ring
}
const cache=new Map()
function sail(mode,style='steady'){
 const key=mode+style
 if(!cache.has(key)){
   const g=run('tideway',mode),[route,options]=styles[style],log=[]
   route(io(g,undefined,log),options)
   g.log=log
   cache.set(key,g)
 }
 return cache.get(key)
}
// Cross with the reference route until the given crossing and row, then hand over.
function reach(mode,layout,row){
 const g=run('tideway',mode)
 ferry(io(g,s=>s.layout===layout&&s.row===row&&Number.isInteger(s.column)))
 assert.equal(g.result,undefined)
 assert.deepEqual([state(g).layout,state(g).row],[layout,row])
 // Let any freeze the route used run out.
 g.wait(3)
 return g
}
// Hop up as soon as the landing ring turns cyan.
function step(g,limit=30){
 const until=g.time+limit
 while(!g.result&&g.time<until&&!clear(g))g.tick()
 assert.ok(clear(g),'a landing opens within '+limit+' s')
 g.press('up');g.wait(.2)
}

test('tideway · three voyages over six different crossings',()=>{
 assert.deepEqual(voyages.map(v=>v.trips.length),[3,4,5])
 assert.deepEqual(voyages.map(v=>v.trips),[['harbour','rotten','shoal'],['harbour','rotten','shoal','storm'],['pier','rotten','night','shoal','storm']])
 for(const key of ['lives','start','extend','sink','gust'])assert.equal(new Set(voyages.map(v=>v[key])).size,3,key)
 assert.ok(voyages[0].lives>voyages[1].lives&&voyages[1].lives>voyages[2].lives)
 assert.ok(voyages[0].sink>voyages[1].sink&&voyages[1].sink>voyages[2].sink)
 assert.equal(voyages[0].gust,0,'practice has no storm')
 for(const voyage of voyages){
   assert.equal(new Set(voyage.trips).size,voyage.trips.length,'no crossing repeats')
   assert.equal(new Set(voyage.gates).size,voyage.gates.length,'every lantern has its own door')
   assert.equal(gateColumns[voyage.gates.at(-1)],0,'the last lantern goes to the centre door')
 }
 assert.equal(new Set(Object.values(layouts).map(l=>l.rows)).size,6)
 for(const [id,layout] of Object.entries(layouts)){
   assert.match(layout.rows,/^[crst_]{10}$/,id)
   assert.ok(layout.rows.includes('_'),id+' has a resting row')
   assert.ok(layout.name&&layout.hint)
   assert.equal(layout.pearls.length,3)
   assert.ok(layout.pearls.every(([row])=>row>=1&&row<=10))
 }
 // Each act adds one thing: rotten logs, then the tide, then the storm.
 assert.ok(!layouts.harbour.rows.includes('s')&&!layouts.harbour.rows.includes('t'))
 assert.ok(layouts.rotten.rows.includes('s')&&!layouts.rotten.rows.includes('t'))
 assert.ok(layouts.shoal.rows.includes('t'))
 assert.ok(layouts.night.rows.includes('s')&&layouts.night.rows.includes('t')&&layouts.night.rows.includes('cccc'))
 assert.deepEqual(Object.keys(layouts).filter(id=>layouts[id].storm),['storm'])
 const runs=modes.map(m=>sail(m))
 for(const [d,g] of runs.entries()){
   assert.equal(g.result[0],'燈塔點亮')
   assert.equal(facts(g).acts,voyages[d].trips.length)
   assert.equal(facts(g).delivered,voyages[d].trips.length)
   assert.ok(g.time>25&&g.time<150,g.mode+' '+g.time)
 }
 assert.ok(runs[1].time-runs[0].time>8&&runs[2].time-runs[1].time>8,runs.map(g=>g.time).join())
 assert.ok(runs[0].result[2]<runs[1].result[2]&&runs[1].result[2]<runs[2].result[2])
})

test('tideway · each lantern opens the next crossing and the last one lights the tower',()=>{
 for(const [d,mode] of modes.entries()){
   const g=sail(mode),voyage=voyages[d],quota=voyage.trips.length
   assert.equal(g.count('lantern'),quota)
   assert.equal(g.count('wave'),1)
   assert.equal(g.count('rush'),Number(voyage.trips.includes('storm')),'the storm is announced on its own cue')
   assert.equal(g.count('section'),quota-1-g.count('rush'))
   for(let trip=1;trip<quota;trip++){
     const i=g.log.findIndex(row=>row.trip===trip),before=g.log[i-1],after=g.log[i]
     assert.equal(after.layout,voyage.trips[trip])
     assert.equal(after.rows,layouts[voyage.trips[trip]].rows)
     assert.deepEqual([after.row,after.column,after.top,after.chain],[0,0,0,0])
     assert.ok(Math.abs(after.time-before.time-voyage.extend)<.3,mode+' clock '+(after.time-before.time))
     assert.equal(after.cue,'第 '+(trip+1)+' 趟 · '+layouts[voyage.trips[trip]].name+' · '+layouts[voyage.trips[trip]].hint)
     assert.match(after.stats,new RegExp('^送達 '+trip+'/'+quota+'　'))
     // Exactly one door is lit as the target, and it is this trip's.
     assert.equal(after.gust===null,voyage.trips[trip]!=='storm')
   }
   // The finale holds the lit tower for a moment before the result.
   const last=g.log.findIndex(row=>row.ending)
   assert.ok(last>0&&g.log.slice(last,-1).every(row=>row.ending))
   assert.ok(g.time-g.log[last].at>.9&&g.time-g.log[last].at<1.3)
   assert.equal(g.cue,'燈塔點亮')
   assert.equal(g.scene.children.filter(o=>o.name.startsWith('Lantern gate')&&o.visible).length,0)
 }
 const fresh=run('tideway','expert')
 fresh.tick()
 const doors=fresh.scene.children.filter(o=>o.name.startsWith('Lantern gate'))
 assert.equal(doors.length,5)
 assert.deepEqual(doors.filter(o=>o.visible).map(o=>o.position.x),[gateColumns[0]])
})

test('tideway · a rotten log carries you, strains, then sinks faster on harder voyages',()=>{
 const times=[]
 for(const [d,mode] of modes.entries()){
   // Row 3 of the second crossing is a bank; a raft and a rotten log follow.
   const g=reach(mode,'rotten',3)
   step(g);step(g)
   assert.equal(state(g).row,5)
   const boarded=g.time-.2,lives=state(g).life,column=state(g).column
   g.wait(.3)
   assert.notEqual(state(g).column,column,'the log carries its passenger')
   while(!g.result&&state(g).deaths===0&&g.time<boarded+4)g.tick()
   assert.equal(state(g).deaths,1)
   assert.equal(state(g).life,lives-1)
   assert.equal(g.cue,'朽木沉了，踩了就走')
   assert.equal(g.count('strain'),1)
   assert.equal(g.sounds.at(-1),'water')
   assert.equal(state(g).chain,0)
   // Practice returns to the last bank reached, the others to the near shore.
   assert.equal(state(g).row,d===0?3:0)
   times.push(g.time-boarded)
   assert.ok(Math.abs(times[d]-voyages[d].sink)<.25,mode+' sank after '+times[d])
 }
 assert.ok(times[0]>times[1]&&times[1]>times[2])
 // Stepping straight off is safe: the reference crossing never drowns on one.
 for(const mode of modes)assert.equal(facts(sail(mode)).deaths,0)
})

test('tideway · sandbars only hold while the tide is out',()=>{
 for(const mode of modes){
   // The third crossing of practice and arcade, the fourth of expert: a raft, then a sandbar.
   const g=reach(mode,'shoal',0)
   // Board the raft late in the flood, so the bars come bare while it passes them.
   while(!(clear(g)&&state(g).tide>ebb+.4&&tideAt(state(g).clock+1.5)<ebb))g.tick()
   g.press('up');g.wait(.2)
   assert.equal(state(g).row,1)
   // The ring refuses a sandbar that is still under water, whatever the column.
   let refused=0
   while(!clear(g)&&state(g).deaths===0){
     if(state(g).tide>ebb+.2){assert.equal(ring(g).children[0].visible,false);refused++}
     g.tick()
   }
   assert.ok(refused>0)
   assert.equal(state(g).deaths,0)
   assert.ok(state(g).tide<ebb+.2,'the ring opens on the ebb')
   g.press('up');g.wait(.2)
   assert.equal(state(g).row,2)
   assert.equal(state(g).deaths,0)
   const column=state(g).column
   g.wait(.4)
   assert.equal(state(g).column,column,'a sandbar does not drift')
   let warned=false
   while(!g.result&&state(g).deaths===0&&g.time<170){g.tick();warned||=g.cue==='快漲潮了，離開沙洲'}
   assert.equal(warned,true)
   assert.equal(g.cue,'漲潮淹過沙洲，等退潮')
   assert.ok(state(g).tide>=ebb-.05)
   assert.equal(state(g).deaths,1)
 }
 assert.ok(tideAt(0)<ebb&&tideAt(3)>ebb,'the tide starts out and comes back')
 // Freezing stops the tide as well as the traffic.
 const g=reach('arcade','shoal',0)
 const tide=state(g).tide
 g.press('action');g.wait(1)
 assert.equal(state(g).tide,tide)
 assert.equal(g.cue,'潮汐暫停')
})

test('tideway · storm gusts shove anyone off the bank, on the voyages that have a storm',()=>{
 assert.ok(!voyages[0].trips.includes('storm'))
 assert.equal(sail('practice').count('dash'),0)
 assert.equal(sail('practice').log.every(row=>row.gust===null),true)
 for(const [d,mode] of [[1,'arcade'],[2,'expert']]){
   const g=reach(mode,'storm',0),period=voyages[d].gust
   // On the bank a gust is only noise.
   const first=g.count('dash')
   while(g.count('dash')===first)g.tick()
   const dashes=g.count('dash')
   let warned=false
   for(let i=0;i<period*60+3;i++){g.tick();warned||=/^陣風向[左右]，上岸或站穩$/.test(g.cue)}
   assert.equal(g.count('dash'),dashes+1,'one gust every '+period+' s')
   assert.equal(g.count('vault')>0,true)
   assert.equal(warned,true)
   assert.equal(state(g).shoved,0)
   assert.equal(state(g).column,0)
   // Board the first raft just before the next gust and it pushes one whole cell.
   while(!g.result&&!(clear(g)&&state(g).gust<.7&&state(g).gust>.3))g.tick()
   g.press('up');g.wait(.2)
   assert.equal(state(g).row,1)
   let before=state(g),after=before
   while(!g.result&&after.shoved===0&&after.deaths===0){before=after;g.tick();after=state(g)}
   assert.equal(after.shoved,1)
   assert.ok(Math.abs(Math.abs(after.column-before.column)-1)<.1,'one cell: '+(after.column-before.column))
   assert.equal(g.feedback,'陣風推了一格')
   assert.ok(g.count('dash')>=dashes+2)
 }
 assert.ok(voyages[2].gust<voyages[1].gust,'expert gusts come more often')
 assert.equal(facts(sail('arcade')).stormClear,true)
 assert.equal(facts(sail('practice')).stormClear,false)
})

test('tideway · unbroken hops multiply, a pause or a fall starts over',()=>{
 for(const mode of modes){
   const g=sail(mode)
   let checked=0
   for(let i=1;i<g.log.length;i++){
     const a=g.log[i-1],b=g.log[i]
     if(b.trip!==a.trip||b.top!==a.top+1)continue
     // A new row pays 20 times the multiplier it was reached with.
     assert.equal(b.points-a.points,20*b.chain)
     assert.ok(b.chain===1||b.chain===a.chain+1)
     checked++
   }
   assert.ok(checked>=30)
   assert.equal(facts(g).maxChain,Math.max(...g.log.map(row=>row.maxChain)))
   assert.ok(facts(g).maxChain>=Math.max(...g.log.map(row=>row.chain)))
   assert.ok(sail(mode,'flowing').log.some(row=>/^連跳 ×\d　不停步再加分$/.test(row.cue)))
 }
 // By hand: five rows on a frozen road count 1 to 5, then standing still drops the run.
 const g=run('tideway','practice')
 const lanes=g.scene.children.filter(o=>o.name==='traffic'&&o.visible)
 while(lanes.some(o=>Math.abs(o.position.x)<1.6))g.tick()
 g.press('action')
 for(let k=1;k<=5;k++){
   g.press('up');g.wait(.2)
   assert.deepEqual([state(g).row,state(g).chain],[k,k])
 }
 assert.equal(state(g).points,20*(1+2+3+4+5))
 assert.equal(g.scene.getObjectByName('Chain').visible,true)
 assert.equal(g.count('combo'),3)
 g.wait(1.2)
 assert.equal(state(g).chain,0)
 assert.equal(state(g).maxChain,5)
 // Stepping back and forward again over old ground pays nothing.
 g.press('down');g.wait(.2);g.press('up');g.wait(.2)
 assert.equal(state(g).points,300)
 // The flowing route keeps moving and chains further than the steady one.
 for(const mode of modes)assert.ok(facts(sail(mode,'flowing')).maxChain>facts(sail(mode)).maxChain)
})

test('tideway · pearls pay 150, a full haul pays 300 more, the pink lantern refills the freeze',()=>{
 for(const [d,mode] of modes.entries()){
   const plain=sail(mode),rich=sail(mode,'pearls')
   assert.ok(facts(rich).pearls>=6&&facts(rich).pearls>facts(plain).pearls+3,mode+' '+facts(rich).pearls)
   assert.ok(facts(rich).pearlSets>=1)
   assert.equal(rich.count('early'),facts(rich).pearls)
   assert.equal(rich.count('heal'),facts(rich).pearlSets)
   assert.ok(rich.result[2]>plain.result[2])
   assert.ok(rich.time>plain.time,'the detour costs time')
   assert.ok(facts(rich).pearls<=3*voyages[d].trips.length)
 }
 // By hand on the first crossing: its bank row holds a pearl at column -4 and the pink lantern at +2.
 const g=reach('arcade','harbour',5)
 assert.equal(g.scene.getObjectByName('Charm').visible,true)
 assert.match(g.stats,/凝時 \ds/)
 while(state(g).column<2){g.press('right');g.wait(.2)}
 while(state(g).column>2){g.press('left');g.wait(.2)}
 assert.equal(state(g).charms,1)
 assert.equal(g.count('collect'),1)
 assert.equal(g.scene.getObjectByName('Charm').visible,false)
 assert.match(g.stats,/凝時 就緒/)
 assert.equal(g.cue,'凝時恢復　加 120 分')
 const pearls=state(g).pearls
 while(state(g).column>-4){g.press('left');g.wait(.2)}
 assert.equal(state(g).pearls,pearls+1)
 assert.equal(g.feedback,'珍珠 +150')
})

test('tideway · freezing stops the river for a spell and then has to recharge',()=>{
 for(const [d,mode] of modes.entries()){
   const g=run('tideway',mode),hold=[2.6,1.85,1.6][d],recharge=[4,7,7][d]
   g.wait(.5)
   assert.match(g.stats,/凝時 就緒/)
   const pieces=g.scene.children.filter(o=>o.visible&&['traffic','raft','sinker'].includes(o.name))
   g.press('action');g.tick()
   const at=pieces.map(o=>o.position.x),clock=state(g).clock
   assert.match(g.stats,new RegExp('凝時 '+recharge+'s'))
   g.wait(hold-.2)
   assert.deepEqual(pieces.map(o=>o.position.x),at)
   assert.equal(state(g).clock,clock)
   g.press('action');g.tick()
   assert.equal(g.count('freeze'),1,'no second freeze while it recharges')
   assert.equal(g.feedback.includes('凝時'),true)
   g.wait(.6)
   assert.equal(g.count('thaw'),1)
   assert.notDeepEqual(pieces.map(o=>o.position.x),at)
   g.wait(recharge-hold)
   assert.equal(g.count('ready'),1)
   assert.match(g.stats,/凝時 就緒/)
   g.press('action');g.tick()
   assert.equal(g.count('freeze'),2)
 }
 assert.equal(facts(sail('arcade')).freezes,sail('arcade').count('freeze'))
 assert.equal(facts(sail('arcade','flowing')).freezes,0)
})

test('tideway · a fall costs a life and practice keeps the bank you reached',()=>{
 for(const [d,mode] of modes.entries()){
   const g=reach(mode,voyages[d].trips[0],5)
   // Jump at the river without looking until it takes a life.
   while(!g.result&&state(g).deaths===0){g.press('up');g.wait(.2)}
   assert.equal(state(g).life,voyages[d].lives-1)
   assert.equal(state(g).row,d===0?5:0)
   assert.equal(state(g).checkpoint,5)
   assert.match(g.cue,/^(落水，等木筏到圈下|漂出河道，往中央跳|朽木沉了，踩了就走)$/)
   assert.match(g.stats,new RegExp('命 '+(voyages[d].lives-1)+'　'))
 }
 // Mashing forward spends every life long before the clock runs out.
 for(const [d,mode] of modes.entries()){
   const g=run('tideway',mode)
   while(!g.result&&g.time<170){g.press('up');g.wait(.2)}
   assert.equal(g.result[0],'錯過船班')
   assert.equal(g.result[3],false)
   assert.equal(facts(g).lives,0)
   assert.equal(facts(g).deaths,voyages[d].lives)
   assert.equal(g.count('damage')+g.count('water'),voyages[d].lives)
   assert.ok(facts(g).left>0)
 }
})

test('tideway · facts and score describe the voyage that was sailed',()=>{
 for(const [d,mode] of modes.entries())for(const style of Object.keys(styles)){
   const g=sail(mode,style),f=facts(g),end=g.log.at(-1)
   assert.ok(Object.values(f).every(v=>typeof v==='boolean'||Number.isFinite(v)),JSON.stringify(f))
   assert.equal(g.result.length,5)
   assert.equal(g.result[3],true,mode+' '+style)
   assert.equal(f.acts,voyages[d].trips.length)
   assert.equal(f.delivered,g.count('lantern'))
   assert.equal(f.deaths,g.count('damage')+g.count('water'))
   assert.equal(f.pearls,g.count('early'))
   assert.equal(f.charms,g.count('collect'))
   assert.equal(f.freezes,g.count('freeze'))
   assert.ok(f.lives>=1&&f.lives<=voyages[d].lives)
   assert.ok(f.stormDeaths<=f.deaths)
   assert.equal(f.stormClear,voyages[d].trips.includes('storm'))
   // The clock in the facts stops at the last lantern, before the 1.15 s finale.
   assert.ok(Math.abs(g.time-f.time-1.15)<.2)
   // Every point is accounted for.
   assert.equal(g.result[2],end.points+f.pearls*150+f.pearlSets*300+f.charms*120+f.delivered*500+(f.stormClear?500:0)+f.left*10+f.lives*100)
 }
})

test('tideway · five feats, each earned by one voyage and missed by another',()=>{
 const pass=(id,g)=>feat(id).test(facts(g),outcome(g))
 assert.deepEqual(tideway.feats.map(f=>f.id),['dry-feet','pearl-diver','chain-seven','bare-hands','storm-pilot'])
 for(const f of tideway.feats){
   assert.match(f.id,/^[a-z]+(-[a-z]+)*$/)
   assert.ok(f.name&&f.hint&&typeof f.test==='function')
 }
 assert.equal(pass('dry-feet',sail('arcade')),true)
 assert.equal(pass('dry-feet',sail('practice')),false,'practice does not count')
 assert.ok(facts(sail('arcade','flowing')).deaths>0)
 assert.equal(pass('dry-feet',sail('arcade','flowing')),false)
 // Risk feats: the detour for pearls, and hops that never stop.
 assert.equal(pass('pearl-diver',sail('expert','pearls')),true)
 assert.equal(pass('pearl-diver',sail('expert')),false)
 assert.equal(pass('chain-seven',sail('arcade','flowing')),true)
 assert.equal(pass('chain-seven',sail('practice')),false)
 assert.equal(pass('bare-hands',sail('arcade','flowing')),true)
 assert.equal(pass('bare-hands',sail('arcade')),false)
 assert.equal(pass('bare-hands',sail('practice','flowing')),false)
 // Expert only.
 assert.equal(pass('storm-pilot',sail('expert')),true)
 assert.equal(pass('storm-pilot',sail('arcade')),false)
 assert.equal(feat('storm-pilot').test({...facts(sail('expert')),stormDeaths:1},outcome(sail('expert'))),false)
 assert.equal(feat('storm-pilot').test(facts(sail('expert')),{...outcome(sail('expert')),won:false}),false)
})

test('tideway · medals rise, bronze is any lit tower and gold needs pearls or flow',()=>{
 assert.deepEqual(Object.keys(tideway.medals),modes)
 for(const [d,mode] of modes.entries()){
   const [bronze,silver,gold]=tideway.medals[mode],trips=voyages[d].trips.length
   assert.ok(0<bronze&&bronze<silver&&silver<gold)
   // The least a win can score: every lantern, 20 a row, the storm bonus and one life.
   const least=trips*500+trips*11*20+(voyages[d].trips.includes('storm')?500:0)+100
   assert.ok(bronze<=least,mode+' bronze '+bronze+' vs '+least)
   const base=sail(mode).result[2]
   assert.ok(base>=silver&&base<gold,mode+' reference '+base)
   assert.ok(sail(mode,'pearls').result[2]>=gold,mode+' pearls '+sail(mode,'pearls').result[2])
   assert.ok(sail(mode,'flowing').result[2]>=gold,mode+' flowing '+sail(mode,'flowing').result[2])
 }
 assert.ok(tideway.medals.practice.every((v,i)=>v<tideway.medals.arcade[i]&&tideway.medals.arcade[i]<tideway.medals.expert[i]))
})

test('tideway · no input misses the ferry',()=>{
 for(const [d,mode] of modes.entries()){
   const g=run('tideway',mode)
   g.wait(170)
   assert.equal(g.result[0],'錯過船班')
   assert.equal(g.result[3],false)
   assert.equal(g.result[2],0)
   assert.ok(Math.abs(g.time-voyages[d].start)<.1)
   assert.deepEqual([facts(g).delivered,facts(g).deaths,facts(g).left],[0,0,0])
   assert.match(g.result[1],/^時間到 · 0 盞/)
 }
})

test('tideway · reset twice returns to the first crossing with nothing carried over',()=>{
 for(const mode of modes){
   const fresh=run('tideway',mode),g=run('tideway',mode)
   const start=JSON.stringify(state(fresh))
   // Stop in the middle of the second crossing, with a freeze spent and pearls in hand.
   ferry(io(g,s=>s.trip===1&&s.row>=3),{pearls:true})
   assert.notEqual(JSON.stringify(state(g)),start)
   g.session.reset();g.session.reset()
   assert.equal(JSON.stringify(state(g)),start)
   const shown=o=>o.visible&&['traffic','raft','sinker','sandbar','Pearl','Charm'].includes(o.name)
   assert.deepEqual(g.scene.children.filter(shown).map(o=>o.name+o.position.x.toFixed(3)),fresh.scene.children.filter(shown).map(o=>o.name+o.position.x.toFixed(3)))
   // A voyage after the reset matches one on a new cabinet, event for event.
   const again=run('tideway',mode)
   ferry(io(again,s=>s.trip===1))
   again.session.reset();again.session.reset()
   const base=again.time,sounds=again.sounds.length
   ferry({scene:again.scene,press:again.press,wait:again.wait,get stats(){return again.stats},over:()=>!!again.result,time:()=>again.time-base})
   assert.deepEqual(again.result,sail(mode).result)
   assert.deepEqual(again.sounds.slice(sounds),sail(mode).sounds)
 }
})

test('tideway · the HUD stays four short columns',()=>{
 for(const mode of modes)for(const style of Object.keys(styles))for(const row of sail(mode,style).log){
   assert.match(row.stats,/^送達 \d\/\d　命 \d　凝時 (就緒|\ds)　\d{1,3}s$/)
   assert.ok(row.stats.length<=24)
 }
})
