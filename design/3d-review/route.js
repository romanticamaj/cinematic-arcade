import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import kit from '../../arcade/terminal.glb'
const $=s=>document.querySelector(s)
const canvas=$('canvas'), renderer=new T.WebGLRenderer({canvas,antialias:true})
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
const scene=new T.Scene(),cam=new T.PerspectiveCamera(43,1,.1,1100)
scene.background=new T.Color(0x0a1b2b)
scene.fog=new T.FogExp2(0x0a1b2b,.0015)
const orbit=new OrbitControls(cam,canvas)
orbit.enablePan=false
orbit.maxPolarAngle=1.54
orbit.minDistance=20
orbit.maxDistance=900
const v=(...a)=>new T.Vector3(...a),up=v(0,1,0)
const direct=new T.DirectionalLight(0xffdfaf,3.3)
direct.position.set(-5,9,3)
scene.add(direct,new T.HemisphereLight(0xd6f5ff,0x264160,2.3))
function mesh(g,col,lit=true){
 const mat=lit?new T.MeshStandardMaterial({color:col,side:T.DoubleSide}):new T.MeshBasicMaterial({color:col})
 const o=new T.Mesh(g,mat);scene.add(o);return o
}
function block(x,y,z,w,h,d,c){
 const o=mesh(new T.BoxGeometry(w,h,d),c)
 o.position.set(x,y,z)
 return o
}
const grid=new T.GridHelper(520,104,0x387083,0x163548)
grid.position.y=-4
scene.add(grid)
const {sin,cos,PI}=Math
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
function point(t,r,offset=0){
 const f=smooth(t,.08,.43)*(1-smooth(t,.59,.93))
 const a=r===0?0:1.06*f*(r===2?1-smooth(t,.39,.65):1)
 const phi=a+offset/27
 return v(27*sin(phi)-(r===0?19*f:0),27*(1-cos(phi)),-150*t+75)
}
function tube(pts,r,c){
 return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),140,r,5,false),c,false)
}
const samples=fn=>Array.from({length:101},(_,i)=>fn(i/100))
function strip(fn,lo,hi,color){
 const pos=[],ix=[]
 for(let i=0;i<=100;i++){
   for(const w of [lo,hi])pos.push(...fn(i/100,w).toArray())
   const k=i*2
   if(i)ix.push(k-2,k-1,k,k,k-1,k+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals()
 mesh(g,color)
}
// Continuous concave surface between the racing line and the recovery apron.
for(let j=0;j<15;j++)strip((t,w)=>{
 const a=(1.06*smooth(t,.08,.43)*(1-smooth(t,.59,.93))+.16)*w
 return v(27*sin(a),27*(1-cos(a))-.07,75-150*t)
},j/15,(j+1)/15,j%3?0x476b84:0x50768b)
strip((t,w)=>point(t,0,w),-4.3,4.3,0x755f54)
const mint=0x69ffe0,amber=0xffbd56
for(const [r,s,col] of [[0,-4,amber],[1,4,mint]]){
 tube(samples(t=>point(t,r,s).add(v(0,.17,0))),.145,col)
}
for(const z of [-18,0,18]){
 const rim=mesh(new T.TorusGeometry(40,.68,8,100),0x5e8290)
 rim.position.set(0,27,z)
 for(let k=0;k<20;k++){
   const a=k*PI/10
   const b=block(40*sin(a),27-40*cos(a),z,1.5,4.4,3,0x476679)
   b.rotation.z=a
 }
}
for(const z of [13,0,-13]){
 block(-22,8,z,31,1.5,4,0x466375)
 for(const x of [-26,-12])block(x,2,z,1.2,12,1.6,0x355262)
 const light=mesh(new T.BoxGeometry(12,.32,.18),amber,false)
 light.position.set(-19,7.38,z+2.1)
}
const colors=[amber,mint,0xff7665]
const lines=colors.map((c,i)=>tube(samples(t=>point(t,i).add(v(0,.45,0))),.47,c))
const vehicle=new T.Group()
scene.add(vehicle)
const marker=mesh(new T.SphereGeometry(1.8,20,12),0xff835c,false)
new GLTFLoader().load(kit,({scene:models})=>{
 const car=models.getObjectByName('Comet')
 car.position.setScalar(0);car.scale.setScalar(1.65);vehicle.add(car)
})
marker.material.depthTest=false;marker.renderOrder=10
for(const line of lines){line.material.depthTest=false;line.renderOrder=5}
let t=.51,route=1,chase=false,playing=false
function home(){
 const d=Math.max(186,237/cam.aspect)
 cam.position.copy(v(-.85,1.3,.95).normalize().multiplyScalar(d))
 orbit.target.set(0,16,0);orbit.update()
}
function size(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 renderer.setSize(w,h,false);cam.aspect=w/h
 if(!chase)home()
 cam.updateProjectionMatrix()
}
new ResizeObserver(size).observe(canvas)
size()
const notes=['沿琥珀燈帶穿過橋底。濕地限制車速，保留電量準備出橋衝刺。','沿薄荷燈帶上牆。入彎時保留速度，過了最高點再往出口切。','同一個上牆入口，速度不足就沿弧面滑回內圈。失去捷徑，仍能完成這一局。']
function select(r){
 route=r
 document.querySelectorAll('nav button').forEach((el,i)=>el.setAttribute('aria-pressed',i===r))
 lines.forEach((o,i)=>o.visible=i===r)
 $('#note').textContent=notes[r]
}
document.querySelectorAll('nav button').forEach((el,i)=>el.onclick=()=>select(i))
select(1)
function play(on){playing=on;$('#run').textContent=on?'Ⅱ 暫停':'▶ 播放'}
$('#run').onclick=()=>{if(t>=1)t=0;play(!playing)}
$('input').oninput=e=>{play(false);t=e.target.value/1000}
$('#view').onclick=()=>{
 chase=!chase;orbit.enabled=!chase
 $('#view').textContent=chase?'回到全景':'車尾視角'
 cam.fov=chase?68:43;cam.updateProjectionMatrix()
 if(!chase)home()
}
let last=0
function render(now){
 if(playing){
   t=Math.min(1,t+Math.min(.055,(now-last)/1000)/10)
   if(t===1)play(false)
 }
 last=now
 const p=point(t,route),f=point(t+.001,route).sub(point(t-.001,route)).normalize()
 const side=point(t,route,1).sub(point(t,route,-1)).normalize()
 const n=side.clone().cross(f).normalize()
 const rot=new T.Matrix4().makeBasis(f.clone().cross(n),n,f.clone().negate())
 vehicle.quaternion.setFromRotationMatrix(rot)
 vehicle.position.copy(p).addScaledVector(n,.2)
 marker.position.copy(p).addScaledVector(n,2.6)
 marker.visible=!chase
 lines[route].visible=!chase
 if(chase){
   cam.position.copy(p).addScaledVector(f,cam.aspect<1?-12:-9).addScaledVector(n,3.3).addScaledVector(up,2)
   cam.up.copy(up).lerp(n,.17).normalize()
   cam.lookAt(point(t+.066,route).add(v(0,1.4,0)))
 }else{cam.up.copy(up);orbit.update()}
 $('#height').textContent=p.y.toFixed(1)
 $('#bank').textContent=Math.round(Math.asin(side.y)*180/PI)
 $('input').value=Math.round(t*1000)
 $('#percent').textContent=Math.round(t*100)+'%'
 renderer.render(scene,cam)
}
$('#fallback').hidden=true
renderer.setAnimationLoop(render)
