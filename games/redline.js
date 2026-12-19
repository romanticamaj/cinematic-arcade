import {anchor as photoAnchor} from '../arcade/portrait.js'
import {modeIndex} from '../arcade/pace.js'
import {blocked} from '../arcade/locks.js'
import {android} from './android.js'
import {atmosphere,wetFloor,neon,alloy,glow,weld} from './cinema.js'
import {T, box, ring} from './stage.js'
const radius=3.15
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
const position=(angle,r=radius)=>new T.Vector3(Math.sin(angle)*r,0,Math.cos(angle)*r)

export const orbit = {
 title:'Redline Orbit',era:'1990 · 格鬥對戰',theme:'#ff9f9c',art:'orbit',
 description:'操控藍隼 TIDE 對決赤角 KILN。看清牛角壓低的瞬間，閃過重擊，再用連拳反擊。',
 guide:'對手會封住重複的刺拳。腳下光圈縮至白線時反制，接著可按住出拳連打，或按格擋消耗一格能量修復 18 體力。按住格擋退到外圈。A／D 繞場，J 出拳，K 格擋，L 閃身。直拳格擋，重擊閃身。最後 0.11 秒反制可延長破綻。成功兩次後按空白鍵釋放超載。街機與挑戰先拿下兩回合就獲勝。',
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
   // Mirror Tide's stance so the striking arm faces the ringside camera.
   player.scale.x=-1
   const pivot=new T.Vector3()
   const marker=ring(scene,hot,.52,.045,0,.05,0)
   marker.rotation.x=-Math.PI/2
   const targetRing=ring(scene,new T.MeshBasicMaterial({color:0xfff3c9}),.53,.02,0,0,0)
   targetRing.name='Counter timing'
   targetRing.rotation.x=-Math.PI/2
   let sightBias=0,framing=0,difficulty,required,window,stale,blockedUntil
   let angle,enemy,cam,health,hp,wins,losses,phase,timer,guard,evade,cooldown,attack,impact,roundTime,round
   const amber=neon(0xffa018,4)
   const flash=glow(scene,0xffbc64,2,0,0,0)
   const shock=ring(scene,cold,1,.022,0,.14,0)
   shock.rotation.x=-Math.PI/2
   let radiusShift=0
   const knuckles=player.getObjectByName('LeadContact')
   const contact=new T.Vector3()
   flash.name='KnuckleFlash'
   const towardLens=new T.Vector3()
   let dodgeDirection,recoil,connected
   let pending,stepA,stepB,motionA,motionB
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
     framing=stale=blockedUntil=0
     dodgeDirection=recoil=0;pending=connected=false;stepA=stepB=motionA=motionB=0
     repaired=0;radiusShift=0;cycle=energy=combo=flare=shockTime=0;heavy=false
     angle=cam=sightBias=0;enemy=.59;health=100;hp=100;phase='approach';timer=.55
     guard=-.22;evade=cooldown=attack=impact=roundTime=0
     round++
   }
   function reset(){
     difficulty=modeIndex(api.mode)
     window=[.55,.40,.29][difficulty]
     required=difficulty===0?1:2
     score=wins=losses=round=0;roundReset()
   }
   reset()

   const range = () => Math.hypot(wrap(enemy-angle),radiusShift/radius)
   function press(action){
     if(phase==='round')return
     if(action==='parry'&&phase==='open'&&energy&&health<100){
       repaired=Math.min(18,100-health)
       health+=repaired;energy--;phase='recover';timer=.62;shockTime=.52
       api.sound?.('heal')
       return
     }
     if(action==='burst'&&blocked(api,'burst',{low:energy<2}))return
     if(action==='parry'&&blocked(api,'parry',{recover:guard>-.22,evading:evade>0}))return
     if(action==='dodge'&&blocked(api,'dodge',{cool:cooldown>0,guarding:guard>0}))return
     if(action==='hit'&&blocked(api,'hit',{cool:cooldown>0}))return
     if(action==='burst'){
       energy=0;shockTime=.52;pending=false;connected=true;attack=.26;cooldown=.36
       hp=Math.max(0,hp-32);phase='open';timer=.94;combo=0;score+=400
       api.sound?.('burst')
     }
     if(action==='hit'){
       // One third of a second rounds to the same cadence at 30, 60 and 120 Hz.
       cooldown=.33;attack=.30;connected=false;api.sound?.('swing',-.4)
       pending=true
     }
     if(action==='parry'){guard=window;api.sound?.('guard')}
     if(action==='dodge'){
       evade=window;cooldown=Math.max(.44,window+.06)
       dodgeDirection=-Math.sign(wrap(enemy-angle)||1)
       api.sound?.('dash',-dodgeDirection*.7)
     }
   }
   function update(dt,active,held){
     const lastA=angle,lastB=enemy,lastShift=radiusShift
     let landed=false
     if(active){
       if(phase==='round'){
         if((timer-=dt)<=0) roundReset()
       }else{
         roundTime+=dt;flare-=dt;shockTime-=dt
         // Integrate the same angular distance at every frame rate.
         const slide=t=>T.MathUtils.smoothstep(window-t,0,.15)
         angle+=dodgeDirection*.32*(slide(evade-dt)-slide(evade))
         cooldown-=dt;evade-=dt;recoil-=dt;guard-=dt;attack-=dt;impact-=dt;timer-=dt
         if(phase==='recover'&&timer<=0){phase='approach';timer=.38}
         if(phase==='open'&&held.has('hit')&&cooldown<=0)press('hit')
         const depth=held.has('parry') ? .94:held.has('hit')?-.72:0
         radiusShift+=(depth-radiusShift)*(1-Math.exp(-dt*10))
         if(pending&&attack<=.20+1e-7){
           pending=false
           const vulnerable=phase==='open'
           if(!vulnerable&&range()<.54&&stale>=2){
             // The rival learns a repeated jab. A successful defence breaks the guard.
             blockedUntil=roundTime+.46
             api.sound?.('guard')
           }else if(range()<.54){
             if(!vulnerable)stale++
             combo=vulnerable?combo+1:0
             const damage=(vulnerable?9+combo*2:4)+(vulnerable&&radiusShift<-.4?3:0)
             hp=Math.max(0,hp-damage);score+=damage*5;flare=.16
             landed=connected=true
             api.sound?.(vulnerable?'critical':'punch')
           }else api.sound?.('miss')
         }
         angle+=(Number(held.has('right'))-Number(held.has('left')))*dt*1.35*(this.throttle||1)
         const delta=wrap(angle-enemy)
         if(phase==='approach'&&Math.abs(delta)>.31)enemy+=Math.sign(delta)*dt*(1.5+round*.12)
         if(phase==='approach'&&timer<=0&&range()<.42){
           phase='windup'
           const sequence=difficulty===0?[false,false,true]:difficulty===2?[true,false,true,true,false,false,true]:[false,true,false,false,true,true]
           heavy=sequence[(cycle+++(round-1)*2)%sequence.length]
           timer=(heavy?1.12:.86)-round*.065-(cycle%3)*.035+[.26,0,-.07][difficulty]
           api.sound?.(heavy?'heavy':'light')
         }
         else if(phase==='windup'&&timer<=0){
           recoil=.21
           const counter=heavy?evade>0&&range()<.88:guard>0&&range()<=.56
           if(counter){
             if(!heavy)api.learn?.()
             stale=0
             const perfect=(heavy?evade:guard)>=window-.11
             if(perfect){score+=220;cooldown=0}
             phase='open';timer=(perfect?1.42:1.14)+[.28,0,-.28][difficulty];energy=Math.min(2,energy+1);combo=0;score+=150
             if(heavy){dodgeDirection=0;enemy=angle+Math.sign(wrap(enemy-angle)||1)*.32}
             api.sound?.(perfect?'perfect':'parry')
           }
           else{
             if(range()<=(heavy ? .81 : .53)&&evade<=0){health=Math.max(0,health-(heavy?35:23));impact=.3;api.sound?.('damage')}
             phase='approach';timer=.82
           }
         }else if(phase==='open'&&timer<=0){phase='approach';timer=.54}
         if(hp<=0||health<=0||roundTime>=60){
           const won=hp<health
           if(won){wins++;score+=health*5}else losses++
           if(wins===required||losses===required){
             api.finish(wins===required?'擂台之王':'挑戰結束',wins+' : '+losses+' 回合 · '+score+' 分',score,wins===required)
           }else{phase='round';timer=1.8;api.sound?.('round')}
         }
       }
       const ready=timer<=window-.04
       const tell=phase==='recover'?'修復 +'+repaired:phase==='windup' ? (heavy?(ready?'現在閃身':'琥珀重擊 · 等待'):(ready?'現在格擋':'紅色直拳 · 等待')) : phase==='open'?(energy===2?'出拳 或 超載':combo?combo+' HIT · 出拳':health<100&&energy?'出拳 或 格擋修復':'破綻 · 按住出拳'):phase==='round'?'下一回合':impact>0?(heavy?'重擊要閃身':'直拳要格擋'):blockedUntil>roundTime?'對手封拳，等反擊':''
       const defence=heavy?'dodge':'parry'
       const prompt=phase==='windup'&&ready&&guard<=0&&evade<=0?defence:phase==='open'?(energy===2?'burst':'hit'):''
       api.suggest?.(prompt)
       api.cue(tell,phase==='windup'||phase==='open')
       api.stats('你 '+health+'%　對手 '+hp+'%　回合 '+wins+' : '+losses+'　'+Math.max(0,Math.ceil(60-roundTime))+'s　'+(energy===2?'超載就緒':'能量 '+energy+'/2'))
     }
     cam+=wrap(angle+wrap(enemy-angle)*.5-cam)*Math.min(1,dt*9)
     player.position.copy(position(angle,radius+radiusShift))
     rival.position.copy(position(enemy))
     const windup=phase==='windup'
     if(active){
       const travelA=Math.hypot(wrap(angle-lastA)*radius,radiusShift-lastShift)
       const travelB=Math.abs(wrap(enemy-lastB))*radius
       const smooth=Math.min(1,dt*16)
       motionA+=(Math.min(1,travelA/(dt*3||1))-motionA)*smooth
       motionB+=(Math.min(1,travelB/(dt*3||1))-motionB)*smooth
       stepA+=Math.min(.42,travelA*3.6)
       stepB+=Math.min(.42,travelB*3.6)
     }
     // Hold the contact pose for one complete 80 ms update before retraction.
     const smooth=T.MathUtils.smoothstep
     const strike=windup?1-smooth(timer,0,.15):smooth(recoil,0,.14)
     const punch=smooth(.30-attack,0,.10)*smooth(attack,0,.12)
     player.lookAt(rival.position);rival.lookAt(player.position)
     // Reserve space for both gloves. Close only the gap beyond full reach,
     // so a long-range miss stays visibly short of the opponent.
     const gap=player.position.distanceTo(rival.position)
     const separation=Math.max(0,1.31-gap)*.5
     const extension=landed?1:punch
     const lunge=Math.max(0,gap-1.32)
     player.translateZ(-separation+extension*Math.min(connected?.49:.13,lunge))
     rival.translateZ(-separation+strike*(1-extension)*Math.min(heavy?1.24:.49,lunge))
     player.userData.pose(stepA,extension,guard>0?1:0,motionA,-Math.max(0,impact)*.48,evade>0?-.36:0,roundTime)
     rival.userData.pose(stepB,strike,windup?.65:0,motionB,
       (phase==='open'?-.12:windup?-.08:0)-Math.max(0,flare)*.72,
       windup&&heavy?.32*Math.min(1,timer*5):0,roundTime)
     if(landed)knuckles.getWorldPosition(contact)
     pivot.copy(player.position).lerp(rival.position,.5)
     pivot.y=1.02
     const span=player.position.distanceTo(rival.position)
     const needed=Math.max(3.85,(span+1.19)*1.16/camera.aspect)
     // Back away immediately to fit both fighters, ease in after a dodge.
     framing=Math.max(needed,framing+(needed-framing)*(1-Math.exp(-dt*4)))
     const distance=framing
     const shoulder=player.position.clone().sub(rival.position).normalize()
     // Keep the silhouettes apart when a guard moves onto the outer lane.
     // Use the nearer broadside, with a bounded correction when fighters pass.
     const broadside=Math.atan2(shoulder.z,-shoulder.x)
     const error=wrap(broadside-cam)
     const bias=wrap(error+(Math.abs(error)>Math.PI/2?Math.PI:0))
     const guardView=radiusShift>0?T.MathUtils.clamp(bias,-.48,.48):0
     sightBias+=T.MathUtils.clamp((guardView-sightBias)*(1-Math.exp(-dt*8)),-dt*2,dt*2)
     camera.position.copy(position(cam+sightBias,distance*1.08)).add(pivot).addScaledVector(shoulder,distance*.15)
     camera.position.y=1.78+Math.max(0,impact)*.23
     camera.lookAt(pivot)
     marker.position.copy(rival.position);marker.position.y=.035
     marker.visible=phase==='windup'||phase==='open'
     marker.material=phase==='open'?cold:heavy?amber:hot
     flash.visible=flare>0
     // Lift the flare clear of the gauntlets, leaving it anchored to the impact.
     towardLens.subVectors(camera.position,contact).normalize()
     flash.position.copy(contact).addScaledVector(towardLens,.46)
     flash.material.opacity=Math.max(0,flare*4.3)
     sparks.position.copy(flash.position)
     sparks.visible=flare>0
     sparks.rotation.y=cam+sightBias
     sparks.scale.setScalar(.18+(.16-Math.max(0,flare))*3.4)
     shock.visible=shockTime>0
     shock.position.copy(player.position);shock.position.y=.12
     shock.scale.setScalar(.2+(.52-shockTime)*8)
     marker.scale.setScalar(phase==='windup'?1+timer:.9)
     targetRing.visible=windup
     targetRing.position.copy(marker.position);targetRing.position.y+=.012
     targetRing.scale.setScalar(1+window-.04)
   }
   return {portraits:[photoAnchor(player.getObjectByName('Chest'),.745,.64),photoAnchor(rival.getObjectByName('Chest'),.745,.7,'魔王')],reset,press,update,pivot}
 }
}
