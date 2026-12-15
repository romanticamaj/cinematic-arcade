import {T, box, ring, mesh, material, illuminate, random} from './stage.js'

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
  guide:'方向鍵或觸控方向盤移動。Q 旋轉視角，V 切換俯瞰與斜視，空白鍵發動脈衝。每次脈衝需冷卻 7 秒。',
  keys:'方向鍵 移動　 Q 轉視角　 V 俯瞰　 Space 脈衝',
  buttons:[['up','↑','向上'],['left','←','向左'],['down','↓','向下'],['right','→','向右'],['turn','轉視角'],['map','俯瞰'],['pulse','脈衝']],
  create({scene,camera,api}) {
    scene.background = new T.Color(0x061418)
    scene.fog = new T.FogExp2(0x061418,.031)
    illuminate(scene,0x37cace)
    const asphalt = material(0x152b32), wall = material(0x183039), trim = material(0x258279,.22)
    const slate = material(0x2b464e), moss=material(0x1a6a63,.23)
    const cyan = material(0x68ffdd,1.5), amber = material(0xffba61,2.1), red = material(0xff4963,1.5)
    box(scene,asphalt,0,-.28,0,size+2,.51,size+2)
    const rng=random(1991)
    for(let i=0;i<42;i++){
      const angle=i*Math.PI/21,rad=9+rng()*3
      const height=1+rng()*2.4
      box(scene,wall,Math.sin(angle)*rad,-.75-height*.3,Math.cos(angle)*rad,.6,height,.65)
    }
    for(let z=0;z<size;z++) for(let x=0;x<size;x++) {
      const [a,b]=[x-offset,z-offset]
      if(floor.has(index(x,z))){
        box(scene,asphalt,a,-.012,b,.96,.03,.96)
        box(scene,trim,a,.006,b,.07,.022,.07)
      }else{
        const height=.43+rng()*.23
        box(scene,rng()>.8?slate:wall,a,height/2,b,.92,height,.92)
        box(scene,moss,a,height+.024,b,.83,.05,.83)
        if(rng()>.67)box(scene,trim,a-.34,height+.07,b,.06,.045,.8)

      }
    }
    const gatePosition=world(exit)
    const gate=ring(scene,amber,.38,.045,gatePosition.x,.38,gatePosition.z)
    gate.rotation.y=.35
    const droneShape = new T.OctahedronGeometry(.28)
    const courierBody=mesh(scene,new T.IcosahedronGeometry(.31,0),cyan,0,.67,0)
    const pulseRing=ring(scene,cyan,1,.018,0,.06,0)
    pulseRing.rotation.x=-Math.PI/2
    const parcels=parcelCells.map(cell=>{
      const pos=world(cell)
      return {cell,object:mesh(scene,new T.OctahedronGeometry(.19),amber,pos.x,.52,pos.z)}
    })
    const hunters=[index(11,3),index(3,11)].map(cell=>({spawn:cell,cell,object:mesh(scene,droneShape,red,0,.25,0)}))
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
      const distance=Math.max(11,10.4/aspect)*diagonal
      camera.position.set(Math.sin(angle)*distance*(1-zoom*.9),distance*(.92+zoom*.65),Math.cos(angle)*distance*(1-zoom*.9))
      camera.lookAt(0,0,0)
      if(!active) return
      elapsed+=dt;playerWait-=dt;hunterWait-=dt;cooldown-=dt;stunned-=dt;invincible-=dt
      const dir=['up','right','down','left']
      const input=dir.find(key=>held.has(key))||wanted
      if(input&&playerWait<=0){
        const compass=[[0,-1],[1,0],[0,1],[-1,0]]
        const step=neighbor(player,compass[(dir.indexOf(input)-facing%4+4)%4])
        wanted=null
        playerWait=.13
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
      place(courierBody,player)
      courierBody.rotation.y=elapsed*2
      courierBody.visible=invincible<=0||Math.floor(elapsed*9)%2===0
      for(const [i,hunter] of hunters.entries()){
        const target=world(hunter.cell)
        hunter.object.position.x+=(target.x-hunter.object.position.x)*Math.min(1,dt*14)
        hunter.object.position.z+=(target.z-hunter.object.position.z)*Math.min(1,dt*14)
        hunter.object.position.y=.27+Math.sin(elapsed*6+i)*.11
        hunter.object.rotation.y=-elapsed*2
      }
      pulseRing.visible=stunned>1.9&&cooldown>6.5
      pulseRing.scale.setScalar(1+(7-cooldown)*6)
      gate.scale.setScalar(collected===parcels.length ? 1.25+.13*Math.sin(elapsed*9) : .85)
      const status='核心 '+collected+'/7　命 '+lives+'　脈衝 '+(cooldown>0?Math.ceil(cooldown)+'s':'就緒')
      if(status!==last){api.stats(status);last=status}
      api.cue(collected===parcels.length?'前往琥珀色出口':'')
    }
    return {reset,press,update}
  }
}
