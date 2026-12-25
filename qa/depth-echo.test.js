import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run} from './arcade.mjs'
import {routes,clearRoute} from './routes.mjs'
import {modes} from '../arcade/pace.js'
import {tunnel,echoActs} from '../games/depth.js'

// Helpers press the same buttons as a player and only read the scene.
const part=(g,name)=>g.scene.getObjectByName(name)
const heading=o=>Math.atan2(o.position.x,-o.position.y)
const turnTo=(g,o)=>{
 const d=heading(o)-part(g,'Baton').rotation.z
 return Math.atan2(Math.sin(d),Math.cos(d))
}
const label=g=>g.stats.split(' ')[0]
const points=g=>Number(g.stats.match(/(\d+) 分/)[1])
const progress=g=>g.stats.match(/(\d+)\/(\d+)/).slice(1).map(Number)
const petals=g=>part(g,'Keeper').children.filter(o=>o.visible).length
// The same pursuit as the clear route, paused as soon as a condition holds.
function until(g,stop){
 const aim=part(g,'Intercept')
 while(!g.result&&g.time<200){
   if(g.stats&&stop?.(g))return g
   if(g.frames===0||g.cue.includes('發球'))g.press('action')
   const turn=turnTo(g,aim)
   g.tick(aim.visible&&Math.abs(turn)>.2?[turn>0?'right':'left']:[])
 }
 return g
}
// One rally with explicit choices: forward press, ignore the ball, or sweep the overtone.
function rally(g,{press=false,idle=false,tone=false}={}){
 const aim=part(g,'Intercept'),gold=part(g,'Overtone'),catches=()=>g.count('catch')+g.count('early')
 const before=catches(),life=g.count('damage')
 let returned=false
 while(!g.result&&g.time<200){
   if(g.cue.includes('發球'))g.press('action')
   const goal=tone&&gold.visible?gold:aim.visible&&!idle?aim:null
   const turn=goal?turnTo(g,goal):0
   const keys=goal&&Math.abs(turn)>.12?[turn>0?'right':'left']:[]
   if(press)keys.push('alt')
   g.tick(keys)
   returned||=aim.visible
   if(g.count('damage')>life)return false
   if(catches()>before&&!aim.visible&&returned)return true
 }
}
// Uses every optional mechanic: early catches, combo and overtones.
function ace(mode,fps=60){
 const g=run('echo',mode,fps)
 g.press('action')
 while(!g.result&&g.time<160)rally(g,{press:true,tone:true})
 return g
}
const facts=g=>g.result[4]
const outcome=g=>({won:g.result[3],score:g.result[2],mode:g.mode})
const feat=id=>tunnel.feats.find(f=>f.id===id)

test('echo · 三種難度的幕表結構不同，都以光圈守門收尾',()=>{
 assert.deepEqual(echoActs.map(plan=>plan.map(([kind])=>kind)),[
   ['straight','curve','boss'],
   ['straight','curve','split','boss'],
   ['curve','split','feint','boss']
 ])
 assert.equal(new Set(echoActs.map(plan=>JSON.stringify(plan))).size,3)
 for(const [i,mode] of modes.entries()){
   const g=run('echo',mode);g.tick()
   assert.equal(label(g),['直球','直球','曲球'][i])
   assert.deepEqual(progress(g),[0,echoActs[i][0][1]])
   assert.match(g.stats,new RegExp('耐久 '+[5,3,3][i]))
   assert.equal(petals(g),echoActs[i].at(-1)[1])
 }
 // Only arcade and expert ever split the ball. Only expert mirrors it.
 const seen=Object.fromEntries(modes.map(mode=>{
   const g=run('echo',mode),names=new Set(),twin=part(g,'Echo twin')
   let twins=0
   const tick=g.tick
   g.tick=(...a)=>{tick(...a);names.add(label(g));twins+=twin.visible}
   routes.echo(g)
   return [mode,{names:[...names],twins}]
 }))
 assert.deepEqual(seen.practice.names,['直球','曲球','光圈'])
 assert.deepEqual(seen.arcade.names,['直球','曲球','分裂','光圈'])
 assert.deepEqual(seen.expert.names,['曲球','分裂','反相','光圈'])
 assert.equal(seen.practice.twins,0)
 assert.ok(seen.arcade.twins>0&&seen.expert.twins>0)
})

