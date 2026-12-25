import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run} from './arcade.mjs'
import {pilot} from './route-night-shift.mjs'
import {courier,delivery} from '../games/courier.js'
import {modes,plan} from '../arcade/pace.js'

const {shifts,route,reach,neighbor,size,gateCycle,gateShut}=delivery
const keys=['up','right','down','left'],compass=[[0,-1],[1,0],[0,1],[-1,0]]
const telemetry=g=>g.scene.userData.shift
const key=(from,to)=>keys[compass.findIndex(way=>neighbor(from,way)===to)]
const feat=id=>courier.feats.find(f=>f.id===id)
const facts=g=>g.result[4]
const outcome=g=>({won:g.result[3],score:g.result[2],mode:g.mode})
// Scripted runs are deterministic, so each strategy is played once per difficulty and shared.
const played=new Map()
function play(mode,style='plain'){
 const id=mode+style
 if(!played.has(id)){
   const g=run('night-shift',mode,60)
   const cues=[]
   const tick=g.tick
   g.tick=(...args)=>{tick(...args);if(g.cue!==cues.at(-1))cues.push(g.cue)}
   pilot(g,{plain:{},secrets:{secrets:true},hunt:{hunt:true},all:{hunt:true,secrets:true}}[style])
   g.cues=cues
   played.set(id,g)
 }
 return played.get(id)
}
// Walk the shortest corridor to a cell, pulsing only when the game itself asks for it.
function walk(g,goal){
 const view=telemetry(g)
 for(let n=0;n<200&&view.player!==goal&&!g.result;n++){
   if(g.cue.includes('發動脈衝'))g.press('pulse')
   const next=route(view.player,goal,view.layout.open)
   if(view.passable(next))g.press(key(view.player,next))
   g.wait(.18)
 }
 return view.player===goal
}
const until=(g,done,limit=30)=>{const end=g.time+limit;while(!done()&&!g.result&&g.time<end)g.tick()}

test('night-shift · three contracts differ in floors, mazes, packs and rules',()=>{
 const programs=modes.map(shifts)
 assert.deepEqual(programs.map(p=>p.length),[2,3,4])
 assert.deepEqual(programs.map(p=>p.reduce((n,l)=>n+l.parcelCells.length,0)),[10,19,27])
 assert.deepEqual(programs.map(p=>Math.max(...p.map(l=>l.pack.length))),[2,3,4])
 assert.deepEqual(programs.map(p=>p.filter(l=>l.warden).length),[0,1,1])
 assert.deepEqual(programs.map(p=>p.filter(l=>l.dark).length),[0,0,1])
 assert.deepEqual(programs.map(p=>p.at(-1).warden||0),[0,3,3])
 // Nine floors, nine different sets of corridors.
 const mazes=programs.flat().map(l=>[...l.open].sort((a,b)=>a-b).join())
 assert.equal(new Set(mazes).size,9)
 assert.equal(new Set(programs.flat().map(l=>l.id)).size,9)
 assert.ok(programs[2].every((l,i)=>!programs[1][i]||l.id!==programs[1][i].id))
 assert.equal(new Set(modes.map(m=>plan('night-shift',m))).size,3)
 for(const [i,program] of programs.entries())for(const [n,layout] of program.entries()){
   const far=reach(layout.open,layout.start)
   // Each floor starts where the last lift arrived.
   if(n)assert.equal(layout.start,program[n-1].exit)
   for(const cell of [layout.exit,...layout.parcelCells,...layout.powerCells,...layout.spawns.slice(0,layout.pack.length),...layout.gates])
     assert.ok(far.has(cell),layout.id+' cannot reach '+cell)
   assert.equal(new Set(layout.parcelCells).size,layout.parcelCells.length)
   // The confidential room has no door, but at least one wall can be vaulted from a reachable room.
   assert.ok(layout.secret!==null&&!far.has(layout.secret),layout.id)
   assert.ok(compass.some(way=>far.has(neighbor(neighbor(layout.secret,way),way))),layout.id)
   assert.equal(layout.gates.length>0,n>0&&!(i===2&&n===0))
 }
})

