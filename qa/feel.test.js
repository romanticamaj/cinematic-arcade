import {test} from 'node:test'
import assert from 'node:assert/strict'
import {games,run} from './arcade.mjs'
import {clearRoute} from './routes.mjs'
import {Inputs} from '../arcade/inputs.js'
import {stepRepeat} from '../arcade/repeat.js'
import {modes} from '../arcade/pace.js'
import {seeds} from '../games/crystal.js'
import {random,T} from '../games/stage.js'
import {Pilot,incoming} from '../public/pilot.js'
import {flightCamera,baseFov} from '../public/flight-camera.js'
import {lineHint} from '../games/tidal.js'

test('reversing direction between samples cancels the old tap, not another held finger',()=>{
 const input=new Inputs()
 input.down(9,'action')
 input.down(1,'left');input.up(1);input.down(2,'right')
 assert.deepEqual([...input.sample(.01)],['action','right'])
 input.down(1,'left')
 assert.deepEqual([...input.sample(.01)],['action','right','left'])
})
test('repeat cadence is stable on both pad and keyboard, never repeating ring selection or freeze',()=>{
 for(const fps of [30,60,120]){
   for(const id of ['bloom','tideway']){
     const events=[],repeat=stepRepeat(games[id],key=>events.push(key))
     repeat.start('right')
     for(let i=0;i<fps;i++)repeat.tick(1/fps,()=>true)
     assert.equal(events.length,id==='bloom'?7:4)
     repeat.reset()
     repeat.start(id==='bloom'?'up':'action')
     repeat.tick(.6,()=>true)
     assert.ok(events.every(key=>key==='right'))
     repeat.start('left');repeat.tick(.1,()=>false);repeat.tick(.6,()=>true)
     assert.ok(!events.includes('left'))
   }
 }
})
for(const id of Object.keys(games)){
 test(id+' · idle cannot win and a reset clears the previous run',()=>{
   const g=run(id,'arcade',30)
   g.wait(112)
   if(id==='echo')assert.equal(g.cue,'發球')
   else assert.equal(g.result?.[3],false,g.stats)
   const fresh=run(id,'arcade',30)
   g.session.reset();g.time=0;g.result=null;g.tick();fresh.tick()
   assert.equal(g.stats,fresh.stats)
   assert.equal(g.cue,fresh.cue)
   assert.ok(g.camera.position.distanceTo(fresh.camera.position)<.0001)
 })
}

