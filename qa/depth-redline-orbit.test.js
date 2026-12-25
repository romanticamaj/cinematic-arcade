import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run} from './arcade.mjs'
import {routes} from './routes.mjs'
import {orbit,ladders,moves} from '../games/redline.js'
import {modes,plan} from '../arcade/pace.js'

const windows={practice:.55,arcade:.40,expert:.29}
const answers={'現在格擋':'parry','現在閃身':'dodge','現在出拳打斷':'hit'}
const num=(g,label)=>Number(g.stats.match(new RegExp(label+' (\\d+)%'))?.[1]??100)
const fightNo=g=>Number(g.stats.match(/(\d)\/\d 戰/)?.[1]??1)
const facts=g=>g.result[4]
// A player who only reads the cue line. Options bend one habit at a time.
//  lag: seconds between a "now" cue and the answer (window-.125 lands in the perfect slice)
//  skip: ignore every n-th defence · answer(cue,n,g): override or veto one defence
//  burst: spend a full gauge as soon as it is offered · attack:false never throws a punch
function fight(mode,{fps=60,lag=0,skip=0,burst=false,attack=true,answer,until,limit=200}={}){
 const g=run('redline-orbit',mode,fps)
 const plan=[]
 let prev='',fire=false,n=0
 g.cues=[]
 while(!g.result&&g.time<limit&&!until?.(g)){
   if(g.cue!==prev){
     g.cues.push(g.cue)
     if(answers[g.cue]){
       n++
       let key=answers[g.cue]
       if(answer){const choice=answer(g.cue,n,g);if(choice!==undefined)key=choice}
       if(skip&&n%skip===0)key=''
       if(key)plan.push({key,at:g.time+lag})
     }else if(attack&&g.cue.includes('出拳')&&!prev.includes('出拳'))plan.push({key:'hit',at:g.time})
     if(burst&&g.cue==='出拳 或 超載')g.press('burst')
   }
   if(plan[0]?.at<=g.time+1e-6){const {key}=plan.shift();g.press(key);if(key==='hit')fire=true}
   prev=g.cue
   if(!prev.includes('出拳'))fire=false
   g.tick(fire&&attack?['hit']:[])
 }
 return g
}
const ace=mode=>({lag:windows[mode]-.125})
const route=mode=>{const g=run('redline-orbit',mode);routes['redline-orbit'](g);return g}

test('redline-orbit · three ladders: two, three and four fights with their own move books',()=>{
 assert.deepEqual(ladders,[['wisp','anvil'],['wisp','anvil','kiln'],['wisp','anvil','kiln','core']])
 const feints=book=>Object.values(book).flat(2).filter(code=>code.length>1).length
 assert.deepEqual(moves.map(feints),[0,2,7])
 assert.equal(new Set(moves.map(book=>JSON.stringify(book.wisp))).size,3)
 assert.equal(new Set(moves.map(book=>JSON.stringify(book.anvil))).size,3)
 // Practice never meets the boss and has no grab inside a longer string for WISP.
 assert.deepEqual(Object.keys(moves[0]),['wisp','anvil'])
 assert.ok(moves[2].core.every(string=>string.length>=3))
 for(const [i,book] of moves.entries())for(const name of ladders[i])assert.ok(book[name].length>=4,name)
 assert.equal(new Set(modes.map(mode=>plan('redline-orbit',mode))).size,3)
 const runs=modes.map(route)
 assert.deepEqual(runs.map(g=>facts(g).acts),[2,3,4])
 assert.deepEqual(runs.map(g=>g.count('round')),[1,2,3])
 assert.ok(runs[0].time+20<runs[1].time&&runs[1].time+15<runs[2].time,runs.map(g=>g.time).join())
 assert.ok(runs[0].time>30&&runs[1].time>60&&runs[2].time<170)
 for(const g of runs)assert.match(g.result[1],new RegExp('^'+facts(g).acts+' 戰全勝'))
})

