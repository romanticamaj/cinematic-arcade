import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run} from './arcade.mjs'
import {bloomRoute} from './route-bloom.mjs'
import {modes} from '../arcade/pace.js'
import {crystal,resolve,clearCrystal,programmes,multiplier,WILD,BOMB,ASH} from '../games/crystal.js'

// Route tests pin the seed to 1972, the same bag the published report uses.
const SEED=1972
const play=(mode,style,seed=SEED)=>{const g=run('bloom',mode,60,1.6,seed);bloomRoute(g,style);return g}
const board=g=>g.scene.getObjectByName('Board').userData
const seedOf=(g,name)=>g.scene.getObjectByName(name).children.findIndex(c=>c.visible)
const facts=g=>g.result[4]
const row=columns=>Array.from({length:8},(_,j)=>(columns[j]||[]).map(spec=>({color:spec%10,locked:spec>=10})))
const stones=g=>board(g).rings.flat(2).length
const season=(g,name)=>bloomRoute(g,{until:(g,b)=>b.season===name&&!b.busy})

test('bloom · prisms, frost, bombs and ash each settle by their own rule',()=>{
 // A prism completes any colour, in any position of the line.
 assert.equal(resolve(row({0:[1],1:[1]}),2,WILD).removed,3)
 assert.equal(resolve(row({0:[0,0]}),0,WILD).removed,3)
 assert.equal(resolve(row({0:[WILD],2:[2]}),1,2).removed,3)
 assert.equal(clearCrystal(row({0:[0],1:[WILD],2:[1]})).size,0)
 // Frost: the first bloom only cracks the shell, the second removes the crystal.
 const frozen=row({0:[2],1:[12]})
 const first=resolve(frozen,2,2)
 assert.deepEqual([first.removed,first.thawed,first.waves.length],[2,1,1])
 assert.deepEqual(frozen.map(c=>c.length),[0,1,0,0,0,0,0,0])
 assert.equal(frozen[1][0].locked,false)
 frozen[0].push({color:2,locked:false})
 assert.equal(resolve(frozen,2,2).removed,3)
 // Two shells in one line thaw, then leave as the second link of a chain.
 const glazed=resolve(row({3:[11,11]}),3,1)
 assert.deepEqual([glazed.thawed,glazed.removed,glazed.waves.length],[2,1,1])
 // A bomb takes the three by three block around its landing cell and nothing else.
 const packed=row({0:[0,1,2,3],1:[1,2],2:[2,3,0,1],3:[3]})
 const blast=resolve(packed,1,BOMB)
 assert.equal(blast.blast.length,2+2+3)
 assert.deepEqual(packed.map(c=>c.length),[1,1,1,1,0,0,0,0])
 assert.equal(blast.waves.length,0)
 // Ash never joins a line, yet crumbles beside one. A bomb also clears it.
 assert.equal(clearCrystal(row({0:[ASH],1:[ASH],2:[ASH]})).size,0)
 const dusty=row({0:[ASH,3,3],1:[0,0,ASH]})
 const swept=resolve(dusty,0,3)
 assert.deepEqual([swept.removed,swept.ash],[3,2])
 assert.deepEqual(dusty.map(c=>c.length),[0,2,0,0,0,0,0,0])
 assert.equal(resolve(row({4:[ASH],5:[ASH]}),4,BOMB).ash,2)
 assert.equal(resolve(row({4:[ASH,ASH]}),4,BOMB).ash,1)
})