test('echo · 每一幕在接滿該幕球數的那一拍進場，並補慢放與過幕獎勵',()=>{
 const g=run('echo','arcade')
 const log=[]
 let prev='',prevPoints=0,prevProgress=[0,0],prevSlow=0
 const tick=g.tick
 g.tick=(...a)=>{
   tick(...a)
   if(g.result)return
   const now=label(g),slow=Number(g.stats.match(/慢放 (\d)/)[1])
   if(prev&&now!==prev)log.push({from:prev,to:now,at:prevProgress,gain:points(g)-prevPoints,slow:[prevSlow,slow],cue:g.cue})
   prev=now;prevPoints=points(g);prevProgress=progress(g);prevSlow=slow
 }
 routes.echo(g)
 assert.deepEqual(log.map(e=>e.from+'>'+e.to),['直球>曲球','曲球>分裂','分裂>光圈'])
 // The frame before each change shows quota-1; the change itself pays the catch plus 300 per act.
 assert.deepEqual(log.map(e=>e.at),[[6,7],[7,8],[9,10]])
 log.forEach((e,i)=>{
   assert.ok(e.gain>=300*(i+1)+100&&e.gain<=300*(i+1)+200,JSON.stringify(e))
   assert.match(e.cue,new RegExp('第 '+'二三四'[i]+' 幕'))
 })
 assert.deepEqual(log[0].slow,[2,3])
 assert.equal(g.count('section'),2)
 assert.equal(g.count('wave'),1)
 assert.equal(facts(g).acts,4)
})

test('echo · 過幕修復一次耐久：練習與街機每幕都補，挑戰只在光圈前補',()=>{
 const life=g=>Number(g.stats.match(/耐久 (\d)/)[1])
 for(const [mode,full,mended] of [['practice',5,[5,5]],['arcade',3,[3,3]],['expert',3,[2,2]]]){
   const g=run('echo',mode)
   g.press('action');g.tick()
   assert.equal(rally(g,{idle:true}),false)
   assert.equal(life(g),full-1)
   const first=label(g)
   until(g,g=>label(g)!==first)
   const second=label(g)
   assert.equal(life(g),mended[0],mode)
   assert.equal(g.count('heal'),mode==='expert'?0:1)
   // Never above the starting durability.
   until(g,g=>label(g)!==second)
   assert.equal(life(g),mended[1],mode)
   until(g,g=>label(g)==='光圈')
   assert.equal(life(g),full,mode+' enters the keeper fight mended')
   assert.equal(g.count('heal'),1)
   until(g)
   assert.equal(facts(g).damage,1)
   assert.equal(g.result[3],true)
 }
})

test('echo · 曲球的墨圈在回程滑移，直球不動；滑到定位後仍可接',()=>{
 const drift=mode=>{
   const g=run('echo',mode),aim=part(g,'Intercept')
   g.press('action')
   const seen=[]
   while(g.time<3&&!g.count('damage')){g.tick();if(aim.visible)seen.push(heading(aim))}
   return Math.abs(seen.at(-1)-seen[0])
 }
 assert.ok(drift('arcade')<1e-9)
 assert.ok(drift('expert')>.6,'expert opens on a curve ball')
 // Arcade act two: the first sighting and the landing differ, and standing at the first sighting misses.
 const g=until(run('echo','arcade'),g=>label(g)==='曲球'&&part(g,'Intercept').visible)
 const aim=part(g,'Intercept'),first=heading(aim)
 const lazy=()=>{const d=first-part(g,'Baton').rotation.z;return Math.atan2(Math.sin(d),Math.cos(d))}
 while(!g.count('damage')&&g.time<90&&label(g)==='曲球'&&progress(g)[0]===0){
   const turn=lazy()
   g.tick(Math.abs(turn)>.05?[turn>0?'right':'left']:[])
 }
 assert.equal(g.count('damage'),1,'parking on the first sighting of a curve ball must miss')
 assert.ok(g.count('spin')>=1)
})