test('redline-orbit · a fight only starts after the last rival falls, and health carries over',()=>{
 // Eat the first two strikes, then play properly.
 const g=fight('arcade',{answer:(cue,n)=>n<=2?'':undefined,until:g=>fightNo(g)===2})
 const bell=g.events.find(([,name])=>name==='round')[0]
 assert.ok(Math.abs(g.time-bell-2.4)<.05)
 assert.equal(g.count('kill'),1)
 assert.equal(facts(route('arcade')).flawless,3)
 assert.equal(num(g,'你'),100)
 assert.equal(num(g,'對手'),100)
 assert.match(g.stats,/2\/3 戰 60s/)
 assert.match(g.cue,/第 2 戰 · 重裝 鐵砧 ANVIL/)
 assert.ok(g.cues.some(c=>/擊倒 WISP · 下一戰 重裝 ANVIL/.test(c)))
 assert.ok(g.scene.getObjectByName('Outfit plate').visible&&!g.scene.getObjectByName('Outfit wisp').visible)
 // Arcade restores 50, expert 30, and nothing at all before the molten core.
 const hurt=(mode,eaten)=>{
   let before
   const g=fight(mode,{answer:(cue,n)=>n<=eaten?'':undefined,until:g=>{
     if(fightNo(g)===1)before=num(g,'你')
     return fightNo(g)===2
   }})
   return [before,num(g,'你')]
 }
 const [a0,a1]=hurt('arcade',4),[e0,e1]=hurt('expert',2),[p0,p1]=hurt('practice',3)
 assert.ok(a0<50&&a1===a0+50,[a0,a1].join())
 assert.ok(e0<70&&e1===e0+30,[e0,e1].join())
 assert.ok(p0<100&&p1===100)
 const core=fight('expert',{until:g=>fightNo(g)===4})
 assert.match(core.stats,/對手 70%.*4\/4 戰/)
 assert.ok(core.cues.includes('KILN 熔核再啟動'))
 assert.ok(core.scene.getObjectByName('Outfit core').visible)
})

test('redline-orbit · KILN rages once at half health and switches to longer strings',()=>{
 const g=fight('arcade',{until:g=>fightNo(g)===3&&g.count('boost')>0})
 assert.equal(g.count('boost'),1)
 assert.ok(num(g,'對手')<=50&&num(g,'對手')>30)
 const rest=route('arcade')
 assert.equal(rest.count('boost'),1)
 assert.equal(route('practice').count('boost'),0)
 // Expert: rage, then the core arrives already raging.
 assert.equal(route('expert').count('boost'),2)
 // Three-strike strings are announced with their position.
 const seen=[]
 const watch=fight('arcade')
 for(const cue of watch.cues)if(/^\d\/3 /.test(cue))seen.push(cue.slice(0,3))
 assert.ok(seen.includes('1/3')&&seen.includes('2/3')&&seen.includes('3/3'))
})

test('redline-orbit · a string only opens the rival when every strike is answered',()=>{
 // WISP's third move in arcade is a double jab. Answer the first, ignore the second.
 const g=fight('arcade',{answer:(cue,n)=>n===4?'':undefined,until:g=>g.count('damage')>0})
 assert.ok(g.cues.includes('1/2 紅色直拳 · 等待')&&g.cues.includes('2/2 紅色直拳 · 等待'))
 assert.equal(g.count('counter'),1)
 assert.equal(g.count('parry'),2)
 assert.equal(num(g,'你'),88)
 assert.equal(g.cue,'直拳要格擋')
 assert.match(g.stats,/超載就緒/)
 const clean=fight('arcade',{until:g=>g.count('parry')===3})
 assert.equal(clean.count('damage'),0)
 assert.equal(clean.count('counter'),1)
 assert.match(clean.cue,/按住出拳|出拳 或 超載/)
})

test('redline-orbit · a grab is stuffed by a jab inside the ring, never by guarding or jabbing early',()=>{
 const atGrab=g=>fightNo(g)===2&&g.cue==='紫色擒抱 · 等待'
 const stage=(answer,early=false)=>{
   let grabs=0,marked=false
   const g=fight('arcade',{
     answer:(cue,n,g)=>{
       if(cue!=='現在出拳打斷'||++grabs>1)return undefined
       g.mark=g.time
       return answer
     },
     until:g=>{
       if(early&&!marked&&atGrab(g)){marked=true;g.press('hit')}
       return g.mark!==undefined&&g.time>g.mark+.75
     }})
   return g
 }
 const jab=stage('hit')
 assert.equal(jab.count('damage'),0)
 assert.match(jab.cue,/出拳/)
 assert.ok(jab.count('strain')>=1)
 const block=stage('parry')
 assert.equal(block.count('damage'),1)
 assert.ok(block.cues.includes('擒抱要用刺拳打斷'))
 assert.equal(num(block,'你'),100-Math.round(28*.65))
 const idle=stage('')
 assert.equal(idle.count('damage'),1)
 // Sidestepping avoids the hands but earns no opening.
 const step=stage('dodge')
 assert.equal(step.count('damage'),0)
 assert.doesNotMatch(step.cue,/出拳/)
 // A jab thrown before the ring closes is read, even if a second one is on time.
 const early=stage('hit',true)
 assert.equal(early.feedback,'太早出拳 · 被看穿')
 assert.equal(early.count('damage'),1)
})