test('night-shift · a floor only opens after its last core and the next act brings its own pack',()=>{
 const g=run('night-shift','arcade',60)
 const view=telemetry(g),first=view.layout
 g.tick()
 assert.match(g.cue,/1F 收發層/)
 assert.equal(view.hunters.length,2)
 assert.deepEqual(view.hunters.map(h=>h.kind),['tail','ambush'])
 pilot(g,{stop:v=>v.cores.length===1})
 assert.equal(view.cores.length,1)
 assert.match(g.stats,/^1F 核心 6\/7/)
 // Standing on the lift with a core missing does nothing.
 assert.ok(walk(g,first.exit))
 g.wait(.5)
 assert.equal(view.level,0)
 assert.equal(view.busy,false)
 assert.equal(g.count('gate'),0)
 const before=view.score
 pilot(g,{stop:v=>v.busy})
 assert.equal(g.count('gate'),1)
 assert.match(g.cue,/1F 通過 \+\d+/)
 assert.ok(view.score>before+100)
 // No input is accepted while the lift is moving.
 const lifted=view.player
 g.press('left');g.wait(.3)
 assert.equal(view.player,lifted)
 until(g,()=>!view.busy,3)
 assert.equal(view.level,1)
 assert.equal(g.count('section'),1)
 assert.notEqual(view.layout,first)
 assert.equal(view.player,first.exit)
 assert.match(g.stats,/^2F 核心 0\/6/)
 assert.match(g.cue,/2F 分揀層/)
 assert.deepEqual(view.hunters.map(h=>h.kind),['tail','ambush','shy'])
 assert.equal(view.power.length,2)
 assert.equal(view.rush,null)
 pilot(g,{stop:v=>v.level===2&&!v.busy})
 assert.match(g.cue,/3F 總管層/)
 assert.deepEqual(view.hunters.map(h=>h.kind),['tail','flank','warden'])
 assert.equal(view.armor,3)
 assert.equal(g.scene.getObjectByName('Warden').visible,true)
 assert.equal(view.facts.acts,2)
})

test('night-shift · a shut gate stops a step, a vault clears it, and it reopens on schedule',()=>{
 const g=run('night-shift','arcade',60)
 const view=telemetry(g)
 pilot(g,{stop:v=>v.level===1&&!v.busy})
 const L=view.layout
 assert.equal(L.gates.length,3)
 assert.equal(view.hunters.length,3)
 // Every gate is open, then shut for the documented share of its cycle.
 const shut=L.gates.map(()=>0)
 const start=g.time
 const samples=Math.round(gateCycle*60)
 for(let i=0;i<samples;i++){g.tick();L.gates.forEach((cell,n)=>{if(view.closed(cell))shut[n]++})}
 for(const count of shut)assert.ok(Math.abs(count/60-gateShut('arcade'))<.06,shut.join())
 assert.ok(g.time-start<gateCycle+.02)
 g.session.reset()
 pilot(g,{stop:v=>v.level===1&&!v.busy})
 // Reach the room beside the nearest gate, then lean on the gate while it is shut.
 const far=reach(L.open,view.player)
 const gate=[...L.gates].sort((a,b)=>far.get(a)-far.get(b))[0]
 const side=compass.map(way=>neighbor(gate,way)).filter(cell=>L.open.has(cell)).sort((a,b)=>far.get(a)-far.get(b))[0]
 const beyond=2*gate-side
 assert.ok(walk(g,side))
 until(g,()=>view.closed(gate)&&view.vault,12)
 assert.ok(view.closed(gate))
 g.press(key(side,gate));g.wait(.2)
 assert.equal(view.player,side)
 assert.match(g.cue,/閘門關閉|發動脈衝/)
 const barrier=g.scene.getObjectByName('Barrier '+L.gates.indexOf(gate))
 assert.equal(barrier.visible,true)
 if(view.closed(gate)){
   g.press(key(side,gate));g.press('vault')
   g.wait(.45)
   assert.equal(view.player,beyond)
   assert.equal(g.count('vault'),1)
 }
 until(g,()=>!view.closed(gate),6)
 assert.ok(view.passable(gate))
})

