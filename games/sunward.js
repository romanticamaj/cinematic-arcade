import {anchor as photoAnchor} from '../arcade/portrait.js'
import {blocked} from '../arcade/locks.js'
import {T,box,mesh,glow,weld,ring,neon,alloy,clamp,mod,artifact,axis,game,stage} from './terminal.js'
export const sunward=game('sunward','自動加速，左右轉向、↓ 煞車。擦身超車補能，空白鍵渦輪，X 換電台。每 600 公尺左行走海岸、右行闖山道賺加分。','← → 轉向　↓ 煞車　Space 渦輪　X 換台',[['action','渦輪'],['down','煞車'],['alt','換台']],({scene,camera,api})=>{
 const field=stage(scene,'sunward',12,72),pivot=new T.Vector3()
 const car=artifact(scene,'Comet',0,0,4,1.19)
 const road=alloy(0x3b3041,.11,.74),stripe=neon(0xffde82),rail=neon(0xff5534)
 const parts=[],traffic=[],cliffs=[]
 const trails=[-1,1].map(s=>glow(car,0xff2e08,.84,s*.37,.33,1.26))
 scene.fog=new T.FogExp2(0xf9996b,.022)
 const basalt=alloy(0x883d39,.07,.72)
 for(let i=0;i<35;i++){
   const p=new T.Group()
   scene.add(p);parts.push(p)
   box(p,road,0,-.14,0,12,.27,2.07)
   for(const s of [-1,1]){
     box(p,i%2?stripe:rail,s*5.84,.03,0,.25,.14,2)
     if(i%2)box(p,stripe,s*1.94,.01,0,.087,.02,1.08)
     if(i%2===0){
       box(p,field.frame,s*6.11,.42,0,.096,.91,.091)
       box(p,rail,s*6.11,.88,0,.148,.12,.141)
     }
     box(p,field.gold,s*6.11,.606,0,.089,.099,2.16)
     if(i%4===0){
       artifact(p,'Palm',s*7,-.45,0,1.3)
       const cliff=mesh(p,new T.DodecahedronGeometry(1,1),basalt,12*s,-1,0)
       cliff.scale.set(3.2,4.4+2*Math.sin(i),4.2)
       const bank=new T.Group()
       p.add(bank);bank.attach(cliff);cliffs.push({bank,s})
     }
   }
   weld(p)
 }
 for(let i=0;i<5;i++){
   const obj=artifact(scene,'Comet')
   obj.name='Traffic'
   box(obj,i%2?stripe:field.accent,0,.71,0,.25,.045,.59)
   traffic.push({obj})
 }
 const arch=new T.Group()
 scene.add(arch)
 for(const s of [-1,1]){
   const gate=ring(arch,s===1?rail:field.accent,2.86,.125,s*2.96,0,0)
   gate.scale.y=1.61
 }
 let brake=false
 let x,distance,speed,time,charge,boost,immune,radio,route,segment,score,pass,combo,notice,until
 function recycle(t,i,d){
   t.at=d;t.lane=mod(i+Math.floor(d/37),3)-1;t.near=false
 }
 function reset(){
   x=distance=boost=immune=radio=route=segment=score=pass=combo=until=0
   time=32;charge=65;speed=18;notice=''
   traffic.forEach((o,i)=>recycle(o,i,18+17*i))
 }
 reset()
 function press(a){
   if(a==='action'&&!blocked(api,'boost',{active:boost>0,low:charge<30})){charge-=30;boost=1.62;api.sound?.('boost')}
   if(a==='alt'){radio=1-radio;api.sound?.('radio')}
 }
 function update(dt,active,h){
   if(!active)return
   time-=dt;boost-=dt;immune-=dt;until-=dt;field.tick(dt)
   const turn=axis(h)*(this.throttle||1)
   const curve=Math.sin(distance*.012)*(.003+route*.002)
   brake=h.has('down')
   const desired=brake?13:boost>0?52:34
   speed+=(desired-speed)*dt*1.5
   x=clamp(x+(turn*10-curve*speed*14)*dt,-5.28,5.28)
   if(Math.abs(x)>5.13)speed*=Math.exp(-dt*2.2)
   distance+=speed*dt
   const bend=z=>curve*(4-z)**2
   car.position.x=x;car.rotation.y=-turn*.17;car.rotation.z=-turn*.08
   for(const light of trails){
     light.material.color.setHex(boost>0?0x00cdff:0xff2708)
     light.scale.setScalar(boost>0?2.34:immune>0?1.7:.97)
   }
   for(const {bank,s} of cliffs)bank.visible=route===1||s===1
   if(immune>0)car.rotation.z+=.075*Math.sin(immune*28)
   for(let i=0;i<parts.length;i++){
     const z=10-mod(i*2+10-distance,70)
     const p=parts[i]
     p.position.set(bend(z),0,z)
     p.rotation.y=-Math.atan(2*curve*(4-z))
   }
   const remaining=600*(segment+1)-distance
   arch.visible=remaining<58
   arch.position.set(bend(4-remaining),0,4-remaining)
   if(remaining<=0){
     route=x>0?1:0;score+=route?850:350;segment++;time+=16
     notice=route?'山道　+850':'海岸　+350';until=1.6
     api.learn?.();api.sound?.('section')
   }
   traffic.forEach((t,i)=>{
     t.at+=dt*(route?9:14)
     const gap=t.at-distance,z=4-gap
     const lane=t.lane*3.39+Math.sin(t.at*.036+i)*.45
     t.obj.position.set(lane+bend(z),0,z)
     t.obj.rotation.y=-Math.atan(2*curve*gap)
     t.obj.visible=gap<58
     if(Math.abs(gap)<2.25&&!t.near){
       const dx=Math.abs(lane-x)
       if(dx<1.32&&immune<=0){
         speed=10;time-=2;immune=1.28;boost=combo=0;t.near=true
         notice='碰撞　−2 秒';until=.87;field.pop(x,4);api.sound?.('damage',Math.tanh(lane-x)*.68)
       }else if(gap<0&&dx<2.55&&dx>=1.32){
         charge=Math.min(100,charge+29);combo++;score+=100*combo;pass++
         notice='擦身 ×'+combo;until=.73;t.near=true;api.sound?.('pass',lane>x?.75:-.75)
       }
     }
     if(gap< -8){
       const tail=Math.max(...traffic.map(o=>o.at))
       recycle(t,i,tail+(route?15:19)+i%3)
     }
   })
   pivot.set(x*.59,.45,-4)
   camera.position.set(x*.81,4.3,camera.aspect<1?16:12.2)
   camera.lookAt(pivot)
   api.stats(Math.min(1800,Math.floor(distance))+' m　'+Math.round(speed*3.6)+' km/h　電量 '+charge+'　'+Math.ceil(time)+'s')
   api.cue(remaining<100&&segment===2?'終點':remaining<100&&segment<2?'← 海岸　山道 →':until>0?notice:radio?'FM 02 · MIRAGE':'FM 01 · CITRUS')
   if(segment===3||time<=0){
     score+=Math.floor(distance)+Math.max(0,Math.round(time*10))
     api.finish(segment===3?'抵達日落港':'錯過末班車',pass+' 次擦身 · '+score+' 分',score,segment===3)
   }
 }
 return {portraits:[photoAnchor(car,.66,1.34)],reset,press,update,pivot,get intensity(){return radio},get ambience(){return {speed:speed/52,brake}}}
})