test('redline-orbit · ANVIL shrugs off jabs until an overload cracks the plating',()=>{
 const g=fight('arcade',{until:g=>fightNo(g)===2})
 // Walk in and jab an armoured rival: no damage, the plate rings.
 const guards=g.count('guard')
 for(let i=0;i<3&&num(g,'對手')===100;i++){g.press('hit');g.wait(.36,['hit'])}
 assert.equal(num(g,'對手'),100)
 assert.ok(g.count('guard')>guards)
 const plated=fight('arcade',{until:g=>fightNo(g)===2&&g.count('critical')>g.base+3,answer:(c,n,g)=>{if(fightNo(g)===2&&g.base===undefined)g.base=g.count('critical')}})
 const cracked=fight('arcade',{burst:true,until:g=>fightNo(g)===2&&g.count('shell')>0})
 assert.equal(cracked.count('shell'),1)
 assert.ok(!cracked.scene.getObjectByName('Outfit plate').visible)
 assert.ok(cracked.scene.children.some(o=>o.name==='Debris'&&o.visible))
 assert.match(cracked.cue,/出拳/)
 assert.ok(plated.scene.getObjectByName('Outfit plate').visible)
 // The same four-hit combo bites harder once the plate is gone.
 const dealt=g=>{
   const from=num(g,'對手'),hits=g.count('critical')
   while(g.count('critical')<hits+3&&!g.result)g.tick(['hit'])
   return from-num(g,'對手')
 }
 const soft=dealt(cracked)
 const again=fight('arcade',{until:g=>fightNo(g)===2&&g.cue==='破綻 · 按住出拳'})
 again.press('hit')
 assert.ok(soft>dealt(again),'cracked '+soft)
 const done=fight('arcade',{burst:true})
 assert.equal(facts(done).armorBreaks,1)
 assert.ok(facts(done).bursts>=4&&facts(done).finishers>=1)
 assert.ok(done.time<route('arcade').time-15)
 // No gauge, no overload.
 const empty=run('redline-orbit')
 empty.press('burst');empty.tick()
 assert.equal(empty.feedback,'超載需要兩格能量')
 assert.equal(empty.count('burst'),0)
})

test('redline-orbit · last-instant counters build a chain that multiplies score and breaks on a hit',()=>{
 const basic=fight('arcade',{until:g=>g.count('parry')+g.count('perfect')>=1})
 const sharp=fight('arcade',{...ace('arcade'),until:g=>g.count('parry')+g.count('perfect')>=1})
 assert.equal(basic.count('perfect'),0)
 assert.equal(sharp.count('perfect'),1)
 assert.match(sharp.stats,/鏈×1/)
 assert.doesNotMatch(basic.stats,/鏈/)
 assert.ok(sharp.scene.getObjectByName('PerfectHalo').visible&&!basic.scene.getObjectByName('PerfectHalo').visible)
 assert.equal(sharp.scene.children.filter(o=>o.name==='ChainPip'&&o.visible).length,1)
 assert.equal(sharp.scene.children.filter(o=>o.name==='EnergyCell'&&o.visible).length,1)
 assert.equal(sharp.cue,'完美反制 · 按住出拳')
 // The perfect opening lasts longer: more hits land before WISP recovers.
 const hits=g=>{while(/出拳/.test(g.cue)&&!g.result)g.tick(['hit']);return g.count('critical')}
 assert.equal(hits(basic),4)
 assert.equal(hits(sharp),6)
 const full=fight('arcade',ace('arcade')),plain=route('arcade')
 assert.equal(facts(full).maxChain,8)
 assert.equal(facts(full).perfects,facts(full).counters)
 assert.equal(facts(plain).perfects,0)
 assert.ok(full.result[2]>3*plain.result[2])
 // One clean hit on Tide wipes the chain.
 const broken=fight('arcade',{...ace('arcade'),answer:(cue,n)=>n===4?'':undefined,until:g=>g.count('damage')>0})
 assert.doesNotMatch(broken.stats,/鏈/)
 assert.equal(broken.scene.children.filter(o=>o.name==='ChainPip'&&o.visible).length,0)
 // Pressing at the first sight of the cue is safe but never perfect in any mode.
 for(const mode of modes)assert.equal(facts(route(mode)).maxChain,0)
})