test('bloom · three difficulties run different seasons, supplies and finales',()=>{
 assert.deepEqual(programmes.map(p=>p.acts.map(a=>a.name)),[
   ['萌芽','稜光','初霜','盛開'],['萌芽','霜期','盛夏','枯季','盛開'],['萌芽','霜期','盛夏','枯季','寒夜','盛開']])
 assert.deepEqual(programmes.map(p=>p.acts.at(-1).buds.length),[2,4,6])
 assert.deepEqual(programmes.map(p=>p.acts.at(-1).need),[1,1,2])
 assert.equal(programmes[0].acts.some(a=>a.bomb||a.ashfall||a.frostbite),false)
 assert.equal(programmes[1].acts.some(a=>a.bomb),true)
 assert.equal(programmes[1].acts.some(a=>a.ashfall||a.frostbite),false)
 assert.equal(programmes[2].acts.filter(a=>a.ashfall||a.frostbite).length,2)
 assert.deepEqual(programmes.map(p=>p.penalty),[0,3,3])
 for(const [d,p] of programmes.entries()){
   assert.equal(new Set(p.acts.map(a=>a.line)).size,p.acts.length)
   for(const [n,a] of p.acts.entries()){
     if(n)assert.ok(a.interval<=p.acts[n-1].interval,'seeds never slow down')
     for(const l of [0,1]){
       const ring=Array.from({length:8},(_,j)=>a.layout(l,j).map(spec=>({color:spec%10,locked:spec>=10})))
       assert.equal(clearCrystal(ring).size,0,a.name+' starts with a free bloom on ring '+l)
       assert.ok(ring.every(col=>col.length<=5))
       const ready=ring.flat().length
       if(!a.buds)assert.ok(ready>=12,a.name)
     }
   }
   // Every colour of a starting pair is reachable with the two opening seeds.
   assert.deepEqual(p.acts[0].layout(0,0),[0,0])
   assert.deepEqual(p.acts[0].layout(1,1),[2,2])
   assert.ok(d===0||p.acts[1].layout(0,1).some(s=>s>=10))
 }
 // The summer board hides a three step chain behind one seed.
 const summer=programmes[1].acts[2]
 const ring=Array.from({length:8},(_,j)=>summer.layout(0,j).map(spec=>({color:spec%10,locked:false})))
 const chain=resolve(ring,2,summer.layout(0,0)[0])
 assert.deepEqual([chain.waves.length,chain.removed],[3,9])
})

test('bloom · reaching a quota freezes input, regrows the board and starts the next season',()=>{
 const g=run('bloom','arcade',60,1.6,SEED)
 g.tick()
 assert.equal(g.stats,'萌芽 0/24　外環 1/8　95s')
 assert.equal(stones(g),32)
 bloomRoute(g,{until:(g,b)=>b.act===1})
 const b=board(g)
 assert.equal(b.busy,true)
 assert.equal(g.count('wave'),1)
 assert.equal(stones(g),24)
 assert.equal(b.rings.flat(2).filter(c=>c.locked).length,4)
 assert.equal(b.streak>=6,true)
 const before={drops:g.count('seed'),time:b.time,slot:b.slot}
 g.tick()
 assert.match(g.cue,/^第二幕 霜期/)
 // Presses during the curtain are ignored and the sunlight clock stands still.
 for(const key of ['action','right','alt','up'])g.press(key)
 g.wait(.7)
 assert.equal(g.count('seed'),before.drops)
 assert.equal(board(g).slot,before.slot)
 assert.equal(board(g).time,before.time)
 assert.equal(board(g).busy,true)
 g.wait(.5)
 assert.equal(board(g).busy,false)
 assert.match(g.stats,/^霜期 0\/27　/)
 g.press('action');g.tick()
 assert.equal(g.count('seed'),before.drops+1)
 // The act bonus adds 12 seconds once.
 const quick=run('bloom','arcade',60,1.6,SEED)
 let last=95,jump=0
 bloomRoute(quick,{until:(g,b)=>{jump=Math.max(jump,b.time-last);last=b.time;return b.act===1}})
 assert.ok(jump>=12&&jump<=14,'time jumped by '+jump)
})

test('bloom · each season adds its own seed to the bag and the opening season adds none',()=>{
 const g=run('bloom','arcade',60,1.6,SEED)
 const supplied=[]
 let previous=-1,act=0
 const watch=(g,b)=>{
   if(b.act!==act){act=b.act;previous=-1}
   const drops=g.count('seed')
   if(drops!==previous&&!b.busy){previous=drops;(supplied[act]??=[]).push(seedOf(g,'Next seed'))}
   return false
 }
 bloomRoute(g,{until:watch})
 assert.equal(g.result[3],true)
 const has=(n,kind)=>supplied[n].includes(kind)
 assert.deepEqual([has(0,WILD),has(0,BOMB)],[false,false])
 assert.deepEqual([has(1,WILD),has(1,BOMB)],[true,false])
 assert.deepEqual([has(2,WILD),has(2,BOMB)],[true,true])
 assert.equal(has(3,BOMB),true)
 assert.ok(supplied.flat().every(kind=>kind>=0&&kind<=BOMB))
 assert.ok(facts(g).bombed>0&&facts(g).thawed>0&&facts(g).ash>0)
 // Practice never hands out a bomb.
 const easy=run('bloom','practice',60,1.6,SEED)
 bloomRoute(easy,{until:g=>{assert.notEqual(seedOf(g,'Current seed'),BOMB);return false}})
 assert.equal(facts(easy).bombed,0)
})

