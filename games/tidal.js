import {T,mesh,box,ring,artifact,axis,game,neon,alloy,clamp,glow,weld} from './terminal.js'
import {illuminate} from './stage.js'

const {sin,cos,abs,max,min}=Math, V=(...p)=>new T.Vector3(...p),up=V(0,1,0)
const smooth=T.MathUtils.smoothstep
export const length=1800
// Arc length across the road, including its bank. Both tyres and the mesh sample this surface.
export function surface(d,u){
 const t=((d%600)+600)%600
 const bank=smooth(t,165,290)*(1-smooth(t,385,510))
 const a=max(0,u)*bank/25
 const x=11*sin(d*.011)+(a?25*sin(a)/bank:u)
 const y=1.7*sin(.021*d)+(a?25*(1-cos(a))/bank:0)
 return V(x,y,-d)
}
export function drive(s,steer,brake,dt){
 const t=s.d%600,wall=t>165&&t<510
 s.boost=max(0,s.boost-dt)
 const speed=brake?13:s.boost?54:s.u>14?41:s.u< -6?27:34
 s.speed+=(speed-s.speed)*(1-Math.exp(-dt*2.4))
 const slope=max(0,s.u)/25*smooth(t,165,290)*(1-smooth(t,385,510))
 const slip=sin(slope)*max(0,44-s.speed)*1.4
 s.dx+=(steer*16-slip-s.dx)*min(1,9*dt)
 s.u=clamp(s.u+s.dx*dt,width(s.d,-1)+1.15,width(s.d,1)-1.15)
 s.d+=s.speed*dt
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
   for(let i=0;i<=25;i++){
     const d=section*100+i*4
     for(let j=0;j<=20;j++){
       const u=j<7?width(d,-1)*(7-j)/7:width(d,1)*(j-7)/13
       vertices.push(...surface(d,u).toArray())
       if(j&&i){const k=i*21+j;indices.push(k-22,k-21,k,k,k-1,k-22)}
     }
     for(const side of [-1,1]){
       const a=surface(d,width(d,side)),b=surface(d+4,width(d+4,side)),mid=a.clone().lerp(b,.5)
       if(i<25){
         for(const [h,y,m] of [[.55,.18,nickel],[.105,.5,side<0?amber:mint]]){
           const rail=box(g,m,mid.x,mid.y+y,mid.z,.18,h,a.distanceTo(b)+.09)
           rail.lookAt(b.x,b.y+y,b.z)
         }
         if(i%2===0){
           if(Math.abs(width(d,side))>11){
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
         box(g,nickel,q.x,q.y+3,-d,.27,7,.3)
         box(g,side>0?mint:amber,q.x,q.y+6,-d,.34,1.1,.35)
       }
       if(t<60||t>550){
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
export const tidal=game('sunward','左行穿橋，右推爬牆。維持速度與右推角度，煞車會滑回內圈。貼車補電，三次分流後抵港。','← → 轉向　Space 渦輪　↓ 煞車　X 換台',[['action','渦輪'],['down','煞車'],['alt','換台']],({scene,camera,api})=>{
 illuminate(scene,0xffc297)
 if(typeof window!=='undefined'){
   const env=new T.TextureLoader().load('archipelago.png')
   env.colorSpace=T.SRGBColorSpace;env.mapping=T.EquirectangularReflectionMapping
   scene.environment=env;scene.environmentIntensity=1.32
   scene.background=env
   scene.backgroundRotation.y=-Math.PI*.25
 }
 const sun=new T.DirectionalLight(0xffdfb4,3.8)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:.1,far:100})
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.025
 scene.add(sun,sun.target)
 scene.fog=new T.FogExp2(0xe9aa86,.0049)
 camera.far=380
 const track=road(scene),sea=mesh(scene,new T.PlaneGeometry(650,650,90,90),alloy(0x17536a,.47,.23),0,-6,0)
 sea.rotation.x=-Math.PI/2
 const pos=sea.geometry.attributes.position
 for(let i=0;i<pos.count;i++)pos.setZ(i,Math.sin(i*53)*.85)
 sea.geometry.computeVertexNormals()
 const car=artifact(scene,'Vector'),thrusters=[-1,1].map(s=>glow(car,0x5bffff,2,s*.68,.32,2.3))
 const spoiler=box(car,alloy(0x1f2732),0,1,1.86,2,.065,.38)
 const shadow=mesh(car,new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x070f19,opacity:.65,transparent:true}),0,-.06,0)
 shadow.scale.set(1.045,2.05,1);shadow.rotation.x=-Math.PI/2
 const traffic=Array.from({length:6},(_,i)=>({obj:artifact(scene,'Comet',0,0,0,1.56),lane:[-4,0,4,0,-4,4][i]}))
 const ghost=artifact(scene,'Vector')
 let best=[]
 const save='arcade.sunward.replay.v1'
 try{best=JSON.parse(localStorage.getItem(save))||[]}catch{}
 const s={},normal=V(),ahead=V()
 let radio,clock,battery,bonus,pass,delay,notice,section,acc,tape,finished
 function reset(){
   Object.assign(s,{speed:23,d:0,u:0,dx:0,boost:0,high:0})
   clock=pass=delay=section=bonus=radio=acc=0;battery=70;notice='';finished=false;tape=[]
   traffic.forEach((o,i)=>{o.at=58+i*47;o.past=false})
 }
 reset()
 function press(a){
   if(a==='alt'){radio=1-radio;api.tone(670,.1)}
   if(a==='action'&&!s.boost&&battery>=30){battery-=30;s.boost=1.52;api.tone(123,.25,'sawtooth')}
 }
 function pose(o,d,u){
   const p=surface(d,u),f=surface(d+1,u).sub(p).normalize()
   const side=surface(d,u+.01).sub(p).normalize()
   normal.crossVectors(side,f).normalize()
   ahead.copy(f)
   o.position.copy(p).addScaledVector(normal,.13)
   o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f.clone().cross(normal),normal,f.clone().negate()))
 }
 function update(dt,active,h){
   if(!active&&!finished)s.d=0
   if(active){
     acc+=dt
     while(acc>=1/60){
       drive(s,axis(h)*(this.throttle||1),h.has('down'),1/60)
       clock+=1/60;acc-=1/60
     }
     if(tape.length<=Math.floor(clock*10))tape.push([+s.d.toFixed(2),+s.u.toFixed(2)])
     delay-=dt
     if(s.d>(section+1)*600-80){
       section++;api.learn();api.tone(884,.2)
       battery=min(100,battery+30)
     }
   }
   traffic.forEach((o,i)=>{
     o.at+=active?dt*(12+i):0
     const gap=o.at-s.d
     if(gap< -16){o.at+=282;o.past=false}
     o.obj.visible=gap> -12&&gap<215
     pose(o.obj,o.at,o.lane)
     if(active&&!o.past&&abs(gap)<3.4){
       const dx=o.obj.position.distanceTo(surface(s.d,s.u))
       if(dx<2.15){s.speed=9;s.boost=0;bonus-=1.3;delay=.82;notice='擦撞　−1.3 s';o.past=true;api.tone(77,.2)}
       else if(gap<0&&dx<3.75){pass++;battery=min(100,battery+26);delay=.7;notice='擦身充電';o.past=true;api.tone(632,.1)}
     }
   })
   const old=best[Math.floor(clock*10)]
   ghost.visible=!!(active&&old&&ghost.userData.ready&&abs(s.d-old[0])<80&&abs(old[0]-s.d)+abs(s.u-old[1])>2)
   if(ghost.visible){
     if(!ghost.userData.tinted){
       ghost.traverse(o=>{if(o.isMesh)o.material=new T.MeshBasicMaterial({color:0x64fdff,transparent:true,opacity:.19,depthWrite:false})})
       ghost.userData.tinted=true
     }
     pose(ghost,...old)
   }
   sea.position.z=-s.d
   for(const g of track.children)g.visible=g.userData.d>s.d-140&&g.userData.d<s.d+260
   pose(car,s.d,s.u)
   car.rotateY(-s.dx*.012)
   spoiler.rotation.x=h.has('down')?-.55:-.12
   thrusters.forEach(o=>o.scale.setScalar(s.boost?3.9:1.3))
   const portrait=camera.aspect<1
   const eye=car.position.clone().addScaledVector(ahead,portrait?-10.6:-7.65).addScaledVector(normal,1.5).addScaledVector(up,1.88)
   if(!active&&!finished)eye.add(portrait?V(0,1,0):V(-4.4,.4,-1))
   camera.position.copy(eye)
   sun.position.copy(car.position).add(V(-19,23,-16));sun.target.position.copy(car.position)
   camera.up.copy(up).lerp(normal,.18).normalize()
   camera.fov=(portrait?77:61)+(s.boost?7:0);camera.updateProjectionMatrix()
   camera.lookAt(surface(s.d+10,s.u).add(V(0,.15,0)))
   if(!active&&portrait)camera.lookAt(car.position.clone().add(V(0,-2.4,-1)))
   if(!active)return
   const time=63-clock+bonus
   api.stats(Math.floor(s.d)+' m　'+Math.round(s.speed*3.6)+' km/h　⚡'+battery+'　'+Math.ceil(time)+'s')
   const t=s.d%600
   api.cue(delay>0?notice:t>80&&t<205?'← 橋下　上牆 →':t>220&&t<470?s.u>14?'磁軌　'+s.high.toFixed(1)+'s':s.u< -5?'橋下低線':'右推上牆':radio?'FM 02 · MIRAGE':'FM 01 · CITRUS')
   if(time<=0||s.d>=length){
     finished=true
     if(s.d>=length&&(!best.length||best.length>tape.length)){
       best=tape;try{localStorage.setItem(save,JSON.stringify(best))}catch{}
     }
     api.finish(s.d>=length?'抵達日落港':'錯過末班車','高線 '+s.high.toFixed(1)+' 秒 · 擦身 '+pass+' 次',Math.floor(s.d+s.high*90+pass*120+max(0,time)*60))
   }
 }
 return {reset,press,update,get intensity(){return radio}}
})
