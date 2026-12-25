import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run} from './arcade.mjs'
import {routes,clearRoute} from './routes.mjs'
import {modes} from '../arcade/pace.js'
import {vault,vaultRings} from '../games/depth.js'

// Helpers press the same buttons as a player and only read the scene and HUD.
const part=(g,name)=>g.scene.getObjectByName(name)
const hud=g=>{
 const m=g.stats.match(/^(上層|下層) (\d)　(\S+) (\d+)\/(\d+)　連鎖 (\d+)　(\d+)s$/)
 assert.ok(m,g.stats)
 return {layer:Number(m[1]==='上層'),face:m[2]-1,ring:m[3],got:Number(m[4]),need:Number(m[5]),chain:Number(m[6]),left:Number(m[7])}
}
const shell=(g,i,j)=>part(g,'Shell '+i+' '+j).visible
const shells=g=>g.scene.children.filter(o=>o.name.startsWith('Shell ')&&o.visible).length
const marks=g=>g.scene.children.filter(o=>o.name.startsWith('Mark ')&&o.visible).map(o=>Number(o.name.split(' ')[1]))
const taken=g=>g.count('core')+g.count('pierce')
const shoot=g=>{g.press('action');g.wait(.3)}
function go(g,face,layer){
 const turn=((face-hud(g).face)%8+12)%8-4
 for(let i=0;i<Math.abs(turn);i++){g.press(turn>0?'right':'left');g.wait(.26)}
 if(hud(g).layer!==layer){g.press('alt');g.wait(.3)}
 const at=hud(g)
 assert.deepEqual([at.face,at.layer],[face,layer])
}
const spot=(g,name)=>{
 const o=part(g,name)
 return {face:((Math.round(Math.atan2(o.position.x,o.position.z)*4/Math.PI)%8)+8)%8,layer:Number(o.position.y>0)}
}
// The clear route, paused as soon as a condition holds. `gold` also opens glinting shells.
function until(g,stop,gold=false){
 const weak=part(g,'Weak point')
 let other=false
 if(!g.frames)g.wait(.05)
 while(!g.result&&g.time<200){
   if(stop?.(g))return g
   const cue=g.cue
   if(/擊破|貫穿核心|貫穿破綻|鉚釘|再次|破綻就位/.test(cue)||gold&&/微光/.test(cue)){
     const before=taken(g)
     shoot(g)
     if(taken(g)>before&&!weak.visible){
       if(other||!gold){g.press('right');g.wait(.26);other=false}
       else{g.press('alt');g.wait(.25);other=true}
     }
   }else if(/追上/.test(cue)){
     const turn=((spot(g,'Weak point').face-hud(g).face)%8+12)%8-4
     g.press(turn>0||turn===-4?'right':'left');g.wait(.26)
   }else if(/另一層/.test(cue)){g.press('alt');g.wait(.25)}
   else if(/尋找|清空|微光/.test(cue)){
     if(other){g.press('right');g.wait(.26)}
     else{g.press('alt');g.wait(.25)}
     other=!other
   }else g.wait(.05)
 }
 return g
}
const enter=(mode,ring)=>until(run('prism',mode),g=>hud(g).ring===ring&&!/第 . 環/.test(g.cue)&&g.cue!=='')
const ace=(mode,fps=60)=>until(run('prism',mode,fps),null,true)
const settle=g=>{while(!g.result)g.wait(1);return g.result}
const facts=g=>g.result[4]
const outcome=g=>({won:g.result[3],score:g.result[2],mode:g.mode})
const feat=id=>vault.feats.find(f=>f.id===id)
const cores=cells=>cells.join('').replace(/[.g]/g,'').length

