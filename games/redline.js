import {android} from './android.js'
import {atmosphere,wetFloor,neon,alloy,glow,weld} from './cinema.js'
import {T, box, ring} from './stage.js'
const radius=3.15
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
const position=(angle,r=radius)=>new T.Vector3(Math.sin(angle)*r,0,Math.cos(angle)*r)

export const orbit = {
 title:'Redline Orbit',era:'1990 · 格鬥對戰',theme:'#ff9f9c',art:'orbit',
 description:'在懸浮擂台繞行搶位。看見紅色蓄力後抓準格擋時機，讓對手露出破綻，再連續反擊。',
 guide:'A／D 繞場，J 出拳，K 格擋，L 閃身。格擋需抓準出手瞬間。先拿下兩回合就獲勝。',
 keys:'A / D 繞場　J 出拳　K 格擋　L 閃身',
 buttons:[['left','←','向左繞場'],['right','→','向右繞場'],['hit','出拳'],['parry','格擋'],['dodge','閃身']],
 create({scene,camera,api}){
   atmosphere(scene,'orbit')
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
   weld(architecture)
   const player=android(scene,false),rival=android(scene,true)
   const pivot=new T.Vector3()
   const marker=ring(scene,hot,.52,.045,0,.05,0)
   marker.rotation.x=-Math.PI/2
   let angle,enemy,cam,health,hp,wins,losses,phase,timer,guard,evade,cooldown,attack,impact,roundTime,round
   function roundReset(){
     angle=cam=0;enemy=.59;health=100;hp=100;phase='approach';timer=.55
     guard=evade=cooldown=attack=impact=roundTime=0
     round++
   }
   function reset(){wins=losses=round=0;roundReset()}
   reset()
   const range = () => Math.abs(wrap(enemy-angle))
   function press(action){
     if(phase==='round')return
     if(action==='hit'&&cooldown<=0){
       cooldown=.34;attack=.2
       const vulnerable=phase==='open'
       if(range()<.54){
         hp=Math.max(0,hp-(vulnerable?23:7))
         api.tone(vulnerable?153:97,.16,'triangle')
       }else api.tone(74,.09)
     }
     if(action==='parry'&&guard<=-.22) guard=.3
     if(action==='dodge'&&cooldown<=0){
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
         roundTime+=dt
         cooldown-=dt;evade-=dt;guard-=dt;attack-=dt;impact-=dt;timer-=dt
         angle+=(Number(held.has('right'))-Number(held.has('left')))*dt*1.35*(this.throttle||1)
         const delta=wrap(angle-enemy)
         if(phase==='approach'&&Math.abs(delta)>.31)enemy+=Math.sign(delta)*dt*(1.5+round*.12)
         if(phase==='approach'&&timer<=0&&range()<.42){phase='windup';timer=Math.max(.48,.91-round*.08)}
         else if(phase==='windup'&&timer<=0){
           if(range()<=.56&&guard>0){phase='open';timer=1.25;api.tone(610,.3,'sine')}
           else{
             if(range()<=.53&&evade<=0){health=Math.max(0,health-25);impact=.3;api.tone(78,.2,'sawtooth')}
             phase='approach';timer=.82
           }
         }else if(phase==='open'&&timer<=0){phase='approach';timer=.54}
         if(hp<=0||health<=0||roundTime>=60){
           const won=hp<health
           if(won) wins++;else losses++
           if(wins===2||losses===2){
             api.finish(wins===2?'擂台之王':'挑戰結束',wins+' : '+losses+' 回合')
           }else{phase='round';timer=1.8}
         }
       }
       const tell=phase==='windup' ? (timer>.22?'紅色蓄力':'現在格擋') : phase==='open'?'破綻 · 出拳':phase==='round'?'下一回合':''
       api.cue(tell)
       api.stats('你 '+health+'%　對手 '+hp+'%　回合 '+wins+' : '+losses+'　'+Math.max(0,Math.ceil(60-roundTime))+'s')
     }
     cam+=wrap(angle+wrap(enemy-angle)*.5-cam)*Math.min(1,dt*9)
     player.position.copy(position(angle))
     rival.position.copy(position(enemy))
     const windup=phase==='windup'
     const strike=windup?Math.max(0,1-timer*7):Math.max(0,impact/.3)
     const punch=Math.max(0,Math.sin(Math.PI*attack/.2))*(attack>0?1:0)
     player.lookAt(rival.position);rival.lookAt(player.position)
     player.translateZ(punch*.17)
     player.rotateZ(evade>0?-.36:0)
     rival.rotateX(phase==='open'?-.24:windup?-.1:0)
     player.userData.pose(roundTime,punch,guard>0?1:0,held.size?1:0)
     rival.userData.pose(roundTime,strike,windup?.65:0,phase==='approach'?.6:0)
     pivot.copy(player.position).lerp(rival.position,.5)
     pivot.y=.92
     const distance=Math.max(3.1,1.8/camera.aspect,range()*2.3/camera.aspect)
     camera.position.copy(position(cam,distance)).add(pivot)
     camera.position.y=1.28+Math.max(0,impact)*.23
     camera.lookAt(pivot)
     marker.position.copy(rival.position);marker.position.y=.035
     marker.visible=phase==='windup'||phase==='open'
     marker.material=phase==='open'?cold:hot
     marker.scale.setScalar(phase==='windup'?1+timer:.9)
   }
   return {reset,press,update,pivot}
 }
}
