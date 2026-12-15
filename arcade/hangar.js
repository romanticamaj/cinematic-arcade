import * as T from 'three'
import {artifact} from './artifact.js'
import {mesh,ring,box} from '../games/stage.js'
import {neon,weld,alloy,glow} from '../games/cinema.js'
import {fit} from '../games/models.js'
import {android} from '../games/android.js'
export function hangar(archive,initial){
 const $=id=>document.getElementById(id)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')

 const canvas=$('orbit'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.05,85)
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
 renderer.toneMapping=T.ACESFilmicToneMapping
 const env=new T.TextureLoader().load('terminal.png')
 env.mapping=T.EquirectangularReflectionMapping
 env.colorSpace=T.SRGBColorSpace
 scene.environment=env
 scene.environmentIntensity=1.28
 const key=new T.DirectionalLight(0xffedd7,3.1),rim=new T.DirectionalLight(0x79ecff,5)
 key.position.set(-4,6,3);rim.position.set(4,2,-4)
 scene.add(key,rim,new T.HemisphereLight(0xe0edff,0x90705b,1.65))
 const lift=new T.Group(),bay=new T.Group(),displayRoot=new T.Group()
 scene.add(bay,lift);lift.add(displayRoot)
 const accent=neon(0x83ffe0),steel=alloy(0x373f48,.8,.28),dark=alloy(0x0a121b,.55,.29)
 const floor=-1.26
 for(const [r,y,h,m] of [[3.18,-.34,.35,dark],[3.04,-.15,.084,steel],[2.99,-.081,.048,accent],[2.97,-.032,.07,dark],[2.37,.018,.04,steel]]){
   mesh(bay,new T.CylinderGeometry(r,r+.036,h,96),m,0,floor+y,0)
 }
 for(const r of [1.69,2.36,2.73]){
   ring(bay,accent,r,.013,0,floor+.045,0).rotation.x=-Math.PI/2
 }
 for(let i=0;i<96;i++){
   const a=i*Math.PI/48
   box(bay,i%8?steel:accent,2.86*Math.sin(a),floor+.018,2.86*Math.cos(a),.069,.024,.15).rotation.y=a
 }
 weld(bay)
 const dock=artifact(scene,'Dock',0,.05,-2.85,.83)
 ring(scene,accent,3.39,.022,0,.05,-2.76)
 const shade=mesh(scene,new T.CircleGeometry(1.57,48),new T.MeshBasicMaterial({color:0x030610,transparent:true,opacity:.59}),0,floor+.051,0)
 shade.rotation.x=-Math.PI/2
 const dust=new T.BufferGeometry()
 dust.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:900},()=>Math.random()*16-8),3))
 const sparks=new T.Points(dust,new T.PointsMaterial({size:.018,color:0xffdc9f,transparent:true,opacity:.7}))
 scene.add(sparks)
 const manifest={
  echo:['Baton',-.22],prism:['Vault',.58],starfall:['Skiff',2.55],drift:['Winch',-.48],
  'night-shift':['Mica',-.45],tideway:['Pip',-.36],sunward:['Vector',-.6],
  bloom:['Sage',-.41],'redline-orbit':['Tide',-.42],cloudline:['Lyra',2.65]
 }
 let yaw=0,drag,progress=0,asset,live=false
 const cache=new Map()
 const gateLights=[-1,1].map(s=>glow(scene,0xff9445,2.55,s*3.19,.7,-2.25))
 const departing=$('era-play')
 let leaving=0
 departing.addEventListener('click',e=>{
   if(reduced.matches||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button!==0||!live)return
   e.preventDefault()
   if(leaving)return
   const url=departing.href
   leaving=performance.now()
   document.body.classList.add('departing')
   setTimeout(()=>location.assign(url),460)
 })
 addEventListener('pageshow',()=>{leaving=0;document.body.classList.remove('departing')})
 function change(entry){
   const [name,pose]=manifest[entry.id]
   if(asset)asset.visible=false
   if(!cache.has(name)){
     const group=new T.Group()
     displayRoot.add(group)
     if(name==='Vault'){
       const shell=new T.Group()
       group.add(shell)
       for(const radius of [1.5,1.7,2]){
         ring(shell,accent,radius,.045,0,0,0).rotation.y=radius*6
       }
       mesh(shell,new T.OctahedronGeometry(1.35),alloy(0xff8a45,.62,.1),0,0,0)
       for(let i=0;i<10;i++){
         const a=i*Math.PI/5
         mesh(shell,new T.OctahedronGeometry(.34),steel,2*Math.sin(a),2*Math.cos(a),0)
       }
       weld(shell)
     }else if(name==='Tide')android(group,false)
     else if(name==='Lyra'||name==='Mica'){
       const list=name==='Lyra'?['Lyra','LyraPort','LyraStarboard','LyraCrown']:['Mica','MicaLeft','MicaRight']
       for(const part of list){
         const piece=new T.Group();group.add(piece);fit(piece,part)
       }
     }else artifact(group,name)
     cache.set(name,group)
   }
   asset=cache.get(name);asset.visible=true
   yaw=pose;live=false
   progress=reduced.matches?1:0
   accent.color.set(entry.color);rim.color.set(entry.color)
   $('bay-id').textContent='BAY '+entry.number+'   /   '+name.toUpperCase()
 }
 change(initial)
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX}
 canvas.onpointermove=e=>{if(drag!=null){yaw+=(e.clientX-drag)*.012;drag=e.clientX}}
 canvas.onlostpointercapture=()=>{drag=null}
 canvas.ondblclick=()=>{yaw=0}
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 resize();new ResizeObserver(resize).observe(canvas)
 let seen=true,last=0
 new IntersectionObserver(([entry])=>seen=entry.isIntersecting).observe(canvas)
 renderer.setAnimationLoop(time=>{
   const dt=Math.min(.07,(time-last)/1000);last=time
   if(!seen)return
   if(!live){
     displayRoot.rotation.y=0;lift.position.y=0
     const parts=asset.children
     if(!parts.every(o=>o.children.length))return
     asset.scale.setScalar(1);asset.position.setScalar(0)
     asset.updateWorldMatrix(true,true)
     const bounds=new T.Box3().setFromObject(asset,true),size=bounds.getSize(new T.Vector3())
     if(bounds.isEmpty())return
     const k=4.65/Math.max(size.x,size.z,size.y*1.34)
     asset.scale.setScalar(k)
     asset.position.copy(displayRoot.worldToLocal(bounds.getCenter(new T.Vector3()))).multiplyScalar(-k)
     asset.position.y=floor+.16-(bounds.min.y-lift.position.y)*k
     live=true;$('fallback').hidden=true
   }
   progress=Math.min(1,progress+dt*1.55)
   const q=(1-progress)**3,t=reduced.matches?0:time*.001
   const radius=Math.max(10.6,10.7/camera.aspect)
   camera.position.set(.3,2.3+q*.65,radius-1.1*q);camera.lookAt(0,.19,0)
   lift.position.y=.053*Math.sin(t*1.65)-q*.84
   displayRoot.rotation.y=yaw+q*.92+.21*Math.sin(t*.52)
   dock.rotation.z=t*.035
   gateLights.forEach(o=>o.material.opacity=.38+.18*Math.sin(t*2))
   if(leaving){
     const f=Math.min(1,(time-leaving)/460)**2
     camera.position.z-=f*6
     displayRoot.rotation.y*=1-f
   }
   sparks.rotation.y=t*.024
   renderer.render(scene,camera)
 })
 return change
}