test('bloom · streak and ring relay multiply a bloom, a dud seed resets the streak',()=>{
 assert.deepEqual([1,2,5,9,30].map(multiplier),[1,1.25,2,3,3])
 const g=run('bloom','arcade',60,1.6,SEED)
 g.press('up');g.press('action');g.tick()
 assert.deepEqual([board(g).score,board(g).streak],[300,1])
 // Same ring again: streak two, no relay.
 const same=run('bloom','arcade',60,1.6,SEED)
 same.press('up');same.press('action');same.tick()
 for(let i=0;i<2;i++)same.press('right')
 same.press('action');same.tick()
 assert.deepEqual([board(same).score,board(same).streak,board(same).time>95],[300+3*100*1.25,2,false])
 assert.doesNotMatch(same.cue,/雙環/)
 // Other ring: the relay doubles it and adds sunlight.
 g.press('down');g.press('right');g.press('action');g.tick()
 assert.deepEqual([board(g).score,board(g).streak],[300+3*100*1.25*2,2])
 assert.ok(board(g).time>96.9)
 assert.equal(g.count('relay'),1)
 assert.match(g.stats,/連開 2$/)
 // A seed that blooms nothing breaks the streak and the next bloom starts over.
 g.press('alt');g.press('action');g.tick()
 assert.deepEqual([board(g).score,board(g).streak],[1050,0])
 assert.doesNotMatch(g.stats,/連開/)
})

test('bloom · a full column refuses the seed, costs time above practice and breaks the streak',()=>{
 for(const [d,mode] of modes.entries()){
   const g=run('bloom',mode,60,1.6,SEED)
   g.press('up');g.press('action');g.tick()
   g.press('down')
   let guard=0
   while(board(g).rings[1][0].length<6&&guard++<8){g.press('action');g.tick()}
   assert.equal(board(g).rings[1][0].length,6)
   const {time,score}=board(g),count=stones(g),drops=g.count('seed')
   g.press('action');g.tick()
   assert.equal(stones(g),count)
   assert.equal(g.count('seed'),drops)
   assert.equal(g.count('empty'),1)
   assert.equal(board(g).score,score)
   assert.equal(board(g).streak,0)
   assert.ok(Math.abs(time-board(g).time-programmes[d].penalty)<.05)
   assert.match(g.cue,d?/^滿柱 −3 秒，請換位$/:/^滿柱，請換位$/)
   assert.equal(g.scene.getObjectByName('Landing').material.color.getHex(),0xff5544)
   g.press('right');g.press('action');g.tick()
   assert.equal(g.count('seed'),drops+1)
 }
})

test('bloom · the finale opens only when every golden bud column blooms',()=>{
 for(const [d,mode] of modes.entries()){
   const g=run('bloom',mode,60,1.6,SEED)
   season(g,'盛開')
   const {buds,rings}=board(g),need=programmes[d].acts.at(-1).need
   assert.equal(buds.length,[2,4,6][d])
   assert.ok(buds.every(b=>b.left===need))
   assert.match(g.stats,new RegExp('^盛開 0/'+buds.length+'　'))
   assert.ok(buds.every(b=>rings[b.ring][b.slot].length===2*need))
   // A seed on a plain column opens nothing, and the run cannot end before the last bud.
   const layer=board(g).ring,kind=seedOf(g,'Current seed')
   const plain=[0,1,2,3,4,5,6,7].find(j=>{
     const trial=rings[layer].map(col=>col.map(c=>({color:c.color,locked:c.locked})))
     const touched=resolve(trial,j,kind).columns
     return !buds.some(b=>b.ring===layer&&(b.slot===j||touched.has(b.slot)))
   })
   assert.notEqual(plain,undefined)
   while(board(g).slot!==plain)g.press('right')
   const drops=g.count('seed')
   g.press('action');g.tick()
   assert.equal(g.count('seed'),drops+1)
   assert.ok(buds.every(b=>b.left===need))
   assert.equal(g.count('gate'),0)
   bloomRoute(g,{until:(g,b)=>{
     const open=b.buds.filter(bud=>!bud.left).length
     assert.equal(open,g.count('gate'))
     assert.equal(!!g.result,false)
     assert.match(g.stats,new RegExp('^盛開 '+open+'/'))
     return false
   }})
   assert.equal(g.result[0],'溫室盛開')
   assert.equal(facts(g).buds,buds.length)
   assert.ok(board(g).buds.every(b=>b.left===0))
   assert.equal(g.count('gate'),buds.length)
 }
 // Expert buds need two blooms each.
 const g=run('bloom','expert',60,1.6,SEED)
 season(g,'盛開')
 const bud=board(g).buds[0]
 let opened=[]
 bloomRoute(g,{until:()=>{if(opened.at(-1)!==bud.left)opened.push(bud.left);return false}})
 assert.deepEqual(opened,[2,1,0])
})

