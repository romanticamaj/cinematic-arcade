import * as T from 'three'

// Vector local coordinates in art/forge.py. The inside of each nozzle is
// 0.18 m across and its metal rim ends at z=2.229.
export function wake(scene,car){
 const jets=[]
 const flow={value:0},clock={value:0}
 for(const side of [-1,1]){
   const material=new T.ShaderMaterial({
     transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
     uniforms:{flow,clock,sideSign:{value:side}},
     vertexShader:`
       uniform float flow,clock,sideSign;
       varying vec2 v;
       void main(){
         v=uv;
         vec3 p=position;
         float t=uv.y;
         float wave=sin(18.*clock-12.*t+sideSign);
         p.xz*=.086*(1.+.23*sin(t*7.)+.08*wave)*(1.-t*t);
         vec3 jet=vec3(p.x+.04*t*t*wave,p.z+.04*t*t,t*(.09+flow*(1.03+.065*wave)));
         gl_Position=projectionMatrix*modelViewMatrix*vec4(jet,1.);
       }`,
     fragmentShader:`
       varying vec2 v;
       uniform float clock,flow,sideSign;
       void main(){
         float brush=sin(6.283185*v.x*7.+v.y*4.+sideSign);
         float stroke=sin(31.*v.y-30.*clock+brush);
         float t=v.y+.055*brush+.024*stroke;
         float alpha=(.12+.53*flow)*(1.-smoothstep(.18,1.,t));
         vec3 color=mix(vec3(1.05,1.72,1.54),vec3(.025,.58,.89),smoothstep(.01,.49,t));
         gl_FragColor=vec4(color,alpha*(.85+.15*brush));
       }`
   })
   const jet=new T.Mesh(new T.CylinderGeometry(1,1,1,12,16,true),material)
   jet.name='Nozzle'
   jet.position.set(side*.674,.309,2.229)
   jet.frustumCulled=false
   car.add(jet);jets.push(jet)
 }
 // Dust is released into world space. Old marks stay on the road when the
 // vehicle moves away, instead of sliding sideways with the rear axle.
 const count=32
 const smoke=new T.InstancedMesh(new T.PlaneGeometry(1,1),
   new T.ShaderMaterial({
     transparent:true,depthWrite:false,
     vertexShader:`varying float life;varying vec2 v;
       void main(){
         life=instanceColor.r;
         v=(uv-.5)*2.;
         vec4 p=modelViewMatrix*instanceMatrix[3];
         p.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
         gl_Position=projectionMatrix*p;
       }`,
     fragmentShader:`varying float life;varying vec2 v;
       void main(){
         float r=length(v)+.065*sin(v.y*17.+life*6.)+.035*sin(v.x*31.);
         float fade=1.-smoothstep(.06,.94,r);
         gl_FragColor=vec4(.58,.5,.41,.29*life*fade);
       }`
   }),count)
 smoke.name='Tyre dust'
 smoke.frustumCulled=false
 smoke.setColorAt(0,new T.Color())
 scene.add(smoke)
 const trail=Array.from({length:count},()=>({age:1,p:new T.Vector3(),up:new T.Vector3()}))
 const stamp=new T.Object3D(),color=new T.Color()
 const offset=new T.Vector3(),previous=new T.Vector3()
 let head=0,budget=0,tracked=false
 function reset(){
   tracked=false
   head=budget=flow.value=clock.value=smoke.count=0
   for(const p of trail)p.age=1
   for(const jet of jets)jet.visible=false
 }
 function update(dt,s,brake,normal){
   const throttle=brake?0:s.boost?1:Math.max(0,(s.speed-17)*.008)
   flow.value+=(throttle-flow.value)*(1-Math.exp(-dt*(brake?24:10)))
   clock.value+=dt
   for(const jet of jets)jet.visible=flow.value>.015
   const slip=Math.min(1,Math.max(0,(Math.abs(s.lateral)-10)/6))
   const skidding=brake?Math.min(1,Math.max(0,(s.speed-15)/9)):slip*.52
   if(!tracked||previous.distanceToSquared(car.position)>36)previous.copy(car.position)
   offset.subVectors(previous,car.position)
   const produced=dt*skidding*36
   budget+=produced
   while(budget>=1){
     budget--
     for(const side of [-1,1]){
       const p=trail[head++%count]
       p.p.set(side*.97,.09,1.58).applyQuaternion(car.quaternion).add(car.position)
       p.p.addScaledVector(offset,budget/produced)
       p.up.copy(normal)
       p.age=0
     }
   }
   previous.copy(car.position);tracked=true
   let n=0
   for(const p of trail){
     if(p.age>=1)continue
     const t=p.age
     stamp.position.copy(p.p).addScaledVector(p.up,t*.48)

     stamp.scale.set(.37+.78*t,.26+.68*t,1)
     stamp.updateMatrix()
     smoke.setMatrixAt(n,stamp.matrix)
     smoke.setColorAt(n++,color.setRGB((1-t)**2,1,1))
     p.age+=dt/.28
   }
   smoke.count=n
   if(n){smoke.instanceMatrix.needsUpdate=true;smoke.instanceColor.needsUpdate=true}
   return flow.value
 }
 reset()
 return {reset,update}
}