test('prism · 三種難度的金庫結構不同：環數、特殊磚、守衛與塔主核心',()=>{
 assert.deepEqual(vaultRings.map(plan=>plan.map(r=>r.name)),[
   ['外環','鏡環','核心'],
   ['外環','鏡環','哨環','核心'],
   ['外環','鏡環','暗環','核心']
 ])
 assert.equal(new Set(vaultRings.map(plan=>JSON.stringify(plan))).size,3)
 for(const plan of vaultRings){
   for(const r of plan.slice(0,-1)){
     assert.equal(r.cells.length,8)
     assert.ok(r.cells.every(c=>/^[.oAcg]{2}$/.test(c)))
     assert.equal(cores(r.cells),8)
     assert.equal(r.cells.join('').split('g').length-1,1,'one hidden gold core per ring')
   }
   assert.ok(plan.at(-1).heart>0)
 }
 const all=plan=>plan.flatMap(r=>r.cells||[]).join('')
 // Practice never sees riveted shells or guards. Arcade guards its third ring. Expert adds the dark ring.
 assert.ok(!all(vaultRings[0]).includes('A')&&all(vaultRings[0]).includes('c'))
 assert.ok(all(vaultRings[1]).includes('A')&&all(vaultRings[2]).includes('A'))
 assert.deepEqual(vaultRings.map(plan=>plan.map(r=>r.guards?.length||0)),[[0,0,0],[0,0,1,1],[0,1,1,2]])
 assert.deepEqual(vaultRings.map(plan=>plan.some(r=>r.dark)),[false,false,true])
 assert.deepEqual(vaultRings.map(plan=>plan.at(-1).heart),[4,8,10])
 assert.deepEqual(vaultRings.map(plan=>!!plan.at(-1).seal),[false,true,true])
 assert.notDeepEqual(vaultRings[1][0].cells,vaultRings[2][0].cells)
 // The opening HUD and the rings a full clear passes through.
 for(const [i,mode] of modes.entries()){
   const g=run('prism',mode);g.tick()
   assert.deepEqual(hud(g),{layer:0,face:0,ring:'外環',got:0,need:8,chain:0,left:[90,60,32][i]})
   assert.equal(shells(g),16)
   assert.equal(marks(g).length,8)
   const seen=[],guards=new Set()
   const tick=g.tick
   g.tick=(...a)=>{
     tick(...a)
     if(g.result)return
     if(seen.at(-1)!==hud(g).ring)seen.push(hud(g).ring)
     for(const n of [0,1])if(part(g,'Sentinel '+n).visible)guards.add(hud(g).ring+n)
   }
   routes.prism(g)
   assert.deepEqual(seen,vaultRings[i].map(r=>r.name))
   assert.deepEqual([...guards],[[],['哨環0','核心0'],['鏡環0','暗環0','核心0','核心1']][i])
   assert.equal(g.result[4].cores,[20,32,34][i])
 }
})

test('prism · 每一環在取完該環核心的那一發進場，補時間並重建外殼',()=>{
 const g=run('prism','arcade')
 const log=[]
 let prev=null
 const tick=g.tick
 g.tick=(...a)=>{
   tick(...a)
   if(g.result)return
   const now=hud(g)
   if(prev&&now.ring!==prev.ring)log.push({from:prev.ring,to:now.ring,at:[prev.got,prev.need],added:now.left-prev.left,cue:g.cue,shells:shells(g)})
   prev=now
 }
 routes.prism(g)
 assert.deepEqual(log.map(e=>e.from+'>'+e.to),['外環>鏡環','鏡環>哨環','哨環>核心'])
 assert.deepEqual(log.map(e=>e.at),[[7,8],[7,8],[7,8]])
 assert.deepEqual(log.map(e=>e.added),[26,24,22])
 assert.deepEqual(log.map(e=>e.shells),[16,16,0],'rings rebuild every shell; the heart chamber has none')
 log.forEach((e,i)=>assert.match(e.cue,new RegExp('^第 '+'二三四'[i]+' 環.*\\+'+[26,24,22][i]+' 秒$')))
 assert.equal(g.count('section'),2)
 assert.equal(g.count('wave'),1)
 // A gold core left behind is lost when its ring is cleared.
 assert.equal(facts(g).secrets,0)
 // Leaving one core keeps the ring closed until time runs out.
 const stuck=until(run('prism','arcade'),g=>hud(g).got===7)
 const result=settle(stuck)
 assert.deepEqual(result.slice(0,2),['冷卻逾時','7 顆核心 · 止於外環'])
 assert.equal(result[3],false)
 assert.equal(result[4].acts,0)
})