test('echo · 分裂球要連接兩顆：先接的留在拍上，漏掉殘響扣耐久',()=>{
 const start=()=>until(run('echo','arcade'),g=>part(g,'Echo twin').visible)
 const g=start()
 assert.equal(label(g),'分裂')
 assert.ok(part(g,'Second intercept').visible)
 const first=heading(part(g,'Intercept')),second=heading(part(g,'Second intercept'))
 assert.ok(Math.abs(Math.atan2(Math.sin(first-second),Math.cos(first-second)))>1.2,'the halves land apart')
 const [before]=progress(g)
 // Catch the first half, then let the echo go.
 until(g,g=>part(g,'Held half').visible)
 assert.equal(progress(g)[0],before+1)
 assert.match(g.cue,/再接殘響/)
 assert.equal(part(g,'Echo twin').visible,false)
 const life=g.stats.match(/耐久 (\d)/)[1]
 while(!g.count('damage')&&g.time<120)g.tick()
 assert.equal(g.stats.match(/耐久 (\d)/)[1],String(life-1))
 assert.equal(part(g,'Held half').visible,false)
 assert.match(g.cue,/漏接/)
 // Catching both sends one fused ball back and counts two catches.
 const h=start(),[n]=progress(h),hits=h.count('catch')
 until(h,g=>!part(g,'Intercept').visible)
 assert.equal(progress(h)[0],n+2)
 assert.equal(h.count('catch'),hits+2)
 assert.equal(h.count('damage'),0)
})

test('echo · 反相球只在挑戰出現，落點會翻到發球點的另一側',()=>{
 const g=until(run('echo','expert'),g=>label(g)==='反相'&&part(g,'Intercept').visible)
 const aim=part(g,'Intercept'),ball=part(g,'Resonator')
 const spins=g.count('spin')
 const shown=turnTo(g,aim)
 while(ball.position.z< -12)g.tick()
 const flipped=turnTo(g,aim)
 assert.ok(Math.abs(shown)>.5&&Math.abs(flipped)>.5)
 assert.equal(Math.sign(shown),-Math.sign(flipped),'target mirrors around the paddle')
 assert.equal(g.count('spin'),spins+1)
 for(const mode of ['practice','arcade']){
   const other=run('echo',mode),names=new Set()
   const tick=other.tick
   other.tick=(...a)=>{tick(...a);names.add(label(other))}
   routes.echo(other)
   assert.ok(!names.has('反相'))
 }
})

test('echo · 光圈守門：一般回擊剝一片，前壓剝兩片，過半過載，剝光才贏',()=>{
 const g=until(run('echo','arcade'),g=>label(g)==='光圈')
 assert.deepEqual(progress(g),[0,18])
 assert.equal(petals(g),18)
 const speed=()=>{const z=part(g,'Resonator').position.z;g.tick();return Math.abs(part(g,'Resonator').position.z-z)/g.dt}
 rally(g);rally(g)
 // The ball of the second rally is in flight; the first one has already landed on the keeper.
 while(progress(g)[0]<2)g.tick()
 assert.equal(petals(g),16)
 rally(g,{press:true})
 assert.deepEqual(progress(g),[3,18])
 const chips=g.count('chip')
 while(g.count('chip')===chips)g.tick()
 assert.deepEqual(progress(g),[5,18],'a forward-press return strips two petals')
 assert.equal(petals(g),13)
 const calm=speed()
 assert.equal(g.count('round'),0)
 while(progress(g)[0]<9&&!g.result)rally(g)
 while(!g.count('round')&&!g.result)g.tick()
 assert.match(g.cue,/過載/)
 assert.ok(progress(g)[0]>=9)
 while(part(g,'Intercept').visible)rally(g)
 assert.ok(speed()>calm+1,'overload speeds the ball up')
 while(!g.result)rally(g)
 assert.deepEqual(g.result.slice(0,2),['訊號送達',g.result[4].catches+' 次回擊 · 擊破光圈'])
 assert.equal(g.count('burst'),1)
 assert.equal(facts(g).boss,true)
 assert.equal(petals(g),0)
})

test('echo · 風險計分：前壓雙倍、連段倍率遞增、漏接歸零',()=>{
 const g=run('echo','arcade')
 g.press('action');g.tick()
 const gains=[]
 for(let i=0;i<4;i++){const p=points(g);rally(g);g.tick();gains.push(points(g)-p)}
 assert.deepEqual(gains,[100,110,120,130])
 let p=points(g);rally(g,{press:true});g.tick()
 assert.equal(points(g)-p,280,'200 × 1.4 on the fifth catch in a row')
 assert.match(g.cue,/前壓 ×2/)
 assert.match(g.stats,/慢放 3/)
 assert.equal(part(g,'Sparks').count,64)
 // A miss empties the combo: the next catch pays the base value again.
 assert.equal(rally(g,{idle:true}),false)
 p=points(g);rally(g);g.tick()
 assert.equal(points(g)-p,100)
 while(!g.result)rally(g)
 assert.equal(facts(g).damage,1)
 assert.ok(facts(g).maxCombo<facts(g).catches)
 // Multiplier is capped at double.
 const long=run('echo','arcade');long.press('action');long.tick()
 for(let i=0;i<12;i++)rally(long)
 p=points(long);rally(long);long.tick()
 assert.equal(points(long)-p,200)
})

