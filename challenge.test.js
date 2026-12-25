import {test} from 'node:test'
import assert from 'node:assert/strict'
import {seal,unseal,link,signature,duel,caption,daily,dayKey,dayNumber,streak,logDay,baseUrl,site,pageFor,maxName} from './arcade/challenge.js'
import {modes} from './arcade/pace.js'

const order=['sunward','drift','starfall','night-shift','tideway','echo','prism','bloom','redline-orbit','cloudline']
test('a sealed score round-trips for every game, mode and edge score',()=>{
 for(const game of order)for(const mode of modes)for(const score of [0,1,35,36,4900,99999999]){
   const token=seal(game,{mode,score,name:'小明 Gary'})
   assert.match(token,/^[\w-]+\.[0-9a-z]{5}$/)
   assert.deepEqual(unseal(game,token),{mode,score,name:'小明 Gary'})
 }
})
test('tokens are URL safe without escaping',()=>{
 const token=seal('echo',{mode:'expert',score:123456,name:'林？＋／=&#'})
 assert.equal(encodeURIComponent(token),token)
 assert.deepEqual(unseal('echo',new URL(link('echo',token)).searchParams.get('vs')),{mode:'expert',score:123456,name:'林？＋／=#'})
})
test('rejects impossible scores and unknown modes',()=>{
 for(const score of [-1,1.5,NaN,Infinity,1e8,'12'])assert.equal(seal('echo',{mode:'arcade',score}),null)
 assert.equal(seal('echo',{mode:'god',score:10}),null)
})
test('a mangled, edited or transplanted token does not open',()=>{
 const token=seal('echo',{mode:'arcade',score:4200,name:'A'})
 assert.equal(unseal('prism',token),null)
 const [body,sum]=token.split('.')
 assert.equal(unseal('echo',body),null)
 assert.equal(unseal('echo',body+'.'+sum+'.x'),null)
 assert.equal(unseal('echo',body.slice(0,-1)+(body.at(-1)==='A'?'B':'A')+'.'+sum),null)
 assert.equal(unseal('echo',body+'.'+'00000'),null)
 for(const bad of [null,undefined,42,'','.','a.b','%%%.abcde','x'.repeat(121)])assert.equal(unseal('echo',bad),null)
})
test('a name is capped, trimmed and stripped of markup and direction overrides',()=>{
 assert.equal(signature('  <script>alert(1)</script>  '),'scriptalert(')
 assert.equal([...signature('一二三四五六七八九十甲乙丙丁')].length,maxName)
 assert.equal(signature('a\u202eb\u0000c\n'),'abc')
 assert.equal(signature('"Tom" & `Li`'),'Tom  Li')
 assert.equal(signature(7),'')
 assert.equal(unseal('echo',seal('echo',{mode:'arcade',score:1,name:'<b>x</b>'})).name,'bx/b')
})
test('links point at the right page and fall back to the public site',()=>{
 assert.equal(pageFor('starfall'),'starfall.html')
 assert.equal(link('starfall','t.abcde'),site+'starfall.html?vs=t.abcde')
 assert.equal(link('night-shift','t.abcde','http://x/y/'),'http://x/y/cabinet.html?game=night-shift&vs=t.abcde')
 assert.equal(baseUrl({protocol:'file:',origin:'null',pathname:'/C:/a/Starfall.html'}),site)
 assert.equal(baseUrl({protocol:'https:',origin:'https://h.io',pathname:'/arcade/cabinet.html'}),'https://h.io/arcade/')
 assert.equal(baseUrl(undefined),site)
})
test('duel reports win, tie and shortfall',()=>{
 assert.deepEqual(duel({score:100},130),{beaten:true,tied:false,margin:30})
 assert.deepEqual(duel({score:100},100),{beaten:false,tied:true,margin:0})
 assert.deepEqual(duel({score:100},40),{beaten:false,tied:false,margin:-60})
 assert.equal(duel(null,40),null)
 assert.equal(duel({score:1},NaN),null)
})
test('caption states the outcome plainly in each case',()=>{
 const base={title:'Echo Rally',score:12340,mode:'expert'}
 assert.match(caption({...base,name:'小明',tier:2,won:true}),/^小明 在《Echo Rally》挑戰模式拿下 12,340 分，獲得金章。\n換你來挑戰。$/)
 assert.match(caption({...base,tier:-1,won:false}),/我在.*還沒過關/)
 assert.doesNotMatch(caption({...base,tier:-1,won:true}),/還沒過關|獲得/)
 const rival={name:'阿華',score:10000}
 assert.match(caption({...base,tier:0,won:true,rival,result:duel(rival,12340)}),/超過阿華的 10,000 分，領先 2,340 分。/)
 assert.match(caption({...base,score:9000,tier:0,won:true,rival,result:duel(rival,9000)}),/距離阿華的 10,000 分還差 1,000 分。/)
 assert.match(caption({...base,score:10000,tier:0,won:true,rival:{name:'',score:10000},result:duel(rival,10000)}),/和挑戰書的 10,000 分打成平手。/)
 assert.match(caption({...base,tier:0,won:true,day:'2026-12-25'}),/2026-12-25 今日展品。/)
 assert.doesNotMatch(caption({...base,name:'<i>',tier:0,won:true}),/[<>]/)
})
test('the daily exhibit is stable within a day and covers every game',()=>{
 assert.equal(dayKey(new Date(2026,11,5,23,59)),'2026-12-05')
 assert.equal(dayNumber('2026-12-26')-dayNumber('2026-12-25'),1)
 assert.equal(dayNumber('2027-01-01')-dayNumber('2026-12-31'),1)
 assert.deepEqual(daily(order,'2026-12-25'),daily(order,'2026-12-25'))
 const seen=new Set(),combos=new Set()
 for(let d=1;d<=30;d++){
   const pick=daily(order,'2026-11-'+String(d).padStart(2,'0'))
   assert.ok(order.includes(pick.game));assert.ok(['arcade','expert'].includes(pick.mode))
   seen.add(pick.game);combos.add(pick.game+pick.mode)
 }
 assert.equal(seen.size,10);assert.equal(combos.size,20)
 const a=daily(order,'2026-12-25'),b=daily(order,'2026-12-26')
 assert.notEqual(a.game,b.game)
})
test('streak counts consecutive days and forgives an unplayed today',()=>{
 assert.equal(streak([],'2026-12-25'),0)
 assert.equal(streak(['2026-12-25'],'2026-12-25'),1)
 assert.equal(streak(['2026-12-23','2026-12-24'],'2026-12-25'),2)
 assert.equal(streak(['2026-12-22','2026-12-23'],'2026-12-25'),0)
 assert.equal(streak(['2026-12-30','2026-12-31','2027-01-01'],'2027-01-01'),3)
 assert.equal(streak(['2026-12-25','2026-12-25','junk',null],'2026-12-25'),1)
})
test('the daily log keeps the best score per day and drops junk',()=>{
 let log=logDay(null,'2026-12-25',300)
 log=logDay(log,'2026-12-25',120)
 log=logDay(log,'2026-12-26',50)
 assert.deepEqual(log,{days:['2026-12-25','2026-12-26'],best:{'2026-12-25':300,'2026-12-26':50}})
 assert.deepEqual(logDay({days:['x',3,'2026-01-01'],best:{x:9,'2026-01-01':4}},'2026-01-02',NaN),{days:['2026-01-01','2026-01-02'],best:{'2026-01-01':4}})
 let long=null
 for(let i=0;i<500;i++)long=logDay(long,dayKey(new Date(2026,0,1+i)),i)
 assert.ok(long.days.length<=401);assert.equal(streak(long.days,long.days.at(-1)),401);assert.equal(Object.keys(long.best).length,long.days.length)
})