test('prism · 鏡環：白色連鎖核心震碎兩側外殼，鉚釘外殼要兩發，貫穿可一發到底',()=>{
 const g=enter('arcade','鏡環')
 assert.equal(shells(g),16)
 // Face 1 lower holds a chain core between two ordinary cores.
 go(g,0,0)
 const broke=g.count('shell')
 while(hud(g).got===0)shoot(g)
 assert.equal(shell(g,7,0),false)
 assert.equal(shell(g,1,0),false)
 assert.equal(shell(g,1,1),true,'only the same floor is shaken')
 assert.equal(g.count('shell'),broke+3)
 assert.equal(shells(g),13)
 go(g,1,0);g.wait(.3)
 assert.equal(g.cue,'再次發球')
 shoot(g)
 assert.deepEqual([hud(g).got,hud(g).chain>=2],[2,true])
 // Two cores on one floor: no pierce. A riveted shell now takes two shots before the core shows.
 go(g,6,0)
 assert.equal(part(g,'Rivets 6 0').visible,true)
 assert.match(g.cue,/鉚釘外殼/)
 const chips=g.count('chip')
 shoot(g)
 assert.equal(g.count('chip'),chips+1)
 assert.equal(shell(g,6,0),true)
 assert.equal(part(g,'Rivets 6 0').visible,false)
 assert.equal(g.cue,'擊破外殼')
 shoot(g)
 assert.equal(shell(g,6,0),false)
 assert.equal(hud(g).got,2)
 shoot(g)
 assert.equal(hud(g).got,3)
 // Alternate floors, and the next riveted shell and its core fall to one shot.
 go(g,2,1);shoot(g);shoot(g)
 assert.equal(hud(g).got,4)
 assert.match(g.cue,/貫穿就緒/)
 go(g,5,1)
 assert.equal(part(g,'Rivets 5 1').visible,true)
 const pierced=g.count('pierce')
 shoot(g)
 assert.equal(g.count('pierce'),pierced+1)
 assert.equal(hud(g).got,5)
 assert.equal(shell(g,5,1),false)
 // Practice has chain cores but no rivets anywhere.
 const easy=enter('practice','鏡環')
 assert.equal(easy.scene.children.filter(o=>o.name.startsWith('Rivets')).length,0)
 for(let i=0;i<8;i++)for(const j of [0,1])assert.equal(part(easy,'Shell '+i+' '+j).getObjectByName('Rivets '+i+' '+j).visible,false)
})

test('prism · 守衛：擋住的面打不穿、扣秒並斷連鎖，走開後才打得到',()=>{
 const g=enter('arcade','哨環')
 assert.equal(part(g,'Sentinel 0').visible,true)
 assert.equal(part(g,'Sentinel 1').visible,false)
 // The patrol walks faces 4 to 7 downstairs, then 8 and 1 to 3 upstairs. Wait for it on face 6.
 assert.deepEqual(spot(g,'Sentinel 0').layer,0)
 go(g,5,0)
 const here=hud(g)
 while(!/守衛擋住/.test(g.cue)&&g.time<120)g.wait(.05)
 assert.match(g.cue,/守衛擋住/)
 const before={left:hud(g).left,shell:shell(g,here.face,here.layer),shells:shells(g),chips:g.count('chip'),cores:taken(g)}
 shoot(g)
 assert.equal(g.feedback,'守衛擋下 −1 秒')
 assert.equal(shell(g,here.face,here.layer),before.shell)
 assert.equal(shells(g),before.shells)
 assert.equal(taken(g),before.cores)
 assert.equal(g.count('chip'),before.chips+1)
 assert.equal(hud(g).chain,0)
 assert.ok(before.left-hud(g).left>=1&&before.left-hud(g).left<=2)
 // Once it steps on, the same panel opens normally.
 while(/守衛擋住/.test(g.cue)||g.cue==='')g.wait(.05)
 assert.equal(shell(g,5,0),true)
 shoot(g)
 assert.equal(shell(g,5,0),false)
 // The run that was blocked is not a clean break.
 until(g)
 assert.equal(g.result[3],true)
 assert.equal(facts(g).wasted,1)
 assert.equal(facts(g).perfect,false)
 assert.equal(feat('clean-break').test(facts(g),outcome(g)),false)
 // Practice is never patrolled, and a blocked shot there would cost nothing anyway.
 const easy=run('prism','practice')
 let seen=false
 const tick=easy.tick
 easy.tick=(...a)=>{tick(...a);seen||=part(easy,'Sentinel 0').visible||part(easy,'Sentinel 1').visible}
 routes.prism(easy)
 assert.equal(seen,false)
})