test('echo · 泛音：繞過去掃到才給 400 分，不理它就消失',()=>{
 const g=run('echo','arcade'),gold=part(g,'Overtone')
 g.press('action')
 rally(g)
 assert.equal(gold.visible,false)
 rally(g)
 g.tick()
 assert.equal(gold.visible,true,'appears on the second launch of an act')
 assert.match(g.cue,/泛音/)
 assert.ok(Math.abs(turnTo(g,gold))>2,'placed far from the paddle')
 const p=points(g)
 for(let i=0;i<70&&gold.visible;i++){const t=turnTo(g,gold);g.tick([t>0?'right':'left'])}
 assert.equal(part(g,'Intercept').visible,false,'collected while the ball is still outbound')
 assert.equal(points(g)-p,400)
 assert.equal(g.count('collect'),1)
 assert.equal(g.feedback,'泛音 +400')
 // The trip was against the return: the ball now lands on the far side of where it was struck.
 while(!part(g,'Intercept').visible)g.tick()
 assert.ok(Math.abs(turnTo(g,part(g,'Intercept')))>2.6)
 // Ignored overtones expire on the next catch and are not counted.
 const lazy=clearRoute('echo','arcade',60)
 assert.equal(facts(lazy).overtones,0)
 assert.equal(facts(lazy).overtonesAll,false)
 assert.equal(lazy.count('collect'),0)
 const keen=ace('arcade')
 assert.equal(facts(keen).overtones,4)
 assert.equal(facts(keen).overtonesAll,true)
})

test('echo · facts 與實際事件一致',()=>{
 for(const mode of modes){
   const g=clearRoute('echo',mode,60),f=facts(g)
   assert.deepEqual(Object.keys(f).sort(),['acts','boss','catches','damage','early','maxCombo','overtones','overtonesAll','perfect','slow','time'].sort())
   assert.equal(f.catches,g.count('catch')+g.count('early'))
   assert.equal(f.early,g.count('early'))
   assert.equal(f.damage,g.count('damage'))
   assert.equal(f.slow,g.count('slow'))
   assert.equal(f.acts,echoActs[modes.indexOf(mode)].length)
   assert.equal(f.perfect,f.damage===0)
   assert.ok(Math.abs(f.time-g.time)<.06)
   assert.match(g.result[1],new RegExp('^'+f.catches+' 次回擊'))
 }
 // A lost run reports the act it stopped in and no boss.
 const g=run('echo','arcade')
 while(!g.result&&g.time<60){if(g.cue.includes('發球'))g.press('action');g.tick()}
 assert.deepEqual(g.result.slice(0,4),['訊號中斷','0 次回擊 · 止於直球',0,false])
 assert.deepEqual({...facts(g),time:0},{acts:0,catches:0,early:0,maxCombo:0,damage:3,slow:0,overtones:0,overtonesAll:false,perfect:false,boss:false,time:0})
 // Slow motion is counted once per use.
 const s=run('echo','arcade');s.press('action');s.tick()
 while(!part(s,'Intercept').visible)s.tick()
 s.press('action');s.press('action')
 while(!s.result)rally(s)
 assert.equal(facts(s).slow,1)
})

test('echo · 五個成就各有成立與不成立的實例，其中四個由腳本實際達成',()=>{
 assert.equal(tunnel.feats.length,5)
 assert.equal(new Set(tunnel.feats.map(f=>f.id)).size,5)
 for(const f of tunnel.feats){
   assert.match(f.id,/^[a-z]+(-[a-z]+)*$/)
   assert.ok(f.name&&f.hint&&typeof f.test==='function')
 }
 const base={acts:4,catches:40,early:0,maxCombo:40,damage:0,slow:0,overtones:0,overtonesAll:false,perfect:true,boss:true,time:70}
 const win=mode=>({won:true,score:9000,mode}),loss=mode=>({won:false,score:900,mode})
 const cases={
   'no-miss':[[base,win('arcade'),true],[{...base,damage:1},win('arcade'),false],[base,win('practice'),false],[base,loss('expert'),false]],
   'forward-ten':[[{...base,early:10},win('practice'),true],[{...base,early:9},win('expert'),false]],
   'combo-fifteen':[[{...base,maxCombo:15},loss('arcade'),true],[{...base,maxCombo:14},win('arcade'),false]],
   'overtones':[[{...base,overtonesAll:true},win('practice'),true],[{...base,overtones:3},win('arcade'),false],[{...base,overtonesAll:true},loss('arcade'),false]],
   'pure-speed':[[base,win('expert'),true],[{...base,slow:1},win('expert'),false],[base,win('arcade'),false],[base,loss('expert'),false]]
 }
 for(const [id,list] of Object.entries(cases))for(const [f,r,expected] of list)assert.equal(!!feat(id).test(f,r),expected,id+JSON.stringify([f,r]))
 // Real runs.
 const basic=clearRoute('echo','expert',60),skilled=ace('arcade'),easy=clearRoute('echo','practice',60)
 const got=g=>tunnel.feats.filter(f=>f.test(facts(g),outcome(g))).map(f=>f.id)
 assert.deepEqual(got(basic),['no-miss','combo-fifteen','pure-speed'])
 assert.deepEqual(got(skilled),['no-miss','forward-ten','combo-fifteen','overtones'])
 assert.deepEqual(got(easy),['combo-fifteen'])
 assert.ok(tunnel.feats.some(f=>f.test(facts(basic),outcome(basic))&&!f.test(facts(basic),{...outcome(basic),mode:'arcade'})),'one feat is expert only')
})

