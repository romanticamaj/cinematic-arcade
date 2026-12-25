import {test} from 'node:test'
import assert from 'node:assert/strict'
import {run,games} from './arcade.mjs'
import {frameView,slices} from '../games/view.js'
import {Vector3,PerspectiveCamera} from 'three'
import {routes} from './routes.mjs'
import {Pilot,incoming} from '../public/pilot.js'
import {baseFov,flightCamera} from '../public/flight-camera.js'

const anchors={
 echo:['Baton','Resonator'],prism:['Baton','Focus ring'],drift:['Winch'],sunward:['Vector'],
 bloom:['Current seed','Next seed','Landing'],'night-shift':['Courier'],
 'redline-orbit':['TideRig','KilnRig'],cloudline:['LyraPivot','Print0','Print2'],tideway:['Pip','Next landing']
}
function projected(g,name){
 const o=g.scene.getObjectByName(name)
 return o.getWorldPosition(new Vector3()).project(g.camera)
}

for(const [id,list] of Object.entries(anchors))test(id+' · critical objects fit the play surface in both views across rotation',()=>{
 const g=run(id)
 const view={yaw:0,pitch:0,zoom:1}
 for(const aspect of [.52,.65,1,1.6,2.2,.61]){
   g.camera.aspect=aspect
   for(const wide of [false,true]){
     g.tick()
     frameView(g.camera,g.session,games[id].art,view,wide,1)
     g.camera.updateMatrixWorld()
     for(const name of list){
       const {x,y,z}=projected(g,name)
       assert.ok(Math.abs(x)<.91&&y>-.83&&y<.74&&Math.abs(z)<1,
         JSON.stringify({name,aspect,wide,x,y,z}))
     }
   }
 }
})
test('Night Shift · a quarter-turn and overview fit every interior corner on a narrow phone',()=>{
 const g=run('night-shift','arcade',60,.55)
 g.press('map');g.press('turn')
 for(const yaw of [0,Math.PI/4,Math.PI/2]){
   g.session.yaw=yaw
   g.wait(1.2)
   frameView(g.camera,g.session,'courier',{yaw,pitch:.28,zoom:1},false,.2)
   g.camera.updateMatrixWorld()
   for(const x of [-5.5,5.5])for(const z of [-5.5,5.5]){
     const v=new Vector3(x,0,z).project(g.camera)
     assert.ok(Math.abs(v.x)<.95&&Math.abs(v.y)<.95,v.toArray().join())
   }
 }
})
test('Echo · one full revolution never clips the paddle on the long or short axis',()=>{
 for(const aspect of [.52,2.2]){
   const g=run('echo','arcade',60,aspect)
   for(let i=0;i<100;i++){
     g.tick(['right']);g.camera.updateMatrixWorld()
     const v=projected(g,'Baton')
     assert.ok(Math.abs(v.x)<.8&&Math.abs(v.y)<.8)
   }
 }
})
test('Redline · after a dodge, camera pulls back smoothly and keeps both fighters in frame',()=>{
 const g=run('redline-orbit','arcade',60,.56)
 g.tick()
 g.press('dodge')
 let prev=0
 for(let i=0;i<130;i++){
   g.tick();g.camera.updateMatrixWorld()
   const a=projected(g,'TideRig'),b=projected(g,'KilnRig')
   assert.ok(Math.max(Math.abs(a.x),Math.abs(b.x))<.88)
   if(i)assert.ok(Math.abs(a.x-prev)<.12)
   prev=a.x
 }
})
test('long frames subdivide steering and collision while rhythm keeps a single clock sample',()=>{
 for(const ms of [7,16,33,50,66,80,100]){
   const dt=ms/1000
   assert.ok(dt/slices(dt,true)<=1/30+1e-7)
   assert.equal(slices(dt,false),1)
 }
})

// Check through each run, including the edge of the board, not only the spawn point.
for(const [id,names] of Object.entries(anchors))test(id+' · retain the subject through an expert run in both views',()=>{
 for(const aspect of [.52,2.16])for(const wide of [false,true]){
   const g=run(id,'expert',30,aspect)
   const include=id==='tideway'?['Lantern gate 0','Lantern gate 1','Lantern gate 2','Lantern gate 3','Lantern gate 4']:id==='echo'?['Intercept']:[]
   const objects=[...names,...include].map(name=>g.scene.getObjectByName(name))
   const seen=new Set()
   const tick=g.tick,view={yaw:0,pitch:0,zoom:1}
   g.tick=(...args)=>{
     tick(...args)
     if(g.result)return
     frameView(g.camera,g.session,games[id].art,view,wide,g.frames===1?1:g.dt)
     g.camera.updateMatrixWorld()
     for(const o of objects){
       if(!o.visible)continue
       if(o.name.startsWith('Lantern gate')&&objects[0].position.z> -5)continue
       seen.add(o.name)
       const v=o.getWorldPosition(new Vector3()).project(g.camera)
       if(!(Math.abs(v.x)<.8&&v.y>-.76&&v.y<.73&&Math.abs(v.z)<1)){
         assert.fail(JSON.stringify({id,aspect,wide,object:o.name,at:g.time,projection:v.toArray()}))
       }
     }
   }
   routes[id](g)
   assert.equal(g.result?.[3],true)
   for(const name of include)assert.ok(seen.has(name),name)
 }
})

test('Starfall · the active sight follows aligned targets in all three waves in both views',()=>{
 const p=new Pilot(()=>{},'expert')
 const cameras=[.52,2.16].flatMap(aspect=>[false,true].map(chase=>({
   chase,cam:new PerspectiveCamera(baseFov(aspect),aspect,.25,14000)
 })))
 const seen=new Set()
 while(!p.over&&p.time<130&&p.wave<4){
   p.step(1/120,{track:true,fire:true,flip:incoming(p)<.22&&p.dash<=0})
   const target=p.focus()
   if(!target)continue
   const point=target.p.clone().sub(p.pos).normalize().applyQuaternion(p.q.clone().invert())
   if(point.z>-.99999)continue
   for(const {cam,chase} of cameras){
     if(!flightCamera(cam,p,p.time,1/120,0,chase,true)&&chase)continue
     cam.updateMatrixWorld()
     const v=target.p.clone().project(cam)
     assert.ok(Math.hypot(v.x,v.y)<.02&&Math.abs(v.z)<1)
     seen.add([p.wave,cam.aspect,chase].join())
   }
 }
 assert.equal(seen.size,12)
})
