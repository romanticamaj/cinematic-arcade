import {anchor as photoAnchor} from '../arcade/portrait.js'
import {blocked} from '../arcade/locks.js'
import {modeIndex} from '../arcade/pace.js'
import {T,mesh,box,ring,alloy,neon,glow,weld,game,axis,artifact,clamp} from './terminal.js'
import {atmosphere} from './cinema.js'
const {sin,cos,abs,PI}=Math,tau=PI*2
const V=(...p)=>new T.Vector3(...p)
const diff=(a,b)=>Math.atan2(sin(a-b),cos(a-b))
function hall(scene,hue){
 atmosphere(scene,hue,'echo')
 scene.fog=new T.FogExp2(hue==='courier'?0x0e2344:0x63345b,.021)
 const dark=alloy(0x253549),light=new T.MeshBasicMaterial({color:0x87cecc})
 const brass=alloy(0xbe8136,.78,.26)
 const shell=new T.Group()
 scene.add(shell)
 for(let i=0;i<12;i+=2){
   const z=5-i*4
   for(const s of [-1,1])ring(shell,brass,6.18,.054,0,0,z+s*.31)
   ring(shell,dark,6.15,.21,0,0,z)
   ring(shell,light,5.92,.028,0,0,z)
   for(let j=0;j<24;j++){
     const a=j*tau/24
     if(j%3===0){
       for(const s of [-1,1])box(shell,brass,6.04*sin(a+s*.062),6.04*cos(a+s*.062),z-2,.073,.081,3.8).rotation.z=-a
       box(shell,brass,5.89*sin(a),5.89*cos(a),z,.49,.51,.14).rotation.z=-a
     }
     box(shell,j%3?dark:light,sin(a)*5.91,cos(a)*5.91,z,.24,.42,.2).rotation.z=-a
   }
 }
 for(let j=0;j<12;j++){
   const a=j*tau/12
   box(shell,dark,sin(a)*6.4,cos(a)*6.4,-18,.69,.68,50).rotation.z=-a
 }
 weld(shell)
 return {dark,light}
}
export const tunnel=game('echo','左右繞環接球。把青色球拍對準收縮墨圈。按住 B 前壓到內環，提早截球賺雙倍。回程按 A 慢放，前壓截球可補充。沿光點移動，接滿指定球數。','← → 繞環　Space 發球／慢放　X 前壓',[['action','發球'],['alt','前壓']],({scene,camera,api})=>{
 const {light,dark}=hall(scene,'courier')
 const warm=neon(0xff9921,3)
 const lens=artifact(scene,'Aperture',0,0,-24,4.8)
 const flare=new T.PointLight(0xff9627,26,8)
 scene.add(flare)
 const bat=artifact(scene,'Baton'),ball=mesh(scene,new T.SphereGeometry(.36,26,16),warm,0,0,0)
 ball.name='Resonator';glow(ball,0xffbc3b,3.1,0,0,0)
 const pad=new T.Group()
 scene.add(pad)
 mesh(pad,new T.TorusGeometry(3.8,.19,10,44,1.16),light,0,0,0).rotation.z=-PI/2-.58
 const target=ring(scene,new T.MeshBasicMaterial({color:0x261631}),.62,.091,0,0,0),outer=ring(scene,dark,3.8,.058,0,0,0)
 ring(scene,light,3.8,.035,0,0,-4)
 const trail=Array.from({length:18},()=>V())
 const streak=new T.InstancedMesh(new T.SphereGeometry(1,8,6),warm,trail.length)
 streak.frustumCulled=false
 scene.add(streak)
 const sample=new T.Object3D()
 ring(target,new T.MeshBasicMaterial({color:0xffe6ac}),.71,.036,0,0,.01)
 let charges,focus,difficulty,quota
 const arc=new T.Group()
 scene.add(arc)
 const trailMarks=Array.from({length:7},()=>mesh(arc,new T.SphereGeometry(.066,8,6),light,0,0,0))
 target.name='Intercept'
 let angle,goal,depth,z,hits,life,started,forward,points,early,flash
 let launchDepth=0
 function reset(){
   difficulty=modeIndex(api.mode);quota=difficulty===2?9:7
   launchDepth=0;charges=[3,2,1][difficulty];focus=false;angle=goal=depth=hits=points=z=flash=0
   life=[5,3,3][difficulty];started=false;forward=true;early=false
 }
 reset()
 function press(a){
   if(a!=='action')return
   if(!started){goal=angle;launchDepth=z=depth;started=true;api.sound?.('serve')}
   else if(!blocked(api,'echo',{forward,focus,empty:!charges})){focus=true;charges--;api.sound?.('slow')}
 }
 function update(dt,active,h){
   if(active){
     angle+=axis(h)*dt*3.9*(this.throttle||1)
     depth+=((h.has('alt')?-4:0)-depth)*Math.min(1,dt*13)
     flash-=dt
     if(started){
       z+=(forward?-1:1)*dt*([13,17,19][difficulty]+hits*[.7,1.18,1.26][difficulty])*(focus ? .47 : 1)
       if(z<=-20){
         forward=false;early=false
         const reverse=difficulty===2&&[3,6,7].includes(hits)
         goal=angle+(hits%2?1:-1)*(reverse?-1:1)*(1.17+.35*sin(hits*2+life)+(reverse?.46:0))
         api.sound?.('return',Math.sin(goal)*.7)
       }
       if(!forward&&z>=depth){
         const offset=abs(diff(angle,goal+depth*.084))
         if(offset<=[.78,.68,.56][difficulty]){
           hits++;points+=depth< -3?200:100;early=depth< -3
           if(early)charges=Math.min(3,charges+1)
           focus=false
           if(offset>.22)api.learn()
           flash=.55;forward=true;launchDepth=z=depth;goal+=depth*.084
           api.sound?.(early?'early':'catch',Math.sin(angle)*.6,1+offset*.24)
         }else if(z>=0){life--;focus=false;started=false;forward=true;z=0;goal=angle;api.sound?.('damage')}
       }
     }
     api.stats('接球 '+hits+'/'+quota+'　慢放 '+charges+'　耐久 '+life+'　'+points+' 分')
     api.actionLabel?.(started?'慢放':'發球')
     const error=diff(goal+depth*.084,angle)
     api.suggest?.(!started||!forward&&!focus&&charges&&abs(error)>.9?'action':'')
     api.cue(!started?life<[5,3,3][difficulty]?'漏接，重新發球':'發球':flash>0?early?'前壓 ×2　補充慢放':'接住了':forward?'':focus?'慢放中':abs(error)<.45?'已對準':(error>0?'右推':'左推')+(charges?' · 可慢放':''))
     if(hits>=quota||!life)api.finish(life?'訊號送達':'訊號中斷',hits+' 次回擊',points,life>0)
   }
   bat.position.set(3.8*sin(angle),-3.8*cos(angle),depth)
   bat.rotation.z=pad.rotation.z=angle;bat.scale.setScalar(.92);pad.position.z=outer.position.z=depth
   const a=goal+depth*.084
   target.position.set(3.8*sin(a),-3.8*cos(a),depth)
   target.visible=!forward
   // The shortest arc stays unambiguous even when the paddle passes twelve o'clock.
   arc.visible=target.visible&&abs(diff(a,angle))>.45
   if(arc.visible)trailMarks.forEach((dot,i)=>{
     const heading=angle+diff(a,angle)*(i+1)/8
     dot.position.set(4.26*sin(heading),-4.26*cos(heading),depth)
     dot.scale.setScalar(.55+i*.22)
   })
   target.scale.setScalar(.78+clamp((depth-z)/20,0,1)*.92)
   if(!started){goal=angle;launchDepth=z=depth}
   const f=clamp((20+z)/(forward?20+launchDepth:20),0,1),b=forward?goal:goal+z*.084
   const r=forward?3.8*f:3.8*Math.min(1,f*1.3)
   ball.position.set(r*sin(b),-r*cos(b),z-.32)
   lens.rotation.z+=dt*.15
   flare.position.copy(ball.position)
   if(!started||trail[0].distanceTo(ball.position)>4)for(const p of trail)p.copy(ball.position)
   streak.visible=started
   for(let i=trail.length-1;i>=0;i--){
     trail[i].lerp(i?trail[i-1]:ball.position,1-Math.exp(-dt*44))
     sample.position.copy(trail[i])
     sample.scale.setScalar(.238*(1-i/trail.length))
     sample.updateMatrix()
     streak.setMatrixAt(i,sample.matrix)
   }
   streak.instanceMatrix.needsUpdate=true
   camera.position.set(0,0,Math.max(12.7,11.4/camera.aspect))
   camera.lookAt(0,0,-12)
 }
 return {portraits:[photoAnchor(bat,0,1.65)],update,reset,press,get ambience(){return {focus,push:depth< -2}}}
})
export const vault=game('prism','短推轉一面，長推連續繞塔。A 擊碎外殼，再射入缺口摧毀背面核心。B 切換高度。交替上下層取得核心可讓下一顆一擊貫穿。限時找齊 8 顆核心。換層途中可先按發球。','← → 環繞　Space 發球　X 換層',[['action','發球'],['alt','換層']],({scene,camera,api})=>{
 atmosphere(scene,'orbit','prism')
 const bronze=alloy(0x9b592b),lava=neon(0xff9135),cyan=neon(0x60fff5)
 const seat=artifact(scene,'Baton')
 const tower=new T.Group();scene.add(tower)
 const panels=[]
 const ivory=alloy(0xffdda9,.51,.27)
 const enamel=alloy(0x281639,.58,.23)
 const spire=mesh(tower,new T.OctahedronGeometry(1.61),ivory,0,4.1,0)
 spire.scale.y=1.55
 for(let j=0;j<2;j++)for(let i=0;i<8;i++){
   const a=i*PI/4,y=j?1.42:-1.42
   const tile=box(scene,alloy([0xc83267,0x6728a8,0x146a88,0xd65b24][(i+j)%4],.48,.18),3.6*sin(a),y,3.6*cos(a),2.48,2.38,.32)
   tile.rotation.y=a
   tile.material.color.multiplyScalar(.45)
   const bezel=new T.Group()
   tile.add(bezel)
   bezel.scale.set(1/2.48,1/2.38,1/.32)
   for(const side of [-1,1]){
     box(bezel,bronze,side*1.19,0,.172,.089,2.43,.118)
     box(bezel,ivory,0,side*1.12,.178,2.25,.048,.081)
     for(const k of [-1,1]){
       box(bezel,bronze,side*.991,k*.919,.188,.22,.22,.069).rotation.z=PI/4
       box(bezel,ivory,side*.991,k*.919,.231,.086,.086,.069).rotation.z=PI/4
     }
   }
   for(let k=0;k<3;k++){
     const w=.86+k*.18
     const mark=box(bezel,k===1?ivory:enamel,0,0,.229-k*.029,w,w,.032)
     mark.rotation.z=PI/4
   }
   weld(bezel)
   const crystal=mesh(bezel,new T.OctahedronGeometry(.395),j?cyan:lava,0,0,.36)
   crystal.scale.y=1.39
   const gem=mesh(scene,new T.OctahedronGeometry(.76),j?cyan:lava,-1.84*sin(a),y,-1.84*cos(a))
   glow(gem,j?0x61efff:0xff9631,3,0,0,0)
   const marker=box(scene,j?cyan:lava,3.98*sin(a),y+.23,3.98*cos(a),.51,.12,.16)
   marker.rotation.y=a
   panels.push({tile,gem,crystal,marker,i,j})
   const x=3.98*sin(a),z=3.98*cos(a)
   box(tower,bronze,x,y,z,2.65,.11,.21).rotation.y=a
 }
 for(const y of [-3,0,3]){
   ring(tower,bronze,3.97,.14,0,y,0).rotation.x=PI/2
   ring(tower,cyan,4.15,.025,0,y,0).rotation.x=PI/2
 }
 for(let i=0;i<24;i++){
   const a=i*PI/12
   const x=16*sin(a),z=16*cos(a),h=-4+i%5
   const length=5+i%4*1.71
   mesh(tower,new T.CylinderGeometry(.69,.015,length,7),enamel,x,h-length/2,z)
   ring(tower,bronze,.98,.036,x,h-.79,z).rotation.x=PI/2
   for(let n=0;n<5;n++){
     const c=n*tau/5+a
     mesh(tower,new T.OctahedronGeometry(.185),n%2?ivory:bronze,x+.82*sin(c),h-1.41,z+.82*cos(c)).scale.y=3.1
   }
   for(let k=0;k<4;k++)mesh(tower,new T.CylinderGeometry(.72,.68,.082,8),k===1?ivory:bronze,x,h-k*.19,z)
   mesh(tower,new T.OctahedronGeometry(.68),bronze,x,h+.62,z).scale.y=1.5
 }
 weld(tower)
 const beam=box(scene,cyan,0,0,0,.1,.1,1)
 beam.name='Prism ray'
 let previous,pierce,bonus,flash
 let targetFace,repeat,turning,difficulty,queued
 const sight=ring(scene,new T.MeshBasicMaterial({color:0xfff2b3}),.88,.035,0,0,0)
 sight.name='Focus ring'
 let angle,y,layer,cool,time,hits,tiles
 let endpoint=null
 function reset(){
   beam.visible=false;endpoint=null
   previous=-1;pierce=false;bonus=flash=0
   difficulty=modeIndex(api.mode);queued=0
   targetFace=repeat=turning=angle=layer=hits=tiles=cool=0;y=-1.42;time=[90,60,32][difficulty]
   panels.forEach(({tile,gem,crystal,marker,i,j})=>{
     tile.visible=true
     crystal.visible=marker.visible=gem.visible=(difficulty===2?[0,0,1,0,1,1,0,1][i]:i%2)===j
   })
 }
 const index=()=>((Math.round(angle*4/PI)%8+8)%8)+layer*8
 function press(a){
   if(a==='left'||a==='right'){
     turning=a==='right'?1:-1
     targetFace+=turning;repeat=.33;queued=0
   }
   if(a==='alt'){queued=0;layer=1-layer;api.sound?.('layer',0,layer?1.15:.8)}
   if(a!=='action')return
   if(cool>.17){blocked(api,'launch',{cool:true});return}
   if(!aligned()||cool>0){
     queued=.32
     api.feedback?.(cool>0?'冷卻後發球':abs(y-(layer?1.42:-1.42))>.38?'換層後發球':'對準後發球',.16,false)
     return
   }
   fire()
 }
 function aligned(){
   return abs(angle-targetFace*PI/4)<.13&&abs(y-(layer?1.42:-1.42))<=.38
 }
 function fire(){
   queued=0
   const p=panels[index()]
   cool=.23
   const through=pierce&&p.tile.visible&&p.gem.visible
   const shellOnly=p.tile.visible&&!through
   endpoint=shellOnly?p.tile.position:p.gem.position
   if(p.tile.visible){p.tile.visible=false;tiles++;if(tiles>=3)api.learn();api.sound?.('shell',0,layer?1.15:1)}
   if(shellOnly)return
   if(p.gem.visible){
     p.gem.visible=p.marker.visible=false;hits++;api.sound?.(through?'pierce':'core')
     if(through)bonus+=150
     pierce=previous>=0&&previous!==layer
     previous=layer;flash=.54
   }
   else{if(difficulty)time-=1;api.feedback?.(difficulty?'空擊 −1 秒':'此面已清空',.62,false);api.sound?.('empty')}
 }
 reset()
 function update(dt,active,h){
   if(active){
     const turn=axis(h)
     if(!turn)turning=0
     else if(turn!==turning||(repeat-=dt*(this.throttle||1))<=0){
       targetFace+=turn;turning=turn;repeat=.33;queued=0
     }
     const face=index(),gap=abs(y-(layer?1.42:-1.42))
     angle+=(targetFace*PI/4-angle)*(1-Math.exp(-dt*15))
     y+=((layer?1.42:-1.42)-y)*Math.min(1,dt*10)
     if(face!==index())api.sound?.('facet',Math.sign(targetFace*PI/4-angle)*.55)
     if(gap>.38&&abs(y-(layer?1.42:-1.42))<=.38)api.sound?.('dock')
     time-=dt;cool-=dt;flash-=dt
     if(queued>0&&(queued-=dt)>0&&aligned()&&cool<=0)fire()
     const p=panels[index()]
     const other=panels[(index()+8)%16]
     api.suggest?.(aligned()&&cool<=0?(p.gem.visible?'action':other.gem.visible?'alt':''):'')
     api.stats((layer?'上層':'下層')+' '+(index()%8+1)+'/8　核心 '+hits+'/8　'+Math.max(0,Math.ceil(time))+'s')
     api.cue(flash>0?(pierce?'換層連擊　貫穿就緒':'換層連擊可貫穿'):p.tile.visible?p.gem.visible?(pierce?'貫穿核心':'擊破外殼'):'尋找亮點':p.gem.visible?'再次發球':'已清空')
     if(hits===8||time<=0)api.finish(hits===8?'金庫開啟':'冷卻逾時',hits+' 顆核心',bonus+hits*300+tiles*50+Math.max(0,Math.floor(time)*6),hits===8)
   }
   seat.position.set(7*sin(angle),y-.48,7*cos(angle));seat.rotation.y=angle
   sight.position.set(4.29*sin(angle),y,4.29*cos(angle))
   sight.rotation.y=angle
   sight.visible=aligned()&&cool<=0
   sight.material.color.setHex(panels[index()].gem.visible?0xffed94:0x8c9dae)
   beam.visible=!!endpoint&&cool>.095
   if(beam.visible){
     beam.position.copy(seat.position).lerp(endpoint,.5)
     beam.scale.z=seat.position.distanceTo(endpoint)
     beam.lookAt(endpoint)
   }
   panels.forEach(({gem})=>gem.rotation.y+=dt)
   const d=Math.max(14.9,10.5/camera.aspect)
   camera.position.set(d*sin(angle),y+2.32,d*cos(angle))
   camera.lookAt(0,y-.11,0)
 }
 return {portraits:[photoAnchor(seat,0,1.48),photoAnchor(spire,0,2.6,'塔主')],reset,press,update,cancelInput(){queued=0;turning=0}}
})