test('night-shift · rush orders pay more for a streak and lapse when the deadline passes',()=>{
 const g=play('arcade')
 const bonus=g.cues.map(c=>c.match(/^急件 \+(\d+)/)?.[1]).filter(Boolean).map(Number)
 // A few announcements are replaced the same instant by "exit open", so the cue log can only be shorter.
 assert.ok(bonus.length>=10&&bonus.length<=facts(g).rush,bonus.join())
 assert.equal(facts(g).rush,g.count('express'))
 assert.equal(bonus[0],300)
 assert.equal(bonus[1],350)
 assert.ok(bonus.every(value=>value>=300&&value<=600&&value%50===0))
 assert.equal(Math.max(...bonus),600)
 assert.ok(g.cues.some(c=>/連續準點 ×3/.test(c)))
 // Take one core, then stand still until the order lapses.
 const late=run('night-shift','arcade',60)
 const view=telemetry(late)
 late.press('right');late.wait(.18);late.press('right');late.wait(.18)
 assert.notEqual(view.rush,null)
 assert.equal(late.count('rush'),1)
 const cues=[]
 while(view.rush!==null&&late.time<12){late.tick();cues.push(late.cue)}
 assert.ok(late.time>8&&late.time<8.6,String(late.time))
 late.tick()
 assert.match(late.cue,/急件逾時|發動脈衝/)
 assert.ok(cues.some(c=>/青環急件 \ds · \+300/.test(c)))
 assert.equal(view.facts.rush,0)
 assert.equal(late.count('express'),0)
 // Expert gives five seconds, practice twelve.
 for(const [mode,seconds] of [['practice',12],['expert',5]]){
   const g=run('night-shift',mode,60),v=telemetry(g)
   pilot(g,{stop:v=>v.rush!==null})
   const from=g.time
   while(v.rush!==null&&g.time<from+14)g.tick()
   assert.ok(Math.abs(g.time-from-seconds)<.25,mode+' '+(g.time-from))
 }
})

test('night-shift · a pulse freezes the pack but not the warden; overcharge turns the chase',()=>{
 const g=run('night-shift','arcade',60)
 const view=telemetry(g)
 pilot(g,{stop:v=>v.level===2&&!v.busy&&v.pulse&&v.safe<=0&&v.hunters.every(h=>h.danger)})
 assert.equal(view.level,2)
 assert.ok(view.hunters.every(h=>h.danger&&!h.weak))
 g.press('pulse');g.tick()
 const warden=()=>view.hunters.find(h=>h.kind==='warden')
 assert.ok(view.hunters.filter(h=>h.kind!=='warden').every(h=>h.weak&&!h.danger))
 assert.equal(warden().weak,false)
 assert.equal(warden().danger,true)
 // The warden keeps walking through the stun while the others stand still.
 const others=view.hunters.filter(h=>h.kind!=='warden').map(h=>h.cell).join()
 const lair=warden().cell
 g.wait(.7)
 assert.equal(g.count('damage'),0)
 assert.equal(view.hunters.filter(h=>h.kind!=='warden').map(h=>h.cell).join(),others)
 assert.notEqual(warden().cell,lair)
 assert.equal(view.armor,3)
 // A second pulse is refused while the first recharges.
 const pulses=g.count('pulse')
 g.press('pulse');g.tick()
 assert.equal(g.count('pulse'),pulses)
 assert.match(g.feedback,/脈衝冷卻中/)
 // An overcharge cell makes every hunter, the warden included, run and be worth catching.
 const hunted=play('expert','hunt')
 assert.ok(hunted.count('burst')>=3)
 assert.equal(facts(hunted).power,hunted.count('burst'))
 assert.ok(hunted.cues.some(c=>/^超載 \ds · 撞擊追兵加倍/.test(c)))
 assert.ok(hunted.cues.some(c=>/^裝甲擊破 1\/3 \+\d+/.test(c)))
 assert.ok(hunted.cues.some(c=>/^總管解體 \+\d+/.test(c)))
 assert.equal(facts(hunted).armor,3)
 assert.equal(facts(hunted).dismantled,true)
 // Without overcharge the same floor ends with the warden intact.
 assert.equal(facts(play('expert')).armor,0)
 assert.equal(facts(play('expert')).dismantled,false)
})

