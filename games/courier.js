import {atmosphere, wetFloor, neon, alloy, glow, weld} from './cinema.js'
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
const offset = (size-1)/2
const world = id => {
  const [x,z] = coordinates(id)
  return new T.Vector3(x-offset,0,z-offset)
}

export const courier = {
  title:'Night Shift', era:'1980 · 迷宮追逐', theme:'#8effd4', art:'courier',
  description:'你是封鎖區的最後一名快遞員。收齊七枚資料核心，趕在獵犬攔截前抵達琥珀色出口。',
  guide:'方向鍵或虛擬搖桿移動。Q 旋轉視角，V 切換俯瞰與斜視，空白鍵發動脈衝。每次脈衝需冷卻 7 秒。',
  keys:'方向鍵 移動　 Q 轉視角　 V 俯瞰　 Space 脈衝',
  buttons:[['up','↑','向上'],['left','←','向左'],['down','↓','向下'],['right','→','向右'],['turn','轉視角'],['map','俯瞰'],['pulse','脈衝']],
  create({scene,camera,api}) {
    atmosphere(scene,'courier')
    scene.fog=new T.FogExp2(0x163342,.048)
    wetFloor(scene,new T.PlaneGeometry(14,14),0x06171d,0)
    const pivot=new T.Vector3()
    const wall=alloy(0x183038,.42,.54), slate=alloy(0x324348,.57,.39)
    const trim=alloy(0x70898d), cyan=neon(0x5affda), amber=neon(0xffa331), red=neon(0xff1836)
    const rng=random(1991), city=new T.Group()
    scene.add(city)
    for(let i=0;i<50;i++){
      const a=rng()*Math.PI*2,r=10+rng()*12,x=Math.sin(a)*r,z=Math.cos(a)*r
      const h=1+rng()*4
      box(city,wall,x,h/2-12,z,1,h+20,1)
      for(let j=0;j<9;j++)box(city,j%4?trim:cyan,x,h-2-j*.29,z,1.02,.023,1.02)
    }
    for(let z=0;z<size;z++) for(let x=0;x<size;x++) {
      const a=x-offset,b=z-offset
      if(floor.has(index(x,z))){
        for(const side of [-1,1])box(city,trim,a+side*.34,.005,b,.012,.009,.21)
      }else{
        const h=.53+rng()*.19
        box(city,wall,a,h/2,b,.98,h,.98)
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
      glow(body,color,1.1,0,.16,0)
      const lamp=new T.PointLight(color,1.6,2.1)
      lamp.position.y=.23
      body.add(lamp)
      body.position.y=.62
      return body
    }
    const courierBody=drone(cyan,0x00ffce)
    const pulseRing=ring(scene,cyan,1,.018,0,.06,0)
    pulseRing.rotation.x=-Math.PI/2
    const parcels=parcelCells.map(cell=>{
      const pos=world(cell)
      const object=mesh(scene,new T.OctahedronGeometry(.19),amber,pos.x,.52,pos.z)
      glow(object,0xff9d16,1.7,0,0,0)
      return {cell,object}
    })
    const hunters=[index(11,3),index(3,11)].map(cell=>({spawn:cell,cell,object:drone(red,0xff1836)}))
    let player, wanted, facing, angle, overview, zoom, elapsed, playerWait, hunterWait, cooldown, stunned, lives, invincible, collected, last
    function place(object,cell){const pos=world(cell);object.position.x=pos.x;object.position.z=pos.z}
    function reset(){
      player=start;wanted=null;facing=0;angle=0;overview=false;zoom=0
      elapsed=playerWait=hunterWait=cooldown=stunned=invincible=collected=0;lives=3;last=''
      for(const parcel of parcels) parcel.object.visible=true
      for(const hunter of hunters){hunter.cell=hunter.spawn;place(hunter.object,hunter.cell)}
      place(courierBody,player)
      courierBody.visible=true
      pulseRing.visible=false
    }
    reset()
    function press(action){
      if(action==='turn') facing++
      if(action==='map') overview=!overview
      if(action==='pulse'&&cooldown<=0){
        cooldown=7;stunned=2.4
        place(pulseRing,player)
        api.tone(230,.35,'sine')
      }
      if(['up','right','down','left'].includes(action)) wanted=action
    }
    function update(dt,active,held){
      angle+=(facing*Math.PI/2-angle)*Math.min(1,dt*8)
      zoom+=((overview?1:0)-zoom)*Math.min(1,dt*8)
      const aspect=camera.aspect
      const diagonal=Math.abs(Math.sin(angle))+Math.abs(Math.cos(angle))
      const distance=Math.max(4.6,2.9/aspect)
      const height=Math.max(15,14.5/aspect)*diagonal
      pivot.copy(courierBody.position).multiplyScalar(1-zoom)
      pivot.y=.29
      camera.position.set(Math.sin(angle)*distance*(1-zoom*.92),distance*.64+(height-distance*.64)*zoom,Math.cos(angle)*distance*(1-zoom*.92)).add(pivot)
      camera.lookAt(pivot)
      if(!active) return
      elapsed+=dt;playerWait-=dt;hunterWait-=dt;cooldown-=dt;stunned-=dt;invincible-=dt
      const dir=['up','right','down','left']
      const input=dir.find(key=>held.has(key))||wanted
      if(input&&playerWait<=0){
        const compass=[[0,-1],[1,0],[0,1],[-1,0]]
        const step=neighbor(player,compass[(dir.indexOf(input)-(facing+Math.round((this.yaw||0)*2/Math.PI))%4+4)%4])
        wanted=null
        playerWait=.13/(this.throttle||1)
        if(floor.has(step)) player=step
      }
      if(hunterWait<=0&&stunned<=0){
        hunters.forEach(hunter=>hunter.cell=route(hunter.cell,player))
        hunterWait=Math.max(.28,.92-elapsed*.006)
      }
      if(hunters.some(hunter=>hunter.cell===player)&&invincible<=0&&stunned<=0){
        lives--
        api.tone(88,.25,'sawtooth')
        if(lives===0){api.finish('通訊中斷', '送達 ' + collected + ' / 7 枚資料核心');return}
        player=start;invincible=3;stunned=1.5;cooldown=0
        hunters.forEach(hunter=>hunter.cell=hunter.spawn)
      }
      for(const parcel of parcels){
        if(parcel.object.visible&&parcel.cell===player){parcel.object.visible=false;collected++;api.tone(420+collected*55,.12)}
        parcel.object.rotation.y=elapsed*1.7
        parcel.object.position.y=.52+Math.sin(elapsed*4+parcel.cell)*.09
      }
      if(player===exit&&collected===parcels.length){
        api.finish('配送完成', '7 枚核心 · ' + elapsed.toFixed(1) + ' 秒');return
      }
      shower.position.y=-(elapsed*4%2)
      courierBody.position.lerp(world(player).setY(.62+.045*Math.sin(elapsed*6)),1-Math.exp(-dt*21))
      courierBody.rotation.y=angle+.16*Math.sin(elapsed*2)
      courierBody.visible=invincible<=0||Math.floor(elapsed*9)%2===0
      for(const [i,hunter] of hunters.entries()){
        const target=world(hunter.cell)
        hunter.object.position.x+=(target.x-hunter.object.position.x)*Math.min(1,dt*14)
        hunter.object.position.z+=(target.z-hunter.object.position.z)*Math.min(1,dt*14)
        hunter.object.position.y=.61+Math.sin(elapsed*6+i)*.11
        hunter.object.rotation.y=-elapsed*2
      }
      pulseRing.visible=stunned>1.9&&cooldown>6.5
      pulseRing.scale.setScalar(1+(7-cooldown)*6)
      gate.scale.setScalar(collected===parcels.length ? 1.25+.13*Math.sin(elapsed*9) : .85)
      const status='核心 '+collected+'/7　命 '+lives+'　脈衝 '+(cooldown>0?Math.ceil(cooldown)+'s':'就緒')
      if(status!==last){api.stats(status);last=status}
      api.cue(collected===parcels.length?'前往琥珀色出口':'')
    }
    return {reset,press,update,pivot}
  }
}
