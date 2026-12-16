import {T,box,ring,mesh,random,clamp} from './stage.js'
import {alloy,neon,glow,weld,atmosphere,wetFloor} from './cinema.js'
import {artifact} from '../arcade/artifact.js'
import {archive} from '../arcade/archive.js'
export {T,box,ring,mesh,random,clamp,alloy,neon,glow,weld,artifact}
export const axis=h=>Number(h.has('right'))-Number(h.has('left'))
export const mod=(n,m)=>((n%m)+m)%m
export const directions={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'action',ShiftLeft:'alt',ShiftRight:'alt',KeyX:'alt'}
export function game(id,guide,keys,buttons,create,step=false){
 const entry=archive.find(x=>x.id===id)
 return {title:entry.title,era:entry.year+' · '+entry.genre,description:entry.story,theme:entry.color,art:id,guide,keys,buttons,create,step}
}
export function stage(scene,theme,w,d){
 const park=theme==='tideway',space=theme==='drift',desert=theme==='sunward'
 atmosphere(scene,desert?'orbit':park?'rhythm':'courier',park?'tideway':null)
 if(!desert){
   const colors={echo:0x051f25,prism:0x220e2a,tideway:0x0c5062,drift:0x010416,bloom:0x17072c}
   scene.background=new T.Color(colors[theme])
   // Layered geometry below the platforms keeps parallax without projecting a horizon underfoot.
   scene.children.find(o=>o.isMesh&&o.material.isShaderMaterial).visible=false
 }
 const accent=neon(archive.find(x=>x.id===theme).color,1.3)
 const frame=alloy(0x293649),gold=alloy(0xd29352)
 const world=new T.Group()
 scene.add(world)
 const rng=random(38)
 const time={value:0}
 if(park||desert){
   const waves=new T.ShaderMaterial({
     uniforms:{time,deep:{value:new T.Color(park?0x062733:0x152b4d)},shallow:{value:new T.Color(park?0x23ad9e:0xfb8a63)}},
     vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     fragmentShader:`varying vec2 p;uniform float time;uniform vec3 deep,shallow;
     void main(){
       vec2 q=p+vec2(.12*time,.45*time);
       float a=sin(q.y*3.5+sin(q.x*1.3+time))*.24+sin(q.x*.7+q.y*1.1+time)*.22;
       float b=sin(q.y*11.+a*6.+cos(q.x*1.9))*.17+sin(q.x*1.7-q.y*2.)*.11;
       float glints=smoothstep(.35,.62,a+b)*.61;
       vec3 rgb=mix(deep,shallow,.22+.19*sin(q.y*.37+q.x*.39)+.25*(a+b))+glints*shallow;
       gl_FragColor=vec4(rgb,1.);
       #include <colorspace_fragment>
     }`
   })
   mesh(scene,new T.PlaneGeometry(park?38:148,park?23:145),waves,0,park?-.09:-1.25,park?0:-12).rotation.x=-Math.PI/2
 }
 if(!space&&!desert){
   const mote=new Float32Array(840)
   for(let i=0;i<840;i+=3){
     const side=i%2?1:-1
     mote.set([side*(w/2+.36+12*rng()),rng()*4-1,(rng()-.5)*38],i)
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(mote,3))
   const dust=new T.Points(g,new T.PointsMaterial({color:accent.color,size:.047,transparent:true,opacity:.68}))
   dust.onBeforeRender=()=>{dust.position.z=Math.sin(time.value*.47)*.95}
   scene.add(dust)
 }
 if(!desert){
   if(!space&&!park)wetFloor(scene,new T.PlaneGeometry(w,d),park?0x064543:0x081123,0)
   for(const s of [-1,1]){
     box(world,frame,s*(w/2+.13),-.1,0,.27,.4,d+.46)
     box(world,accent,s*(w/2+.08),.115,0,.041,.02,d)
     box(world,gold,0,-.09,s*(d/2+.1),w,.21,.19)
     for(let i=0;i<22;i++)box(world,i%4?gold:accent,s*(w/2+.17),.115,(i-10.5)*d/22,.13,.02,.043)
     if(space)continue
     for(let i=0;i<6;i++){
       const z=(i-2.5)*d/5
       const prop={tideway:'Lantern',echo:'Portico',bloom:'Herbarium',prism:'Pylon'}[theme]
       const obj=artifact(scene,prop,s*(w/2+1.15),park?-.12:-.72,z,park ? .84 : .69)
       if(i%2===0)glow(scene,park?0xffab39:theme==='bloom'?0xd73afc:0x2ddafb,2.4,s*(w/2+1.15),1.05,z,.55)
       obj.rotation.y=-s*Math.PI/2
     }
   }
 }
 if(!desert&&!space){
   const deep=alloy(park?0x187786:theme==='prism'?0x693268:theme==='bloom'?0x33316d:0x144854,.39,.31)
   if(park){
     for(const s of [-1,1]){
       artifact(scene,'Shrine',s*4.12,0,-7.5,.96)
       for(let j=0;j<8;j++)artifact(scene,'Lotus',s*(7.84+rng()*5),-.06,rng()*22-11,.75+rng()*.84)
     }
   }
   for(let i=0;i<110;i++){
     const s=i%2?1:-1,x=s*(w/2+1+rng()*16),z=(rng()-.5)*32
     if(park){
       if(i%5===0)mesh(world,new T.CylinderGeometry(.6,.6,.05,12),deep,x,-.079,z)
     }else if(theme==='bloom'||theme==='prism'){
       const shard=mesh(world,new T.OctahedronGeometry(.68+rng()),deep,x,-1-rng()*4,z)
       shard.scale.y=2.6;shard.rotation.z=s*rng()*.43
     }else{
       const y=-rng()*6-1
       box(world,deep,x,y-3,z,1.46,6,1.48)
       box(world,i%4?frame:accent,x,y,z,1.27,.023,.062)
     }
   }
   if(!park)for(let i=0;i<7;i++)ring(world,deep,8+i*1.42,.039,0,-1.76,0).rotation.x=Math.PI/2
 }
 if(space){
   const stars=new Float32Array(3600)
   for(let i=0;i<stars.length;i+=3)stars.set([(rng()-.5)*68,-2-rng()*14,(rng()-.5)*68],i)
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.BufferAttribute(stars,3))
   scene.add(new T.Points(geo,new T.PointsMaterial({color:0xa3defe,size:.054})))
   const planet=mesh(scene,new T.SphereGeometry(5.8,64,32),new T.ShaderMaterial({
     vertexShader:`varying vec3 n;void main(){n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     fragmentShader:`varying vec3 n;
     void main(){
       vec3 v=normalize(n);
       float p=v.z+.07*sin(6.*v.x+4.*v.z)+.017*sin(34.*v.x+25.*v.z);
       float bands=.5+.25*sin(p*23.)+.1*sin(p*104.)+.04*sin(p*300.);
       float light=smoothstep(-.3,.88,dot(v,normalize(vec3(-1.,.28,-.5))));
       vec3 col=mix(vec3(.021,.074,.23),vec3(.22,.48,.73),bands)*light;
       col+=vec3(.4,.55,.82)*pow(1.-max(.0,dot(v,normalize(vec3(-.28,1.,.23)))),4.);
       gl_FragColor=vec4(col,1.);
     }`
   }),9,-6,-6)
   for(let i=0;i<6;i++){
     const band=ring(scene,i%3?frame:gold,7.2+i*.19,.029,9,-6,-6)
     band.rotation.set(.29,.52,.24)
   }
   for(let i=1;i<=3;i++)ring(world,frame,1.92*i,.018,0,-.4,0).rotation.x=Math.PI/2
 }else if(!desert&&!park){
   for(let i=1;i<w;i++)box(world,frame,i-w/2,.004,0,.012,.006,d)
   for(let i=1;i<d;i++)box(world,frame,0,.004,i-d/2,w,.006,.012)
 }
 weld(world)
 const burst=new T.Group()
 scene.add(burst)
 for(let i=0;i<16;i++){
   const a=i*Math.PI/8
   box(burst,i%2?gold:accent,Math.sin(a),.08,Math.cos(a),.042,.035,.28).rotation.y=a
 }
 weld(burst)
 let remain=0
 burst.visible=false
 return {
   accent,frame,gold,
   pop(x,z){remain=.24;burst.position.set(x,.29,z)},
   tick(dt){time.value+=dt;remain-=dt;burst.visible=remain>0;burst.scale.setScalar(.12+(.24-remain)*4)}
 }
}
export function overhead(camera,pivot,w,d,slope=.42){
 const dist=Math.max((w+1.2)*1.12/camera.aspect,(d+1)*1.24)
 camera.position.set(0,dist,dist*slope).add(pivot)
 camera.lookAt(pivot)
}
