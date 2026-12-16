import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {T} from './games/stage.js'
import {android} from './games/android.js'
import {orbit} from './games/redline.js'

const bytes=readFileSync(new URL('./games/arcade.glb',import.meta.url))
const {scene:kit}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
function install(rig){
 const name=rig.name.replace('Rig','')
 for(const [joint,suffix] of [['Chest',''],['LeadFoot','Boot'],['RearFoot','Boot'],['LeadGlove','Fist'],['RearGlove','Fist'],['LeadShoulder','Mantle'],['RearShoulder','Mantle']]){
   const node=rig.getObjectByName(joint)
   const model=kit.getObjectByName(name+suffix).clone()
   model.position.setScalar(0)
   node.remove(...node.children.filter(o=>o.isMesh))
   node.add(model)
 }
}
const box=o=>new T.Box3().setFromObject(o,true)
const v=(...p)=>new T.Vector3(...p)
function near(a,b){assert.ok(Math.abs(a-b)<.0001,a+' expected '+b)}
for(const red of [true,false])test((red?'Kiln':'Tide')+' real armor stays attached through the pose cycle',()=>{
 const rig=android(new T.Scene(),red)
 install(rig)
 const joint=n=>rig.getObjectByName(n)
 for(let i=0;i<=30;i++){
   const a=i*Math.PI/15,p=.5-.5*Math.cos(a)
   rig.userData.pose(a,p,1,1,-.22*p,.32*p,a)
   rig.updateMatrixWorld(true)
   if(!i)assert.ok(!box(joint('LeadGlove')).intersectsBox(box(joint('RearGlove'))))
   for(const side of ['Lead','Rear']){
     const part=n=>joint(side+n)
     const tip=n=>v(0,1,0).applyMatrix4(part(n).matrixWorld)
     near(part('Arm').scale.y,.389)
     near(part('Forearm').scale.y,.389)
     near(part('Thigh').scale.y,.48)
     near(part('Shin').scale.y,.48)
     near(tip('Arm').distanceTo(part('Elbow').position),0)
     near(tip('Forearm').distanceTo(part('Glove').position),0)
     near(tip('Thigh').distanceTo(part('Knee').position),0)
     near(tip('Shin').distanceTo(v(0,.081,-.055).applyMatrix4(part('Foot').matrixWorld)),0)
     near(box(part('Foot')).min.y,.11*Math.max(0,Math.sin(a)*(side==='Lead'?1:-1)))
   }
 }
})
test('Orbit: a distant jab misses, a connected jab scores only at extension',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera()
 let hud
 const session=orbit.create({scene,camera,api:{tone(){},stats(s){hud=s},cue(){}}})
 const blue=scene.getObjectByName('TideRig'),red=scene.getObjectByName('KilnRig')
 install(blue);install(red)
 const frames=n=>{for(let i=0;i<n;i++)session.update(1/60,true,new Set())}
 session.press('hit');for(let i=0;i<8;i++)session.update(1/60,true,new Set(['left']))
 assert.match(hud,/對手 100%/)
 frames(26)
 session.press('hit');frames(3)
 assert.match(hud,/對手 100%/)
 frames(4)
 assert.match(hud,/對手 96%/)
 scene.updateMatrixWorld(true)
 const tip=blue.getObjectByName('LeadContact').getWorldPosition(v())
 const chest=red.getObjectByName('Chest')
 const local=chest.worldToLocal(tip)
 assert.ok(local.distanceTo(v(0,.405,.227))<.23,JSON.stringify(local))
})
