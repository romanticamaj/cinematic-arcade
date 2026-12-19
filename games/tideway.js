import {anchor as photoAnchor} from '../arcade/portrait.js'
import {blocked} from '../arcade/locks.js'
import {modeIndex} from '../arcade/pace.js'
import {fit} from './models.js'
import {T,weld,mesh,glow,box,ring,neon,alloy,mod,artifact,game,stage,overhead} from './terminal.js'

export const tideway=game('tideway','方向鍵或觸控方向盤逐格跳。避開貨車，踏上木筏，等浮台降低再跳上去。到金環送燈。中途繞去取粉燈，可立即恢復凝時。青圈表示下一跳可以落腳，紅叉表示還要等。空白鍵可暫停車流與水流。','方向鍵 跳躍　Space 凝時',[['up','↑'],['left','←'],['down','↓'],['right','→'],['action','凝時']],({scene,camera,api})=>{
 const field=stage(scene,'tideway',12,14),pivot=new T.Vector3()
 const pip=new T.Group()
 pip.name='Pip'
 pip.position.z=6
 pip.scale.setScalar(.94)
 scene.add(pip)
 fit(pip,'River')
 const handle=new T.Group()
 handle.position.set(.392,.564,.386)
 pip.add(handle)
 fit(handle,'Beacon')
 glow(handle,0xffba41,.74,0,-.27,0,.49)
 const lampLight=new T.PointLight(0xff9d3a,.56,1.6)
 handle.add(lampLight);lampLight.position.set(.055,-.27,.065)
 const sky=scene.children.find(o=>o.isMesh&&o.material.isShaderMaterial)
 sky.visible=true
 const pier=new T.Group();scene.add(pier)
 box(pier,alloy(0x51351e),0,.02,7.5,12,.1,2)
 const oak=alloy(0x6d331d,.13,.48),edge=alloy(0xa47343,.61,.24)
 for(const z of [8,7,6,1,-5,-6])for(let i=0;i<7;i++){
   const x=(i-3)*1.7
   for(let k=-2;k<3;k++)box(pier,(i+k)%3?oak:edge,x,.083,z+k*.193,1.68,.036,.184)
   for(const sign of [-1,1])box(pier,edge,x+sign*.72,.103,z,.063,.019,.97)
 }
 for(const s of [-1,1])for(let i=0;i<7;i++){
   const z=6-i*2
   box(pier,oak,s*5.95,.48,z,.182,1.35,.182)
   box(pier,edge,s*5.95,1.16,z,.24,.14,.24)
   if(i<6)for(let k=0;k<2;k++)box(pier,oak,s*5.95,.5+k*.48,z-1,.1,.11,2)
 }
 const blossom=[0xbe4665,0xfa929a,0xffd7c5].map(c=>alloy(c,.04,.75))
 const bark=alloy(0x481830,.08,.83)
 for(const side of [-1,1])for(let i=0;i<4;i++){
   const x=side*(7.3+.6*(i%2)),z=-8+i*3.4
   for(let j=-1;j<=1;j++){
     const tip=new T.Vector3(x+side*j*1.55,3.9-.65*j*j+.29*i,z+j*.81)
     const branch=new T.CatmullRomCurve3([new T.Vector3(x,-.5,z),new T.Vector3(x+side*.43,1.3,z+.3),tip])
     mesh(pier,new T.TubeGeometry(branch,6,.145,6),bark,0,0,0)
     for(let k=0;k<10;k++){
       const a=k*2.4+i
       const bud=mesh(pier,new T.IcosahedronGeometry(.71,0),blossom[k%3],tip.x+.84*Math.cos(a),tip.y+.21*(k%3),tip.z+.83*Math.sin(a))
       bud.scale.set(1.31,.66,1)
       bud.rotation.y=a
     }
   }
 }
 weld(pier)
 const route=[-3,3,0],lights=[],lanes=[]
 const pavement=alloy(0x253040,.18,.57),bank=alloy(0x553723,.16),lamp=neon(0xffa314)
 for(let n=0;n<=12;n++){
   const road=n>=1&&n<=4,river=n>=6&&n<=10,z=6-n
   if(!river)box(scene,road?pavement:bank,0,.015,z,12,.12,.999)
   if(n===1||n===4)for(let k=-3;k<=3;k++)box(scene,field.gold,k*1.69,.078,z+(n===1?.43:-.43),1.64,.012,.044)
   if(road)for(let i=-5;i<=5;i++)box(scene,field.gold,i,.083,z-.47,.51,.014,.045)
   if(!river&&!road)continue
   const speed=(n%2?1:-1)*(river?1.04+n*.07:1.78+n*.32)
   const pieces=[]
   for(let j=0;j<3;j++){
     const obj=new T.Group();obj.name=river?"raft":"traffic";scene.add(obj);obj.position.z=z
     if(river){
       artifact(obj,'LanternRaft')
     }else{
       const car=artifact(obj,'Comet',0,.077,0,.72)
       const shade=mesh(obj,new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x080817,transparent:true,opacity:.65,depthWrite:false}),.02,.099,.03)
       shade.rotation.x=-Math.PI/2;shade.scale.set(1.015,.46,1)
       car.rotation.y=-Math.sign(speed)*Math.PI/2
       const variant=[0x176a77,0x9d1616,0x25458d,0xc07018][(j+n)%4]
       obj.userData.paint=variant
       for(const s of [-1,1])glow(obj,0xff7625,.46,-Math.sign(speed)*.84,.28,s*.23,.55)
     }
     pieces.push(obj)
   }
   lanes.push({n,speed,pieces,river})
 }
 for(const x of route){
   const gate=ring(scene,lamp,.54,.059,x,.47,-6)
   gate.name='Lantern gate '+lights.length
   lights.push(gate)
 }
 const charm=mesh(scene,new T.OctahedronGeometry(.31),neon(0xff557e),2,.61,1)
 ring(charm,edge,.4,.034,0,0,0)
 glow(charm,0xff6280,1.5,0,0,0)
 // Project the next hop onto the lane at landing time, including the end of a freeze.
 const preview=new T.Group()
 preview.name='Next landing'
 scene.add(preview)
 const safe=ring(preview,new T.MeshBasicMaterial({color:0x8ffff2}),.205,.045,0,0,.025)
 mesh(preview,new T.CircleGeometry(.32,28),new T.MeshBasicMaterial({color:0x081923,transparent:true,opacity:.86}),0,0,0)
 const stop=new T.Group()
 preview.add(stop)
 const dangerInk=new T.MeshBasicMaterial({color:0xff6744})
 for(const side of [-1,1])box(stop,dangerInk,0,0,.025,.084,.47,.038).rotation.z=side*Math.PI/4
 let collected,refill,difficulty,quota,reason
 let lift=0,x,n,jump,origin,waiting,cool,ice,life,delivered,clock,time,penalty
 function home(row=0){
   n=row;x=jump=lift=0;waiting=null;pip.rotation.set(-.28,0,0);pip.position.set(0,.08,6-row);origin=pip.position.clone()
 }
 function reset(){
   difficulty=modeIndex(api.mode);quota=difficulty===0?1:3
   home();reason='';collected=refill=0;charm.visible=true;life=[5,4,3][difficulty]
   delivered=clock=penalty=cool=ice=0;time=[90,90,75][difficulty]
 }
 reset()
 function press(key){
   if(key==='action'&&!blocked(api,'freeze',{cool:cool>0})){ice=[2.6,1.85,1.6][difficulty];cool=[4,7,7][difficulty];api.sound?.('freeze')}
   if(['up','left','right','down'].includes(key))waiting=key
 }
 function follow(){
   const finish=T.MathUtils.smoothstep(6-pip.position.z,6.75,11.5)
   // Follow the arc on screen. The logical destination changes on take-off.
   const px=pip.position.x
   const center=T.MathUtils.lerp(px,(px+(route[delivered]??px))/2,finish)
   const push=Math.max(0,Math.abs(px-center)*2.6/camera.aspect-3.6)
   pivot.set(center,.13,Math.max(-6,pip.position.z-2.35))
   camera.position.set(center,5.6+push,pivot.z+6.7+push*.6)
   camera.lookAt(pivot)
 }
 function update(dt,active,h){
   if(!active)dt=0
   refill-=dt
   charm.position.x=delivered===1?-2:2
   charm.rotation.y+=dt*2.2
   charm.position.y=.56+.092*Math.sin(clock*4)
   field.tick(dt);time-=dt;ice-=dt;cool-=dt;penalty-=dt
   if(ice<=0&&ice+dt>0)api.sound?.('thaw')
   if(cool<=0&&cool+dt>0)api.sound?.('ready')
   const speed=[.72,1,1.15][difficulty]+delivered*.14
   const delta=Math.min(dt,Math.max(0,-ice))*speed
   clock+=delta
   for(const lane of lanes)lane.pieces.forEach((o,i)=>{
     o.position.x=mod(lane.speed*clock+i*5+lane.n*2.1+7.5,15)-7.5
     if(!lane.river&&o.userData.paint&&o.children[0].userData.ready){
       o.children[0].traverse(m=>{
         if(m.isMesh&&m.material.name==='Racing red'){
           m.material=m.material.clone();m.material.color.setHex(o.userData.paint)
         }
       })
       o.userData.paint=null
     }
     if(lane.river)o.position.y=.39+.39*Math.sin(clock*2.4+lane.n*1.03)
   })
   lights.forEach((o,i)=>{o.visible=i===delivered;o.rotation.y=.47*Math.sin(clock*2);o.position.y=.62+.1*Math.sin(time*4)})
   if(!active){follow();return}
   const landed=jump>0
   jump-=dt
   if(!landed&&jump<=0&&penalty<=0&&waiting){
     const key=waiting;waiting=null
     origin.copy(pip.position)
     const a=Number(key==='right')-Number(key==='left'),b=Number(key==='up')-Number(key==='down')
     if(Math.abs(x+a)<=5.6&&n+b>=0&&n+b<=12){
       const next=lanes.find(l=>l.river&&l.n===n+b)
       if(next&&next.pieces[0].position.y>lift+.59)api.feedback?.('等浮台下降')
       else{n+=b;x+=a;jump=Math.max(0,.17-dt);pip.rotation.y=a*.67;api.sound?.('hop',x/9,1+n*.035)}
     }else api.feedback?.('已到邊界')
   }
   let danger=false
   const lane=lanes.find(l=>l.n===n)
   if(lane&&jump<=0){
     const on=lane.pieces.some(o=>Math.abs(x-o.position.x)<(lane.river?1.72:1.073))
     if(lane.river&&on){x+=lane.speed*delta;api.learn?.()}
     danger=(lane.river?!on:on)||Math.abs(x)>5.85
   }
   if(landed&&jump<=0&&!danger)api.sound?.(lane?.river?'raft':'land',x/9)
   lift=lane?.river?lane.pieces[0].position.y:0
   const mix=Math.min(1,1-jump/.17)
   pip.position.lerpVectors(origin,new T.Vector3(x,lane?.river ? .19+lift : .08,6-n),mix)
   const hop=Math.sin(mix*Math.PI)
   pip.position.y+=hop*.71
   pip.rotation.x=-.28-hop*.12+.026*Math.sin(4*clock)
   handle.rotation.z=.27+.22*Math.sin(4*clock)+hop*.82
   handle.rotation.x=.23+hop*.62
   if(n===5&&jump<=0&&charm.visible&&Math.abs(x-charm.position.x)<.57){
     charm.visible=false;collected++;cool=0;refill=1;api.sound?.('collect')
   }
   if(danger){
     refill=0
     const island=lane?.river&&difficulty===0
     reason=lane?.river?(Math.abs(x)>5.85?'漂出河道，往中央跳':'落水，等木筏到圈下'):'撞車，先看車流再跳'
     life--;penalty=.49;api.sound?.(lane?.river?'water':'damage');field.pop(x,6-n);home(island?5:0)
   }else if(n===12&&jump<=0&&Math.abs(x-route[delivered])<.68){
     delivered++;charm.visible=true;api.sound?.('lantern');home();cool=0
   }
   follow()
   const next=lanes.find(l=>l.n===n+1)
   const high=next?.river&&next.pieces[0].position.y>lift+.59
   preview.visible=!!next&&jump<=0&&penalty<=0
   if(preview.visible){
     const duration=dt>0?Math.ceil(.17/dt)*dt:.17
     const ahead=Math.max(0,duration-Math.max(0,ice))*speed
     const on=next.pieces.some(o=>Math.abs(x-o.position.x-next.speed*ahead)<(next.river?1.72:1.073))
     safe.visible=!high&&(next.river?on:!on)
     stop.visible=!safe.visible
     preview.position.set(x,1.42+Math.max(lift,next.river?next.pieces[0].position.y:0),5-n)
     preview.quaternion.copy(camera.quaternion)
   }
   api.suggest?.(preview.visible&&safe.visible?'up':'')
   api.stats('送達 '+delivered+'/'+quota+'　命 '+life+'　凝時 '+(cool>0?Math.ceil(cool)+'s':'就緒')+'　'+Math.max(0,Math.ceil(time))+'s')
   const goal=route[delivered]-x
   api.cue(penalty>-.5&&reason?reason:refill>0?'凝時恢復　加 120 分':ice>0?'潮汐暫停':n>=11?Math.abs(goal)<.68?'向上送燈':goal>0?'金環在右側':'金環在左側':high?'等浮台下降':n===5&&charm.visible?'取粉燈恢復凝時':n===0?'青圈可跳，紅叉先等':'')
   if(delivered===quota||life<=0||time<=0){
     const won=delivered===quota
     const score=collected*120+delivered*500+(won?Math.ceil(time)*10+life*100:0)
     api.finish(won?'燈塔點亮':'錯過船班',(won?'':life<=0?reason+' · ':'時間到 · ')+delivered+' 盞 · '+score+' 分',score,won)
   }
 }
 return {portraits:[photoAnchor(pip,.79,1.01)],reset,press,update,pivot,cancelInput(){waiting=null},get intensity(){return n>=6?1:0},get ambience(){return {frozen:ice>0}}}
},true)