test('prism · 暗環只在挑戰出現，只照得到身邊三面的亮點',()=>{
 const g=enter('expert','暗環')
 const near=f=>Math.min((f-hud(g).face+8)%8,(hud(g).face-f+8)%8)<=1
 const first=marks(g)
 assert.ok(first.length>=1&&first.length<=3,first.join())
 assert.ok(first.every(near))
 // Turn half way round: a different part of the ring lights up, still at most three faces.
 for(let i=0;i<4;i++){g.press('right');g.wait(.26)}
 const second=marks(g)
 assert.ok(second.length>=1&&second.length<=3&&second.every(near))
 assert.ok(second.every(f=>!first.includes(f)))
 // The lit ring before it shows every remaining core at once.
 const lit=enter('expert','鏡環')
 assert.equal(marks(lit).length,8)
 for(const mode of ['practice','arcade']){
   const other=run('prism',mode)
   let fewest=16
   const tick=other.tick
   other.tick=(...a)=>{tick(...a);if(!other.result&&hud(other).ring!=='核心'&&hud(other).got===0)fewest=Math.min(fewest,marks(other).length)}
   routes.prism(other)
   assert.equal(fewest,8,mode)
 }
})

test('prism · 塔主核心：打中光斑才扣血，光斑會跳走，後半長出封殼，打完才開庫',()=>{
 const g=enter('arcade','核心')
 assert.deepEqual([hud(g).got,hud(g).need],[0,8])
 assert.equal(part(g,'Vault heart').visible,true)
 assert.equal(part(g,'Weak point').visible,true)
 assert.equal(shells(g),0)
 // Anywhere but the weak spot is a wasted shot.
 const weak=spot(g,'Weak point')
 go(g,(weak.face+4)%8,weak.layer)
 while(/守衛/.test(g.cue))g.wait(.05)
 const left=hud(g).left
 shoot(g)
 assert.equal(g.feedback,'空擊 −1 秒')
 assert.equal(hud(g).got,0)
 assert.ok(left-hud(g).left>=1)
 // Left alone, the spot jumps three faces and changes floor after its dwell.
 const swaps=g.count('swap'),was=spot(g,'Weak point')
 while(g.count('swap')===swaps)g.wait(.05)
 g.wait(.05)
 assert.deepEqual(spot(g,'Weak point'),{face:(was.face+3)%8,layer:1-was.layer})
 // Hit it: one petal of health, and it jumps at once.
 until(g,g=>hud(g).got===1)
 assert.equal(hud(g).got,1)
 assert.equal(shells(g),0,'no shell grows before half health')
 until(g,g=>hud(g).got===4)
 let sealed=0
 const tick=g.tick
 g.tick=(...a)=>{tick(...a);sealed=Math.max(sealed,shells(g))}
 until(g)
 assert.equal(sealed,1,'from half health each new weak spot is sealed by one shell')
 assert.deepEqual(g.result.slice(0,2),['金庫開啟','32 顆核心 · 擊破塔主核心'])
 assert.equal(g.result[3],true)
 assert.equal(facts(g).heart,true)
 assert.equal(facts(g).wasted,1)
 assert.equal(g.count('burst'),1)
 // Practice hearts never seal.
 const easy=enter('practice','核心')
 let most=0
 const t=easy.tick
 easy.tick=(...a)=>{t(...a);most=Math.max(most,shells(easy))}
 until(easy)
 assert.equal(most,0)
 assert.equal(easy.result[3],true)
})

test('prism · 風險計分：連鎖要搶時間、貫穿要換層、金芯藏在微光外殼後',()=>{
 const two=pause=>{
   const g=run('prism','practice');g.wait(.05)
   shoot(g);shoot(g)
   if(pause)g.wait(pause)
   go(g,1,1);shoot(g);shoot(g)
   return g
 }
 // Two cores inside the window chain; the same two taken slowly do not.
 const quick=two(0)
 assert.equal(hud(quick).chain,2)
 const slow=two(5)
 assert.equal(hud(slow).chain,1)
 assert.equal(settle(quick)[2],2*300+25+2*50)
 assert.equal(settle(slow)[2],2*300+2*50)
 assert.deepEqual([quick.result[4].maxChain,slow.result[4].maxChain],[2,1])
 // A third core on the other floor is pierced: one shot, +150.
 const third=two(0)
 assert.match(third.cue,/貫穿就緒/)
 go(third,2,0)
 assert.equal(third.cue,'貫穿核心')
 shoot(third)
 assert.equal(hud(third).got,3)
 assert.equal(settle(third)[2],3*300+25+50+150+3*50)
 assert.equal(third.result[4].pierces,1)
 // The glinting shell with no marker hides gold.
 const g=run('prism','practice');g.wait(.05)
 go(g,4,1)
 assert.equal(g.cue,'微光閃爍')
 assert.equal(part(g,'Mark 4 1').visible,false)
 assert.equal(part(g,'Shell 4 1').getObjectByName('Glint 4 1').visible,true)
 shoot(g)
 assert.equal(g.feedback,'金芯 +600')
 assert.equal(g.count('gold'),1)
 assert.equal(hud(g).got,0,'gold is a bonus, not a ring core')
 assert.equal(settle(g)[2],600+50)
 assert.deepEqual([g.result[4].secrets,g.result[4].secretsAll,g.result[4].cores],[1,false,0])
 // Guessing wrong: an empty shell costs a shot, and firing into the hole costs time in arcade only.
 for(const [mode,cost,text] of [['practice',0,'此面已清空'],['arcade',1,'空擊 −1 秒']]){
   const w=run('prism',mode);w.wait(.05)
   go(w,0,1)
   assert.equal(w.cue,'尋找亮點')
   shoot(w)
   assert.equal(shell(w,0,1),false)
   const a=run('prism',mode);a.wait(.05);go(a,0,1);shoot(a);a.wait(.3)
   shoot(w)
   assert.equal(w.feedback,text)
   assert.equal(w.count('empty'),1)
   // Same elapsed time, one extra shot into the hole.
   const lost=Math.round((a.stats.match(/(\d+)s$/)[1]-w.stats.match(/(\d+)s$/)[1]))
   assert.equal(lost,cost,mode)
   assert.equal(settle(w)[4].wasted,1)
 }
})

