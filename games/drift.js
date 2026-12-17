import {anchor as photoAnchor} from '../arcade/portrait.js'
import {blocked} from '../arcade/locks.js'
import {T,mesh,ring,glow,neon,alloy,clamp,mod,artifact,axis,game,stage,overhead} from './terminal.js'

export const drift=game('drift','左右旋轉，↑ 推進、↓ 煞車。搖桿可斜推，同時加速轉向。按住空白鍵採礦，X 開磁場牽引礦芯。集齊 8 枚即可返航。','← → 轉向　↑ 推進　↓ 煞車　Space 採礦　X 磁場',[['action','採礦'],['up','推進'],['down','煞車'],['alt','磁場']],({scene,camera,api})=>{
 const field=stage(scene,'drift',14,14),pivot=new T.Vector3()
 const ship=artifact(scene,'Mantis')
 const engine=glow(ship,0x37edff,1.63,0,.27,.71)
 const aura=ring(scene,field.accent,1,.023,0,.18,0)
 aura.rotation.x=Math.PI/2
 const rock=new T.IcosahedronGeometry(1,1),ore=new T.OctahedronGeometry(.23),bead=new T.SphereGeometry(.092,8,8)
 const metal=alloy(0x54586a,.48,.41),amber=neon(0xffa516,2.2)
 const objects=[]
 let t,vx,vz,theta,cool,magnet,delay,life,immune,score,gems,wave
 function add(kind,x,z,dx,dz,r){
   const o=mesh(scene,kind==='rock'?rock:kind==='ore'?ore:bead,kind==='rock'?metal:kind==='ore'?amber:field.accent,x,.35,z)
   o.name=kind
   o.scale.setScalar(kind==='rock'?r:1)
   if(kind==='rock'){
     const lines=new T.LineSegments(new T.EdgesGeometry(rock),new T.LineBasicMaterial({color:r>.6?0x66ccff:0xed7f43}))
     o.add(lines)
   }else glow(o,kind==='ore'?0xffb425:0x62efff,1.25,0,.06,0)
   objects.push({kind,o,r,dx,dz,age:0})
 }
 function spawn(){
   wave++
   for(let i=0;i<4+wave;i++){
     const a=i*2*Math.PI/(4+wave)+wave*.4
     add('rock',Math.sin(a)*6,Math.cos(a)*6,Math.cos(a)*1.34-Math.sin(a)*.77,-Math.sin(a)*1.34-Math.cos(a)*.77,.88)
   }
 }
 function remove(p){
   scene.remove(p.o)
   p.o.traverse(o=>{
     if(o.isLineSegments){o.geometry.dispose();o.material.dispose()}
     if(o.isSprite)o.material.dispose()
   })
   objects.splice(objects.indexOf(p),1)
 }
 function reset(){
   for(const p of [...objects])remove(p)
   t=vx=vz=theta=cool=magnet=delay=score=gems=wave=0;life=3;immune=2
   ship.position.set(0,0,0);spawn()
 }
 reset()
 function press(a){
   if(a==='alt'&&!blocked(api,'magnet',{cool:delay>0})){magnet=2.1;delay=6;api.sound?.('magnet')}
   if(a==='action'&&cool<=0){
     cool=.19
     add('shot',ship.position.x,ship.position.z,-Math.sin(theta)*11+vx,-Math.cos(theta)*11+vz,.1)
     api.sound?.('mine')
   }
 }
 function move(p,dx,dz,dt){
   p.x=mod(p.x+dx*dt+7,14)-7;p.z=mod(p.z+dz*dt+7,14)-7
 }
 function update(dt,active,h){
   overhead(camera,pivot,14,14,.16)
   if(!active)return
   t+=dt;cool-=dt;delay-=dt;magnet-=dt;immune-=dt;field.tick(dt)
   theta-=axis(h)*dt*3.9*(this.throttle||1)
   ship.rotation.y=theta
   ship.rotation.z=-axis(h)*.26
   if(h.has('up')){vx-=Math.sin(theta)*dt*8;vz-=Math.cos(theta)*dt*8}
   const drag=Math.exp(-dt*(h.has('down')?5:.22))/Math.max(1,Math.hypot(vx,vz)/7)
   vx*=drag;vz*=drag
   move(ship.position,vx,vz,dt)
   if(h.has('action'))press('action')
   engine.material.opacity=h.has('up') ? .97 : .27
   aura.position.copy(ship.position);aura.visible=magnet>0||immune>0;aura.scale.setScalar(magnet>0?3.2:.92)
   for(const p of [...objects]){
     if(!p.o.parent)continue
     p.age+=dt
     const pos=p.o.position
     p.o.rotation.y+=dt;p.o.rotation.z+=dt*.69
     move(pos,p.dx,p.dz,dt)
     if(p.kind==='shot'){
       if(p.age>1.21){remove(p);continue}
       const hit=objects.find(q=>q.kind==='rock'&&q.o.position.distanceTo(pos)<q.r+.1)
       if(!hit)continue
       field.pop(pos.x,pos.z);remove(hit);remove(p);api.learn?.();score+=55;api.sound?.('rock')
       if(hit.r>.6){
         for(const sign of [-1,1])add('rock',pos.x,pos.z,hit.dx+sign*1.6,hit.dz-sign*1.2,.41)
       }else add('ore',pos.x,pos.z,hit.dx*.24,hit.dz*.24,.26)
     }else{
       const dist=Math.hypot(pos.x-ship.position.x,pos.z-ship.position.z)
       if(p.kind==='ore'){
         if(dist<(magnet>0?3.3:1.25))pos.lerp(ship.position,1-Math.exp(-dt*6))
         if(dist<.71){remove(p);score+=250;gems++;api.sound?.('collect')}
       }else if(dist<p.r+.36&&immune<=0){
         life--;immune=2.2;vx*=-.45;vz*=-.45;api.sound?.('damage')
       }
     }
   }
   if(!objects.some(o=>o.kind==='rock')&&gems<8)spawn()
   api.stats('礦芯 '+gems+'/8　命 '+life+'　磁場 '+(delay>0?Math.ceil(delay)+'s':'就緒')+'　'+score+' 分')
   api.cue(magnet>0?'磁場牽引':'')
   if(life<=0||gems>=8)api.finish(gems>=8?'鑄場重啟':'失去訊號',gems+' 枚礦芯 · '+score+' 分',score,gems>=8)
 }
 return {portraits:[photoAnchor(ship,.3,1.65)],reset,press,update,pivot,get intensity(){return Math.min(.96,t/68)}}
})
