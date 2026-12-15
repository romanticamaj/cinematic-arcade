import {T,box,ring,neon,alloy,mod,artifact,game,stage,overhead} from './terminal.js'

export const tideway=game('tideway','方向鍵或觸控方向盤逐格跳。避開貨車，踏上木筏，等浮台降低再跳上去。到金環送燈。空白鍵可暫停車流與水流，限時 90 秒。','方向鍵 跳躍　Space 凝時',[['up','↑'],['left','←'],['down','↓'],['right','→'],['action','凝時']],({scene,camera,api})=>{
 const field=stage(scene,'tideway',12,14),pivot=new T.Vector3()
 const pip=artifact(scene,'Pip',0,0,6,.96)
 const sky=scene.children.find(o=>o.isMesh&&o.material.isShaderMaterial)
 sky.visible=true
 const route=[-3,3,0],lights=[],lanes=[]
 const pavement=alloy(0x293348,.24),bank=alloy(0x238276,.21),wood=alloy(0xb86636,.12),lamp=neon(0xffa314)
 for(let n=0;n<=12;n++){
   const road=n>=1&&n<=4,river=n>=6&&n<=10,z=6-n
   if(!river)box(scene,road?pavement:bank,0,.015,z,12,.12,.968)
   if(road)for(let i=-5;i<=5;i++)box(scene,field.gold,i,.083,z-.47,.51,.014,.045)
   if(!river&&!road)continue
   const speed=(n%2?1:-1)*(river?1.04+n*.07:1.78+n*.32)
   const pieces=[]
   for(let j=0;j<3;j++){
     const obj=new T.Group();obj.name=river?"raft":"traffic";scene.add(obj);obj.position.z=z
     if(river){
       for(const k of [-1,0,1])box(obj,wood,0,.104,k*.288,3.34,.156,.263)
       for(const k of [-1,1])box(obj,field.accent,k*1.26,.196,0,.059,.026,.852)
     }else artifact(obj,'Comet',0,.077,0,.72).rotation.y=-Math.sign(speed)*Math.PI/2
     pieces.push(obj)
   }
   lanes.push({n,speed,pieces,river})
 }
 for(const x of route){
   const gate=ring(scene,lamp,.54,.059,x,.47,-6)
   lights.push(gate)
 }
 let lift=0,x,n,jump,origin,waiting,cool,ice,life,delivered,clock,time,penalty
 function home(){
   x=n=jump=lift=0;waiting=null;pip.position.set(0,.08,6);origin=pip.position.clone()
 }
 function reset(){home();life=4;delivered=clock=penalty=cool=ice=0;time=90}
 reset()
 function press(key){
   if(key==='action'&&cool<=0){ice=1.85;cool=7;api.tone(921,.24)}
   if(['up','left','right','down'].includes(key))waiting=key
 }
 function update(dt,active,h){
   pivot.set(x*.7,.13,Math.max(-5.8,pip.position.z-1.85))
   camera.position.set(x*.8,5.1,Math.max(-5.8,pip.position.z-1.85)+(camera.aspect<1?7:5.3))
   camera.lookAt(pivot)
   if(!active)dt=0
   field.tick(dt);time-=dt;ice-=dt;cool-=dt;penalty-=dt
   const delta=ice>0?0:dt*(1+delivered*.14)
   clock+=delta
   for(const lane of lanes)lane.pieces.forEach((o,i)=>{
     o.position.x=mod(lane.speed*clock+i*5+lane.n*2.1+7.5,15)-7.5
     if(lane.river)o.position.y=.39+.39*Math.sin(clock*2.4+lane.n*1.03)
   })
   lights.forEach((o,i)=>{o.visible=i===delivered;o.rotation.y=.47*Math.sin(clock*2);o.position.y=.62+.1*Math.sin(time*4)})
   if(!active)return
   const landed=jump>0
   jump-=dt
   if(!landed&&jump<=0&&penalty<=0&&waiting){
     const key=waiting;waiting=null
     origin.copy(pip.position)
     const a=Number(key==='right')-Number(key==='left'),b=Number(key==='up')-Number(key==='down')
     if(Math.abs(x+a)<=5.6&&n+b>=0&&n+b<=12){
       const next=lanes.find(l=>l.river&&l.n===n+b)
       if(next&&next.pieces[0].position.y>lift+.59){api.cue('等浮台下降');api.tone(144,.07);return}
       n+=b;x+=a;jump=.17;pip.rotation.y=-a*.67;api.tone(411+n*26,.071,'square')
     }
   }
   let danger=false
   const lane=lanes.find(l=>l.n===n)
   if(lane&&jump<=0){
     const on=lane.pieces.some(o=>Math.abs(x-o.position.x)<(lane.river?1.72:1.073))
     if(lane.river&&on){x+=lane.speed*delta;api.learn?.()}
     danger=(lane.river?!on:on)||Math.abs(x)>5.85
   }
   lift=lane?.river?lane.pieces[0].position.y:0
   const mix=Math.min(1,1-jump/.17)
   pip.position.lerpVectors(origin,new T.Vector3(x,lane?.river ? .19+lift : .08,6-n),mix)
   pip.position.y+=Math.sin(mix*Math.PI)*.71
   if(danger){
     life--;penalty=.49;api.tone(92,.32,'sawtooth');field.pop(x,6-n);home()
   }else if(n===12&&jump<=0&&Math.abs(x-route[delivered])<.68){
     delivered++;api.tone(1046,.31);home();cool=0
   }
   api.stats('送達 '+delivered+'/3　命 '+life+'　凝時 '+(cool>0?Math.ceil(cool)+'s':'就緒')+'　'+Math.ceil(time)+'s')
   api.cue(penalty>0?'重新出發':ice>0?'潮汐暫停':n===12?'移到金環下方':n>=5&&n<10&&lanes.find(l=>l.n===n+1).pieces[0].position.y>lift+.59?'等浮台下降':'')
   if(delivered===3||life<=0||time<=0){
     const score=delivered*500+(delivered===3?Math.ceil(time)*10+life*100:0)
     api.finish(delivered===3?'燈塔點亮':'錯過船班',delivered+' 盞 · '+score+' 分',score)
   }
 }
 return {reset,press,update,pivot,get intensity(){return n>=6?1:0}}
},true)