test('redline-orbit · a feint shows one strike and throws another',()=>{
 assert.deepEqual(moves[2].wisp[2],['LH'])
 const g=fight('expert',{until:g=>g.cues.filter(c=>answers[c]).length===4})
 const tail=g.cues.slice(-3)
 assert.deepEqual(tail,['紅色直拳 · 等待','琥珀重擊 · 等待','現在閃身'])
 g.press('dodge');g.wait(.3)
 assert.equal(g.count('damage'),0)
 // Guarding the jab that was shown walks into the heavy.
 let armed=false
 const fooled=fight('expert',{answer:(cue,n)=>n===4?'':undefined,until:g=>{
   if(!armed&&g.cues.filter(c=>answers[c]).length===3&&g.cue==='紅色直拳 · 等待'){armed=true;g.press('parry')}
   return g.count('damage')>0
 }})
 assert.ok(armed)
 assert.equal(fooled.cue,'重擊要閃身')
 assert.equal(num(fooled,'你'),100-Math.round(24*.9))
})

test('redline-orbit · the clock decides a fight that nobody finishes',()=>{
 const passive=fight('arcade',{attack:false,limit:80})
 assert.equal(passive.result[3],false)
 assert.match(passive.result[1],/^止步第 1 戰 · 疾針 WISP 剩 100%/)
 assert.ok(Math.abs(passive.time-60)<.1)
 assert.equal(facts(passive).damage,0)
 // One landed jab is enough to take the decision when the bell rings.
 let jabbed=false
 const edge=fight('arcade',{attack:false,until:g=>{
   if(!jabbed&&g.time>.3){jabbed=true;g.press('hit')}
   return fightNo(g)===2
 }})
 assert.ok(Math.abs(edge.time-62.4)<.1)
 assert.equal(edge.count('kill'),0)
 assert.equal(edge.count('round'),1)
})

test('redline-orbit · finish reports facts that match what happened',()=>{
 for(const mode of modes){
   const g=route(mode),f=facts(g)
   assert.equal(g.result.length,5)
   assert.deepEqual([f.acts,f.fights,f.flawless],Array(3).fill(ladders[modes.indexOf(mode)].length))
   assert.deepEqual([f.damage,f.hits,f.bursts,f.finishers,f.heals,f.armorBreaks,f.perfects,f.maxChain],Array(8).fill(0))
   assert.equal(f.counters,g.count('parry')+g.count('counter'))
   assert.equal(f.health,100);assert.equal(f.perfect,true)
   assert.equal(f.maxCombo,[5,4,3][modes.indexOf(mode)])
   assert.ok(Math.abs(f.time-g.time)<.06)
   for(const value of Object.values(f))assert.ok(typeof value==='boolean'||Number.isFinite(value))
 }
 const rough=fight('arcade',{skip:6})
 const r=facts(rough)
 assert.equal(rough.result[3],true)
 assert.equal(r.hits,rough.count('damage'))
 assert.ok(r.damage>0&&r.health<100&&r.perfect===false&&r.flawless<3)
 // Spending one cell in an opening repairs 18 instead of attacking.
 const healed=fight('arcade',{answer:(cue,n)=>n<=2?'':undefined,until:g=>g.cue==='出拳 或 格擋修復'})
 const before=num(healed,'你')
 assert.equal(before,100-Math.round(19*.65)-Math.round(24*.65))
 healed.press('parry');healed.tick()
 assert.equal(num(healed,'你'),before+18)
 assert.equal(healed.cue,'修復 +18')
 assert.match(healed.stats,/能量 0\/2/)
 assert.equal(healed.count('heal'),1)
 while(!healed.result)healed.tick()
 assert.equal(healed.result[3],false)
 assert.equal(facts(healed).heals,1)
 assert.equal(facts(healed).damage,28+before+18)
})