test('Sunward · both parked steering positions miss the two inner gates',()=>{
 for(const direction of ['left','right']){
   const g=run('sunward');g.wait(80,[direction])
   assert.equal(g.result[3],false)
   assert.equal(g.count('gold')+g.count('cyan'),1)
   assert.equal(g.result[0],'過門數不足')
 }
 assert.deepEqual([-6,0,6].map(lineHint),['左修','保持','右修'])
})
test('Sunward · practice permits a single gate, not a stationary run',()=>{
 const g=run('sunward','practice')
 g.wait(80,['right'])
 assert.ok(g.result[3]);assert.equal(g.count('gold'),1)
 const idle=run('sunward','practice')
 idle.wait(80)
 assert.equal(idle.result[3],false)
})
test('Drift · holding a single cable cannot harvest the entire route',()=>{
 for(const mode of modes){
   const g=run('drift',mode)
   g.wait(80,['action'])
   assert.equal(g.count('link'),1)
   assert.equal(g.count('unlink'),1)
   assert.equal(g.result[3],false)
 }
})
test('Drift · easing the vertical stick reduces climb and still permits steering',()=>{
 const fly=strength=>{
   const g=run('drift')
   g.session.liftStrength=strength;g.wait(.4,['right','up'])
   return g.scene.getObjectByName('Winch').position
 }
 const soft=fly(.25),hard=fly(1)
 assert.ok(soft.x>0&&soft.x===hard.x)
 assert.ok(Math.abs(soft.y*4-hard.y)<1e-6)
})
test('Bloom · left and right rotations through five seams can place a seed',()=>{
 for(const direction of ['left','right']){
   const g=run('bloom')
   g.press('up')
   for(let i=0;i<40;i++){g.press(direction);g.wait(.09)}
   g.press('action');g.tick()
   assert.match(g.stats,/3\/24.*1\/8/)
 }
})
test('Bloom · bags are balanced, and the same strategy can clear five distinct seeds',()=>{
 for(const seed of [1,101,1024,5587,9301]){
   const get=seeds(random(seed))
   for(let i=0;i<50;i++)assert.equal(new Set(Array.from({length:4},get)).size,4)
   assert.ok(clearRoute('bloom','expert',60,seed).result?.[3])
 }
})
test('Bloom · full column indicates the penalty and accepts a subsequent change of slot',()=>{
 const g=run('bloom')
 for(let i=0;i<12&&!g.feedback&&!g.cue.includes('滿柱');i++){g.press('action');g.tick()}
 assert.match(g.cue,/滿柱/)
 g.press('right');g.press('action');g.tick()
 assert.doesNotMatch(g.cue,/滿柱/)
})
test('Prism · buffer fires exactly once after rotating and switching layer together',()=>{
 const g=run('prism')
 g.press('right');g.press('alt');g.press('action')
 assert.equal(g.count('shell'),0)
 g.wait(.3)
 assert.equal(g.count('shell'),1);assert.equal(g.cue,'再次發球')
 g.press('action');g.wait(.4)
 assert.equal(g.count('core'),1)
})
test('Prism · pausing or choosing another panel cancels the queued shot',()=>{
 for(const cancel of [g=>g.session.cancelInput(),g=>g.press('left')]){
   const g=run('prism')
   g.press('right');g.press('action');cancel(g);g.wait(.52)
   assert.equal(g.count('shell'),0)
 }
})
test('Echo · returning targets tell the direction and require a real catch',()=>{
 for(const mode of modes){
   const g=run('echo',mode)
   g.press('action');g.wait(1.6)
   assert.match(g.cue,/左推/)
   g.wait(2)
   assert.ok(g.count('damage')===1)
   assert.match(g.cue,/漏接/)
 }
})
test('Tideway · a landing symbol predicts the first lane across 60 different departure times',()=>{
 for(const fps of [30,60,120]){
   const g=run('tideway','arcade',fps)
   const preview=g.scene.getObjectByName('Next landing')
   for(let i=1;i<=20;i++){
     g.session.reset();g.wait(i*.16)
     const safe=preview.children[0].visible
     const before=g.count('damage')
     g.press('up')
     for(let j=0;j<Math.ceil(.17*fps);j++)g.tick()
     assert.equal(g.count('damage')===before,safe,'departure '+i+' @ '+fps)
   }
 }
})
test('Night Shift · pushing into a wall leaves the next turn available immediately',()=>{
 const g=run('night-shift')
 g.press('left');g.tick();g.press('right');g.tick()
 assert.equal(g.count('foot'),1)
 g.wait(.18)
 g.press('right');g.tick()
 assert.match(g.stats,/核心 1\/7/)
})
test('Redline · repeated unopposed jabs trigger defence and cannot win',()=>{
 const g=run('redline-orbit')
 while(!g.result&&g.time<45){g.press('hit');g.wait(.36,['hit'])}
 assert.ok(g.count('guard')>0)
 assert.equal(g.result[3],false)
})
test('Redline · there is a measurable reaction interval for each difficulty',()=>{
 const durations=modes.map(mode=>{
   const g=run('redline-orbit',mode,120)
   while(!/現在/.test(g.cue)&&g.time<2)g.tick()
   const start=g.time
   while(/現在/.test(g.cue)&&g.time<2.5)g.tick()
   return g.time-start
 })
 assert.ok(durations[0]>durations[1]&&durations[1]>durations[2]&&durations[2]>.2,durations.join())
})
test('Cloudline · a 130 ms offset is good on arcade and a miss on expert',()=>{
 for(const sign of [-1,1]){
   const g=run('cloudline'),tight=run('cloudline','expert')
   for(const session of [g,tight]){
     session.wait(3+sign*.13);session.press('lane0');session.tick()
   }
   assert.match(g.cue,sign<0?/偏早/:/偏晚/)
   assert.equal(g.count('good'),1)
   assert.equal(tight.count('good'),0)
 }
})
test('Cloudline · an empty run cannot receive a completion or rank',()=>{
 for(const mode of modes){
   const g=run('cloudline',mode)
   g.wait(95)
   assert.equal(g.result[3],false)
   assert.match(g.result[0],/還差/)
   assert.equal(g.result[2],0)
 }
})
test('Starfall · warnings reject friendly fire, a flyby, an expired shot and a departing shot',()=>{
 const p=new Pilot()
 const threat={p:p.pos.clone().setZ(-100),v:new T.Vector3(0,0,200),life:2}
 p.shots=[{...threat,friend:true},{...threat,p:threat.p.clone().setX(20)},{...threat,life:.4},{...threat,v:threat.v.clone().negate()}]
 assert.equal(incoming(p),Infinity)
 p.shots.push(threat)
 assert.equal(incoming(p),.5)
 p.vel.x=-40;assert.equal(incoming(p),Infinity)
})
test('Starfall · rolling protects during a limited window, never for the full cooldown',()=>{
 for(const mode of modes){
   const p=new Pilot(()=>{},mode)
   p.step(1/120,{flip:true})
   assert.ok(p.immune>0&&p.immune<p.dash)
   p.hurt(12);assert.equal(p.health,100)
   for(let i=0;i<100;i++)p.step(1/120,{})
   p.hurt(12);assert.equal(p.health,88)
 }
})
test('Starfall · the third formation has seven armored ships and charged shots pierce them',()=>{
 for(const power of [0,1]){
   const p=new Pilot()
   p.spawn();p.spawn()
   assert.equal(p.enemies.filter(e=>e.hp===2).length,7)
   p.charge=power
   p.shots.push({friend:true,p:p.enemies[0].p.clone(),v:new T.Vector3(),life:1})
   p.step(1/120,{})
   assert.equal(p.enemies.length,power?20:21)
 }
})
test('Starfall · cockpit and chase crosshairs agree on a tracked target, steady camera avoids roll',()=>{
 for(const aspect of [.52,1,2.16]){
   const p=new Pilot()
   p.roll=1
   const cam=new T.PerspectiveCamera(baseFov(aspect),aspect,.25,14000)
   for(const chase of [false,true]){
     assert.equal(flightCamera(cam,p,0,1/60,0,chase,true),chase)
     cam.updateMatrixWorld()
     const v=p.focus().p.clone().project(cam)
     assert.ok(Math.abs(v.x)<.001&&Math.abs(v.y)<.001)
     assert.ok(Math.abs(cam.rotation.z)<1e-8)
   }
   p.pos.z=1590
   assert.equal(flightCamera(cam,p,0,1/60,0,true,false),false)
 }
})
