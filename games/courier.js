import {anchor as photoAnchor} from '../arcade/portrait.js'
import {blocked} from '../arcade/locks.js'
import {screenHeading} from '../arcade/inputs.js'
import {modeIndex} from '../arcade/pace.js'
import {atmosphere, wetFloor, neon, alloy, glow, weld} from './cinema.js'
import {fit} from './models.js'
import {T, box, ring, mesh, random} from './stage.js'

const size = 13
const directions = [[1,0],[-1,0],[0,1],[0,-1]]
const index = (x,z) => x+z*size
const coordinates = id => [id%size, Math.floor(id/size)]
const neighbor = (id, [dx,dz]) => {
  const [x,z] = coordinates(id)
  return x+dx>0 && x+dx<size-1 && z+dz>0 && z+dz<size-1 ? index(x+dx,z+dz) : -1
}

function maze() {
  const rng = random(1873)
  const open = new Set([index(1,1)])
  const stack = [index(1,1)]
  while (stack.length) {
    const current = stack.at(-1)
    const steps = directions.filter(([dx,dz]) => {
      const target = neighbor(current,[2*dx,2*dz])
      return target>=0 && !open.has(target)
    })
    if (!steps.length) { stack.pop(); continue }
    const [dx,dz] = steps[Math.floor(rng()*steps.length)]
    open.add(neighbor(current,[dx,dz]))
    const target = neighbor(current,[2*dx,2*dz])
    open.add(target)
    stack.push(target)
  }
  for (const z of [2,4,6,8,10]) {
    for (const x of [3,7,9]) if (rng()>.45) open.add(index(x,z))
  }
  return open
}

const floor = maze()
function route(start, end) {
  if (start===end) return start
  const queue = [start]
  const first = new Map([[start,start]])
  for(let i=0;i<queue.length;i++) {
    for(const dir of directions) {
      const next = neighbor(queue[i],dir)
      if(!floor.has(next)||first.has(next)) continue
      const step = i===0 ? next : first.get(queue[i])
      if(next===end) return step
      first.set(next,step)
      queue.push(next)
    }
  }
  return start
}

const parcelCells = [[3,1],[9,1],[5,5],[1,9],[9,9],[11,7],[7,11]].map(([x,z])=>index(x,z))
const start = index(1,1)
const exit = index(11,11)
export const delivery={floor,start,exit,parcelCells,route,coordinates}
const offset = (size-1)/2
const world = id => {
  const [x,z] = coordinates(id)
  return new T.Vector3(x-offset,0,z-offset)
}

function radar(){
  if(typeof document==='undefined')return ()=>{}
  const map=document.createElement('canvas')
  map.id='radar'
  map.width=map.height=208
  map.setAttribute('aria-label','青色為玩家，紅色為追兵，青環為急件，金色為核心，方框為出口')
  document.body.append(map)
  const renderer=new T.WebGLRenderer({canvas:map,alpha:true,antialias:true})
  renderer.setSize(208,208,false)
  const chart=new T.Scene()
  const camera=new T.OrthographicCamera(0,208,208,0,.1,20)
  camera.position.z=10
  const paint=color=>new T.MeshBasicMaterial({color})
  const paths=new T.InstancedMesh(new T.PlaneGeometry(16,16),paint(0x55747c),floor.size)
  const matrix=new T.Matrix4()
  let tile=0
  for(const cell of floor){
    const [x,z]=coordinates(cell)
    paths.setMatrixAt(tile++,matrix.makeTranslation(8+x*16,200-z*16,0))
  }
  chart.add(paths)
  const frame=paint(0x91a3a5)
  for(const sign of [-1,1]){
    mesh(chart,new T.PlaneGeometry(20,4),frame,184,24+sign*8,1)
    mesh(chart,new T.PlaneGeometry(4,12),frame,184+sign*8,24,1)
  }
  function placeDot(dot,cell){
    const [x,z]=coordinates(cell)
    dot.position.set(8+x*16,200-z*16,dot.position.z)
    return dot
  }
  const circle=(radius,color,layer)=>mesh(chart,new T.CircleGeometry(radius,24),paint(color),0,0,layer)
  const cores=parcelCells.map(cell=>placeDot(circle(6,0xffd361,3),cell))
  const rush=circle(10,0x69ffee,2)
  const enemies=[circle(8,0xff344d,4),circle(8,0xff344d,4)]
  const rim=circle(11,0x06111f,5),hero=circle(8,0x5cffe4,6)
  let previous=''
  map.addEventListener('webglcontextrestored',()=>{previous=''})
  return (player,parcels,hunters,rotation,visible,stun)=>{
    map.hidden=!visible
    if(!visible)return
    map.style.transform='rotate('+rotation+'rad)'
    const remaining=parcels.filter(p=>p.object.visible)
    const priority=remaining.find(p=>p.rush)
    const signature=[player,stun,priority?.cell,...hunters.map(h=>h.cell),...remaining.map(p=>p.cell)].join('/')
    if(signature===previous)return
    previous=signature
    frame.color.setHex(remaining.length?0x91a3a5:0xffcb44)
    rush.visible=!!priority
    if(priority)placeDot(rush,priority.cell)
    parcels.forEach((p,i)=>{cores[i].visible=p.object.visible})
    hunters.forEach((h,i)=>placeDot(enemies[i],h.cell).material.color.setHex(stun?0x9cafff:0xff344d))
    placeDot(rim,player);placeDot(hero,player)
    renderer.render(chart,camera)
  }
}

