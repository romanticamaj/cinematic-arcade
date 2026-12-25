import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tierFor,judge,merge,sanitize,award,read,standing,nextGoal,blank,ranks} from './arcade/merit.js'

const game={medals:{practice:[100,200,300],arcade:[500,900,1400],expert:[800,1500,2600]},feats:[
 {id:'clean',name:'毫髮無傷',hint:'',test:(f,r)=>r.won&&f.damage===0},
 {id:'expert-only',name:'挑戰',hint:'',test:(f,r)=>r.won&&r.mode==='expert'},
 {id:'throws',name:'壞判定',hint:'',test:()=>{throw Error('bad')}},
 {id:'truthy',name:'非布林',hint:'',test:()=>1}
]}
const memory=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),m}}

test('medal tier follows ascending thresholds and ignores bad scores',()=>{
 assert.equal(tierFor([500,900,1400],499),-1)
 assert.equal(tierFor([500,900,1400],500),0)
 assert.equal(tierFor([500,900,1400],1399),1)
 assert.equal(tierFor([500,900,1400],99999),2)
 assert.equal(tierFor(undefined,900),-1)
 assert.equal(tierFor([1,2,3],NaN),-1)
})
test('a lost run earns no medal, an endless game earns on score alone',()=>{
 assert.equal(judge(game,{won:false,score:5000,mode:'arcade'}).tier,-1)
 assert.equal(judge({...game,endless:true},{won:false,score:950,mode:'arcade'}).tier,1)
 assert.equal(judge(game,{won:true,score:950,mode:'arcade'}).tier,1)
 assert.equal(judge(game,{won:true,score:950,mode:'expert'}).tier,0)
})
test('feats need a strict true and a throwing test never awards',()=>{
 assert.deepEqual(judge(game,{won:true,score:1,mode:'expert'},{damage:0}).feats,['clean','expert-only'])
 assert.deepEqual(judge(game,{won:true,score:1,mode:'arcade'},{damage:2}).feats,[])
 assert.deepEqual(judge(game,{won:true,score:1,mode:'arcade'},undefined).feats,[])
})
test('records only grow',()=>{
 let state=blank()
 let r=merge(state,{won:true,score:950,mode:'arcade'},{tier:1,feats:['clean']})
 assert.equal(r.upgraded,true);assert.deepEqual(r.fresh,['clean'])
 r=merge(r.next,{won:false,score:10,mode:'arcade'},{tier:-1,feats:[]})
 assert.equal(r.upgraded,false);assert.equal(r.next.medals.arcade,1);assert.deepEqual(r.next.feats,['clean'])
 assert.equal(r.next.plays,2);assert.equal(r.next.wins,1)
 r=merge(r.next,{won:true,score:600,mode:'arcade'},{tier:0,feats:['clean']})
 assert.equal(r.next.medals.arcade,1);assert.deepEqual(r.fresh,[])
 r=merge(r.next,{won:true,score:9000,mode:'expert'},{tier:2,feats:['expert-only']})
 assert.deepEqual(r.next.medals,{arcade:1,expert:2})
})
test('corrupt or hostile storage is reduced to known values',()=>{
 assert.deepEqual(sanitize(null,game),blank())
 assert.deepEqual(sanitize('x',game),blank())
 const dirty={medals:{arcade:7,expert:2,nope:1,practice:1.5},feats:['clean','clean','<img>',5,'ghost'],plays:-3,wins:'9',__proto__:{evil:1}}
 assert.deepEqual(sanitize(dirty,game),{medals:{expert:2},feats:['clean'],plays:0,wins:0})
 const store=memory();store.setItem('arcade.merit.g','{not json')
 assert.deepEqual(read('g',game,store),blank())
})
test('award persists per game and survives a blocked store',()=>{
 const store=memory()
 let a=award('g',game,{won:true,score:1500,mode:'arcade'},{damage:0},store)
 assert.equal(a.tier,2);assert.equal(a.upgraded,true);assert.deepEqual(a.fresh,['clean'])
 a=award('g',game,{won:true,score:1500,mode:'arcade'},{damage:0},store)
 assert.equal(a.upgraded,false);assert.deepEqual(a.fresh,[])
 assert.equal(read('g',game,store).plays,2)
 assert.deepEqual(read('other',game,store),blank())
 const blocked={getItem(){throw Error('denied')},setItem(){throw Error('denied')}}
 assert.equal(award('g',game,{won:true,score:1500,mode:'arcade'},{damage:0},blocked).tier,2)
})
test('standing counts medal steps and feats toward a rank',()=>{
 const catalog=[{id:'a',feats:game.feats},{id:'b',feats:game.feats}]
 const empty=standing(catalog,{})
 assert.equal(empty.points,0);assert.equal(empty.max,2*(9+4));assert.equal(empty.rank,ranks[0][1]);assert.equal(empty.next.need,ranks[1][0])
 const some=standing(catalog,{a:{medals:{arcade:2,expert:0},feats:['clean']},b:{medals:{practice:1},feats:['ghost']}})
 assert.equal(some.points,3+1+1+2);assert.deepEqual(some.medals,[1,1,1]);assert.equal(some.feats,1);assert.equal(some.featTotal,8)
})
test('next goal names the following medal and stops at gold',()=>{
 assert.deepEqual(nextGoal([5,9,14],-1),{tier:0,name:'銅章',score:5})
 assert.deepEqual(nextGoal([5,9,14],1),{tier:2,name:'金章',score:14})
 assert.equal(nextGoal([5,9,14],2),null)
 assert.equal(nextGoal(undefined,0),null)
})
