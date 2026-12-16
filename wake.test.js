import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {drive,rideHeight,surface,tidal,replaySample} from './games/tidal.js'
import {wake} from './games/wake.js'

test('Vector sits on both axles on flat and banked roads',()=>{
 for(const [d,u] of [[12,0],[280,17],[319,25],[390,21],[1080,-8]]){
   const normal=surface(d,u+.97).sub(surface(d,u-.97))
     .cross(surface(d+1.28,u).sub(surface(d-1.33,u))).normalize()
   const clearance=rideHeight(d,u,normal)-.0025
   for(const x of [-.97,.97])for(const z of [-1.28,1.33]){
     const gap=clearance-surface(d-z,u+x).sub(surface(d,u)).dot(normal)
     assert.ok(Math.abs(gap)<.012,'contact gap '+gap)
   }
 }
})
test('Rail contact unwinds the steering, even while holding right',()=>{
 const s={u:0,d:0,dx:0,speed:32,high:0,boost:0}
 for(let i=0;i<108;i++)drive(s,1,false,1/60)
 assert.ok(s.u>5.7&&s.u<=5.81)
 assert.ok(Math.abs(s.yaw)<.0005)
 for(let i=0;i<1080;i++){
   drive(s,1,false,1/60)
   assert.ok(s.u<=28.81)
 }
})
test('Wake stays at the nozzle, releases independent dust, then clears on restart',()=>{
 const scene=new T.Scene(),car=new T.Group(),up=new T.Vector3(0,1,0)
 const flow=wake(scene,car),s={speed:44,boost:1,lateral:0}
 const smoke=scene.getObjectByName('Tyre dust')
 const pulse=flow.update(.02,s,false,up)
 assert.ok(pulse>0&&pulse<.3)
 assert.equal(smoke.count,0)
 assert.deepEqual(car.children.map(x=>x.position.toArray()),[[-.674,.309,2.229],[.674,.309,2.229]])
 flow.update(.04,s,true,up)
 assert.equal(smoke.count,2)
 car.position.x=20
 flow.update(.03,s,false,up)
 const matrix=new T.Matrix4()
 smoke.getMatrixAt(0,matrix)
 assert.ok(Math.abs(matrix.elements[12]+.97)<1e-5)
 for(let i=0;i<20;i++)flow.update(.02,s,false,up)
 assert.equal(smoke.count,0)
 flow.update(.06,s,true,up)
 flow.reset()
 assert.ok(!smoke.count&&car.children.every(o=>!o.visible))
})
test('Replay interpolates at intermediate frame times',()=>{
 assert.deepEqual(replaySample([[1,2],[5,3]],.05),[3,2.5])
 assert.equal(replaySample([],5),undefined)
})
test('Boost camera ramps in and out with no hard seven degree jump',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1.6)
 const g=tidal.create({camera,scene,api:{stats(){},cue(){},tone(){},learn(){},finish(){}}})
 g.reset()
 g.press('action')
 for(let i=0,last=61;i<120;i++){
   g.update(1/60,true,new Set())
   assert.ok(Math.abs(last-camera.fov)<2)
   last=camera.fov
   if(i===30)assert.ok(camera.fov>67)
 }
 assert.ok(camera.fov<61.1)
})