test('night-shift · counters double inside one activation and the chain is recorded',()=>{
 const g=play('expert','hunt')
 const gains=g.cues.map(c=>c.match(/^反制 ×(\d) \+(\d+)/)).filter(Boolean).map(m=>[Number(m[1]),Number(m[2])])
 assert.ok(gains.length>=6)
 for(const [n,gain] of gains)assert.equal(gain,Math.min(2000,250*2**(n-1)))
 assert.equal(Math.max(...gains.map(([n])=>n)),facts(g).maxCounter)
 assert.ok(facts(g).maxCounter>=3)
 assert.equal(facts(g).counters,g.count('counter'))
 // The plain route never hunts, so it scores less than the hunting route on the same floors.
 assert.ok(g.result[2]>play('expert').result[2]+5000)
 // A core chain builds to five and breaks after six idle seconds.
 const chain=run('night-shift','arcade',60),view=telemetry(chain)
 const grown=[]
 let held=7
 pilot(chain,{stop:v=>{
   if(v.cores.length<held){held=v.cores.length;grown.push(v.facts.maxChain)}
   return v.level===0&&v.cores.length===4
 }})
 assert.deepEqual(grown,[1,2,3])
 assert.equal(chain.count('damage'),0)
 // Each pickup pays 100 a link, plus the rush bonus when it was the ringed core.
 let checked=0
 const pick=()=>{
   const before=view.score,rush=view.facts.rush,hits=view.facts.counters,left=view.cores.length
   pilot(chain,{stop:v=>v.cores.length<left})
   if(view.facts.counters!==hits)return
   checked++
   assert.equal(view.score-before,100*view.chain+(view.facts.rush>rush?Math.min(600,250+50*view.streak):0))
 }
 pick();pick()
 assert.equal(view.chain,5)
 assert.equal(view.facts.maxChain,5)
 // Six idle seconds break the chain, so the next core is worth 100 again.
 chain.wait(6.3)
 assert.equal(view.chain,0)
 assert.equal(chain.result,undefined)
 pick()
 assert.equal(view.chain,1)
 assert.ok(checked>=2,String(checked))
})

test('night-shift · the confidential parcel needs a vault and pays 500 a floor',()=>{
 for(const mode of ['practice','arcade']){
   const plain=play(mode),found=play(mode,'secrets')
   assert.equal(facts(plain).secrets,0)
   assert.equal(facts(plain).secretsAll,false)
   assert.equal(facts(found).secrets,facts(found).floors)
   assert.equal(facts(found).secretsAll,true)
   assert.equal(found.count('gold'),facts(found).floors)
   assert.ok(facts(found).vaults>=2*facts(found).floors)
   assert.ok(found.cues.includes('密件 +500'))
   assert.equal(found.result[3],true)
 }
 // Walking never gets in: the room is not part of any corridor.
 const g=run('night-shift','arcade',60),view=telemetry(g)
 const {secret,open}=view.layout
 assert.ok(open.has(secret))
 assert.equal(route(view.player,secret,open),view.player)
 assert.equal(g.scene.getObjectByName('Confidential').visible,true)
 // A vault with nothing to clear is refused and costs no cooldown.
 g.press('right');g.wait(.18)
 g.press('right');g.press('vault');g.wait(.1)
 assert.equal(g.count('vault'),0)
 assert.match(g.stats,/越牆 就緒/)
})

// The bricked-up room is the one place the pack cannot follow, so a clock can run out undisturbed.
function hide(g){
 const view=telemetry(g),{secret,open}=view.layout
 for(let tries=0;tries<4&&view.player!==secret&&!g.result;tries++){
   const far=reach(open,view.player)
   const room=compass.map(way=>neighbor(neighbor(secret,way),way)).filter(cell=>far.has(cell)).sort((a,b)=>far.get(a)-far.get(b))[0]
   if(!walk(g,room))continue
   until(g,()=>view.vault,4)
   g.press(keys[compass.findIndex(way=>neighbor(neighbor(room,way),way)===secret)]);g.press('vault');g.wait(.45)
 }
 return view.player===secret
}