test('bloom · the finish reports verifiable facts for all three difficulties',()=>{
 for(const [d,mode] of modes.entries()){
   const g=play(mode),f=facts(g)
   assert.equal(g.result[3],true)
   assert.equal(g.result.length,5)
   assert.ok(Object.values(f).every(v=>typeof v==='boolean'||Number.isFinite(v)),JSON.stringify(f))
   assert.equal(f.acts,programmes[d].acts.length)
   assert.equal(f.buds,[2,4,6][d])
   assert.equal(f.score,g.result[2])
   assert.equal(f.score,Math.round(f.score))
   assert.equal(f.drops,g.count('seed'))
   assert.equal(f.relays,g.count('relay'))
   assert.deepEqual([f.full,f.auto,f.perfect],[0,0,true])
   assert.ok(f.blooms>=programmes[d].acts.slice(0,-1).reduce((n,a)=>n+a.quota,0))
   assert.ok(Math.abs(f.time-g.time)<.06)
   assert.ok(f.timeLeft>0&&f.maxStreak>=6&&f.maxChain>=(d?3:1))
   assert.equal(f.ash>0,d>0)
   assert.equal(f.bombed>0,d>0)
 }
})

test('bloom · five feats judge the facts, and scripted runs earn them',()=>{
 const {feats}=crystal
 assert.equal(feats.length,5)
 assert.equal(new Set(feats.map(f=>f.id)).size,5)
 assert.ok(feats.every(f=>/^[a-z]+(-[a-z]+)*$/.test(f.id)&&f.name&&f.hint))
 const by=id=>feats.find(f=>f.id===id).test
 const win=mode=>({won:true,score:1,mode})
 assert.equal(by('triple-chain')({maxChain:3},win('arcade')),true)
 assert.equal(by('triple-chain')({maxChain:2},win('arcade')),false)
 assert.equal(by('streak-six')({maxStreak:6},win('practice')),true)
 assert.equal(by('streak-six')({maxStreak:5},win('expert')),false)
 assert.equal(by('relay-five')({relays:5},win('practice')),true)
 assert.equal(by('relay-five')({relays:4},win('practice')),false)
 assert.equal(by('relay-five')({relays:9},{...win('arcade'),won:false}),false)
 assert.equal(by('tidy-garden')({full:0,auto:0},win('arcade')),true)
 assert.equal(by('tidy-garden')({full:0,auto:0},win('practice')),false)
 assert.equal(by('tidy-garden')({full:1,auto:0},win('expert')),false)
 assert.equal(by('tidy-garden')({full:0,auto:1},win('expert')),false)
 assert.equal(by('winter-bloom')({ash:10},win('expert')),true)
 assert.equal(by('winter-bloom')({ash:10},win('arcade')),false)
 assert.equal(by('winter-bloom')({ash:9},win('expert')),false)
 const earned=(g,mode)=>feats.filter(f=>f.test(facts(g),{won:g.result[3],score:g.result[2],mode})).map(f=>f.id)
 assert.deepEqual(earned(play('practice'),'practice'),['streak-six','relay-five'])
 assert.deepEqual(earned(play('arcade'),'arcade'),['triple-chain','streak-six','relay-five','tidy-garden'])
 assert.deepEqual(earned(play('expert'),'expert'),feats.map(f=>f.id))
})

