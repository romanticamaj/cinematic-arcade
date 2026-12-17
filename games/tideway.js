import {anchor as photoAnchor} from '../arcade/portrait.js'
import {blocked} from '../arcade/locks.js'
import {fit} from './models.js'
import {T,weld,mesh,glow,box,ring,neon,alloy,mod,artifact,game,stage,overhead} from './terminal.js'

export const tideway=game('tideway','方向鍵或觸控方向盤逐格跳。避開貨車，踏上木筏，等浮台降低再跳上去。到金環送燈。中途繞去取粉燈，可立即恢復凝時。空白鍵可暫停車流與水流，限時 90 秒。','方向鍵 跳躍　Space 凝時',[['up','↑'],['left','←'],['down','↓'],['right','→'],['action','凝時']],({scene,camera,api})=>{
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
   lights.push(gate)
 }
 const charm=mesh(scene,new T.OctahedronGeometry(.31),neon(0xff557e),2,.61,1)
 ring(charm,edge,.4,.034,0,0,0)
 glow(charm,0xff6280,1.5,0,0,0)
 let collected,refill
 let lift=0,x,n,jump,origin,waiting,cool,ice,life,delivered,clock,time,penalty
 function home(){
   x=n=jump=lift=0;waiting=null;pip.rotation.set(-.28,0,0);pip.position.set(0,.08,6);origin=pip.position.clone()
 }
 function reset(){home();collected=refill=0;charm.visible=true;life=4;delivered=clock=penalty=cool=ice=0;time=90}
 reset()
 function press(key){
   if(key==='action'&&!blocked(api,'freeze',{cool:cool>0})){ice=1.85;cool=7;api.sound?.('freeze')}
   if(['up','left','right','down'].includes(key))waiting=key
 }
 function follow(){
   pivot.set(x*.7,.13,Math.max(-5.8,pip.position.z-2.99))
   camera.position.set(x*.8,3.88,Math.max(-5.8,pip.position.z-2.99)+(camera.aspect<1?7.05:6.1))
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
   const delta=ice>0?0:dt*(1+delivered*.14)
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
       if(next&&next.pieces[0].position.y>lift+.59){api.feedback?.('等浮台下降');api.sound?.('blocked');return}
       n+=b;x+=a;jump=.17;pip.rotation.y=a*.67;api.sound?.('hop',x/9,1+n*.035)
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
     life--;penalty=.49;api.sound?.(lane?.river?'water':'damage');field.pop(x,6-n);home()
   }else if(n===12&&jump<=0&&Math.abs(x-route[delivered])<.68){
     delivered++;charm.visible=true;api.sound?.('lantern');home();cool=0
   }
   follow()
   api.stats('送達 '+delivered+'/3　命 '+life+'　凝時 '+(cool>0?Math.ceil(cool)+'s':'就緒')+'　'+Math.ceil(time)+'s')
   api.cue(refill>0?'凝時恢復　加 120 分':penalty>0?'重新出發':ice>0?'潮汐暫停':n===12?'移到金環下方':n>=5&&n<10&&lanes.find(l=>l.n===n+1).pieces[0].position.y>lift+.59?'等浮台下降':n===5&&charm.visible?'取粉燈恢復凝時':'')
   if(delivered===3||life<=0||time<=0){
     const score=collected*120+delivered*500+(delivered===3?Math.ceil(time)*10+life*100:0)
     api.finish(delivered===3?'燈塔點亮':'錯過船班',delivered+' 盞 · '+score+' 分',score,delivered===3)
   }
 }
 return {portraits:[photoAnchor(pip,.79,1.01)],reset,press,update,pivot,cancelInput(){waiting=null},get intensity(){return n>=6?1:0},get ambience(){return {frozen:ice>0}}}
},true)
