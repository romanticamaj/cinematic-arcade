import {modeIndex} from '../arcade/pace.js'
import {anchor as photoAnchor} from '../arcade/portrait.js'
import {T,mesh,box,ring,artifact,axis,game,neon,alloy,glow,weld,clamp} from './terminal.js'
import {atmosphere} from './cinema.js'
const V=(...p)=>new T.Vector3(...p)
export const reach=(p,q,r)=>p.distanceToSquared(q)<=r*r
export function sling(body,velocity,anchor,dt){
 const line=anchor.clone().sub(body)
 const d=line.length()
 line.normalize()
 const stretch=Math.max(0,d-7)
 const force=Math.min(44,stretch*4+Math.max(0,-velocity.dot(line))*3)
 velocity.addScaledVector(line,force*dt)
 return force
}
export const foundry=game('drift','左桿上下左右飛行，穿過貨櫃上方或下方。按住 A 繫住亮起的吊環，放開沿切線掠取金色礦芯。B 減速。受損時可走另一側，穿過青環修復船體。每次鬆開後才能再連接。','方向鍵 飛行　Space 磁索　X 煞車',[['action','磁索'],['alt','煞車']],({scene,camera,api})=>{
 atmosphere(scene,'courier','drift')
 scene.fog=new T.FogExp2(0x13233a,.016)
 const steel=alloy(0x566575),black=alloy(0x202739),gold=alloy(0xc26e2d),hot=neon(0xff8a26),mint=neon(0x5affef)
 const rust=alloy(0xb3371e,.08,.77)
 const ship=artifact(scene,'Winch',0,0,0,.71)
 const geo=new T.Group()
 scene.add(geo)
 const lights=[new T.PointLight(0xff8325,75,22),new T.PointLight(0x7bdbff,63,22)]
 scene.add(...lights)
 const checkpoints=[]
 const cable=box(scene,hot,0,0,0,.046,.046,1)
 const jet=[-1,1].map(s=>glow(ship,0x47eaff,1.38,s*.74,0,1.28))
 // First teach the diagonal, then cross sides and vary the distance to the winch.
 const course=[2,-3,-5,4,5,-2,-5,6,-4,5,6,-3,-6,3]
 for(let i=0;i<course.length;i++){
   const z=-39-44*i,sign=i%2?-1:1
   const group=new T.Group();group.position.z=z;geo.add(group)
   const x=course[i]
   const cargo=new T.Group()
   group.add(cargo)
   for(let j=-3;j<=3;j++){
     box(cargo,rust,j*3.45,0,0,3.37,3.4,3.5)
     for(let k=-1;k<=1;k++)box(cargo,steel,j*3.45+k*1.46,0,1.8,.11,3.32,.18)
     for(let rib=-3;rib<=3;rib+=3){
       box(cargo,steel,j*3.45+rib*.347,0,1.755,.118,2.88,.05)
     }
     for(const s of [-1,1]){
       box(cargo,gold,j*3.45+s*1.41,0,1.95,.073,2.94,.083)
       box(cargo,steel,j*3.45,s*1.46,1.93,3.2,.17,.12)
       box(cargo,hot,j*3.45+s*1.12,1.25,1.84,.51,.116,.045)
     }
     box(cargo,gold,j*3.45,0,1.91,.15,4.2,.09).rotation.z=.72
     for(const side of [-1,1])box(cargo,side===sign?hot:mint,j*3.45,side*1.7,1.84,2.7,.087,.12)
   }
   weld(cargo)
   for(const m of cargo.children)m.material=m.material.clone()
   for(let j=0;j<4;j++){
     for(let i=0;i<32;i++){
       const a=i*Math.PI/16
       const x=13.66*Math.cos(a),y=13.66*Math.sin(a)
       box(group,black,x,y,j*11,.94,1.33,.95).rotation.z=a
       for(const s of [-1,1])box(group,i%4?gold:hot,x-.32*s*Math.sin(a),y+.32*s*Math.cos(a),j*11+.5,.86,.24,.07).rotation.z=a+.39
     }
     ring(group,steel,14,.37,0,0,j*11)
     ring(group,j===0?hot:mint,13.55,.055,0,0,j*11)
     for(const s of [-1,1]){
       box(group,steel,s*11.8,0,j*11,1.4,17,1.3)
       box(group,gold,s*9.4,-7.7,j*11,2.7,.41,8)
       box(group,hot,s*8.1,-7.5,j*11,.12,.16,7)
     }
   }
   for(const sign of [-1,1])for(let j=0;j<6;j++){
     box(group,j===3?hot:steel,sign*(9.4+.37*j),6.8,-15,.22,.24,44)
     box(group,black,sign*10.4,3,-j*7,1.44,12,.53).rotation.x=.4
   }
   const hook=V(clamp(x*1.6,-8,8),sign*6,z+9)
   box(group,gold,hook.x,hook.y+sign*4,9,.5,7,.7)
   weld(group)
   const pin=ring(scene,mint,.79,.106,...hook.toArray())
   const ore=mesh(scene,new T.IcosahedronGeometry(.83,0),gold,x,4*sign,z-2)
   mesh(ore,new T.IcosahedronGeometry(.88,0),new T.MeshBasicMaterial({color:0xffed8c,wireframe:true}),0,0,0)
   glow(ore,0xffa52d,5,0,0,0)
   const repair=ring(scene,mint,1.43,.11,-x,-4*sign,z-2)
   ore.name='Ore'
   const beacon=ring(scene,new T.MeshBasicMaterial({color:0xffda70}),1.58,.044,x,4*sign,z-2)
   checkpoints.push({group,cargo,pin,ore,z,hook,repair,beacon,used:false})
 }
 let velocity,life,count,t,idx,invincible,tension,linked,restored,difficulty,quota,cruise,spent,clean,chain,notice,until
 const p=ship.position
 function reset(){
   difficulty=modeIndex(api.mode);quota=[3,5,7][difficulty];cruise=[8,10,13][difficulty]
   spent=false;clean=chain=until=0;notice=''
   p.set(0,0,0);velocity=V(0,0,-cruise);life=5;restored=count=t=idx=invincible=tension=0;linked=null
   cable.visible=false
   for(const c of checkpoints){c.ore.visible=true;c.ore.rotation.y=0;c.used=false}
 }
 reset()
 function press(a){if(a==='action'){
   const gate=checkpoints[idx]
   if(gate&&p.z-gate.hook.z>=22)api.feedback?.('按住磁索，進入範圍自動連接',.62,false)
   api.sound?.('cast')
 }}
 function update(dt,active,h){
   lights[0].position.set(-3,-4,p.z-6)
   lights[1].position.set(4,6,p.z-1)
   const braking=h.has('alt')
   const dx=axis(h)*(this.throttle||1),dy=(Number(h.has('up'))-Number(h.has('down')))*(this.liftStrength||1)
   if(active){
     t+=dt;invincible-=dt;restored-=dt
     const gate=checkpoints[idx]
     const attached=linked
     if(!h.has('action')){linked=null;spent=false}
     else if(!spent&&!linked&&gate&&p.z-gate.hook.z<22&&p.z>gate.hook.z)linked=gate
     if(linked&&p.z<linked.hook.z-5){linked=null;spent=true}
     if(linked!==attached)api.sound?.(linked?'link':'unlink')
     velocity.x+=dx*dt*34;velocity.y+=dy*dt*34
     velocity.z+=((braking?-4:-cruise)-velocity.z)*dt*3
     velocity.x*=Math.exp(-dt*(braking?6:3.3));velocity.y*=Math.exp(-dt*(braking?6:3.3))
     tension=linked?sling(p,velocity,linked.hook,dt):0
     const oldZ=p.z,oldY=p.y
     p.addScaledVector(velocity,dt)
     p.x=clamp(p.x,-8,8);p.y=clamp(p.y,-6.4,6.4)
     if(gate){
       // Invulnerability only prevents another debit. Keep collision solid
       // while sliding along either the front face or the top/bottom face.
       if(Math.abs(gate.z-p.z)<2.82&&Math.abs(p.y)<2.19){
         if(invincible<=0){
           life--;invincible=1;chain=0;api.sound?.('damage')
         }
         if(oldZ>=gate.z+2.82){
           p.z=gate.z+2.82;velocity.z=0
           const side=dy||Math.sign(p.y)||1
           velocity.y=Math.sign(side)*Math.max(6,Math.abs(velocity.y))
         }else{
           p.y=(Math.sign(oldY)||1)*2.19;velocity.y=0
         }
       }
       if(life>0&&gate.ore.visible&&reach(gate.ore.position,p,[2.7,2.45,2.12][difficulty])){
         gate.ore.visible=false;count++;api.learn();api.sound?.('collect')
         if(invincible<=0){
           clean+=Math.min(5,++chain)*70
           notice='無傷採集 ×'+Math.min(5,chain);until=t+.85
         }
       }
       if(life>0&&life<5&&!gate.used&&reach(gate.repair.position,p,1.99)){
         gate.used=true;life++;restored=1;api.sound?.('heal')
       }
       if(p.z<gate.z-5){if(gate.ore.visible)chain=0;idx++}
     }
     api.suggest?.(!linked&&!spent&&gate&&p.z>gate.hook.z&&p.z-gate.hook.z<22?'action':'')
     api.stats('礦芯 '+count+'/'+quota+'　船體 '+life+'　'+Math.max(0,Math.ceil(75-t))+'s')
     const target=checkpoints[idx]?.ore.position
     const offset=(d,a,b)=>Math.abs(d)<1?'':d>0?a:b
     const align=target?offset(target.x-p.x,'右','左')+offset(target.y-p.y,'上','下'):''
     const cue=target?(align||'已對準')+'　'+Math.max(0,Math.round(p.z-target.z))+' m'+(life<5?'　青環修復':''):''
     api.cue(restored>0?'船體修復':invincible>.45?'擦撞，避開貨櫃':until>t?notice:spent?'鬆開磁索才能再連':linked?'鬆開滑行 · '+(align||'已對準'):cue)
     if(count===quota||life<=0||t>=75||checkpoints.length-idx+count<quota)api.finish(count===quota?'鑄場重啟':'拖船返航',count+' 枚礦芯 · 無傷加分 '+clean,count*500+life*80+clean+Math.max(0,Math.floor(75-t))*6,count===quota)
   }
   for(const c of checkpoints){
     const show=p.z-c.z<96&&p.z-c.z> -44
     c.group.visible=c.pin.visible=show
     c.repair.visible=show&&!c.used&&life<5
     if(p.z-c.z< -44)c.ore.visible=false
     c.beacon.visible=c===checkpoints[idx]&&c.ore.visible&&p.z>c.ore.position.z
     c.ore.rotation.y+=dt
     c.pin.material=c===linked?hot:mint
   }
   cable.visible=!!linked
   if(linked){
     cable.position.copy(p).lerp(linked.hook,.5);cable.scale.z=p.distanceTo(linked.hook);cable.lookAt(linked.hook)
   }
   ship.rotation.set(velocity.y*.034,-velocity.x*.034,-velocity.x*.051)
   jet.forEach(o=>o.scale.setScalar(braking?.9:2+tension*.025))
   const portrait=camera.aspect<1
   camera.fov=portrait?78:64;camera.updateProjectionMatrix()
   camera.position.set(p.x*.86,p.y*.86+1.9,p.z+(portrait?8:5.6))
   camera.lookAt(p.x*.75,p.y*.82+.55,p.z-9)
   // Fade only the obstacle behind the tug, never the entire tunnel.
   for(const c of checkpoints)if(c.group.visible){
     const alpha=T.MathUtils.smoothstep(p.z-c.z,-2.6,.6)
     c.cargo.visible=alpha>0
     for(const part of c.cargo.children){
       const m=part.material
       if(m.transparent!==(alpha<1)){
         m.transparent=alpha<1;m.depthWrite=alpha===1;m.needsUpdate=true
       }
       m.opacity=alpha
     }
   }
 }
 return {portraits:[photoAnchor(ship,.42,1.24)],press,reset,update,get intensity(){return tension/44},get ambience(){return {speed:-velocity.z/10,brake:velocity.z> -6}}}
})