test('night-shift · the last floor starts a lockdown that costs a life when it runs out',()=>{
 for(const [mode,seconds] of [['arcade',16],['expert',13]]){
   const g=run('night-shift',mode,60),view=telemetry(g)
   const last=view.program.length-1
   pilot(g,{stop:v=>v.level===last&&v.cores.length===0})
   assert.equal(view.level,last)
   assert.ok(Math.abs(view.sprint-seconds)<.3,String(view.sprint))
   assert.ok(g.count('route')>=last+1)
   until(g,()=>/^封鎖倒數 \d+s · 衝向出口$/.test(g.cue),2)
   assert.match(g.cue,/^封鎖倒數 \d+s · 衝向出口$/)
   assert.ok(hide(g),mode+' could not reach the sealed room')
   const lives=view.lives,damage=g.count('damage')
   until(g,()=>view.sprint<.05,seconds+1)
   assert.equal(g.count('damage'),damage)
   g.wait(.1)
   assert.equal(g.count('damage'),damage+1)
   assert.equal(g.cue,'封鎖落下，重新突圍')
   assert.equal(view.lives,lives-1)
   assert.equal(view.player,view.layout.start)
   assert.equal(view.cores.length,0)
   assert.ok(view.sprint>seconds-.2)
   assert.equal(g.result,undefined)
   // The delivery can still be finished after the penalty.
   pilot(g)
   assert.equal(g.result[3],true)
   assert.equal(facts(g).damage,g.count('damage'))
   assert.equal(feat('no-damage').test(facts(g),outcome(g)),false)
 }
 // Practice has no penalty: the same countdown is only a bonus that runs dry.
 const p=run('night-shift','practice',60),view=telemetry(p)
 pilot(p,{stop:v=>v.level===1&&v.cores.length===0})
 assert.ok(Math.abs(view.sprint-20)<.3)
 until(p,()=>/衝刺獎金/.test(p.cue),2)
 assert.match(p.cue,/^衝刺獎金 \d+s · 衝向出口$/)
 assert.ok(hide(p))
 const lives=view.lives,hits=p.count('damage')
 until(p,()=>view.sprint<=0,21)
 p.wait(.5)
 assert.equal(view.sprint<=0,true)
 assert.equal(p.count('damage'),hits)
 assert.equal(view.lives,lives)
 assert.equal(view.level,1)
 assert.equal(p.cue,'前往琥珀色出口')
 const early=play('practice').result[2]
 pilot(p)
 assert.equal(p.result[3],true)
 assert.ok(p.result[2]<early)
})

test('night-shift · facts match what happened and are identical at 30 and 120 Hz',()=>{
 for(const mode of modes){
   const g=play(mode),f=facts(g)
   assert.equal(g.result[3],true)
   assert.equal(g.result.length,5)
   for(const value of Object.values(f))assert.ok(typeof value==='boolean'||Number.isFinite(value))
   assert.equal(f.acts,shifts(mode).length)
   assert.equal(f.floors,shifts(mode).length)
   assert.equal(f.cores,g.count('parcel'))
   assert.equal(f.cores,shifts(mode).reduce((n,l)=>n+l.parcelCells.length,0))
   assert.equal(f.damage,g.count('damage'))
   assert.equal(f.damage,0)
   assert.equal(f.perfect,true)
   assert.equal(f.rush,g.count('express'))
   assert.equal(f.counters,g.count('counter'))
   assert.equal(f.power,g.count('burst'))
   assert.equal(f.vaults,g.count('vault')+g.count('launch'))
   assert.equal(f.lives,[4,3,3][modes.indexOf(mode)])
   assert.ok(Math.abs(f.time-g.time)<.1)
   assert.equal(g.count('gate'),f.acts-1)
   assert.match(g.result[1],new RegExp('^'+g.result[2]+' 分 · '+f.time.toFixed(1)+' 秒$'))
   const slow=run('night-shift',mode,30),fast=run('night-shift',mode,120)
   pilot(slow);pilot(fast)
   assert.deepEqual(facts(slow),f)
   assert.deepEqual(facts(fast),f)
   assert.equal(slow.result[2],fast.result[2])
 }
 const times=modes.map(mode=>play(mode).time)
 assert.ok(times[1]>times[0]+10&&times[2]>times[1]+10,times.join())
 assert.ok(times[2]<170)
 // A lost run reports the same shape.
 const lost=run('night-shift','arcade',60)
 lost.wait(60)
 assert.equal(lost.result[3],false)
 assert.deepEqual(Object.keys(facts(lost)),Object.keys(facts(play('arcade'))))
 assert.equal(facts(lost).damage,3)
 assert.equal(facts(lost).acts,0)
 assert.equal(facts(lost).perfect,false)
})