test('prism · facts 與實際事件一致',()=>{
 for(const [i,mode] of modes.entries()){
   const g=clearRoute('prism',mode,60),f=facts(g)
   assert.deepEqual(Object.keys(f).sort(),['acts','cores','heart','left','maxChain','perfect','pierces','secrets','secretsAll','shots','time','wasted'].sort())
   assert.equal(f.cores,g.count('core')+g.count('pierce'))
   assert.equal(f.cores,vaultRings[i].reduce((n,r)=>n+(r.heart||cores(r.cells)),0))
   assert.equal(f.pierces,g.count('pierce'))
   assert.equal(f.acts,vaultRings[i].length)
   assert.equal(f.wasted,0)
   assert.equal(g.count('empty'),0)
   assert.equal(f.perfect,true)
   assert.equal(f.heart,true)
   assert.ok(Math.abs(f.time-g.time)<.06)
   assert.ok(Math.abs(f.left-g.stats.match(/(\d+)s$/)[1])<=1)
   assert.ok(f.shots>=f.cores&&f.shots<=f.cores*2)
   assert.match(g.result[1],new RegExp('^'+f.cores+' 顆核心 · 擊破塔主核心$'))
 }
 const best=ace('arcade')
 assert.deepEqual([facts(best).secrets,facts(best).secretsAll],[3,true])
 assert.equal(best.count('gold'),3)
})

test('prism · 五個成就各有成立與不成立的實例，並由腳本實際達成',()=>{
 assert.equal(vault.feats.length,5)
 assert.equal(new Set(vault.feats.map(f=>f.id)).size,5)
 for(const f of vault.feats){
   assert.match(f.id,/^[a-z]+(-[a-z]+)*$/)
   assert.ok(f.name&&f.hint&&typeof f.test==='function')
 }
 const base={acts:4,cores:32,pierces:0,maxChain:3,wasted:0,secrets:0,secretsAll:false,shots:60,heart:true,perfect:true,left:20,time:90}
 const win=mode=>({won:true,score:15000,mode}),loss=mode=>({won:false,score:900,mode})
 const cases={
   'clean-break':[[base,win('arcade'),true],[{...base,wasted:1},win('expert'),false],[base,win('practice'),false],[base,loss('arcade'),false]],
   'chain-eight':[[{...base,maxChain:8},loss('practice'),true],[{...base,maxChain:7},win('expert'),false]],
   'gold-vein':[[{...base,secretsAll:true},win('practice'),true],[{...base,secrets:2},win('arcade'),false],[{...base,secretsAll:true},loss('arcade'),false]],
   'piercer':[[{...base,pierces:8},win('arcade'),true],[{...base,pierces:7},win('arcade'),false]],
   'dark-ring':[[base,win('expert'),true],[{...base,left:14},win('expert'),false],[base,win('arcade'),false],[base,loss('expert'),false]]
 }
 for(const [id,list] of Object.entries(cases))for(const [f,r,expected] of list)assert.equal(!!feat(id).test(f,r),expected,id+JSON.stringify([f,r]))
 const got=g=>vault.feats.filter(f=>f.test(facts(g),outcome(g))).map(f=>f.id)
 assert.deepEqual(got(clearRoute('prism','arcade',60)),['clean-break','chain-eight','piercer'])
 assert.deepEqual(got(ace('arcade')),['clean-break','chain-eight','gold-vein','piercer'])
 assert.deepEqual(got(clearRoute('prism','expert',60)),['clean-break','chain-eight','piercer','dark-ring'])
 assert.deepEqual(got(clearRoute('prism','practice',60)),['chain-eight','piercer'])
})