export const courier = {
  title:'Night Shift', era:'1980 · 迷宮追逐', theme:'#8effd4', art:'courier',
  description:'鈴狐 MICA 是封鎖區最後的信差。帶著七枚核心越過高牆，甩開紅眼蜂 VEX，飛向琥珀色出口。',
  guide:'第二枚起可追青色急件，限時內取得多 300 分並重置脈衝。雙環升降台按越牆可升空 2.4 秒，落地後才能拾取。方向鍵或虛擬搖桿移動。Q 旋轉視角，V 切換俯瞰與斜視，空白鍵發動脈衝。朝牆推動再按 Shift 越牆。6 秒內連收核心可疊加倍率，脈衝期間撞擊追兵可將它送回起點，縮短 1.5 秒冷卻。',
  keys:'方向鍵 移動　 Q 轉視角　 V 俯瞰　 Space 脈衝　Shift 越牆',
  buttons:[['up','↑','向上'],['left','←','向左'],['down','↓','向下'],['right','→','向右'],['turn','轉視角'],['map','俯瞰'],['pulse','脈衝'],['vault','越牆']],
  create({scene,camera,api}) {
    const drawMap=radar()
    atmosphere(scene,'courier','night-shift')
    scene.fog=new T.FogExp2(0x163342,.048)
    wetFloor(scene,new T.PlaneGeometry(14,14),0x06171d,0)
    const pivot=new T.Vector3()
    const wall=alloy(0x152755,.37,.41), slate=alloy(0x25508a,.42,.29)
    const trim=alloy(0x70898d), cyan=neon(0x5affda), amber=neon(0xffa331), red=neon(0xff1836)
    const rng=random(1991), city=new T.Group()
    scene.add(city)
    for(let i=0;i<50;i++){
      const a=rng()*Math.PI*2,r=10+rng()*12,x=Math.sin(a+.115)*r,z=Math.cos(a+.115)*r
      const h=1+rng()*4
      if(i%3===0){
        box(city,trim,x,h-1,z,.045,2,.045)
        box(city,trim,x,h-.07,z,2.1,.046,.055)
        for(const side of [-1,1]){
          const u=x+.87*side
          mesh(city,new T.SphereGeometry(.23,12,9),red,u,h-.45,z).scale.y=1.32
          for(let k=-2;k<=2;k++)ring(city,amber,.233-.019*k*k,.009,u,h-.45+.11*k,z).rotation.x=Math.PI/2
          box(city,amber,u,h-.94,z,.045,.41,.045)
        }
      }
      box(city,wall,x,h/2-12,z,1,h+20,1)
      for(let j=0;j<9;j++)box(city,j===0?slate:j%4?trim:cyan,x,h-2-j*.29,z,1.02,.018,1.02)
    }
    for(let z=0;z<size;z++) for(let x=0;x<size;x++) {
      const a=x-offset,b=z-offset
      if(floor.has(index(x,z))){
        for(const side of [-1,1])box(city,trim,a+side*.34,.005,b,.012,.009,.21)
      }else{
        const h=.34+rng()*.13
        box(city,wall,a,h/2,b,.98,h,.98)
        for(const s of [-1,1]){
          box(city,trim,a+s*.481,h*.45,b,.023,.04,.88)
          box(city,trim,a,h*.45,b+s*.481,.88,.04,.023)
          if(rng()<.24)box(city,cyan,a,h*.72,b+s*.495,.51,.019,.013)
        }
        box(city,slate,a,h,b,.94,.07,.94)
        box(city,wall,a,h+.042,b,.8,.028,.8)
        for(const sign of [-1,1]){
          box(city,trim,a+sign*.39,h+.065,b,.03,.03,.79)
          box(city,cyan,a+sign*.33,h+.062,b-.2,.013,.012,.19)
        }
        for(let i=0;i<8;i++)box(city,slate,a,h+.06,b-.28+i*.08,.41,.025,.038)
      }
    }
    weld(city)
    const rain=new Float32Array(3600)
    for(let i=0;i<rain.length;i++)rain[i]=(rng()-.5)*16
    const drops=new T.BufferGeometry()
    drops.setAttribute('position',new T.BufferAttribute(rain,3))
    const shower=new T.Points(drops,new T.PointsMaterial({color:0xa0deff,size:.018,opacity:.5,transparent:true}))
    scene.add(shower)
    const gatePosition=world(exit)
    const gate=ring(scene,amber,.38,.045,gatePosition.x,.38,gatePosition.z)
    gate.rotation.y=.35
    function drone(light,color){
      const body=new T.Group()
      scene.add(body)
      mesh(body,new T.SphereGeometry(.225,32,18),trim,0,0,0).scale.set(1,.64,1.24)
      ring(body,light,.18,.023,0,.089,0).rotation.x=Math.PI/2
      for(const side of [-1,1])for(const end of [-1,1]){
        const x=side*.249,z=end*.214
        box(body,wall,x*.65,0,z*.65,.26,.055,.065).rotation.y=-side*end*.68
        ring(body,wall,.114,.031,x,0,z).rotation.x=Math.PI/2
        ring(body,light,.093,.014,x,.027,z).rotation.x=Math.PI/2
        mesh(body,new T.CylinderGeometry(.067,.04,.04,16),trim,x,0,z)
      }
      weld(body)
      fit(body,light===red?'Vex':'Fenn')
      if(light!==red){
        body.userData.tails=['BrushTail'].map(name=>{
          const tail=new T.Group()
          body.add(tail);fit(tail,name)
          return tail
        })
      }
      if(light===red)glow(body,color,1.1,0,.16,0)
      const lamp=new T.PointLight(color,.7,1.8)
      lamp.position.set(.41,.21,.29)
      body.add(lamp)
      body.position.y=.62
      return body
    }
    const courierBody=drone(cyan,0x00ffce)
    courierBody.name='Courier'
    courierBody.scale.setScalar(1.15)
    const pulseRing=ring(scene,cyan,1,.018,0,.06,0)
    pulseRing.rotation.x=-Math.PI/2
    const parcels=parcelCells.map(cell=>{
      const pos=world(cell)
      const object=mesh(scene,new T.OctahedronGeometry(.19),amber,pos.x,.52,pos.z)
      glow(object,0xff9d16,1.7,0,0,0)
      return {cell,object}
    })
    const urgent=ring(scene,cyan,.34,.035,0,0,0)
    let rush,rushUntil,difficulty,chargeTime
    // Guidance stops at the next corner in arcade mode. The player still chooses the route.
    const trail=Array.from({length:4},()=>{
      const dot=ring(scene,cyan,.14,.031,0,.04,0)
      dot.rotation.x=-Math.PI/2;dot.name='Route light'
      return dot
    })
    let previousCell,previousGoal
    function showRoute(){
      const goal=collected===parcels.length?exit:rush?.cell??parcels.find(p=>p.object.visible)?.cell
      if(previousCell===player&&previousGoal===goal)return
      previousCell=player;previousGoal=goal
      let cell=player
      trail.forEach((dot,i)=>{
        dot.visible=i<[4,1,0][difficulty]&&cell!==goal
        if(dot.visible){
          cell=route(cell,goal);place(dot,cell)
          dot.material=goal===exit?amber:cyan
        }
      })
    }
    function dispatch(){
      if(rush)rush.rush=false
      // Every delivery starts a new deadline. Taking a gold core reroutes the job.
      rush=parcels.find(p=>p.object.visible)
      if(rush){rush.rush=true;rushUntil=elapsed+[12,8,5][difficulty];api.sound?.('rush')}
    }
    const hunters=[index(11,3),index(3,11)].map(cell=>({spawn:cell,cell,object:drone(red,0xff1836)}))
    let player, wanted, facing, angle, overview, zoom, elapsed, playerWait, hunterWait, cooldown, stunned, lives, invincible, collected, last
    const takeoff=new T.Vector3()
    const skyrails=new T.Group()
    scene.add(skyrails)
    const pads=[...floor].filter((_,i)=>i%11===4)
    for(const cell of pads){
      const p=world(cell)
      ring(skyrails,cyan,.41,.033,p.x,.09,p.z).rotation.x=Math.PI/2
      ring(skyrails,amber,.31,.019,p.x,1.72,p.z).rotation.x=Math.PI/2
    }
    let flight=0,landingCell=null
    let heading,launch,air,vaultDelay,chain,deadline,points,notice,noticeEnd
    const compass=[[0,-1],[1,0],[0,1],[-1,0]]
    function signal(text){notice=text;noticeEnd=elapsed+.85}
    function place(object,cell){const pos=world(cell);object.position.x=pos.x;object.position.z=pos.z}
    function reset(){
      difficulty=modeIndex(api.mode);chargeTime=[5,7,8][difficulty]
      previousCell=previousGoal=null
      landingCell=null;flight=0;heading=1;launch=false;air=vaultDelay=chain=deadline=points=noticeEnd=0;notice=''
      player=start;wanted=null;facing=0;angle=0;overview=false;zoom=0
      elapsed=playerWait=hunterWait=cooldown=stunned=invincible=collected=0;lives=[4,3,3][difficulty];last=''
      rush=null;rushUntil=0;urgent.visible=false
      for(const parcel of parcels){parcel.object.visible=true;parcel.rush=false}
      for(const hunter of hunters){hunter.cell=hunter.spawn;place(hunter.object,hunter.cell)}
      place(courierBody,player);courierBody.position.y=.79
      courierBody.visible=true
      pulseRing.visible=false
    }
    reset()
    function press(action){
      if(action==='vault'&&!blocked(api,'vault',{cool:vaultDelay>0}))launch=true
      if(action==='turn'){facing++;api.sound?.('turn')}
      if(action==='map'){overview=!overview;api.sound?.('map')}
      if(action==='pulse'&&!blocked(api,'pulse',{cool:cooldown>0})){
        cooldown=chargeTime;stunned=[3,2.4,1.9][difficulty]
        place(pulseRing,player)
        api.sound?.('pulse')
      }
      if(['up','right','down','left'].includes(action)) wanted=action
    }
    function update(dt,active,held){
      angle+=(facing*Math.PI/2-angle)*Math.min(1,dt*8)
      zoom+=((overview?1:0)-zoom)*Math.min(1,dt*8)
      const aspect=camera.aspect
      const viewAngle=angle+(this.yaw||0)
      const diagonal=Math.abs(Math.sin(viewAngle))+Math.abs(Math.cos(viewAngle))
      const distance=Math.max(5.05,3.48/aspect)
      const height=Math.max(17.7,15.8/aspect)*diagonal
      pivot.copy(courierBody.position).multiplyScalar(1-zoom)
      pivot.y=.29
      camera.position.set(Math.sin(angle)*distance*(1-zoom*.92),distance*.81+(height-distance*.81)*zoom,Math.cos(angle)*distance*(1-zoom*.92)).add(pivot)
      camera.lookAt(pivot)
      if(!active) return
      elapsed+=dt;playerWait-=dt;hunterWait-=dt;cooldown-=dt;stunned-=dt;invincible-=dt
      const dir=['up','right','down','left']
      flight-=dt;air-=dt;vaultDelay-=dt
      if(cooldown<=0&&cooldown+dt>0)api.sound?.('ready')
      if(stunned<=0&&stunned+dt>0&&cooldown>0)api.sound?.('fade')
      if((air<=0&&air+dt>0)||(flight<=0&&flight+dt>0))api.sound?.('land')
      if(landingCell!==null&&air<=0){
        player=landingCell;landingCell=null
        place(courierBody,player);courierBody.position.y=.79
        playerWait=.03
      }
      if(elapsed>deadline)chain=0
      if(rush&&elapsed>rushUntil){rush.rush=false;rush=null}
      const input=wanted||dir.find(key=>held.has(key))
      if(input)heading=screenHeading(dir.indexOf(input),viewAngle)
      if(launch){
        launch=false
        const wallCell=neighbor(player,compass[heading])
        const landing=wallCell<0?-1:neighbor(wallCell,compass[heading])
        if(pads.includes(player)){
          flight=2.4;vaultDelay=3;signal('升空 · 可越過牆面');api.sound?.('launch')
        }else if(!floor.has(wallCell)&&floor.has(landing)){
          takeoff.copy(courierBody.position)
          landingCell=landing;air=.34;vaultDelay=3;playerWait=.34;wanted=null
          api.sound?.('vault');signal('越牆')
        }else signal('朝向一道薄牆')
      }
      if(input&&playerWait<=0){
        const step=neighbor(player,compass[heading])
        wanted=null
        // A rejected turn must not consume a movement beat.
        playerWait=0
        if(flight>0&&!floor.has(step)&&step>=0){
          const far=neighbor(step,compass[heading])
          if(floor.has(far)){player=far;playerWait=.13}
        }
        if(floor.has(step)){player=step;playerWait=.13;api.sound?.('foot',0,(stunned>0?1.55:1)*(1+player%2*.15))}
      }
      if(hunterWait<=0&&stunned<=0&&!hunters.some(hunter=>hunter.cell===player)){
        // One hunter follows the trail. The second tries to cut off the next corridor.
        let ahead=player
        for(let i=0;i<[1,3,4][difficulty];i++){
          const next=neighbor(ahead,compass[heading])
          if(!floor.has(next))break
          ahead=next
        }
        hunters.forEach((hunter,i)=>{
          const target=i&&hunter.cell!==ahead&&world(hunter.cell).distanceTo(world(player))>(difficulty===2?1:2)?ahead:player
          hunter.cell=route(hunter.cell,target)
        })
        // Carry fractional time into the next chase step without banking a stun.
        hunterWait=Math.max(-dt,hunterWait)+Math.max([.55,.28,.245][difficulty],[1.25,.92,.69][difficulty]-elapsed*.006-collected*.035)
      }
      if(stunned>0&&cooldown>0)for(const hunter of hunters){
        if(air>0||flight>0||hunter.cell!==player||hunter.cell===hunter.spawn)continue
        hunter.cell=hunter.spawn;place(hunter.object,hunter.spawn)
        cooldown=Math.max(0,cooldown-1.5)
        points+=250;signal('反制 +250');api.sound?.('counter')
      }
      if(hunters.some(hunter=>hunter.cell===player)&&invincible<=0&&flight<=0&&air<=0&&stunned<=0){
        chain=0
        lives--
        api.sound?.('damage')
        if(lives===0){api.finish('通訊中斷', '回收 '+collected+'/7 · '+points+' 分',points,false);return}
        player=start;invincible=3;stunned=1.5;cooldown=playerWait=air=flight=0
        signal('遭攔截，核心保留')
        wanted=landingCell=null;launch=false;heading=1;vaultDelay=0
        pulseRing.visible=false
        place(courierBody,player);courierBody.position.y=.79
        for(const hunter of hunters){
          hunter.cell=hunter.spawn;place(hunter.object,hunter.spawn)
        }
      }
      for(const parcel of parcels){
        if(air<=0&&flight<=0&&parcel.object.visible&&parcel.cell===player){
          parcel.object.visible=false;collected++;api.learn?.();chain=Math.min(chain+1,5);deadline=elapsed+6
          points+=100*chain;signal('核心 ×'+chain+'  +'+100*chain);api.sound?.('parcel',0,1+chain*.065)
          if(parcel===rush){points+=300;cooldown=0;signal('急件 +300 · 脈衝就緒');api.sound?.('express')}
          dispatch()
        }
        parcel.object.rotation.y=elapsed*1.7
        parcel.object.position.y=.52+Math.sin(elapsed*4+parcel.cell)*.09
      }
      urgent.visible=!!rush
      if(rush){
        urgent.position.copy(rush.object.position)
        urgent.quaternion.copy(camera.quaternion)
        urgent.scale.setScalar(1+.15*Math.sin(elapsed*9))
      }
      if(air<=0&&flight<=0&&player===exit&&collected===parcels.length){
        points+=Math.max(0,1200-Math.floor(elapsed*10))+lives*150
        api.finish('配送完成', points+' 分 · ' + elapsed.toFixed(1) + ' 秒',points,true);return
      }
      shower.position.y=-(elapsed*4%2)
      courierBody.position.lerp(world(player).setY(.79+.045*Math.sin(elapsed*6)),1-Math.exp(-dt*21))
      if(flight>0){
        const rise=T.MathUtils.smoothstep(2.4-flight,0,.17)*T.MathUtils.smoothstep(flight,0,.17)
        courierBody.position.y=T.MathUtils.lerp(.79,2.12+.12*Math.sin(elapsed*5),rise)
      }
      if(air>0){
        const progress=1-air/.34
        courierBody.position.lerpVectors(takeoff,world(landingCell).setY(.79),progress)
        courierBody.position.y+=Math.sin(progress*Math.PI)*.97
      }
      // The gimbal keeps Mica's face readable as the pilot pans the camera.
      const sway=Math.sin(viewAngle+heading*Math.PI/2)
      const focus=courierBody.position.clone().multiplyScalar(1-zoom).setY(pivot.y)
      camera.position.add(focus.clone().sub(pivot));pivot.copy(focus)
      courierBody.rotation.set(-.46-.18*zoom,viewAngle+sway*.48+.08*Math.sin(elapsed*2),-.15*sway)
      courierBody.rotation.order='YXZ'
      courierBody.userData.tails.forEach((tail,i)=>{
        tail.rotation.x=.15*Math.sin(elapsed*8+i)+Math.max(0,air)
        tail.rotation.y=.27*Math.sin(elapsed*5+i)
      })
      courierBody.visible=invincible<=0||Math.floor(elapsed*9)%2===0
      for(const [i,hunter] of hunters.entries()){
        const target=world(hunter.cell)
        hunter.object.position.x+=(target.x-hunter.object.position.x)*Math.min(1,dt*14)
        hunter.object.position.z+=(target.z-hunter.object.position.z)*Math.min(1,dt*14)
        hunter.object.position.y=.61+Math.sin(elapsed*6+i)*.11
        const dx=target.x-hunter.object.position.x,dz=target.z-hunter.object.position.z
        if(Math.hypot(dx,dz)>.01)hunter.object.rotation.y=Math.atan2(dx,dz)
        hunter.object.rotation.z=stunned>0?Math.sin(elapsed*12)*.45:0
      }
      pulseRing.visible=stunned>0&&cooldown>chargeTime-.5
      pulseRing.scale.setScalar(1+(chargeTime-cooldown)*6)
      showRoute()
      gate.scale.setScalar(collected===parcels.length ? 1.25+.13*Math.sin(elapsed*9) : .85)
      drawMap(player,parcels,hunters,angle+(this.yaw||0),!overview,stunned>0)
      const status='核心 '+collected+'/7　命 '+lives+'　脈衝 '+(cooldown>0?Math.ceil(cooldown)+'s':'就緒')
      const hud=status+'　越牆 '+(vaultDelay>0?Math.ceil(vaultDelay)+'s':'就緒')+'　'+points+' 分'
      if(hud!==last){api.stats(hud);last=hud}
      // Beginners can respond one corridor step earlier, even on a slow frame.
      const danger=stunned<=0&&invincible<=0&&flight<=0&&air<=0&&hunters.some(h=>{
        const steps=Math.abs(h.cell%size-player%size)+Math.abs(Math.floor(h.cell/size)-Math.floor(player/size))
        if(steps<=1)return true
        return !difficulty&&steps===2&&compass.some(dir=>{
          const through=neighbor(player,dir)
          return floor.has(through)&&[1,size].includes(Math.abs(through-h.cell))
        })
      })
      api.suggest?.(danger&&cooldown<=0?'pulse':'')
      api.cue(danger&&cooldown<=0?'追兵靠近，發動脈衝':elapsed<noticeEnd?notice:collected===parcels.length?'前往琥珀色出口':rush?'青環急件 '+Math.ceil(rushUntil-elapsed)+'s · +300':chain?'連收 ×'+chain+' · '+Math.ceil(deadline-elapsed)+'s':!collected?'收集金色核心':'',danger&&cooldown<=0)
    }
    return {portraits:[photoAnchor(courierBody,.24,1.04),photoAnchor(hunters[0].object,.21,1.12,'追擊者')],reset,press,update,pivot,cancelInput(){wanted=null;launch=false}}
  }
}