test('night-shift · five feats, each earned by a real run and refused by another',()=>{
 assert.equal(courier.feats.length,5)
 assert.equal(new Set(courier.feats.map(f=>f.id)).size,5)
 for(const f of courier.feats){
   assert.match(f.id,/^[a-z]+(-[a-z]+)*$/)
   assert.ok(f.name.trim()&&f.hint.trim())
   assert.ok(!/\p{Extended_Pictographic}/u.test(f.name+f.hint))
 }
 const earned=(id,g)=>feat(id).test(facts(g),outcome(g))
 const lost=run('night-shift','expert',60)
 lost.wait(60)
 assert.equal(lost.result[3],false)
 // Clean delivery: arcade and expert only.
 assert.equal(earned('no-damage',play('arcade')),true)
 assert.equal(earned('no-damage',play('expert')),true)
 assert.equal(earned('no-damage',play('practice')),false)
 assert.equal(earned('no-damage',lost),false)
 assert.equal(feat('no-damage').test({...facts(play('arcade')),damage:1},outcome(play('arcade'))),false)
 // Twelve rush orders cannot be reached in practice, which only has eight.
 assert.equal(earned('on-time',play('arcade')),true)
 assert.equal(earned('on-time',play('practice')),false)
 assert.equal(earned('on-time',lost),false)
 assert.equal(feat('on-time').test({rush:11},{won:true,score:1,mode:'arcade'}),false)
 // Three counters in one activation is the risk mechanic.
 assert.equal(earned('chain-counter',play('expert','hunt')),true)
 assert.equal(earned('chain-counter',play('arcade')),false)
 assert.equal(earned('chain-counter',lost),false)
 // Every confidential parcel, and the delivery has to be completed.
 assert.equal(earned('secret-parcels',play('arcade','secrets')),true)
 assert.equal(earned('secret-parcels',play('arcade')),false)
 assert.equal(feat('secret-parcels').test(facts(play('arcade','secrets')),{won:false,score:1,mode:'arcade'}),false)
 // Dismantling the warden counts on expert only.
 assert.equal(earned('warden-down',play('expert','hunt')),true)
 assert.equal(earned('warden-down',play('expert')),false)
 const arcade=play('arcade','all')
 assert.equal(facts(arcade).dismantled,true)
 assert.equal(earned('warden-down',arcade),false)
 assert.equal(earned('warden-down',lost),false)
})

test('night-shift · medals rise, gold is reachable by script and out of reach of a bare clear',()=>{
 assert.deepEqual(Object.keys(courier.medals),modes)
 for(const mode of modes){
   const [bronze,silver,gold]=courier.medals[mode]
   assert.ok(0<bronze&&bronze<silver&&silver<gold)
   const cores=shifts(mode).reduce((n,l)=>n+l.parcelCells.length,0)
   // The least a completed delivery can score: single cores and one life left.
   assert.ok(bronze<=cores*100+150,mode)
   assert.ok(bronze>=cores*100)
   // The plain route keeps every chain and rush streak alive, and that is what gold asks for.
   assert.ok(play(mode).result[2]>=gold,mode+' '+play(mode).result[2])
   assert.ok(gold>=.9*play(mode).result[2],mode)
   assert.ok(silver<.6*play(mode).result[2])
 }
 assert.ok(courier.medals.practice[2]<courier.medals.arcade[2]&&courier.medals.arcade[2]<courier.medals.expert[2])
 // Hunting and secrets beat the plain route, so gold has more than one way in.
 assert.ok(play('expert','hunt').result[2]>courier.medals.expert[2]+8000)
 assert.ok(play('arcade','all').result[2]>play('arcade').result[2]+3000)
})

test('night-shift · no input loses in every difficulty without scoring',()=>{
 for(const mode of modes){
   const g=run('night-shift',mode,30)
   g.wait(120)
   assert.ok(g.result,mode)
   assert.equal(g.result[3],false)
   assert.equal(g.result[0],'通訊中斷')
   assert.equal(g.result[2],0)
   assert.equal(facts(g).cores,0)
   assert.equal(facts(g).damage,[4,3,3][modes.indexOf(mode)])
   assert.equal(g.count('damage'),facts(g).damage)
   assert.ok(courier.feats.every(f=>!f.test(facts(g),outcome(g))),mode)
   assert.ok(g.result[2]<courier.medals[mode][0])
 }
})