test('echo · 獎章門檻遞增；基本通關拿得到銀牌，金牌要靠前壓與泛音',()=>{
 for(const mode of modes){
   const [bronze,silver,gold]=tunnel.medals[mode]
   assert.ok(0<bronze&&bronze<silver&&silver<gold)
   const basic=clearRoute('echo',mode,60).result[2],best=ace(mode).result
   assert.ok(basic>=silver&&basic<gold,mode+' basic '+basic)
   assert.ok(best[3]&&best[2]>=gold,mode+' ace '+best[2])
   // A scrappy clear with no combo still reaches bronze: every catch at base value plus act bonuses.
   const plan=echoActs[modes.indexOf(mode)]
   const catches=plan.reduce((n,[kind,q])=>n+q,0)
   const floor=catches*100+plan.slice(1).reduce((n,_,i)=>n+300*(i+1),0)+500+150
   assert.ok(floor>=bronze,mode+' floor '+floor)
 }
 // Frame rate does not change what the skilled line earns.
 const scores=[30,60,120].map(fps=>ace('arcade',fps).result[2])
 assert.ok(Math.min(...scores)>=.95*Math.max(...scores),scores.join())
})

test('echo · 不操作不會贏：不發球停在原地，只發球不移動會輸在第一幕',()=>{
 for(const mode of modes){
   const idle=run('echo',mode,30)
   idle.wait(150)
   assert.equal(idle.result,undefined)
   assert.equal(idle.cue,'發球')
   assert.equal(points(idle),0)
   const g=run('echo',mode,30)
   while(!g.result&&g.time<150){if(g.cue.includes('發球'))g.press('action');g.tick()}
   assert.equal(g.result?.[3],false,mode)
   assert.equal(facts(g).acts,0)
   assert.equal(facts(g).damage,[5,3,3][modes.indexOf(mode)])
 }
})

test('echo · 中途重開兩次會清空所有幕、連段、殘響與特效',()=>{
 for(const mode of modes){
   const g=until(run('echo',mode),g=>label(g)==='光圈'&&progress(g)[0]>=3&&part(g,'Intercept').visible)
   assert.ok(points(g)>2000)
   g.session.reset();g.session.reset()
   const fresh=run('echo',mode)
   g.time=0;g.sounds.length=0
   g.tick();fresh.tick()
   assert.equal(g.stats,fresh.stats)
   assert.equal(g.cue,fresh.cue)
   assert.ok(g.camera.position.distanceTo(fresh.camera.position)<1e-9)
   for(const name of ['Echo twin','Second intercept','Held half','Overtone','Shock ring','Intercept'])
     assert.equal(part(g,name).visible,part(fresh,name).visible,name)
   assert.equal(petals(g),petals(fresh))
   assert.ok(part(g,'Resonator').position.distanceTo(part(fresh,'Resonator').position)<1e-9)
   // The replay behaves exactly like a first run.
   routes.echo(g);routes.echo(fresh)
   assert.deepEqual(g.result,fresh.result)
 }
 // Same for a split ball in flight with a half already held.
 const g=until(run('echo','arcade'),g=>part(g,'Held half').visible)
 g.session.reset();g.session.reset();g.tick()
 assert.equal(part(g,'Held half').visible,false)
 assert.equal(part(g,'Echo twin').visible,false)
 assert.equal(g.cue,'發球')
})
