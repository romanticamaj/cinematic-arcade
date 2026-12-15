import {T, box, ring, mesh, material, illuminate} from './stage.js'
const radius=3.15
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
const position=(angle,r=radius)=>new T.Vector3(Math.sin(angle)*r,0,Math.cos(angle)*r)

function fighter(scene,shell,glow){
  const model=new T.Group()
  scene.add(model)
  mesh(model,new T.CapsuleGeometry(.23,.55,4,12),shell,0,.84,0)
  mesh(model,new T.IcosahedronGeometry(.21,1),glow,0,1.37,0)
  box(model,shell,-.29,.89,.01,.19,.47,.26)
  box(model,shell,.29,.89,.01,.19,.47,.26)
  box(model,glow,.41,.72,-.1,.14,.3,.31)
  for(const side of [-1,1]){
    box(model,shell,side*.13,.27,0,.21,.52,.29)
    box(model,glow,side*.13,.09,.08,.24,.16,.43)
  }
  for(const side of [-1,1]){
    mesh(model,new T.IcosahedronGeometry(.16,0),shell,side*.29,1.08,-.03)
    box(model,glow,side*.16,1.43,.15,.1,.047,.035)
    box(model,shell,side*.25,.55,-.086,.11,.27,.12)
  }
  box(model,shell,0,1.39,.11,.34,.13,.19)
  box(model,glow,0,.98,.15,.3,.07,.05)
  return model
}

export const orbit = {
 title:'Redline Orbit',era:'1990 · 格鬥對戰',theme:'#ff9f9c',art:'orbit',
 description:'在懸浮擂台繞行搶位。看見紅色蓄力後抓準格擋時機，讓對手露出破綻，再連續反擊。',
 guide:'A／D 繞場，J 出拳，K 格擋，L 閃身。格擋需抓準出手瞬間。先拿下兩回合就獲勝。',
 keys:'A / D 繞場　J 出拳　K 格擋　L 閃身',
 buttons:[['left','←','向左繞場'],['right','→','向右繞場'],['hit','出拳'],['parry','格擋'],['dodge','閃身']],
 create({scene,camera,api}){
   scene.background=new T.Color(0x2f111d)
   scene.fog=new T.FogExp2(0x2f111d,.045)
   illuminate(scene,0xf46873)
   const floor=material(0x481b27), brass=material(0xaa6354,.26), hot=material(0xff5374,2), cold=material(0xb6fffb,1.8)
   mesh(scene,new T.CylinderGeometry(4.2,4.4,.48,80),floor,0,-.28,0)
   for(const [scale,light] of [[4.18,hot],[3.15,brass],[1.4,brass]]){
     ring(scene,light,scale,.025,0,.008,0).rotation.x=Math.PI/2
   }
   for(let i=0;i<48;i++){
     const a=i*Math.PI/24,p=position(a,3.7)
     box(scene,brass,p.x,.012,p.z,i%4===0?.2:.07,.03,.09).rotation.y=-a
   }
   for(let i=0;i<28;i++){
     const p=position(i*Math.PI/14,5.8)
     box(scene,floor,p.x,-.5,p.z,.24,2+(i%4)*.5,.24)
     box(scene,hot,p.x,.5+(i%4)*.25,p.z,.12,.08,.12)
   }
   const player=fighter(scene,material(0xa1c6cf),cold), rival=fighter(scene,material(0x893f47),hot)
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
         angle+=(Number(held.has('right'))-Number(held.has('left')))*dt*1.35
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
     cam+=wrap(angle-cam)*Math.min(1,dt*7)
     camera.position.copy(position(cam-.24, camera.aspect<1 ? 9.6 : 8.2))
     camera.position.y=camera.aspect<1?3.7:3.25
     camera.lookAt(position(cam+.25,2.45).add(new T.Vector3(0,.93,0)))
     player.position.copy(position(angle,attack>0?radius+.11:radius))
     rival.position.copy(position(enemy))
     player.lookAt(rival.position);rival.lookAt(player.position)
     player.rotateZ(evade>0 ? -.22 : guard>0 ? .18 : 0)
     player.position.y=impact>0 ? impact*.48 : 0
     rival.position.y=phase==='windup' ? .08+Math.sin(timer*18)*.04 : 0
     marker.position.copy(rival.position);marker.position.y=.035
     if(active&&attack>0)player.children[4].position.z=.08+attack*1.8
    else player.children[4].position.z=.08
    marker.visible=phase==='windup'||phase==='open'
     marker.material=phase==='open'?cold:hot
     marker.scale.setScalar(phase==='windup'?1+timer:.9)
   }
   return {reset,press,update}
 }
}