test('redline-orbit · every feat can be earned and each one can be missed',()=>{
 const by=Object.fromEntries(orbit.feats.map(f=>[f.id,f]))
 assert.deepEqual(Object.keys(by),['no-damage','perfect-chain','overload-finish','iron-breaker','molten-core'])
 for(const f of orbit.feats){
   assert.match(f.id,/^[a-z]+(-[a-z]+)*$/)
   assert.ok(f.name&&f.hint&&!/\p{Extended_Pictographic}/u.test(f.name+f.hint))
 }
 const judge=(g,mode)=>orbit.feats.filter(f=>f.test(facts(g),{won:g.result[3],score:g.result[2],mode})).map(f=>f.id)
 assert.deepEqual(judge(route('practice'),'practice'),[])
 assert.deepEqual(judge(route('arcade'),'arcade'),['no-damage'])
 assert.deepEqual(judge(route('expert'),'expert'),['no-damage','molten-core'])
 assert.deepEqual(judge(fight('arcade',ace('arcade')),'arcade'),['no-damage','perfect-chain'])
 assert.deepEqual(judge(fight('arcade',{...ace('arcade'),burst:true}),'arcade'),['no-damage','perfect-chain','overload-finish','iron-breaker'])
 assert.deepEqual(judge(fight('expert',{...ace('expert'),burst:true}),'expert'),orbit.feats.map(f=>f.id))
 assert.deepEqual(judge(fight('arcade',{skip:6}),'arcade'),[])
 const lost=fight('arcade',{attack:false,skip:1})
 assert.equal(lost.result[3],false)
 assert.deepEqual(judge(lost,'arcade'),[])
 const won={won:true,mode:'expert',score:1}
 assert.equal(by['no-damage'].test({damage:0},{...won,mode:'practice'}),false)
 assert.equal(by['no-damage'].test({damage:12},won),false)
 assert.equal(by['perfect-chain'].test({maxChain:4},won),false)
 assert.equal(by['overload-finish'].test({finishers:0},won),false)
 assert.equal(by['iron-breaker'].test({armorBreaks:1},{...won,won:false}),false)
 assert.equal(by['molten-core'].test({acts:4},{...won,mode:'arcade'}),false)
 assert.equal(by['molten-core'].test({acts:3},won),false)
})

test('redline-orbit · medals rise with skill: bronze for a scrappy win, gold for perfect counters',()=>{
 for(const [i,mode] of modes.entries()){
   const [bronze,silver,gold]=orbit.medals[mode]
   assert.ok(0<bronze&&bronze<silver&&silver<gold)
   const scrappy=fight(mode,{skip:[4,6,12][i]})
   assert.equal(scrappy.result[3],true,mode)
   assert.ok(scrappy.result[2]>=bronze&&scrappy.result[2]<silver,mode+' scrappy '+scrappy.result[2])
   const clean=route(mode)
   assert.ok(clean.result[2]>=silver&&clean.result[2]<gold,mode+' route '+clean.result[2])
   assert.ok(fight(mode,ace(mode)).result[2]>=gold,mode+' ace')
   assert.ok(fight(mode,{...ace(mode),burst:true}).result[2]>=gold,mode+' ace with overload')
 }
 assert.ok(orbit.medals.practice[2]<orbit.medals.arcade[2]&&orbit.medals.arcade[2]<orbit.medals.expert[2])
})

test('redline-orbit · standing still loses the first fight on every difficulty',()=>{
 for(const mode of modes){
   const g=run('redline-orbit',mode)
   g.wait(60)
   assert.equal(g.result[3],false)
   assert.equal(g.result[0],'挑戰結束')
   assert.match(g.result[1],/^止步第 1 戰/)
   const f=facts(g)
   assert.deepEqual([f.acts,f.counters,f.health,f.perfect],[0,0,0,false])
   assert.ok(f.damage>=100&&g.time<40)
 }
})

test('redline-orbit · reset twice clears the ladder, gauges and effects',()=>{
 const g=fight('expert',{...ace('expert'),burst:true,answer:(cue,n)=>n===9?'':undefined,until:g=>fightNo(g)===3})
 assert.ok(fightNo(g)===3&&/鏈×/.test(g.stats))
 g.mode='arcade'
 g.session.reset();g.session.reset()
 g.time=0;g.sounds.length=0;g.events.length=0;g.cue=''
 const fresh=run('redline-orbit','arcade')
 g.tick();fresh.tick()
 assert.equal(g.stats,fresh.stats)
 assert.equal(g.stats,'你 100%　對手 100%　1/3 戰 60s　能量 0/2')
 assert.equal(g.cue,'第 1 戰 · 速攻 疾針 WISP')
 for(const name of ['ChainPip','EnergyCell','Debris','PerfectHalo','KnuckleFlash'])
   assert.ok(g.scene.children.filter(o=>o.name===name).every(o=>!o.visible),name)
 assert.ok(g.scene.getObjectByName('Outfit wisp').visible)
 for(const name of ['anvil','plate','kiln','core'])assert.ok(!g.scene.getObjectByName('Outfit '+name).visible,name)
 routes['redline-orbit'](g)
 assert.deepEqual(g.result,route('arcade').result)
})