test('night-shift · two resets wipe a half-played run and the next run replays exactly',()=>{
 for(const mode of ['arcade','expert']){
   const g=run('night-shift',mode,60),view=telemetry(g)
   const fresh={...view.facts},layout=view.layout
   pilot(g,{hunt:true,secrets:true,stop:v=>v.level===1&&v.cores.length<=3})
   g.press('turn');g.press('map');g.press('pulse');g.press('up');g.press('vault');g.wait(.2)
   assert.equal(view.level,1)
   assert.ok(view.score>0&&view.facts.cores>0)
   g.session.reset();g.session.reset()
   assert.deepEqual(view.facts,fresh)
   assert.equal(view.level,0)
   assert.equal(view.layout,layout)
   assert.equal(view.player,layout.start)
   assert.equal(view.busy,false)
   assert.deepEqual(view.cores,layout.parcelCells)
   assert.deepEqual(view.power,layout.powerCells)
   assert.equal(view.secret,layout.secret)
   assert.equal(view.rush,null)
   assert.equal(view.sprint,null)
   assert.equal(view.score,0)
   assert.equal(view.surge,0)
   assert.equal(view.stun,0)
   assert.equal(view.pulse,true)
   assert.equal(view.vault,true)
   assert.deepEqual(view.hunters.map(h=>h.cell),layout.spawns.slice(0,layout.pack.length))
   assert.ok(view.hunters.every(h=>h.danger&&!h.weak&&!h.rest))
   assert.equal(g.scene.getObjectByName('Warden').visible,false)
   assert.equal(g.scene.getObjectByName('Courier').position.x,-5)
   assert.equal(g.scene.getObjectByName('Courier').position.z,-5)
   g.tick()
   assert.match(g.stats,/^1F 核心 0\/7　命 3　脈衝 就緒·越牆 就緒　0 分$/)
   // Camera turn and overview are also cleared: the same script now produces the same delivery.
   pilot(g)
   assert.equal(g.result[3],true)
   assert.equal(g.result[2],play(mode).result[2])
   assert.deepEqual({...facts(g),time:0},{...facts(play(mode)),time:0})
   assert.ok(Math.abs(facts(g).time-facts(play(mode)).time)<=.11)
 }
})

test('night-shift · the HUD stays within four columns and every text is free of emoji',()=>{
 const g=play('expert','hunt')
 const seen=new Set()
 const watch=run('night-shift','expert',60)
 const tick=watch.tick
 watch.tick=(...a)=>{tick(...a);seen.add(watch.stats)}
 pilot(watch,{hunt:true})
 assert.equal(watch.result[2],g.result[2])
 for(const hud of seen){
   assert.equal(hud.split('　').length,4,hud)
   assert.match(hud,/^[1-4]F 核心 \d\/\d　命 \d　脈衝 (就緒|\ds)·越牆 (就緒|\ds)　\d+ 分$/)
 }
 assert.ok([...seen].some(hud=>hud.startsWith('4F')))
 const text=[courier.title,courier.description,courier.guide,courier.keys,...g.cues,...modes.map(m=>plan('night-shift',m)),
   ...modes.flatMap(m=>shifts(m).flatMap(l=>[l.name,l.brief]))].join('')
 assert.ok(!/\p{Extended_Pictographic}/u.test(text))
 assert.deepEqual(courier.buttons.map(b=>b[0]),['up','left','down','right','turn','map','pulse','vault'])
 // Every sound the game asks for exists in the cue sheet.
 const used=new Set([...g.sounds,...play('arcade','all').sounds,...play('practice','secrets').sounds])
 return import('../soundtrack/cues.json',{with:{type:'json'}}).then(({default:cues})=>{
   for(const name of used)assert.ok(cues[name],name)
   for(const name of ['parcel','express','counter','burst','gold','gate','section','lock','release','route','heavy','critical','perfect'])assert.ok(used.has(name),name)
 })
})