test('prism · 獎章門檻遞增；任何通關都有銅牌，金牌必須靠連鎖、貫穿或金芯',()=>{
 for(const [i,mode] of modes.entries()){
   const [bronze,silver,gold]=vault.medals[mode]
   assert.ok(0<bronze&&bronze<silver&&silver<gold)
   const plan=vaultRings[i],heart=plan.at(-1).heart,ringCores=(plan.length-1)*8
   const acts=plan.slice(1).reduce((n,_,k)=>n+200*(k+1),0)
   // Slowest possible win: every core, the shells in front of them, no bonus of any kind.
   assert.ok(ringCores*300+heart*500+acts+ringCores*50>=bronze,mode)
   // Best possible win without chain, pierce or gold: every shell broken and the whole clock left.
   const clock=[[90,45,35],[60,26,24,22],[32,26,26,24]][i].reduce((a,b)=>a+b)
   const plain=ringCores*300+heart*500+acts+((plan.length-1)*16+heart)*50+clock*6
   assert.ok(plain<gold,mode+' plain '+plain)
   const basic=clearRoute('prism',mode,60).result[2],best=ace(mode).result
   assert.ok(basic>=gold,mode+' basic '+basic)
   assert.ok(best[3]&&best[2]>basic,mode+' ace '+best[2])
 }
 const scores=[30,60,120].map(fps=>ace('arcade',fps).result[2])
 assert.ok(Math.min(...scores)>=.95*Math.max(...scores),scores.join())
})

test('prism · 不操作必輸：倒數歸零，原地連打也開不了金庫',()=>{
 for(const [i,mode] of modes.entries()){
   const idle=run('prism',mode,30)
   idle.wait(120)
   assert.deepEqual(idle.result.slice(0,4),['冷卻逾時','0 顆核心 · 止於外環',0,false])
   assert.ok(Math.abs(idle.time-[90,60,32][i])<.1)
   assert.deepEqual({...facts(idle),time:0},{acts:0,cores:0,pierces:0,maxChain:0,wasted:0,secrets:0,secretsAll:false,shots:0,heart:false,perfect:true,left:0,time:0})
   // Mashing fire on the spot takes the one core in front and then only burns the clock.
   const g=run('prism',mode,30)
   while(!g.result&&g.time<120){g.press('action');g.wait(.3)}
   assert.equal(g.result[3],false)
   assert.equal(facts(g).cores,1)
   assert.equal(facts(g).acts,0)
   if(i)assert.ok(g.time<[90,60,32][i]/2,'each empty shot costs a second')
 }
})

test('prism · 中途重開兩次會清空環、守衛、塔主核心與特效',()=>{
 for(const mode of modes){
   const g=until(run('prism',mode),g=>hud(g).ring==='核心'&&hud(g).got>=2)
   assert.equal(part(g,'Vault heart').visible,true)
   g.session.reset();g.session.reset()
   const fresh=run('prism',mode)
   g.time=0;g.frames=0;g.sounds.length=0;g.feedback=''
   g.tick();fresh.tick()
   assert.equal(g.stats,fresh.stats)
   assert.equal(g.cue,fresh.cue)
   assert.ok(g.camera.position.distanceTo(fresh.camera.position)<1e-9)
   assert.equal(shells(g),16)
   assert.deepEqual(marks(g),marks(fresh))
   for(const name of ['Vault heart','Weak point','Sentinel 0','Sentinel 1','Prism ray','Focus ring'])
     assert.equal(part(g,name).visible,part(fresh,name).visible,name)
   assert.equal(part(g,'Vault heart').visible,false)
   for(let i=0;i<8;i++)for(const j of [0,1]){
     assert.ok(part(g,'Shell '+i+' '+j).scale.distanceTo(part(fresh,'Shell '+i+' '+j).scale)<1e-9)
     assert.equal(part(g,'Shell '+i+' '+j).getObjectByName('Rivets '+i+' '+j).visible,false)
   }
   routes.prism(g);routes.prism(fresh)
   assert.deepEqual(g.result,fresh.result)
 }
})
