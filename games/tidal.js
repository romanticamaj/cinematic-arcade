import {anchor as photoAnchor} from '../arcade/portrait.js'
import {blocked} from '../arcade/locks.js'
import {modeIndex} from '../arcade/pace.js'
import {T,mesh,box,ring,artifact,axis,game,neon,alloy,clamp,weld} from './terminal.js'
import {wake} from './wake.js'
import {cloudBank} from './cinema.js'

const {sin,cos,abs,max,min}=Math, V=(...p)=>new T.Vector3(...p),up=V(0,1,0)
const smooth=T.MathUtils.smoothstep
export const length=1800
// Centre lines in road arc length. The second bend cuts inward; the third climbs again.
export const splits=[[-10,25],[-5.6,12.5],[-7.2,19.5]]
export function lineHint(offset){
 return abs(offset)<2.85?'保持':offset<0?'左修':'右修'
}
// Arc length across the road, including its bank. Both tyres and the mesh sample this surface.
export function surface(d,u){
 const t=((d%600)+600)%600
 const bank=smooth(t,165,290)*(1-smooth(t,385,510))
 const a=max(0,u)*bank/25
 const x=11*sin(d*.011)+(a?25*sin(a)/bank:u)
 const y=1.7*sin(.021*d)+(a?25*(1-cos(a))/bank:0)
 return V(x,y,-d)
}
export function rideHeight(d,u,normal){
 const p=surface(d,u)
 let h=0
 for(const x of [-.97,.97])for(const z of [-1.28,1.33]){
   h+=surface(d-z,u+x).sub(p).dot(normal)
 }
 return .0025+h*.25
}
export function replaySample(samples,time){
 const n=time*10,i=Math.floor(n),a=samples[i],b=samples[i+1]
 if(!a||!b)return a
 return [a[0]+(b[0]-a[0])*(n-i),a[1]+(b[1]-a[1])*(n-i)]
}
export function drive(s,steer,brake,dt){
 const t=s.d%600
 s.boost=max(0,s.boost-dt)
 const speed=brake?13:s.boost?54:s.u>14?41:s.u< -6?27:34
 s.speed+=(speed-s.speed)*(1-Math.exp(-dt*2.4))
 const slope=max(0,s.u)/25*smooth(t,165,290)*(1-smooth(t,385,510))
 const slip=sin(slope)*max(0,44-s.speed)*1.4
 s.dx+=(steer*16-slip-s.dx)*min(1,9*dt)
 const start=s.u
 s.d+=s.speed*dt
 const margin=1.19+abs(s.yaw||0)*1.93
 s.u=clamp(start+s.dx*dt,width(s.d,-1)+margin,width(s.d,1)-margin)
 s.lateral=(s.u-start)/dt
 const yaw=clamp(-Math.atan2(s.lateral,s.speed),-.27,.27)
 s.yaw=((s.yaw||0)-yaw)*Math.exp(-dt*10)+yaw
 if(abs(s.lateral)<.01)s.dx=0
 if(s.u>17&&slope>.55)s.high+=dt
}
function width(d,side){
 const t=((d%600)+600)%600
 return side*(7+(side>0?23:8)*smooth(t,105,165)*(1-smooth(t,510,580)))
}
function road(scene){
 const root=new T.Group()
 scene.add(root)
 const amber=neon(0xffac33),mint=neon(0x52ffea),nickel=alloy(0x3d515b,.57,.28),iron=alloy(0x172332,.55,.39)
 const asphalt=alloy(0x26313e,.28,.42)
 asphalt.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 roadP;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nroadP=position;')
   shader.fragmentShader='varying vec3 roadP;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec2 pavement=vec2(roadP.x-11.*sin(-roadP.z*.011),roadP.z);
    float stripe=sin(pavement.x*1.88+sin(pavement.y*.21)*.15);
    float wetness=sin(pavement.x*1.7+sin(pavement.y*1.9))*cos(pavement.y*.67+sin(pavement.x)*2.);
    float grain=fract(sin(dot(floor(pavement*34.),vec2(12.98,78.23)))*4375.545);
    roughnessFactor=clamp(.34+.055*stripe+.09*wetness+.08*grain,.14,.58);
    diffuseColor.rgb*=.85+grain*.36+wetness*.13+.1*stripe;
    diffuseColor.rgb*=.64+.36*smoothstep(.0,.085,abs(mod(pavement.y,8.)-4.));
    `)
 }
 asphalt.side=T.DoubleSide
 const markings=neon(0xffe9bc,.93)
 for(let section=-1;section<19;section++){
   const g=new T.Group();root.add(g)
   const vertices=[],indices=[]
   // Denser asphalt under tyres on transition curves. Keep barrier and
   // marking intervals unchanged.
   for(let i=0;i<=50;i++){
     const d=section*100+i*2
     for(let j=0;j<=36;j++){
       const u=j<7?width(d,-1)*(7-j)/7:width(d,1)*(j-7)/29
       vertices.push(...surface(d,u).toArray())
       if(j&&i){const k=i*37+j;indices.push(k-38,k-37,k,k,k-1,k-38)}
     }
     if(i%2)continue
     for(const side of [-1,1]){
       const a=surface(d,width(d,side)),b=surface(d+4,width(d+4,side)),mid=a.clone().lerp(b,.5)
       if(i<50){
         for(const [h,y,m] of [[.24,.08,iron],[.15,.31,nickel],[.055,.422,side<0?amber:mint],[.047,.62,nickel]]){
           const rail=box(g,m,mid.x,mid.y+y,mid.z,.18,h,a.distanceTo(b)+.09)
           rail.lookAt(b.x,b.y+y,b.z)
         }
         box(g,iron,a.x,a.y+.29,a.z,.12,.76,.17)
         if(i%4===0){
           if(Math.abs(width(d,side))>(side>0?18.4:10)){
             const stripePoint=surface(d,side*(side>0?18:9.5))
             const post=box(g,side>0?mint:amber,stripePoint.x,stripePoint.y+.08,stripePoint.z,.26,.13,2.6)
             post.lookAt(surface(d+4,side*(side>0?18:9.5)))
           }
           const p=surface(d,side*3.35)
           box(g,markings,p.x,p.y+.066,p.z,.116,.028,2.5).lookAt(surface(d+4,side*3.35).add(V(0,.066,0)))
         }
       }
     }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   geo.setIndex(indices);geo.computeVertexNormals()
   mesh(g,geo,asphalt,0,0,0)
   for(let i=0;i<5;i++){
     const d=section*100+i*20, p=surface(d,0),t=(d+600)%600
     if(t>=240&&t<=420){
       for(const [r,h,m] of [[35,.94,nickel],[33.8,.09,mint],[36,.45,iron]])ring(g,m,r,h,p.x,p.y+27,-d)
       for(let k=0;k<24;k++){
         const a=k*Math.PI/12
         box(g,k%4?iron:amber,p.x+35*sin(a),p.y+27+35*cos(a),-d,1.4,4,2.5).rotation.z=-a
       }
       for(const x of [-18])box(g,iron,p.x+x,-1,-d,1.25,17,1.5)
       box(g,nickel,p.x-11,p.y+7,-d,19,1.1,6)
       box(g,iron,p.x-15,p.y+10,-d,.65,11.7,1.3).rotation.z=-.92
       box(g,amber,p.x-10,p.y+6.4,-d+3,12,.19,.2)
     }else{
       for(const side of [-1,1]){
         const q=surface(d,width(d,side))
         box(g,nickel,q.x,q.y+3,-d,.18,7,.21)
         box(g,iron,q.x,q.y+.5,-d,.47,1.26,.51)
         box(g,nickel,q.x-side*.58,q.y+6.28,-d,1.33,.16,.33)
         box(g,amber,q.x-side*.74,q.y+6.17,-d,.88,.07,.18)
         box(g,nickel,q.x-side*.4,q.y+5.84,-d,.1,1.16,.13).rotation.z=side*.71
         box(g,side>0?mint:amber,q.x,q.y+6,-d,.34,1.1,.35)
       }
       if(t===0&&d>0){
         for(const side of [-1,1])box(g,iron,p.x+side*10,2,-d,1.2,29,1.8)
         box(g,nickel,p.x,10,-d,26,2,2)
         for(const side of [-1,1]){
           for(let k=0;k<4;k++){
             box(g,nickel,p.x+side*(11.5+k*.44),5,-d, .28,.36,21)
             box(g,k===2?amber:iron,p.x+side*9.34,4+k,-d,.18,.13,1.7)
           }
           box(g,nickel,p.x+side*8,7,-d,.6,6.4,1.1).rotation.z=-side*.68
           box(g,iron,p.x+side*10,11.35,-d,4.8,.43,22)
           box(g,iron,p.x+side*9.8,12.5,-d,.13,.12,22)
         }
         box(g,amber,p.x,8.9,-d,14,.1,1)
       }
     }
   }
   weld(g)
   g.traverse(o=>{o.castShadow=o.material!==asphalt})
   g.userData.d=section*100
 }
 return root
}
export const tidal=game('sunward','每段選一扇門，依地面箭頭修正路線。第二段往內收，第三段再展開。左側青環加 4 秒，右側爬牆穿金環加 350 分並充電。維持速度與右推角度，煞車會滑回內圈。貼車補電，三次分流後抵港。','← → 轉向　Space 渦輪　↓ 煞車　X 換台',[['action','渦輪'],['down','煞車'],['alt','換台']],({scene,camera,api})=>{
 cloudBank(scene,true)
 scene.add(new T.HemisphereLight(0xffe6cb,0x71506c,1.22))
 if(typeof window!=='undefined'){
   const env=new T.TextureLoader().load('archipelago.png')
   env.colorSpace=T.SRGBColorSpace;env.mapping=T.EquirectangularReflectionMapping
   scene.environment=env;scene.environmentIntensity=1.32
   const coast=new T.TextureLoader().load('gouache/sunward.webp')
   coast.colorSpace=T.SRGBColorSpace
   const sky=mesh(scene,new T.SphereGeometry(312,40,26),new T.ShaderMaterial({
     uniforms:{coast:{value:coast}},side:T.BackSide,depthWrite:false,
     vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
     fragmentShader:`varying vec3 ray;uniform sampler2D coast;
      void main(){
       vec3 v=normalize(ray);
       float u=.474+atan(v.x,-v.z)*.449;
       float h=.506+.91*asin(v.y);
       vec3 c=texture2D(coast,vec2(1.-abs(mod(u,2.)-1.),clamp(h,.01,.99))).rgb;
       float mist=1.-smoothstep(-.025,.098,v.y);
       c=mix(c,vec3(.119,.201,.352),mist);
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
      }`
   }),0,0,0)
   sky.frustumCulled=false;sky.renderOrder=-100
 }
 const sun=new T.DirectionalLight(0xffdfb4,3.8)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:.1,far:100})
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.025
 scene.add(sun,sun.target)
 scene.fog=new T.FogExp2(0xcc8a71,.0034)
 camera.far=380
 const track=road(scene)
 const waterTime={value:0}
 const sea=mesh(scene,new T.PlaneGeometry(720,720),new T.ShaderMaterial({
  uniforms:{clock:waterTime},
  vertexShader:`varying vec3 p;void main(){
    vec4 w=modelMatrix*vec4(position,1.);
    p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
  }`,
  fragmentShader:`varying vec3 p;uniform float clock;
   float waves(vec2 w){
     return .31*sin(w.x*.82+w.y*1.12+clock)+.15*cos(w.y*2.+clock*1.31+sin(.73*w.x+clock))
      +.07*sin(w.x*3.15+.34*w.y+clock*2.)+.021*sin(w.y*8.+w.x*3.+clock);
   }
   void main(){
     vec2 w=p.xz;float h=waves(w);
     vec3 n=normalize(vec3(h-waves(w+vec2(.16,0)),.38,h-waves(w+vec2(0,.16))));
     vec3 view=normalize(cameraPosition-p);
     vec3 sky=reflect(-view,n);
     float sun=max(0.,dot(sky,normalize(vec3(.59,.26,-1.))));
     vec3 c=mix(vec3(.008,.059,.094),vec3(.047,.254,.32),.48+.67*h);
     c+=vec3(.21,.19,.25)*pow(1.-max(dot(view,n),0.),4.);
     c+=vec3(1.65,.65,.24)*(.58*pow(sun,21.)+3.*pow(sun,175.));
     gl_FragColor=vec4(mix(c,vec3(.119,.201,.352),smoothstep(46.,275.,distance(p,cameraPosition))),1.);
     #include <colorspace_fragment>
   }`
 }),0,-6,0)
 sea.rotation.x=-Math.PI/2
 // Separate elevated return viaduct. The changing offset reads as parallax from the road.
 const coastworks=new T.Group()
 scene.add(coastworks)
 const concrete=alloy(0x766460,.28,.65),edge=alloy(0x91370e,.65,.26),guide=neon(0xfcb358,1.02)
 const path=d=>V(52+20*sin(d*.016),6+4*cos(d*.022),-d)
 for(let d=-100;d<2060;d+=10){
   const a=path(d),b=path(d+10),m=a.clone().lerp(b,.5)
   for(const [y,w,h,mat] of [[0,7,1.21,concrete],[.53,7.2,.42,edge],[.88,7.24,.096,guide]]){
     box(coastworks,mat,m.x,m.y+y,m.z,w,h,a.distanceTo(b)+.95).lookAt(b.x,b.y+y,b.z)
   }
   if(d%30===0){
     box(coastworks,concrete,a.x,a.y-10,a.z,2.39,19,2.77)
     for(const s of [-1,1])box(coastworks,concrete,a.x,a.y-3,a.z+s*2,1.7,7.5,1.51).rotation.x=-s*.75
   }
 }
 // Irregular basalt outcrops overlap the atmospheric horizon.
 const stone=alloy(0x604953,.19,.84),basalt=alloy(0x362d38,.22,.75)
 const chalk=alloy(0xe2b79d,.1,.47)
 const crag=new T.IcosahedronGeometry(1,2)
 const v=crag.getAttribute('position')
 for(let k=0;k<v.count;k++){
   const x=v.getX(k),y=v.getY(k),z=v.getZ(k)
   const growth=.94+.14*sin(x*6+z*7)*cos(y*6)+.078*sin(11*y+z*4+x*9)
   v.setXYZ(k,x*growth,y*growth,z*growth)
 }
 crag.computeVertexNormals()
 for(const mat of [stone,basalt])mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 cliff;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncliff=position;')
   shader.fragmentShader='varying vec3 cliff;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     float bed=cliff.y+.23*cliff.x+.19*sin(cliff.z*1.4+cliff.y);
     float strata=sin(12.*bed+.34*sin(9.*cliff.z))*.1+.18*sin(3.1*bed);
     float grit=fract(sin(dot(floor(cliff*25.),vec3(12.91,42.52,6.38)))*7851.91);
     diffuseColor.rgb*=.71+strata+.41*grit;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.031,.041),.8*(1.-smoothstep(-5.5,-2.,cliff.y)));
     roughnessFactor=.81+strata*.47;
   `)
 }
 for(let j=0;j<118;j++){
   const z=100-j*18.1
   const x=-48-12*sin(j*.49)-8*cos(j*.92)
   const height=8+8*sin(j*.61)+4*cos(j*1.2)
   for(let k=0;k<4;k++){
     const h=max(2,height*(1-k*.227))
     const rock=mesh(coastworks,crag,(k+j)%3?stone:basalt,x+4*k,-7,z+sin(j*k)*6)
     rock.scale.set(10-k*1.71,h,11-k*1.37)
     rock.rotation.set(.16*cos(j*1.97),j*.78,.23*sin(j))
   }
   const foam=mesh(coastworks,crag,chalk,x+13,-6.21,z)
   foam.scale.set(6.4,.36,8.51)
 }
 weld(coastworks)
 coastworks.traverse(m=>{m.castShadow=false})
 const car=artifact(scene,'Vector'),exhaust=wake(scene,car)
 const tail=new T.PointLight(0xff3414,1.13,3.6)
 tail.position.set(0,.55,2.5);car.add(tail)
 const spoiler=box(car,alloy(0x1f2732),0,1,1.86,2,.065,.38)
 const shadow=mesh(scene,new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x070f19,opacity:.53,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),0,0,0)
 shadow.scale.set(1.045,2.05,1);shadow.rotation.x=-Math.PI/2
 const traffic=Array.from({length:6},(_,i)=>({obj:artifact(scene,'Comet',0,0,0,1.56),lane:[-4,0,4,0,-4,4][i]}))
 const ghost=artifact(scene,'Vector')
 let best=[]
 let save
 const s={},normal=V(),ahead=V()
 // Both arches follow the road normal, including the near-vertical magnetic lane.
 const gates=[]
 for(let sector=0;sector<3;sector++)for(const high of [false,true]){
   const d=sector*600+364,u=splits[sector][Number(high)]
   const frame=new T.Group()
   frame.name=high?'Gold gate':'Time gate'
   scene.add(frame)
   pose(frame,d,u)
   const paint=neon(high?0xffa52d:0x36fff4,2)
   ring(frame,paint,4.6,.115,0,0,0)
   ring(frame,paint,4.91,.035,0,0,0)
   for(let k=-3;k<=3;k++){
     const a=k*.41
     box(frame,paint,4.75*sin(a),4.75*cos(a),0,.29,.59,.18).rotation.z=-a
   }
   weld(frame)
   const guide=new T.Group()
   for(let j=1;j<=6;j++){
     const mark=new T.Group()
     pose(mark,d-j*15,u)
     for(const s of [-1,1])box(mark,paint,s*.51,.055,0,1.37,.045,.22).rotation.y=-s*.56
     guide.add(mark)
   }
   // Six chevrons lead into the centre of each opening.
   scene.add(guide)
   gates.push({frame,d,u,high,guide})
 }
 let cleared,gatePoints,passed,difficulty,limit
 let radio,clock,battery,bonus,pass,delay,notice,section,acc,tape,finished
 function reset(){
   difficulty=modeIndex(api.mode);limit=[78,63,53][difficulty]
   save='arcade.sunward.replay.v2.'+difficulty
   best=[]
   try{
     const stored=JSON.parse(localStorage.getItem(save))
     if(Array.isArray(stored)&&stored.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))best=stored
   }catch{}
   Object.assign(s,{speed:23,d:0,u:0,dx:0,lateral:0,yaw:0,boost:0,high:0,brake:0})
   exhaust.reset()
   ghost.visible=false
   passed=cleared=gatePoints=0
   clock=pass=delay=section=bonus=radio=acc=0;battery=70;notice='';finished=false;tape=[]
   traffic.forEach((o,i)=>{o.at=58+i*47;o.past=false;o.obj.visible=false})
 }
 reset()
 function press(a){
   if(a==='alt'){radio=1-radio;api.sound?.('radio')}
   if(a==='action'&&!blocked(api,'boost',{active:s.boost>0,low:battery<30})){battery-=30;s.boost=1.52;api.sound?.('boost')}
 }
 function pose(o,d,u){
   const p=surface(d,u),f=surface(d+1.28,u).sub(surface(d-1.33,u)).normalize()
   const side=surface(d,u+.97).sub(surface(d,u-.97)).normalize()
   normal.crossVectors(side,f).normalize()
   ahead.copy(f)
   // Align the wheelbase with the secant through both axles. The tyres
   // in Vector extend 2.5 mm below its local origin.
   o.position.copy(p).addScaledVector(normal,o===car||o===ghost?rideHeight(d,u,normal):o.name==='Comet' ? .0078 : .13)
   o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f.clone().cross(normal),normal,f.clone().negate()))
 }
 function update(dt,active,h){
   if(!active&&!finished)s.d=0
   if(active){
     acc+=dt
     while(acc>=1/60&&s.d<length){
       const oldD=s.d,oldU=s.u
       drive(s,axis(h)*(this.throttle||1),h.has('down'),1/60)
       const fraction=s.d<=length?1:(length-oldD)/(s.d-oldD)
       clock+=fraction/60;acc-=1/60
       if(fraction<1){s.u=T.MathUtils.lerp(oldU,s.u,fraction);s.d=length}
       if(tape.length<=Math.floor(clock*10))tape.push([+s.d.toFixed(2),+s.u.toFixed(2)])
       if(cleared<3&&s.d>=gates[cleared*2].d){
         // Interpolate exactly at the plane, not at the end of a slow render frame.
         const u=T.MathUtils.lerp(oldU,s.u,(gates[cleared*2].d-oldD)/(s.d-oldD))
         const gate=gates[2*cleared+Number(u>0)]
         cleared++
         if(abs(u-gate.u)<4.6){
           passed++
           if(gate.high){gatePoints+=350;battery=min(100,battery+40);notice='磁軌 +350 分 · 電量 +40'}
           else{bonus+=4;notice='橋下 +4 秒'}
           api.sound?.(gate.high?'gold':'cyan',gate.high?.54:-.54)
         }else{
           notice='錯過光環 · '+(u>gate.u?'太靠右':'太靠左')
           api.sound?.('blocked')
         }
         delay=1.25
       }
     }
     delay-=dt
     if(s.d>(section+1)*600-80){
       section++;api.learn();api.sound?.('section')
       battery=min(100,battery+30)
     }
   }
   for(const gate of gates)gate.frame.visible=gate.guide.visible=gate.d-s.d<195&&gate.d>s.d-7
   let hazard=Infinity
   traffic.forEach((o,i)=>{
     o.at+=active?dt*(12+i):0
     const gap=o.at-s.d
     if(!o.past&&gap>0&&abs(o.lane-s.u)<2.2)hazard=min(hazard,gap/max(1,s.speed-12-i))
     if(gap< -16){o.at+=282;o.past=false}
     o.obj.visible=gap> -12&&gap<215
     pose(o.obj,o.at,o.lane)
     if(active&&!o.past&&abs(gap)<3.4){
       const dx=o.obj.position.distanceTo(surface(s.d,s.u))
       if(dx<2.15){s.speed=9;s.boost=0;bonus-=1.3;delay=.82;notice='擦撞　−1.3 s';o.past=true;api.sound?.('damage',Math.tanh(o.lane-s.u)*.68)}
       else if(gap<0&&dx<3.75){pass++;battery=min(100,battery+26);delay=.7;notice='擦身充電';o.past=true;api.sound?.('pass',o.lane>s.u?.75:-.75)}
     }
   })
   const old=replaySample(best,clock)
   ghost.visible=!!(active&&old&&ghost.userData.ready&&abs(s.d-old[0])<80&&abs(old[0]-s.d)+abs(s.u-old[1])>2)
   if(ghost.visible){
     if(!ghost.userData.tinted){
       ghost.traverse(o=>{if(o.isMesh)o.material=new T.MeshBasicMaterial({color:0x64fdff,transparent:true,opacity:.19,depthWrite:false})})
       ghost.userData.tinted=true
     }
     pose(ghost,...old)
   }
   waterTime.value=clock
   sea.position.z=-s.d
   for(const g of track.children)g.visible=g.userData.d>s.d-140&&g.userData.d<s.d+260
   pose(car,s.d,s.u)
   car.rotateY(s.yaw)
   shadow.position.copy(surface(s.d,s.u)).addScaledVector(normal,.012)
   shadow.quaternion.copy(car.quaternion);shadow.rotateX(-Math.PI/2)
   const brake=active&&h.has('down')
   s.brake+=(Number(brake)-s.brake)*(1-Math.exp(-dt*12))
   spoiler.rotation.x=-.12-.43*s.brake
   tail.intensity=1.13+3.8*s.brake
   const flow=exhaust.update(active?dt:0,s,brake,normal)
   const portrait=camera.aspect<1
   const eye=car.position.clone().addScaledVector(ahead,portrait?-9.1:-7.52).addScaledVector(normal,2.18).addScaledVector(up,1.68)
   if(!active&&!finished)eye.add(portrait?V(0,1,0):V(-4.4,.4,-1))
   camera.position.copy(eye)
   sun.position.copy(car.position).add(V(-19,23,-16));sun.target.position.copy(car.position)
   camera.up.copy(up).lerp(normal,.18).normalize()
   camera.fov=(portrait?77:61)+7*smooth(flow,.17,1);camera.updateProjectionMatrix()
   camera.lookAt(surface(s.d+14,s.u).add(V(0,.18,0)))
   if(!active&&portrait)camera.lookAt(car.position.clone().add(V(0,-2.4,-1)))
   if(!active)return
   const time=limit-clock+bonus,required=difficulty+1
   api.stats(Math.floor(s.d)+' m　'+Math.round(s.speed*3.6)+' km/h　電量 '+battery+'　過門 '+passed+'/'+required+'　'+Math.max(0,Math.ceil(time))+'s')
   const next=gates[cleared*2+Number(s.u>0)],remaining=next?.d-s.d
   const hint=remaining<150?(next.high?'金環':'青環')+' · '+lineHint(next.u-s.u)+' '+Math.ceil(remaining)+' m':
     remaining<280?'左青環 +4 秒　右金環 +350 分':cleared===3?'終點前衝刺':radio?'FM 02 · MIRAGE':'FM 01 · CITRUS'
   api.suggest?.(hazard>=1.5&&battery>=30&&s.boost<=0&&!brake&&(cleared===3||remaining>175)?'action':'')
   api.cue(delay>0?notice:hazard<1.25?'前方有車，變線':hint,hazard<1.25||delay>0)
   const eliminated=passed+3-cleared<required
   if(time<=0||s.d>=length||eliminated){
     finished=true
     const won=s.d>=length&&passed>=required&&time>=0
     if(won&&(!best.length||best.length>tape.length)){
       best=tape;try{localStorage.setItem(save,JSON.stringify(best))}catch{}
     }
     api.finish(won?'抵達日落港':eliminated?'過門數不足':'錯過末班車',
       '通過 '+passed+' 道門 · '+(eliminated?'沿地面箭頭提早回正':('高線 '+s.high.toFixed(1)+' 秒 · 擦身 '+pass+' 次')),
       Math.floor(gatePoints+s.d+s.high*90+pass*120+max(0,time)*60*Number(won)),won)
   }
 }
 return {portraits:[photoAnchor(car,.88,1.36)],reset,press,update,get intensity(){return radio},get ambience(){return {speed:s.speed/50,brake:s.brake>.25}}}
})
