import {android} from './android.js'
import {atmosphere,wetFloor,neon,alloy,glow,weld} from './cinema.js'
import {T, box, ring} from './stage.js'
const radius=3.15
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
const position=(angle,r=radius)=>new T.Vector3(Math.sin(angle)*r,0,Math.cos(angle)*r)

export const orbit = {
 title:'Redline Orbit',era:'1990 · 格鬥對戰',theme:'#ff9f9c',art:'orbit',
 description:'操控藍隼 TIDE 對決赤角 KILN。看清牛角壓低的瞬間，閃過重擊，再用連拳反擊。',
 guide:'反制後可按住出拳連打，或按格擋消耗一格能量修復 18 體力。按住格擋退到外圈。A／D 繞場，J 出拳，K 格擋，L 閃身。直拳格擋，重擊閃身。最後 0.11 秒反制可延長破綻。成功兩次後按空白鍵釋放超載。先拿下兩回合就獲勝。',
 keys:'A / D 繞場　J 出拳　K 格擋　L 閃身　Space 超載',
 buttons:[['left','←','向左繞場'],['right','→','向右繞場'],['hit','出拳'],['parry','格擋'],['dodge','閃身'],['burst','超載']],
 create({scene,camera,api}){
   atmosphere(scene,'orbit','redline-orbit')
   scene.fog=new T.FogExp2(0xa44936,.025)
   const hot=neon(0xff2206,5),cold=neon(0x52ffed,4),metal=alloy(0x26232d)
   wetFloor(scene,new T.CircleGeometry(5.2,100),0x311720,0)
   const architecture=new T.Group()
   scene.add(architecture)
   for(const r of [4.94,4.86,3.15,1.96]){
     ring(architecture,r>4?hot:metal,r,r>4?.022:.01,0,.014,0).rotation.x=Math.PI/2
   }
   for(let i=0;i<96;i++){
     const a=i*Math.PI/48,p=position(a,4.55)
     box(architecture,i%4?metal:hot,p.x,.01,p.z,.018,.02,i%4?.06:.21).rotation.y=a
     const c=position(a,11)
     box(architecture,metal,c.x,-1.35,c.z,.6,2,.6)
     if(i%4===0){
       box(architecture,hot,c.x,.76,c.z,.04,2.22,.04)
       glow(scene,0xff2208,2,c.x,1.7,c.z)
     }
   }
   for(let i=0;i<3;i++){
     ring(architecture,i===1?metal:hot,5.7+i*.25,i===1?.22:.035,0,4,-15)
   }
   const gilt=alloy(0xe29c42,.68,.22)
   for(const r of [4.19,4.32,4.79])ring(architecture,gilt,r,.015,0,.02,0).rotation.x=Math.PI/2
   for(let i=0;i<96;i++){
     const a=i*Math.PI/48
     box(architecture,i%8?gilt:hot,4.38*Math.sin(a),.022,4.38*Math.cos(a),i%8?.023:.08,.017,i%8?.14:.38).rotation.y=a+.42
   }
   weld(architecture)
   const player=android(scene,false),rival=android(scene,true)
   const pivot=new T.Vector3()
   const marker=ring(scene,hot,.52,.045,0,.05,0)
   marker.rotation.x=-Math.PI/2
   let angle,enemy,cam,health,hp,wins,losses,phase,timer,guard,evade,cooldown,attack,impact,roundTime,round
   const amber=neon(0xffa018,4)
   const flash=glow(scene,0xffbc64,2,0,0,0)
   const shock=ring(scene,cold,1,.022,0,.14,0)
   shock.rotation.x=-Math.PI/2
   let radiusShift=0
   let repaired
   let cycle,heavy,energy,combo,flare,shockTime,score
   const sparks=new T.Group()
   scene.add(sparks)
   for(let i=0;i<18;i++){
     const a=2*Math.PI*i/18
     const streak=box(sparks,i%2?amber:cold,Math.cos(a),Math.sin(a),Math.sin(4*a)*.31,.34,.018,.018)
     streak.rotation.z=a
   }
   weld(sparks)
   function roundReset(){
     repaired=0;radiusShift=0;cycle=energy=combo=flare=shockTime=0;heavy=false
     angle=cam=0;enemy=.59;health=100;hp=100;phase='approach';timer=.55
     guard=evade=cooldown=attack=impact=roundTime=0
     round++
   }
   function reset(){score=wins=losses=round=0;roundReset()}
   reset()

   const range = () => Math.hypot(wrap(enemy-angle),radiusShift/radius)
   function press(action){
     if(phase==='round')return
     if(action==='parry'&&phase==='open'&&energy&&health<100){
       repaired=Math.min(18,100-health)
       health+=repaired;energy--;phase='recover';timer=.62;shockTime=.52
       api.tone(480,.2);api.tone(720,.21,'sine',.1)
       return
     }
     if(action==='burst'&&energy>=2){
       energy=0;shockTime=.52;attack=.23;cooldown=.36
       hp=Math.max(0,hp-32);phase='open';timer=.94;combo=0;score+=400
       api.tone(52,.4,'sawtooth');api.tone(156,.3,'triangle',.09)
     }
     if(action==='hit'&&cooldown<=0){
       cooldown=.34;attack=.2
       const vulnerable=phase==='open'
       if(range()<.54){
         combo=vulnerable?combo+1:0
         const damage=(vulnerable?12+combo*3:4)+(radiusShift<-.4?5:0)
         hp=Math.max(0,hp-damage);score+=damage*5;flare=.16
         api.tone(vulnerable?153:97,.16,'triangle')
       }else api.tone(74,.09)
     }
     if(action==='parry'&&guard<=-.22&&evade<=0) guard=.3
     if(action==='dodge'&&cooldown<=0&&guard<=0){
       evade=.3;cooldown=.44
       angle-=Math.sign(wrap(enemy-angle)||1)*.32
       api.tone(210,.11)
     }
   }
   function update(dt,active,held){
     if(active){
       if(phase==='round'){
         if((timer-=dt)<=0) roundReset()
       }else{
         roundTime+=dt;flare-=dt;shockTime-=dt
         cooldown-=dt;evade-=dt;guard-=dt;attack-=dt;impact-=dt;timer-=dt
         if(phase==='recover'&&timer<=0){phase='approach';timer=.38}
         if(phase==='open'&&held.has('hit')&&cooldown<=0)press('hit')
         const depth=held.has('parry') ? .94:held.has('hit')?-.72:0
         radiusShift+=(depth-radiusShift)*Math.min(1,dt*10)
         angle+=(Number(held.has('right'))-Number(held.has('left')))*dt*1.35*(this.throttle||1)
         const delta=wrap(angle-enemy)
         if(phase==='approach'&&Math.abs(delta)>.31)enemy+=Math.sign(delta)*dt*(1.5+round*.12)
         if(phase==='approach'&&timer<=0&&range()<.42){
           phase='windup'
           heavy=[false,true,false,false,true,true][cycle++%6]
           timer=(heavy?1.12:.86)-round*.065-(cycle%3)*.035
           api.tone(heavy?110:260,.14)
         }
         else if(phase==='windup'&&timer<=0){
           const counter=heavy?evade>0&&range()<.88:guard>0&&range()<=.56
           if(counter){
             if(!heavy)api.learn?.()
             const perfect=heavy?evade>=.19:guard>=.19
             if(perfect){score+=220;cooldown=0}
             phase='open';timer=perfect?1.42:1.14;energy=Math.min(2,energy+1);combo=0;score+=150
             if(heavy)enemy=angle+Math.sign(wrap(enemy-angle)||1)*.32
             api.tone(610,.3,'sine')
           }
           else{
             if(range()<=(heavy ? .81 : .53)&&evade<=0){health=Math.max(0,health-(heavy?35:23));impact=.3;api.tone(78,.2,'sawtooth')}
             phase='approach';timer=.82
           }
         }else if(phase==='open'&&timer<=0){phase='approach';timer=.54}
         if(hp<=0||health<=0||roundTime>=60){
           const won=hp<health
           if(won){wins++;score+=health*5}else losses++
           if(wins===2||losses===2){
             api.finish(wins===2?'擂台之王':'挑戰結束',wins+' : '+losses+' 回合 · '+score+' 分',score)
           }else{phase='round';timer=1.8}
         }
       }
       const tell=phase==='recover'?'修復 +'+repaired:phase==='windup' ? (heavy?(timer>.26?'琥珀重擊 · 等待':'現在閃身'):(timer>.24?'紅色直拳 · 等待':'現在格擋')) : phase==='open'?(combo?combo+' HIT · 出拳':health<100&&energy?'出拳 或 格擋修復':'破綻 · 按住出拳'):phase==='round'?'下一回合':''
       api.cue(tell)
       api.stats('你 '+health+'%　對手 '+hp+'%　回合 '+wins+' : '+losses+'　'+Math.max(0,Math.ceil(60-roundTime))+'s　'+(energy===2?'超載就緒':'能量 '+energy+'/2'))
     }
     cam+=wrap(angle+wrap(enemy-angle)*.5-cam)*Math.min(1,dt*9)
     player.position.copy(position(angle,radius+radiusShift))
     rival.position.copy(position(enemy))
     const windup=phase==='windup'
     const strike=windup?Math.max(0,1-timer*7):Math.max(0,impact/.3)
     const punch=Math.max(0,Math.sin(Math.PI*attack/.2))*(attack>0?1:0)
     player.lookAt(rival.position);rival.lookAt(player.position)
     player.translateZ(punch*.17)
     player.rotateZ(evade>0?-.36:0)
     rival.rotateX(phase==='open'?-.24:windup?-.1:0)
     if(windup&&heavy)rival.rotateZ(.32*Math.min(1,timer*5))
     player.userData.pose(roundTime,punch,guard>0?1:0,held.size?1:0)
     rival.userData.pose(roundTime,strike,windup?.65:0,phase==='approach'?.6:0)
     pivot.copy(player.position).lerp(rival.position,.5)
     pivot.y=1.02
     const span=player.position.distanceTo(rival.position)
     const distance=Math.max(3.62,(span+1.02)*1.16/camera.aspect)
     const shoulder=player.position.clone().sub(rival.position).normalize()
     camera.position.copy(position(cam,distance*1.08)).add(pivot).addScaledVector(shoulder,distance*.15)
     camera.position.y=1.78+Math.max(0,impact)*.23
     camera.lookAt(pivot)
     marker.position.copy(rival.position);marker.position.y=.035
     marker.visible=phase==='windup'||phase==='open'
     marker.material=phase==='open'?cold:heavy?amber:hot
     flash.visible=flare>0
     flash.position.copy(player.position).lerp(rival.position,.76);flash.position.y=1.38
     flash.material.opacity=Math.max(0,flare*6)
     sparks.position.copy(flash.position)
     sparks.visible=flare>0
     sparks.rotation.y=cam
     sparks.scale.setScalar(.08+(.16-Math.max(0,flare))*3.4)
     shock.visible=shockTime>0
     shock.position.copy(player.position);shock.position.y=.12
     shock.scale.setScalar(.2+(.52-shockTime)*8)
     if(flare>0)rival.rotateX(-flare*1.7)
     marker.scale.setScalar(phase==='windup'?1+timer:.9)
   }
   return {reset,press,update,pivot}
 }
}
