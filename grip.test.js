import {test} from 'node:test'
import assert from 'node:assert/strict'
import {normalize,load,save,buzz,pulseFor,pulses,nearest,anchor,apply,sizes,defaults,awake} from './arcade/grip.js'

const memory=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))}}
test('preferences fall back to defaults field by field',()=>{
 assert.deepEqual(normalize(null),defaults)
 assert.deepEqual(normalize({hand:'left',size:'l',haptics:false,reach:false}),{hand:'left',size:'l',haptics:false,reach:false})
 assert.deepEqual(normalize({hand:'both',size:'xxl',haptics:0,reach:'no'}),{hand:'right',size:'m',haptics:true,reach:true})
 assert.deepEqual(normalize({size:'toString'}).size,'m')
})
test('preferences persist, and a blocked or corrupt store still plays',()=>{
 const store=memory()
 assert.deepEqual(load(store),defaults)
 save({hand:'left',size:'s',haptics:false},store)
 assert.deepEqual(load(store),{hand:'left',size:'s',haptics:false,reach:true})
 store.setItem('arcade.grip','{{')
 assert.deepEqual(load(store),defaults)
 const blocked={getItem(){throw Error()},setItem(){throw Error()}}
 assert.deepEqual(load(blocked),defaults)
 assert.deepEqual(save({hand:'left'},blocked).hand,'left')
})
test('haptics respect the switch, device support and unknown pulses',()=>{
 const calls=[],nav={vibrate:p=>{calls.push(p);return true}}
 assert.equal(buzz('tap',{haptics:true},nav),true)
 assert.equal(buzz('tap',{haptics:false},nav),false)
 assert.equal(buzz('nope',{haptics:true},nav),false)
 assert.equal(buzz('tap',{haptics:true},{}),false)
 assert.equal(buzz('tap',{haptics:true},{vibrate(){throw Error('gesture required')}}),false)
 assert.deepEqual(calls,[pulses.tap])
 for(const p of Object.values(pulses))assert.ok([].concat(p).reduce((a,b)=>a+b,0)<=200,'pulse stays under a fifth of a second')
})
test('game sounds map to a hurt or reward pulse, most stay silent',()=>{
 assert.equal(pulseFor('damage'),'hurt');assert.equal(pulseFor('blocked'),'hurt')
 assert.equal(pulseFor('gold'),'hit');assert.equal(pulseFor('exact'),'hit')
 assert.equal(pulseFor('step'),null);assert.equal(pulseFor(undefined),null)
})
test('a near miss resolves to the closest key within the slop only',()=>{
 const a={key:'a',rect:{left:100,top:100,right:150,bottom:150}},b={key:'b',rect:{left:160,top:100,right:210,bottom:150}}
 assert.equal(nearest(125,125,[a,b]).key,'a')
 assert.equal(nearest(154,125,[a,b]).key,'a')
 assert.equal(nearest(156,125,[a,b]).key,'b')
 assert.equal(nearest(125,165,[a,b]).key,'a')
 assert.equal(nearest(125,169,[a,b]),null)
 assert.equal(nearest(90,90,[a,b],10),null)
 assert.equal(nearest(90,90,[a,b],15).key,'a')
 assert.equal(nearest(0,0,[]),null)
})
test('a floating stick is anchored fully inside its zone',()=>{
 const zone={left:0,top:400,right:300,bottom:800}
 assert.deepEqual(anchor(150,600,60,zone),{x:150,y:600})
 assert.deepEqual(anchor(5,795,60,zone),{x:60,y:740})
 assert.deepEqual(anchor(999,0,60,zone),{x:240,y:460})
 assert.deepEqual(anchor(50,50,60,{left:0,top:0,right:80,bottom:80}),{x:60,y:60})
})
test('applying preferences marks the deck and scales the keys',()=>{
 const root={dataset:{}},props={},body={dataset:{},style:{setProperty:(k,v)=>props[k]=v}}
 apply(normalize({hand:'left',size:'l'}),root,body)
 assert.deepEqual(root.dataset,{hand:'left',size:'l'})
 assert.equal(body.dataset.hand,'left');assert.equal(props['--grip'],String(sizes.l))
 assert.ok(sizes.s<1&&sizes.l>1&&sizes.m===1)
})
test('wake lock is requested once, released, and failure is tolerated',async()=>{
 let requested=0,released=0
 const nav={wakeLock:{request:async()=>{requested++;return {release:async()=>{released++}}}}}
 assert.equal(await awake(true,nav),true)
 assert.equal(await awake(true,nav),true)
 assert.equal(requested,1)
 assert.equal(await awake(false,nav),false)
 assert.equal(released,1)
 assert.equal(await awake(true,{wakeLock:{request:async()=>{throw Error('denied')}}}),false)
 assert.equal(await awake(true,{}),false)
})

test('a release that arrives while the wake lock is still being requested wins',async()=>{
 let released=0,held=0
 const nav={wakeLock:{request:()=>new Promise(done=>setTimeout(()=>{held++;done({release:async()=>{released++},addEventListener(){}})},5))}}
 const on=awake(true,nav),off=awake(false,nav)
 assert.equal(await on,false);assert.equal(await off,false)
 assert.equal(held,1);assert.equal(released,1)
 assert.equal(await awake(true,nav),true)
 assert.equal(await awake(false,nav),false)
 assert.equal(released,2)
})