test('bloom · medals rise, gold needs an unbroken streak and a careless run still medals',()=>{
 for(const mode of modes){
   const [bronze,silver,gold]=crystal.medals[mode]
   assert.ok(0<bronze&&bronze<silver&&silver<gold)
   const clean=play(mode),loose=play(mode,{waste:3})
   assert.ok(clean.result[2]>=gold,mode+' streak route '+clean.result[2])
   assert.equal(loose.result[3],true)
   assert.ok(facts(loose).maxStreak<6)
   assert.ok(loose.result[2]>=bronze&&loose.result[2]<gold,mode+' careless route '+loose.result[2])
 }
})

test('bloom · the planner clears practice and arcade on other seeds too',()=>{
 for(const seed of [7,101,5587])for(const mode of ['practice','arcade']){
   const g=play(mode,{},seed)
   assert.equal(g.result?.[3],true,mode+' seed '+seed+' '+g.stats)
   assert.ok(g.time<170)
 }
})

test('bloom · clear times separate the three difficulties and the HUD stays within four columns',()=>{
 const times=modes.map(mode=>{
   const g=run('bloom',mode,60,1.6,SEED),tick=g.tick
   g.tick=(...a)=>{
     tick(...a)
     assert.ok(g.stats.split('　').length<=4,g.stats)
     assert.ok(!/\p{Extended_Pictographic}/u.test(g.stats+g.cue))
   }
   bloomRoute(g)
   return g.time
 })
 assert.ok(times[0]>25&&times[2]<170,times.join())
 assert.ok(times[1]-times[0]>8&&times[2]-times[1]>15,times.join())
})

test('bloom · without input the greenhouse loses its light on every difficulty',()=>{
 for(const [d,mode] of modes.entries()){
   const g=run('bloom',mode,60,1.6,SEED)
   g.wait(165)
   assert.equal(g.result?.[3],false,mode+' '+g.stats)
   assert.equal(g.result[0],'日照結束')
   const f=facts(g)
   assert.equal(f.acts,0)
   assert.ok(f.auto>=4&&f.full>0)
   assert.equal(f.perfect,false)
   assert.equal(f.timeLeft,0)
   assert.ok(g.time<=programmes[d].time+1)
 }
})

test('bloom · resetting twice clears every season, bud and streak',()=>{
 const g=run('bloom','expert',60,1.6,SEED)
 season(g,'盛開')
 g.press('action');g.wait(.4)
 assert.equal(board(g).buds.length,6)
 const count=()=>{let n=0;g.scene.traverse(()=>n++);return n}
 g.session.reset();g.session.reset()
 g.time=0;g.result=null;g.sounds.length=0
 const fresh=run('bloom','expert',60,1.6,SEED)
 let total=0
 fresh.scene.traverse(()=>total++)
 assert.equal(count(),total)
 g.tick();fresh.tick()
 assert.equal(g.stats,fresh.stats)
 assert.equal(g.stats,'萌芽 0/24　外環 1/8　76s')
 assert.equal(g.cue,fresh.cue)
 assert.ok(g.camera.position.distanceTo(fresh.camera.position)<1e-9)
 const b=board(g)
 assert.deepEqual([b.act,b.streak,b.score,b.buds.length,b.busy],[0,0,0,0,false])
 const colours=h=>board(h).rings.map(ring=>ring.map(col=>col.map(c=>c.color+(c.locked?10:0)).join('')).join('|')).join('/')
 assert.equal(colours(g),colours(fresh))
 assert.deepEqual([seedOf(g,'Current seed'),seedOf(g,'Next seed')],[0,2])
 // The cabinet keeps one session and only changes the difficulty between runs.
 // The bag keeps drawing from the same generator, so compare structure, not score.
 g.mode='practice';g.session.reset();g.time=0;g.result=null;g.sounds.length=0
 g.tick()
 assert.equal(g.stats,'萌芽 0/21　外環 1/8　120s')
 bloomRoute(g)
 assert.equal(g.result[3],true)
 assert.deepEqual([facts(g).acts,facts(g).buds,facts(g).bombed,facts(g).ash],[4,2,0,0])
 assert.equal(count(),total)
})
