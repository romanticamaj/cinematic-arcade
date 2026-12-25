import {anchor as photoAnchor} from '../arcade/portrait.js'
import {blocked} from '../arcade/locks.js'
import {screenHeading} from '../arcade/inputs.js'
import {modeIndex,modes} from '../arcade/pace.js'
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
const steps = (a,b) => Math.abs(a%size-b%size)+Math.abs(Math.floor(a/size)-Math.floor(b/size))

// Rooms sit on odd coordinates. `loops` opens extra connectors so later floors have more than one way round.
function maze(seed,loops) {
  const rng = random(seed)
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
  if(!loops){
    for (const z of [2,4,6,8,10]) {
      for (const x of [3,7,9]) if (rng()>.45) open.add(index(x,z))
    }
  }else{
    for(let z=1;z<size-1;z++)for(let x=1;x<size-1;x++){
      if((x+z)%2&&!open.has(index(x,z))&&rng()<loops)open.add(index(x,z))
    }
  }
  return open
}

function route(start, end, open=floor) {
  if (start===end) return start
  const queue = [start]
  const first = new Map([[start,start]])
  for(let i=0;i<queue.length;i++) {
    for(const dir of directions) {
      const next = neighbor(queue[i],dir)
      if(!open.has(next)||first.has(next)) continue
      const step = i===0 ? next : first.get(queue[i])
      if(next===end) return step
      first.set(next,step)
      queue.push(next)
    }
  }
  return start
}
function reach(open,from){
  const far=new Map([[from,0]]),queue=[from]
  for(let i=0;i<queue.length;i++)for(const dir of directions){
    const next=neighbor(queue[i],dir)
    if(open.has(next)&&!far.has(next)){far.set(next,far.get(queue[i])+1);queue.push(next)}
  }
  return far
}

// One floor of the building. Everything is derived from the seed, so a floor is the same every night.
function plan(spec){
  const {seed,loops,flip,cores,power=0,gates=0}=spec
  const open=maze(seed,loops)
  const rng=random(seed+7)
  const shuffle=list=>{
    for(let i=list.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
    return list
  }
  let pads=[...open].filter((_,i)=>i%11===4)
  const a=index(1,1),b=index(11,11)
  const start=flip?b:a,exit=flip?a:b
  const spawns=(flip?[[1,9],[9,1],[3,5],[5,3]]:[[11,3],[3,11],[9,7],[7,9]]).map(([x,z])=>index(x,z))
  const lair=flip?index(5,5):index(7,7)
  const powerCells=[index(11,1),index(1,11),flip?index(9,5):index(3,7)].slice(0,power)
  const fixed=Array.isArray(cores)?cores.map(([x,z])=>index(x,z)):[]
  const taken=new Set([start,exit,lair,...spawns,...powerCells,...fixed])
  // The confidential parcel sits in a room with its doors bricked up. Only a vault or a lift gets in.
  let secret=null,secretDoor=null,best=-1
  const fromStart=reach(open,start),fromExit=reach(open,exit)
  for(let z=1;z<size;z+=2)for(let x=1;x<size;x+=2){
    const room=index(x,z)
    if(taken.has(room)||pads.includes(room))continue
    const doors=directions.map(dir=>neighbor(room,dir)).filter(cell=>open.has(cell))
    const rest=new Set(open)
    for(const cell of [room,...doors])rest.delete(cell)
    if(reach(rest,start).size!==rest.size)continue
    const score=Math.min(fromStart.get(room),fromExit.get(room))-4*doors.length
    if(score>best){best=score;secret=room}
  }
  if(secret!==null){
    for(const dir of directions){
      const door=neighbor(secret,dir)
      if(!open.delete(door))continue
      pads=pads.filter(cell=>cell!==door)
      secretDoor??=neighbor(door,dir)
    }
    taken.add(secret)
  }
  let parcelCells=fixed
  if(!fixed.length){
    const rooms=[]
    for(let z=1;z<size;z+=2)for(let x=1;x<size;x+=2)if(!taken.has(index(x,z)))rooms.push(index(x,z))
    shuffle(rooms)
    const picked=[]
    for(const gap of [4,3,2,0])for(const cell of rooms){
      if(picked.length<cores&&!picked.includes(cell)&&steps(cell,start)>=4&&picked.every(p=>steps(p,cell)>=gap))picked.push(cell)
    }
    // Dispatch reads the list in order, so sort it into a sensible round from the lift.
    parcelCells=[]
    let from=start
    while(picked.length){
      const far=reach(open,from)
      picked.sort((p,q)=>far.get(p)-far.get(q)||p-q)
      from=picked.shift()
      parcelCells.push(from)
    }
  }
  const candidates=shuffle([...open].filter(cell=>{
    const [x,z]=coordinates(cell)
    return (x+z)%2&&!pads.includes(cell)&&steps(cell,start)>=3&&steps(cell,exit)>=2
  }).sort((p,q)=>p-q))
  const gateCells=[]
  for(const cell of candidates)if(gateCells.length<gates&&gateCells.every(g=>steps(g,cell)>=3))gateCells.push(cell)
  return {...spec,open,floor:open,start,exit,parcelCells,pads,spawns,lair,powerCells,gates:gateCells,secret,secretDoor}
}

const legacy=[[3,1],[9,1],[5,5],[1,9],[9,9],[11,7],[7,11]]
// Three contracts: a short induction, the full building, and a longer tower with a blackout floor.
const programs={
  practice:[
    {id:'A5',name:'收發層',brief:'收集金色核心',seed:1873,cores:legacy.slice(0,5),pack:['tail','ambush']},
    {id:'P2',name:'分揀層',brief:'紅閘門會開合 · 白色超載可反追',seed:4021,loops:.3,flip:true,cores:5,power:2,gates:2,pack:['tail','shy']}
  ],
  arcade:[
    {id:'A7',name:'收發層',brief:'收集金色核心',seed:1873,cores:legacy,pack:['tail','ambush']},
    {id:'B6',name:'分揀層',brief:'紅閘門會開合 · 白色超載可反追',seed:2311,loops:.28,flip:true,cores:6,power:2,gates:3,pack:['tail','ambush','shy']},
    {id:'C6',name:'總管層',brief:'總管不怕脈衝 · 超載才能拆裝甲',seed:3187,loops:.3,cores:6,power:3,gates:3,pack:['tail','flank'],warden:3}
  ],
  expert:[
    {id:'E1',name:'收發層',brief:'三架追兵 · 白色超載可反追',seed:5519,loops:.2,cores:7,power:1,pack:['tail','ambush','flank']},
    {id:'E2',name:'分揀層',brief:'四架追兵 · 紅閘門會開合',seed:6007,loops:.25,flip:true,cores:7,power:2,gates:4,pack:['tail','ambush','flank','shy']},
    {id:'E3',name:'停電層',brief:'雷達失靈 · 脈衝可照出追兵',seed:7129,loops:.25,cores:6,power:2,gates:3,dark:true,pack:['tail','ambush','flank','shy']},
    {id:'E4',name:'總管層',brief:'總管不怕脈衝 · 超載才能拆裝甲',seed:8243,loops:.3,flip:true,cores:7,power:3,gates:4,pack:['tail','ambush','flank'],warden:3}
  ]
}
const planned=new Map()
function shifts(mode){
  return programs[modes[modeIndex(mode)]].map(spec=>{
    if(!planned.has(spec.id))planned.set(spec.id,plan(spec))
    return planned.get(spec.id)
  })
}
const first=shifts('arcade')[0]
const floor=first.open
const {start,exit,parcelCells}=first
// A gate is shut for the last part of every cycle. Each gate runs a little later than the one before.
const gateCycle=5,gateLag=1.25
const gateShut=mode=>[1.4,1.8,2.1][modeIndex(mode)]
export const delivery={floor,start,exit,parcelCells,route,coordinates,index,neighbor,size,shifts,reach,gateCycle,gateLag,gateShut}
const offset = (size-1)/2
const world = id => {
  const [x,z] = coordinates(id)
  return new T.Vector3(x-offset,0,z-offset)
}
// Pursuers own the red-to-magenta family. Scenery, pickups and floor paint stay out of it.
const tints={tail:0xff1836,ambush:0xff2fb4,flank:0xff1f6e,shy:0xff5f86,warden:0xff3048}

function radar(){
  if(typeof document==='undefined')return null
  const map=document.createElement('canvas')
  map.id='radar'
  map.width=map.height=208
  map.setAttribute('aria-label','青色為玩家，紅色為追兵，藍色為可反制的追兵，青環為急件，金色為核心，白色為超載核心，紅條為關閉的閘門，方框為出口')
  document.body.append(map)
  const renderer=new T.WebGLRenderer({canvas:map,alpha:true,antialias:true})
  renderer.setSize(208,208,false)
  const chart=new T.Scene()
  const camera=new T.OrthographicCamera(0,208,208,0,.1,20)
  camera.position.z=10
  const paint=color=>new T.MeshBasicMaterial({color})
  const paths=new T.InstancedMesh(new T.PlaneGeometry(16,16),paint(0x55747c),size*size)
  const matrix=new T.Matrix4()
  chart.add(paths)
  const frame=paint(0x91a3a5),door=new T.Group()
  chart.add(door)
  for(const sign of [-1,1]){
    mesh(door,new T.PlaneGeometry(20,4),frame,0,sign*8,1)
    mesh(door,new T.PlaneGeometry(4,12),frame,sign*8,0,1)
  }
  function placeDot(dot,cell){
    const [x,z]=coordinates(cell)
    dot.position.set(8+x*16,200-z*16,dot.position.z)
    return dot
  }
  const circle=(radius,color,layer)=>mesh(chart,new T.CircleGeometry(radius,24),paint(color),0,0,layer)
  const cores=Array.from({length:7},()=>circle(6,0xffd361,3))
  const cells=Array.from({length:3},()=>circle(8,0xeafcff,3))
  const bars=Array.from({length:4},()=>mesh(chart,new T.PlaneGeometry(14,14),paint(0xff4b5f),0,0,2))
  const rush=circle(10,0x69ffee,2)
  const enemies=[8,8,8,8,11].map(radius=>circle(radius,0xff344d,4))
  const rim=circle(11,0x06111f,5),hero=circle(8,0x5cffe4,6)
  let previous='',drawn=null
  map.addEventListener('webglcontextrestored',()=>{previous=''})
  return s=>{
    map.hidden=!s.visible
    if(!s.visible)return
    map.style.transform='rotate('+s.rotation+'rad)'
    const signature=[s.layout.id,s.player,s.rush,s.open,s.cores.join(),s.power.join(),s.closed.join(),s.hunters.map(h=>h?h.cell+h.state:'').join()].join('/')
    if(signature===previous)return
    previous=signature
    if(drawn!==s.layout){
      drawn=s.layout
      let tile=0
      for(const cell of drawn.open){
        const [x,z]=coordinates(cell)
        paths.setMatrixAt(tile++,matrix.makeTranslation(8+x*16,200-z*16,0))
      }
      paths.count=tile
      paths.instanceMatrix.needsUpdate=true
      placeDot(door,drawn.exit)
    }
    frame.color.setHex(s.open?0xffcb44:0x91a3a5)
    rush.visible=s.rush!==null
    if(rush.visible)placeDot(rush,s.rush)
    cores.forEach((dot,i)=>{dot.visible=i<s.cores.length;if(dot.visible)placeDot(dot,s.cores[i])})
    cells.forEach((dot,i)=>{dot.visible=i<s.power.length;if(dot.visible)placeDot(dot,s.power[i])})
    bars.forEach((bar,i)=>{bar.visible=i<s.closed.length;if(bar.visible)placeDot(bar,s.closed[i])})
    enemies.forEach((dot,i)=>{
      const h=s.hunters[i]
      dot.visible=!!h&&h.state!=='hidden'
      if(dot.visible)placeDot(dot,h.cell).material.color.setHex(h.state==='blue'?0x9cafff:h.state==='rest'?0x53606b:h.big?0xffb02e:0xff344d)
    })
    placeDot(rim,s.player);placeDot(hero,s.player)
    renderer.render(chart,camera)
  }
}

export const courier = {
  title:'Night Shift', era:'1980 · 迷宮追逐', theme:'#8effd4', art:'courier',
  description:'鈴狐 MICA 是封鎖區最後的信差。逐層收齊金色核心、搭琥珀色升降門上樓，在頂樓甩開總管，趕在封鎖前送達。',
  guide:'每層收齊金色核心，琥珀色出口才會送你上樓。街機三層、挑戰四層，最後一層有不怕脈衝的總管，收齊後開始封鎖倒數。追兵各有性格：紅環尾隨，粉環繞到前方，藍環與紅環夾擊，橘環靠近後退回角落。第二枚起可追青色急件，限時內取得加分並重置脈衝，連續準點獎金遞增。空白鍵發動脈衝定住追兵，撞上去可反制，同一次連續反制分數加倍。白色超載核心讓追兵逃竄，也只有它能拆總管的裝甲。紅色閘門關閉時無法通行，可以越牆跳過。朝牆推動再按 Shift 越牆。雙環升降台按越牆可升空 2.4 秒，落地後才能拾取。紫色密件藏在死巷，每件 500 分。6 秒內連收核心可疊加倍率。Q 旋轉視角，V 切換俯瞰與斜視。',
  keys:'方向鍵 移動　 Q 轉視角　 V 俯瞰　 Space 脈衝　Shift 越牆',
  buttons:[['up','↑','向上'],['left','←','向左'],['down','↓','向下'],['right','→','向右'],['turn','轉視角'],['map','俯瞰'],['pulse','脈衝'],['vault','越牆']],
  // Bronze is a scrappy clear. Gold needs unbroken rush streaks and core chains, or counters, armour and confidential parcels.
  medals:{practice:[1100,5500,10500],arcade:[2000,10000,20000],expert:[2800,16000,31000]},
  feats:[
    {id:'no-damage',name:'滴水不漏',hint:'街機或挑戰全程不被攔截並送達',test:(facts,run)=>run.won&&run.mode!=='practice'&&facts.damage===0},
    {id:'on-time',name:'使命必達',hint:'街機或挑戰一局準時送達 12 件青色急件',test:(facts,run)=>run.mode!=='practice'&&facts.rush>=12},
    {id:'chain-counter',name:'連鎖反制',hint:'同一次脈衝或超載內連續反制 3 架追兵',test:(facts,run)=>facts.maxCounter>=3},
    {id:'secret-parcels',name:'密件專員',hint:'收齊每一層的紫色密件並送達',test:(facts,run)=>run.won&&facts.secretsAll===true},
    {id:'warden-down',name:'拆解總管',hint:'挑戰難度用超載拆光總管三片裝甲並送達',test:(facts,run)=>run.won&&run.mode==='expert'&&facts.dismantled===true}
  ],
  create({scene,camera,api}) {
    const drawMap=radar()
    atmosphere(scene,'courier','night-shift')
    const fog=scene.fog=new T.FogExp2(0x16384c,.048)
    // The painted skyline is hung like a theatre backdrop: every column of the frame reads one column of the painting
    // and every row one height, so its towers stand upright however steeply the lens looks down, and it pans with the
    // lens. Toward the streets it sinks into the same haze the far rooftops fade into.
    const sky=scene.children.find(o=>o.isMesh&&o.material.isShaderMaterial)
    if(sky){
      const u=sky.material.uniforms
      u.camR={value:new T.Vector3(1,0,0)};u.camU={value:new T.Vector3(0,1,0)};u.camF={value:new T.Vector3(0,0,-1)};u.haze={value:new T.Color(0x16384c)}
      sky.material.fragmentShader=sky.material.fragmentShader
        .replace('uniform float row,offset,skyGain;','uniform float row,offset,skyGain;uniform vec3 camR,camU,camF,haze;')
        .replace('vec3 d=normalize(ray);',`vec3 d0=normalize(ray);
        float zf=max(.08,dot(d0,camF));
        vec2 hd=camF.xz-camU.xz*camF.y;
        float yawP=atan(hd.x,-hd.y)+atan(dot(d0,camR)/zf),hP=asin(clamp(camF.y,-1.,1.))+atan(dot(d0,camU)/zf);
        vec3 d=vec3(sin(yawP)*cos(hP),sin(hP),-cos(yawP)*cos(hP));`)
        .replace('gl_FragColor=vec4(col*skyGain,1.);','col=mix(col,haze,.16+.82*smoothstep(-.6,-1.05,hP));gl_FragColor=vec4(col*skyGain,1.);')
      sky.onBeforeRender=(renderer,world,lens)=>{lens.matrixWorld.extractBasis(u.camR.value,u.camU.value,u.camF.value);u.camF.value.negate()}
    }
    // Light structure: the moonlit key throws real shadows from the blocks and the cast inside a frustum that
    // follows the fox, and the cyan back light is kept behind the board from the lens so it rims every character.
    const coarse=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches||(typeof innerWidth==='number'&&innerWidth<800)
    const key=scene.children.find(o=>o.isDirectionalLight&&o.castShadow),rim=scene.children.find(o=>o.isDirectionalLight&&!o.castShadow)
    key.shadow.mapSize.setScalar(coarse?512:1024)
    key.shadow.bias=-.0007
    rim.color.setHex(0x8ff0ff);rim.intensity=4.6
    key.intensity=5
    for(const lamp of scene.children)if(lamp.isHemisphereLight)lamp.intensity=.95
    scene.add(key.target,rim.target)
    // The paving is thin paint over a mirror and takes most of its light from the sky, so cast shadows are
    // laid over it by a catcher just above the tiles.
    const catcher=mesh(scene,new T.PlaneGeometry(13,13).rotateX(-Math.PI/2),new T.ShadowMaterial({color:0x040818,opacity:.6}),0,.018,0)
    catcher.receiveShadow=true;catcher.renderOrder=1;catcher.name='ShadowCatcher'
    let shadowSpan=0
    wetFloor(scene,new T.PlaneGeometry(14,14),0x06171d,0)
    const pivot=new T.Vector3()
    const wall=alloy(0x152755,.37,.41), slate=alloy(0x25508a,.42,.29)
    const trim=alloy(0x70898d), cyan=neon(0x5affda), amber=neon(0xffa331), red=neon(0xff1836)
    const white=neon(0xeafcff,1.6), violet=neon(0xb48cff,1.5)
    const lanternGlow=neon(0xff9a2e,.9),calm=new T.MeshBasicMaterial({color:0x2f8f8a})
    const rng=random(1991), city=new T.Group()
    scene.add(city)
    const towers=[[0x1a3a6a,0xffc880,3],[0x183f5e,0x8fe6ff,7],[0x24306a,0xffd9a0,11]].map(([body,lamp,seed])=>{
      const n=64,px=new Uint8Array(n*n*4),glowPx=new Uint8Array(n*n*4),hash=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233+seed)*43758.5453;return v-Math.floor(v)}
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const col=x>>3,row=y>>2,pane=x%8>1&&x%8<6&&y%4>0&&y%4<3,lit=pane&&hash(col,row)<.3,at=4*(y*n+x)
        const k=pane?(lit?110:46):150+20*(hash(x,y)-.5)
        px[at]=px[at+1]=px[at+2]=k;px[at+3]=255
        const g=lit?(.45+.55*hash(row,col)):0
        glowPx[at]=255*g;glowPx[at+1]=255*g;glowPx[at+2]=255*g;glowPx[at+3]=255
      }
      const sheets=[px,glowPx].map(data=>{
        const sheet=new T.DataTexture(data,n,n)
        sheet.colorSpace=T.SRGBColorSpace;sheet.wrapS=sheet.wrapT=T.RepeatWrapping;sheet.repeat.set(1,3)
        sheet.magFilter=T.LinearFilter;sheet.minFilter=T.LinearMipmapLinearFilter;sheet.generateMipmaps=true;sheet.needsUpdate=true
        return sheet
      })
      return new T.MeshStandardMaterial({color:body,map:sheets[0],emissive:lamp,emissiveMap:sheets[1],emissiveIntensity:.85,metalness:.25,roughness:.55})
    })
    for(let i=0;i<50;i++){
      // Keep the skyline clear of the chase camera: towers start beyond its orbit and rise with distance,
      // so none of them can stand between the lens and the courier on any floor or in the overview.
      const a=rng()*Math.PI*2,r=15+rng()*12,x=Math.sin(a+.115)*r,z=Math.cos(a+.115)*r
      const h=Math.min(1+rng()*4,.4+(r-15)*.5),low=-1.6-(r-15)*.3
      if(i%3===0){
        box(city,trim,x,(h+low)/2,z,.045,h-low,.045)
        box(city,trim,x,h-.07,z,2.1,.046,.055)
        for(const side of [-1,1]){
          const u=x+.87*side
          mesh(city,new T.SphereGeometry(.23,10,7),lanternGlow,u,h-.45,z).scale.y=1.32
          for(let k=-2;k<=2;k++)mesh(city,new T.TorusGeometry(.233-.019*k*k,.009,4,18),amber,u,h-.45+.11*k,z).rotation.x=Math.PI/2
          box(city,amber,u,h-.94,z,.045,.41,.045)
        }
      }
      // The outer blocks stop below the board's own roofline and step down with distance, so nothing built stands
      // across the painted skyline: only lantern masts rise in front of it. Storeys and lit windows are painted on.
      box(city,towers[i%3],x,low-10,z,2.2,20,2.2)
      box(city,slate,x,low+.02,z,2.26,.05,2.26)
    }
    weld(city)
    city.traverse(part=>{part.castShadow=false})
    // Painted in code: a facade with window rows and a lit kerb, a roof panel with a pale rim, and wet paving.
    const speck=(x,y)=>{const v=Math.sin(x*12.9898+y*78.233)*43758.5453;return v-Math.floor(v)}
    const daub=(tone,n=64)=>{
      const px=new Uint8Array(n*n*4)
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const c=tone((x+.5)/n,(y+.5)/n,x,y),at=4*(y*n+x)
        for(let k=0;k<3;k++)px[at+k]=Math.max(0,Math.min(255,c[k]*255))
        px[at+3]=c.length>3?Math.max(0,Math.min(255,c[3]*255)):255
      }
      const sheet=new T.DataTexture(px,n,n)
      sheet.colorSpace=T.SRGBColorSpace
      sheet.magFilter=T.LinearFilter;sheet.minFilter=T.LinearMipmapLinearFilter;sheet.generateMipmaps=true
      sheet.needsUpdate=true
      return sheet
    }
    const pane=(u,v)=>{const cell=(u*4)%1;return v>.56&&v<.82&&cell>.2&&cell<.8}
    const facade=daub((u,v,x,y)=>{
      let k=.6+.42*v+.12*(speck(x>>1,y)-.5)+.05*Math.sin(u*40+v*9)
      if(Math.abs(v-.47)<.02)k*=.55
      if(pane(u,v))k=.2
      if(v<.14)k*=.5
      if(Math.min(u,1-u)<.035)k*=.6
      if(v>.93)k=1.35
      return [k,k,k]
    })
    // Four roofs share one sheet, a quarter each, and each belongs to one rooftop fitting: a planted garden with a
    // paved cross, a pale plain deck under the big skylight, dark standing-seam metal under the sign, and a gravel
    // bed inside a walkway around the water tank. They differ in value and in colour, not only in line.
    const roofing=daub((U,V,X,Y)=>{
      const kind=(U<.5?0:1)+(V<.5?0:2),u=(U*2)%1,v=(V*2)%1,x=X%128,y=Y%128
      const e=Math.min(u,1-u,v,1-v)
      let k=.8+.08*(speck(x>>3,y>>3)-.5)+.03*Math.sin(u*23+v*31)+.04*(speck(x>>1,y>>1)-.5),tint=null
      if(kind===0){
        const path=Math.min(Math.abs(u-.5),Math.abs(v-.5))
        if(e>.15&&path>.075){
          // Beds of low planting: clumps of two greens with a dark edge against the paving.
          const clump=speck(x>>3,(y>>3)+7),leaf=speck(x>>1,y>>1)
          k=(clump<.3?.5:clump<.7?.64:.8)+.12*(leaf-.5)
          if(e<.18||path<.1)k*=.55
          tint=[.6,1.14,.5]
        }else k*=1.1
      }else if(kind===1){
        k*=1.14
        if(e>.1&&e<.125)k*=.8
      }else if(kind===2){
        const rib=(u*6)%1
        k*=rib<.16?1.02:rib<.3?.5:.68+.04*Math.sin(v*40)
      }else{
        if(e>.2)k=(.4+.26*speck(x>>1,y>>1))*(e<.23?.7:1)
        else k*=1.12
      }
      // A pale lip and a soft inner shade read as a raised parapet: the roof is a step above the street.
      if(e<.055){k=1.32;tint=null}else if(e<.1){k=.62;tint=null}else if(kind===1)k*=.9+.1*T.MathUtils.smoothstep(e,.1,.34)
      return tint?[k*tint[0],k*tint[1],k*tint[2]]:[k,k,k]
    },256)
    const plainDeck=roofing.clone()
    plainDeck.repeat.set(.492,.492);plainDeck.offset.set(.504,.004);plainDeck.needsUpdate=true
    // What a far roof gives off after dark, on the same quarters: a cold rim of sky light on the parapet, and a warm
    // skylight, a row of vents or a lit hatch inside it.
    const nightRoofs=daub((U,V)=>{
      const kind=(U<.5?0:1)+(V<.5?0:2),u=(U*2)%1,v=(V*2)%1,e=Math.min(u,1-u,v,1-v)
      if(e<.055)return [.13,.4,.56]
      // Lit windows seen from above: skylights in rows, a glazed stair head, a strip of clerestory along one side.
      if(kind===0&&Math.abs(u-.68)<.11&&Math.abs(v-.36)<.09)return [.95,.64,.28]
      if(kind===0&&Math.abs(u-.3)<.06&&Math.abs(v-.7)<.06)return [.3,.78,.8]
      if(kind===1&&Math.abs(u-.27)<.06&&Math.abs(v-.5)<.26&&(v*7)%1>.3)return [.34,.82,.86]
      if(kind===1&&Math.abs(u-.7)<.08&&Math.abs(v-.68)<.06)return [.9,.62,.3]
      if(kind===2&&Math.abs(u-.5)<.22&&Math.abs(v-.74)<.045)return [.9,.66,.32]
      if(kind===2&&Math.abs(v-.3)<.05&&Math.abs(u-.5)<.3&&(u*6)%1>.35)return [.3,.7,.82]
      if(kind===3&&Math.abs(u-.4)<.07&&Math.abs(v-.42)<.07)return [.38,.86,.76]
      if(kind===3&&Math.abs(u-.72)<.05&&Math.abs(v-.7)<.1)return [.92,.6,.3]
      return [0,0,0]
    },128)
    const decks=[0,1,2,3].map(kind=>{
      const shape=new T.BoxGeometry(1,1,1),uv=shape.attributes.uv
      // Texel centres are kept a hair inside each quarter so neighbouring designs never bleed across the fold.
      for(let i=0;i<uv.count;i++)uv.setXY(i,(kind&1)*.5+.004+uv.getX(i)*.492,(kind>>1)*.5+.004+uv.getY(i)*.492)
      return shape
    })
    const deckOf=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return decks[Math.floor((v-Math.floor(v))*4)]}
    const paving=puddle=>daub((u,v,x,y)=>{
      const jx=(u*3)%1,jz=(v*3)%1,joint=Math.min(jx,1-jx,jz,1-jz)<.045
      // Calm paving: slabs differ by a few percent and the joints are a soft line, so nothing on the floor competes
      // with the pickups, rings and arrows painted over it.
      let k=.84+.07*(speck(Math.floor(u*3),Math.floor(v*3))-.5)+.05*(speck(x,y)-.5),a=.86
      if(joint){k*=.8;a=.9}
      if(puddle){
        const d=Math.hypot((u-.44)*1.25+.07*Math.sin(v*9),v-.54+.06*Math.sin(u*11))
        // A puddle thins the paving without opening a black hole that could pass for a pursuer.
        a*=.72+.28*T.MathUtils.smoothstep(d,.19,.3)
        if(d>.19&&d<.25)k*=1.12
      }
      return [k,k,k,a]
    })
    const dry=paving(false),wet=paving(true)
    const split=hex=>[(hex>>16&255)/255,(hex>>8&255)/255,(hex&255)/255]
    // Colour temperature tells the floors apart: steel blue, bottle green, a blacked-out grey and the warden's violet.
    const palettes={
      mail:{walls:[0x1d4f96,0x2a3f9c],roofs:[0x3f86d8,0x4a68d6],pave:0x8d9aa4,window:0xffc56a,glass:0x8fdcff,accent:0x5affda,sign:0xf4dca6,
        tile:0xb98a52,awnings:[0xf4dca6,0xd9a93f],paint:0xffd24a,warm:0xffb65a},
      sort:{walls:[0x146052,0x2a6a3a],roofs:[0x2fae8a,0x6aa84a],pave:0xa3968a,window:0xffe08a,glass:0xc9f7c0,accent:0xb6ff6a,sign:0xffa331,
        tile:0xa9793f,awnings:[0xe9c877,0xf6e7b8],paint:0xf6f1de,warm:0xffc25a},
      dark:{walls:[0x232b44,0x30284a],roofs:[0x5f77a8,0x7a66a6],pave:0x5a6070,window:0x0c1c2a,glass:0x1a2430,accent:0x2fa9bd,sign:0x2fa9bd,
        tile:0x2c6470,awnings:[0x3c5a6a,0x7c6a2c],paint:0xd89a1c,warm:0x9a5a1e},
      warden:{walls:[0x35297a,0x52287a],roofs:[0x6a58d0,0x9a52c4],pave:0x9a8f9c,window:0xffb040,glass:0xc9bcff,accent:0xffa331,sign:0xffd870,
        tile:0x2aa79a,awnings:[0xffc64e,0x3fb0a0],paint:0xffd870,warm:0xffb040},
      apron:{walls:[0x16284a,0x1a3050],roofs:[0x2c4a7c,0x2a5a74],pave:0x6a7078,window:0xffc070,glass:0x33506a,accent:0x35b6c0,sign:0x50708a,
        tile:0x3a3c4a,awnings:[0x5a4a3c,0x3c4a5a],paint:0x6a6040,warm:0x8a5a2e}
    }
    const dressed=new Map()
    function dress(key){
      if(dressed.has(key))return dressed.get(key)
      const tones=palettes[key],lit=split(tones.window),kerb=split(tones.accent)
      // Value does the separating: the street is the darkest surface, facades climb from a dark foot to a lit
      // parapet, and roofs sit a clear step lighter but less saturated than anything that moves or can be collected.
      const calmed=(hex,sat,gain)=>{const c=new T.Color(hex),l=c.r*.3+c.g*.59+c.b*.11;return c.lerp(new T.Color(l,l,l),sat).multiplyScalar(gain)}
      // The board is the lit stage: its roofs keep the floor's own colour at a light value, its streets are the darkest
      // thing on it, and the plain rooftops beyond the edge sit far below both.
      const far=key==='apron',roofSat=far?.22:.14,roofGain=far?.5:1.08
      const roofMid=calmed(tones.roofs[0],roofSat,roofGain).lerp(calmed(tones.roofs[1],roofSat,roofGain),.5)
      const shine=daub((u,v)=>{
        const i=Math.floor(u*4)
        if(pane(u,v)&&i!==1)return lit.map(c=>c*(i===3?.4:1))
        if(v>.03&&v<.1)return kerb
        return [0,0,0]
      })
      // The streets beyond the board are a city at night, not a stage: their walls run four storeys down with a few
      // windows lit on each, and every roof carries the sky's cold light along its parapet and a lit hatch or skylight.
      const storeys=far?[facade,shine].map(sheet=>{
        const tall=sheet.clone()
        tall.wrapS=tall.wrapT=T.RepeatWrapping;tall.repeat.set(1,4);tall.needsUpdate=true
        return tall
      }):[facade,shine]
      const look={
        walls:tones.walls.map(color=>new T.MeshStandardMaterial({color,map:storeys[0],emissive:0xffffff,emissiveMap:storeys[1],emissiveIntensity:far?1.05:key==='dark'?.8:1.25,metalness:.3,roughness:.5})),
        roofs:[...tones.roofs,tones.tile].map(color=>new T.MeshStandardMaterial({color:calmed(color,roofSat,roofGain),map:roofing,metalness:.15,roughness:.7,
          ...(far?{emissive:0xffffff,emissiveMap:nightRoofs,emissiveIntensity:1.15}:{})})),
        // Rooftop fittings are painted in the roof's own colour, a little darker or lighter, never black on white.
        vent:new T.MeshStandardMaterial({color:roofMid.clone().multiplyScalar(.62),metalness:.1,roughness:.8}),
        slat:new T.MeshStandardMaterial({color:roofMid.clone().multiplyScalar(.9),metalness:.1,roughness:.75}),
        pane:new T.MeshStandardMaterial({color:roofMid.clone().lerp(calmed(tones.glass,.35,.8),.5).multiplyScalar(.8),emissive:tones.glass,emissiveIntensity:key==='apron'||key==='dark'?.04:.1,metalness:.2,roughness:.4}),
        // One thin line of light runs along every edge a courier can walk beside: the street plan reads as a drawing.
        kerb:new T.MeshBasicMaterial({color:new T.Color(tones.accent).lerp(new T.Color(0xffffff),key==='dark'?.05:.3).multiplyScalar(key==='dark'?.78:.92)}),
        shade:new T.MeshBasicMaterial({color:0x03060d,transparent:true,opacity:.3,depthWrite:false}),
        // Second and third colours inside one floor: tiled roofs, cloth awnings, lit skylights and paint on the paving.
        awnings:tones.awnings.map(color=>new T.MeshStandardMaterial({color:calmed(color,.3,.72),map:plainDeck,metalness:0,roughness:.85,emissive:color,emissiveIntensity:key==='apron'?.03:.07})),
        paint:new T.MeshBasicMaterial({color:new T.Color(tones.paint).lerp(new T.Color(tones.pave),.6).multiplyScalar(.26)}),
        stripe:new T.MeshBasicMaterial({color:new T.Color(tones.awnings[1]).lerp(new T.Color(tones.pave),.6).multiplyScalar(.28)}),
        warm:neon(tones.warm,key==='apron'||key==='dark'?.7:1.15),
        pave:[dry,wet].map(map=>new T.MeshStandardMaterial({color:calmed(tones.pave,.35,.13),map,transparent:true,depthWrite:false,metalness:.15,roughness:.7})),
        glass:neon(tones.glass,.8),accent:neon(tones.accent,key==='apron'?.8:1.5),sign:neon(tones.sign,key==='apron'?.8:1.7),dim:alloy(0x10161f,.4,.5)
      }
      dressed.set(key,look)
      return look
    }
    // Each floor is welded once, the first time the courier reaches it.
    const blocks=new Map(),tile=new T.PlaneGeometry(1,1),drum=new T.CylinderGeometry(.19,.19,.22,12),lid=new T.ConeGeometry(.21,.09,12)
    // One city block: a facade, a rimmed roof and one of four rooftop fittings. `drop` sinks it below the board.
    function block(group,look,rng,a,b,zone,drop=0,plain=false){
      const tone=zone===1||zone===2?1:0
      const h=.34+rng()*.13,top=h+.05-drop,tall=drop?h+4:h
      box(group,look.walls[tone],a,h-drop-tall/2,b,.98,tall,.98)
      const roof=look.roofs[rng()<.26?2:tone]
      for(const s of [-1,1])if(rng()<.2)box(group,look.accent,a,top-.05-h*.5,b+s*.495,.51,.019,.013)
      // Streets far from the board are seen small and at a glancing angle: a body and a roof are enough.
      if(plain){
        mesh(group,deckOf(a,b),roof,a,top-.03,b).scale.set(.97,.06,.97)
        return top
      }
      const kind=rng()<.5?zone:Math.floor(rng()*4)
      // The deck under each fitting is its own: garden, skylight, sign and tank are four different roofs from above.
      mesh(group,decks[kind],roof,a,top-.03,b).scale.set(.97,.06,.97)
      if(kind===0){
        // A roof garden: a slatted bench on the paved cross and a low shed in one corner of the planting.
        for(let i=0;i<3;i++)box(group,look.slat,a,top+.03,b-.05+i*.05,.3,.02,.036)
        box(group,look.slat,a-.26,top+.07,b-.26,.2,.14,.2)
        box(group,look.vent,a-.26,top+.146,b-.26,.24,.012,.24)
      }else if(kind===1){
        rng()
        // One skylight takes most of the deck: pale glass in a dark frame, crossed by two glazing bars.
        box(group,look.vent,a,top+.006,b,.76,.016,.76)
        box(group,look.pane,a,top+.014,b,.68,.02,.68)
        box(group,look.slat,a,top+.026,b,.72,.022,.03)
        box(group,look.slat,a,top+.026,b,.03,.022,.72)
      }else if(kind===2){
        box(group,look.slat,a-.17,top+.08,b+.14,.32,.16,.32)
        box(group,look.vent,a-.17,top+.165,b+.14,.22,.012,.22)
        for(const sign of [-1,1])box(group,trim,a+.12+sign*.2,top+.07,b-.3,.025,.14,.025)
        box(group,look.sign,a+.12,top+.19,b-.3,.5,.11,.03)
        box(group,look.dim,a+.12,top+.19,b-.318,.54,.15,.012)
      }else{
        // A water tank on four short legs stands well clear of the gravel.
        mesh(group,drum,look.slat,a+.1,top+.16,b-.1).scale.set(1.3,1.25,1.3)
        mesh(group,lid,look.roofs[1-tone],a+.1,top+.355,b-.1).scale.set(1.3,1.3,1.3)
        box(group,look.vent,a+.1,top+.02,b-.1,.46,.014,.46).rotation.y=.785
        box(group,look.slat,a-.26,top+.03,b+.05,.05,.05,.5)
      }
      return top
    }
    // Lower, darker rooftops step away from the board, so its edge never opens onto empty air.
    {
      const apron=new T.Group(),look=dress('apron'),signInks=[neon(0x22c8ee,.95),neon(0xf0a020,.95),neon(0x3fe08a,.9),neon(0x6f7bff,1.05)]
      let signs=0
      // The district runs on for five more streets, each a little lower, so the steep phone camera looks out over
      // rooftops past the far edge of the board and never over an empty backdrop.
      for(let j=-12;j<=12;j++)for(let i=-12;i<=12;i++){
        const far=Math.max(Math.abs(i),Math.abs(j))
        if(far<7)continue
        const top=block(apron,look,rng,i,j,(i*3+j*5&3),far===7?.5+.35*rng():1.05+.34*(far-8)+.7*rng(),far>8)
        // A few rooftop signs burn out there, in the cool half of the palette: the warm reds belong to the pursuers.
        if(far>=8&&far<=11&&(i*7+j*13&31)===5){
          const ink=signInks[signs++%signInks.length],turn=(i+j&1)*Math.PI/2
          box(apron,look.dim,i,top+.2,j,.05,.4,.05)
          const board=box(apron,ink,i,top+.46,j,.56,.17,.05)
          board.rotation.y=turn
          box(apron,look.dim,i,top+.46,j,.66,.27,.03).rotation.y=turn
          if(signs<=8)glow(apron,ink.color,1.7,i,top+.46,j,.2)
        }
      }
      // A dark kerb closes the board: the wet street's mirror no longer shows a strip of sky between it and the city.
      for(const [x,z,w,d] of [[0,-6.76,14.04,.52],[0,6.76,14.04,.52],[-6.76,0,.52,13],[6.76,0,.52,13]])box(apron,look.dim,x,.005,z,w,.05,d)
      // A few big blocks stand out of the low roofs past each side and corner of the board: dark masses with rows of lit
      // windows and one painted line of sky light along the parapet. They stay under the lens on its own side.
      const rimInk=new T.MeshBasicMaterial({color:0x6fd2ea}),rimDim=new T.MeshBasicMaterial({color:0x2f7f9c})
      const masses=[[10.7,-3.4,2.3,3.3,.6],[11.3,4.3,2.1,2.5,.36],[10.9,10.9,2.7,2.7,.72]]
      const hulls=look.walls.map(wall=>{
        const hull=wall.clone()
        for(const slot of ['map','emissiveMap']){hull[slot]=wall[slot].clone();hull[slot].repeat.set(3,7);hull[slot].needsUpdate=true}
        return hull
      })
      for(let turn=0;turn<4;turn++)masses.forEach(([px,pz,pw,pd,top],n)=>{
        const c=[1,0,-1,0][turn],q=[0,1,0,-1][turn],x=px*c-pz*q,z=px*q+pz*c,w=turn&1?pd:pw,d=turn&1?pw:pd,tall=top+4.4
        box(apron,hulls[(turn+n)&1],x,top-tall/2,z,w,tall,d)
        mesh(apron,deckOf(turn,n),look.roofs[(turn+n)%3],x,top+.02,z).scale.set(w+.06,.07,d+.06)
        for(const side of [-1,1]){
          box(apron,side<0?rimInk:rimDim,x,top+.075,z+side*(d/2+.01),w+.1,.05,.05)
          box(apron,side<0?rimDim:rimInk,x+side*(w/2+.01),top+.075,z,.05,.05,d+.1)
        }
        // A lit stair head and a dark plant room break the flat top.
        box(apron,look.dim,x-w*.2,top+.22,z+d*.15,w*.34,.34,d*.3)
        box(apron,look.warm,x-w*.2,top+.2,z+d*.15+d*.151,w*.2,.12,.02)
      })
      weld(apron)
      apron.name='Apron';apron.traverse(part=>{part.castShadow=false})
      scene.add(apron)
    }
    function raise(layout){
      const group=new T.Group(),rng=random(layout.seed+1991),look=dress(layout.warden?'warden':layout.dark?'dark':layout.flip?'sort':'mail')
      for(let z=0;z<size;z++) for(let x=0;x<size;x++) {
        const a=x-offset,b=z-offset
        if(layout.open.has(index(x,z))){
          const slab=mesh(group,tile,look.pave[rng()<.42?1:0],a,.007,b)
          slab.rotation.set(-Math.PI/2,0,Math.floor(rng()*4)*Math.PI/2)
          for(const [dx,dz] of directions){
            if(layout.open.has(index(x+dx,z+dz)))continue
            // Two overlapping bands darken the street where it meets a wall: a contact shadow that gives the block height.
            box(group,look.shade,a+dx*.39,.0115,b+dz*.39,dx?.22:1,.004,dz?.22:1)
            box(group,look.shade,a+dx*.45,.0125,b+dz*.45,dx?.1:1,.004,dz?.1:1)
            box(group,look.kerb,a+dx*.482,.018,b+dz*.482,dx?.034:1.03,.006,dz?.034:1.03)
          }
          const mark=rng()
          if(mark<.13){
            const turn=rng()<.5
            for(let k=-1;k<=1;k++)box(group,look.paint,a+(turn?k*.2:0),.012,b+(turn?0:k*.2),turn?.09:.6,.008,turn?.6:.09)
          }else if(mark<.42)for(const [dx,dz] of directions){
            if(layout.open.has(index(x+dx,z+dz))||rng()>.5)continue
            box(group,look.stripe,a+dx*.45,.012,b+dz*.45,dx?.05:.86,.008,dz?.05:.86)
          }
        }else{
          block(group,look,rng,a,b,(x>6?1:0)+(z>6?2:0))
          for(const [dx,dz] of directions){
            if(!layout.open.has(index(x+dx,z+dz))||rng()>.36)continue
            const cloth=box(group,look.awnings[rng()<.5?0:1],a+dx*.57,.31,b+dz*.57,dx?.18:.7,.022,dz?.18:.7)
            cloth.rotation.set(dz*.42,0,-dx*.42)
            box(group,look.awnings[rng()<.5?0:1],a+dx*.655,.262,b+dz*.655,dx?.014:.7,.05,dz?.014:.7)
          }
        }
      }
      for(const cell of layout.pads){
        const p=world(cell)
        ring(group,calm,.4,.02,p.x,.03,p.z).rotation.x=Math.PI/2
      }
      if(layout.secret!==null){
        const p=world(layout.secret)
        ring(group,violet,.3,.012,p.x,.02,p.z).rotation.x=Math.PI/2
      }
      weld(group)
      scene.add(group)
      return group
    }
    const rain=new Float32Array(3600)
    for(let i=0;i<rain.length;i++)rain[i]=(rng()-.5)*16
    const drops=new T.BufferGeometry()
    drops.setAttribute('position',new T.BufferAttribute(rain,3))
    const shower=new T.Points(drops,new T.PointsMaterial({color:0xa0deff,size:.018,opacity:.5,transparent:true}))
    scene.add(shower)
    const gate=ring(scene,amber,.38,.045,0,.38,0)
    gate.rotation.y=.35
    gate.name='Exit'
    const beam=glow(scene,0xffb23f,1.6,0,.9,0,.5)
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
      // A pursuer's body is built in code below; the stand-in shell and the wire-frame kit are never shown for it.
      if(light===red)for(const part of body.children)part.visible=false
      fit(body,light===red?'Vex':'Fenn')
      if(light!==red){
        body.userData.tails=['BrushTail'].map(name=>{
          const tail=new T.Group()
          body.add(tail);fit(tail,name)
          return tail
        })
      }
      if(light===red)body.userData.aura=glow(body,color,.85,0,.02,-.12,.22)
      const lamp=new T.PointLight(color,.7,1.8)
      lamp.position.set(.41,.21,.29)
      body.add(lamp)
      // Every point light is paid for by every lit pixel on screen. Only the fox's lamp is a real light; a pursuer's
      // lamp keeps its colour for the code that reads it, and its glow and floor pool do the lighting.
      if(light===red)lamp.visible=false
      body.position.y=.62
      return body
    }
    const courierBody=drone(cyan,0x00ffce)
    courierBody.name='Courier'
    courierBody.scale.setScalar(1.02)
    const aura=glow(scene,0xdffcff,1.5,0,0,0,.7)
    const flare=new T.PointLight(0xffffff,0,5)
    scene.add(flare)
    const pulseRing=ring(scene,cyan,1,.018,0,.06,0)
    pulseRing.rotation.x=-Math.PI/2
    const parcels=Array.from({length:7},()=>{
      const object=mesh(scene,new T.OctahedronGeometry(.19),amber,0,.52,0)
      glow(object,0xff9d16,1.7,0,0,0)
      return {cell:-1,object,live:false,rush:false}
    })
    const cells=Array.from({length:3},(_,i)=>{
      const object=mesh(scene,new T.IcosahedronGeometry(.2),white,0,.56,0)
      object.name='Overcharge '+i
      glow(object,0xbff4ff,2.3,0,0,0)
      ring(object,cyan,.3,.014,0,0,0).rotation.x=Math.PI/2
      return {cell:-1,object,live:false}
    })
    const hidden={cell:-1,live:false,object:mesh(scene,new T.TetrahedronGeometry(.2),violet,0,.5,0)}
    hidden.object.name='Confidential'
    glow(hidden.object,0x9d6bff,1.3,0,0,0)
    const barriers=Array.from({length:4},(_,i)=>{
      const object=new T.Group()
      object.name='Barrier '+i
      scene.add(object)
      for(const side of [-1,1]){
        box(object,trim,0,.3,side*.47,.07,.6,.07)
        box(object,amber,0,.62,side*.47,.09,.04,.09)
      }
      const shut=box(object,new T.MeshBasicMaterial({color:0xff2b46,transparent:true,opacity:.72}),0,.3,0,.05,.5,.86)
      const sill=box(object,cyan,0,.012,0,.07,.012,.86)
      return {cell:-1,object,shut,sill,closed:false,height:0}
    })
    const urgent=ring(scene,cyan,.34,.035,0,0,0)
    // Guidance stops at the next corner in arcade mode. The player still chooses the route.
    const trail=Array.from({length:4},()=>{
      const dot=ring(scene,cyan,.14,.031,0,.04,0)
      dot.rotation.x=-Math.PI/2;dot.name='Route light'
      return dot
    })
    function badge(body,radius,height){
      const material=new T.MeshBasicMaterial({color:0xffffff})
      const halo=ring(body,material,radius,.016,0,height,0)
      halo.rotation.x=Math.PI/2
      return material
    }
    // Every pursuer wears its personality three ways: a coloured keyline, a glow, and a floor sign with its own
    // shape. Ring follows, triangle cuts ahead, diamond flanks, broken ring is the shy one, the crown is the warden.
    const flatRing=(inner,outer,sides,from=0,sweep=Math.PI*2)=>new T.RingGeometry(inner,outer,sides,1,from,sweep)
    const signs={tail:[flatRing(.34,.46,32)],ambush:[flatRing(.25,.5,3)],flank:[flatRing(.3,.5,4)],
      shy:[0,1,2,3].map(k=>flatRing(.34,.46,8,k*Math.PI/2+.25,Math.PI/2-.5)),
      warden:[flatRing(.56,.7,32),flatRing(.38,.44,32),...[0,1,2,3,4,5].map(k=>flatRing(.7,.86,1,k*Math.PI/3-.13,.26))]}
    const wash=new T.CircleGeometry(.5,24),spill=new T.PlaneGeometry(2.5,2.5),soft=glow(scene,0xffffff,.01,0,-9,0,0).material.map
    const umbra=(()=>{
      // A contact shadow with a full core and a soft edge; the shared glow falls off too fast to ground a body.
      const pixels=new Uint8Array(32*32*4)
      for(let i=0;i<1024;i++){
        const r=Math.hypot(i%32-15.5,Math.floor(i/32)-15.5)/16,k=Math.min(1,Math.max(0,(1-r)/.62))
        pixels.set([255,255,255,Math.round(255*k*k*(3-2*k))],4*i)
      }
      const texture=new T.DataTexture(pixels,32,32)
      texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true
      return texture
    })()
    const blot=new T.MeshBasicMaterial({color:0x04060e,map:umbra,transparent:true,opacity:.55,depthWrite:false})
    // Pickups light the paving under them.
    const poolOf=color=>new T.MeshBasicMaterial({color,map:soft,transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false})
    const pools={gold:poolOf(0xffa62e),white:poolOf(0xbfeaff),violet:poolOf(0x9d6bff)}
    for(const [list,ink,size] of [[parcels,pools.gold,.62],[cells,pools.white,.8],[[hidden],pools.violet,.6]])for(const item of list){
      item.pool=mesh(scene,spill,ink,0,.035,0)
      item.pool.rotation.x=-Math.PI/2;item.pool.scale.setScalar(size);item.pool.name='Light pool'
    }
    function marker(kinds,spread=1){
      const group=new T.Group()
      group.rotation.x=-Math.PI/2;group.position.y=.04;group.visible=false
      scene.add(group)
      const ink=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide})
      // A soft dark blot grounds the body even where no shadow map is drawn.
      mesh(group,spill,blot,0,0,-.006).scale.setScalar(.74*spread)
      mesh(group,wash,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.24,depthWrite:false}),0,0,-.004).scale.setScalar(spread)
      // A soft pool of the pursuer's own light spreads past the sign, so it shows down a corridor before the body does.
      const pool=new T.MeshBasicMaterial({color:0xffffff,map:soft,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false})
      mesh(group,spill,pool,0,0,-.002).scale.setScalar(spread)
      const shapes={}
      for(const kind of kinds){
        shapes[kind]=new T.Group()
        group.add(shapes[kind])
        for(const shape of signs[kind])mesh(shapes[kind],shape,ink,0,0,0)
      }
      return {group,ink,fill:group.children[0].material,pool,shapes}
    }
    // A mast with a lit finial stands clear of the walls from the chase camera. The finial repeats the floor sign:
    // lantern, pennant, diamond, split ring and crown. A dark backing keeps it legible against bright roofs.
    const inkLine=new T.MeshBasicMaterial({color:0x0a0f1e})
    const finials={
      tail:(g,m)=>{mesh(g,new T.SphereGeometry(.105,14,10),m,0,0,0).scale.y=1.25;box(g,inkLine,0,.16,0,.12,.03,.12);box(g,inkLine,0,-.16,0,.12,.03,.12)},
      ambush:(g,m)=>{mesh(g,new T.ConeGeometry(.12,.3,4),m,0,.02,0)},
      flank:(g,m)=>{mesh(g,new T.OctahedronGeometry(.15),m,0,0,0).scale.set(.8,1.2,.8)},
      shy:(g,m)=>{for(const side of [-1,1])mesh(g,new T.TorusGeometry(.12,.035,6,10,Math.PI*.7),m,0,0,0).rotation.z=side>0?.47:Math.PI+.47},
      warden:(g,m)=>{
        mesh(g,new T.CylinderGeometry(.17,.13,.09,6),m,0,-.05,0)
        for(let k=0;k<6;k++)mesh(g,new T.ConeGeometry(.045,.2,4),m,Math.sin(k*Math.PI/3)*.15,.08,Math.cos(k*Math.PI/3)*.15)
      }
    }
    function mast(body,kinds,height){
      const post=new T.Group(),light=new T.MeshBasicMaterial({color:0xffffff})
      post.name='Mast'
      body.add(post)
      box(post,inkLine,0,height/2+.05,0,.05,height,.05)
      box(post,light,0,height/2+.05,0,.026,height,.062)
      const tops={}
      for(const kind of kinds){
        const top=tops[kind]=new T.Group()
        top.position.y=height+.14;top.scale.setScalar(.62)
        finials[kind](top,light)
        weld(top)
        const back=new T.Mesh(top.children[0].geometry,keyline(0x0a0f1e))
        back.scale.setScalar(1.28)
        top.add(back)
        post.add(top)
      }
      const lantern=glow(post,0xffffff,.45,0,height+.16,0,.6)
      return {post,light,tops,lantern:lantern.material}
    }
    // The floor ahead of a pursuer is lit by a wedge and a chevron, so its next step can be read at a glance.
    const wedge=new T.BufferGeometry()
    {
      const at=[],tone=[],fan=9,reach=1.25,spread=.5
      for(let k=0;k<fan;k++){
        const a0=-spread+2*spread*k/fan,a1=-spread+2*spread*(k+1)/fan
        at.push(0,0,.1, Math.sin(a0)*reach,0,.1+Math.cos(a0)*reach, Math.sin(a1)*reach,0,.1+Math.cos(a1)*reach)
        tone.push(1,1,1, 0,0,0, 0,0,0)
      }
      wedge.setAttribute('position',new T.Float32BufferAttribute(at,3))
      wedge.setAttribute('color',new T.Float32BufferAttribute(tone,3))
    }
    const chevron=new T.BufferGeometry()
    chevron.setAttribute('position',new T.Float32BufferAttribute([0,0,.98, -.26,0,.66, 0,0,.78, 0,0,.98, 0,0,.78, .26,0,.66],3))
    function headlamp(){
      const group=new T.Group()
      group.position.y=.05;group.visible=false
      scene.add(group)
      const cast=new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})
      const arrow=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide})
      mesh(group,wedge,cast,0,0,0)
      mesh(group,chevron,arrow,0,.006,0)
      return {group,cast,arrow}
    }
    const keyline=color=>new T.MeshBasicMaterial({color,side:T.BackSide})
    // The pursuers are cast members, painted the way the fox is: matte rounded forms in three tones of their own
    // colour (body, pale trim, deep shade) plus lit accents, under the same lights and shadows. A brushed gradient is
    // baked into the model once, light on the back and dark under the belly. The white outline only appears when a
    // pursuer is frightened, which is the cue it carries.
    // The model arrives after the first frames. It is repainted once, then only recoloured.
    function outline(hunter){
      const model=hunter.object.children.find(child=>!child.isMesh&&!child.isSprite&&!child.isLight&&child.name!=='Plates'&&child.name!=='Mast'&&child.name!=='Cast')
      if(!model)return
      hunter.inked=true
      model.visible=false
    }
    // Moving parts the welded model cannot give: a lidded eye with a brow, feelers on a spring, snapping
    // mandibles and four spinning rotors. One texture turns every rotor in the building.
    const rotorMap=daub((u,v)=>{
      const x=u-.5,y=v-.5,r=Math.hypot(x,y)*2,blade=Math.pow(Math.abs(Math.cos(Math.atan2(y,x))),10)
      return [1,1,1,r<.96?(.1+.75*blade)*T.MathUtils.smoothstep(r,.08,.2):0]
    })
    rotorMap.center.set(.5,.5);rotorMap.wrapS=rotorMap.wrapT=T.ClampToEdgeWrapping
    const rotorInk=new T.MeshBasicMaterial({color:0xe6f2ff,map:rotorMap,transparent:true,opacity:.85,depthWrite:false,side:T.DoubleSide})
    const rotorShape=new T.BufferGeometry()
    {
      const at=[],uv=[],order=[]
      for(const [k,[x,z]] of [[-.34,.09],[.34,.09],[-.34,-.17],[.34,-.17]].entries()){
        at.push(x-.15,.062,z-.15, x+.15,.062,z-.15, x+.15,.062,z+.15, x-.15,.062,z+.15)
        uv.push(0,0,1,0,1,1,0,1);order.push(4*k,4*k+2,4*k+1,4*k,4*k+3,4*k+2)
      }
      rotorShape.setAttribute('position',new T.Float32BufferAttribute(at,3))
      rotorShape.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      rotorShape.setIndex(order)
    }
    const ball=new T.SphereGeometry(1,16,12),fang=new T.ConeGeometry(1,1,8)
    const inkBody=new T.MeshStandardMaterial({color:0x120b25,roughness:.52,metalness:.045})
    const glint=new T.MeshStandardMaterial({color:0xfff3da,emissive:0xfff3da,emissiveIntensity:1.2,roughness:.2,metalness:.045})
    function crew(hunter){
      const cast=new T.Group(),matte=role=>{
        const skin=new T.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:.2,roughness:.55,metalness:.05})
        skin.userData.role=role
        hunter.skins.push(skin)
        return skin
      }
      cast.name='Cast'
      hunter.object.add(cast)
      hunter.object.rotation.order='YXZ'
      // A solid character, not a wire frame: a round lacquered hull with a dark under-skirt, a pale mask carrying one
      // large eye, two horns, two clawed arms and a pair of lit thruster feet. Every form wears an ink keyline, which
      // turns white when the pursuer is frightened, so the silhouette holds against roofs of any colour.
      const inks=[matte(0),matte(1),matte(2),matte(3)],trimInk=inks[1]
      const solid=(shape,role,x,y,z,a,b,c,lined=true)=>{
        const part=mesh(cast,shape,role<0?inkBody:inks[role],x,y,z)
        part.scale.set(a,b,c);part.castShadow=role===0
        if(lined){
          const shell=new T.Mesh(shape,hunter.shell)
          shell.scale.setScalar(1.1);hunter.shells.push(shell);part.add(shell)
        }
        return part
      }
      solid(ball,0,0,.08,0,.3,.29,.31)
      solid(ball,2,0,-.11,-.02,.25,.15,.26,false)
      solid(ball,1,0,.09,.2,.2,.17,.12,false)
      solid(ball,-1,0,.1,.292,.1,.088,.03,false)
      // Seen from behind, which is how the chase camera sees most of them: a dark saddle, two spines and a pale tail.
      solid(ball,2,0,.17,-.09,.2,.2,.22,false)
      solid(fang,1,0,.4,-.1,.05,.16,.05,false).rotation.x=-.35
      solid(fang,1,0,.33,-.24,.045,.14,.045,false).rotation.x=-.8
      solid(fang,1,0,.0,-.36,.07,.2,.07).rotation.x=-1.75
      for(const side of [-1,1]){
        solid(fang,1,side*.17,.37,.02,.065,.22,.065).rotation.z=-side*.4
        solid(ball,0,side*.28,-.03,.1,.095,.095,.13)
        solid(fang,1,side*.29,-.05,.25,.042,.13,.042,false).rotation.x=1.45
        solid(ball,2,side*.13,-.24,-.02,.09,.07,.1)
        solid(ball,3,side*.13,-.295,-.02,.06,.024,.066,false)
      }
      const feelers=new T.Group(),claws=new T.Group(),face=new T.Group()
      feelers.position.set(0,.3,.06);claws.position.set(0,-.045,.3);face.position.set(0,.1,.325);face.scale.setScalar(1.4)
      for(const side of [-1,1]){
        const stalk=box(feelers,trimInk,side*.085,.11,0,.014,.24,.014)
        stalk.rotation.z=-side*.42
        mesh(feelers,ball,trimInk,side*.135,.22,0).scale.setScalar(.034)
        const tooth=mesh(claws,fang,trimInk,side*.075,0,.05)
        tooth.scale.set(.032,.15,.032);tooth.rotation.set(1.25,0,side*.3)
        const brow=box(face,inkBody,side*.04,.062,.03,.085,.022,.03)
        brow.rotation.z=-side*.5
      }
      mesh(face,ball,inkBody,0,0,.036).scale.set(.022,.03,.014)
      for(const group of [feelers,claws,face]){
        weld(group);cast.add(group)
        for(const part of group.children)part.castShadow=part.receiveShadow=false
      }
      const iris=mesh(cast,ball,glint,0,.1,.315)
      iris.scale.set(.075,.075,.03)
      const rotors=new T.Mesh(rotorShape,rotorInk)
      rotors.scale.setScalar(0)
      cast.add(rotors)
      hunter.cast={feelers,claws,face,iris,rotors}
      hunter.motion={speed:0,heading:0,yaw:0,bank:0,bend:0,whip:0};hunter.held=new T.Vector3();hunter.heed=0
      return hunter
    }
    const tone=new T.Color(),grey=new T.Color(0x8792a2),cream=new T.Color(0xffe6c0),plum=new T.Color(0x240c2c),brassy=new T.Color(0xffc45e)
    // Three body colours per personality: at work, knocked out (a pale wash of itself) and frightened. A frightened
    // pursuer stays in its own red family and beats between it and white heat under a white outline, so the cue
    // holds on blue, green, slate and violet floors alike.
    const coats={},heat=new T.Color(0xfff4ec)
    for(const kind in tints)coats[kind]={live:tints[kind],rest:tone.setHex(tints[kind]).lerp(grey,.62).getHex(),dim:tone.setHex(tints[kind]).multiplyScalar(.55).getHex(),
      hot:tone.setHex(tints[kind]).lerp(heat,.6).getHex()}
    const lampOf=body=>body.children.find(child=>child.isLight)
    const hunters=Array.from({length:4},(_,i)=>{
      const object=drone(red,0xff1836)
      object.name='Hunter '+i
      return crew({object,halo:badge(object,.3,.2),sign:marker(['tail','ambush','flank','shy'],1.15),shell:keyline(0x0a0f1e),inked:false,
        skins:[],shells:[],mast:mast(object,['tail','ambush','flank','shy'],.3),lamp:headlamp(),light:lampOf(object),
        cell:-1,spawn:-1,kind:'tail',rest:0,recovered:false,on:false})
    })
    const footing=marker(['tail'],1.1),shield=ring(scene,white,.5,.02,0,0,0)
    footing.ink.color.setHex(0xeafcff);footing.fill.color.setHex(0x5affda);footing.shapes.tail.visible=true
    shield.visible=false
    // A dark wash stands half a tile behind the fox and faces the lens. A pursuer in the next cell back, a bright roof
    // or a sign is parted from the fox's outline by it, so nothing behind can pass for part of the fox.
    const backdrop=mesh(scene,spill,new T.MeshBasicMaterial({color:0x04060e,map:umbra,transparent:true,opacity:.74,depthWrite:false,fog:false}),0,0,0)
    // The fox wears the same ink outline as its pursuers: one back-facing shell around the painted model, added once
    // when the model arrives. Where two bodies overlap on screen there is always a dark line between them.
    const foxInk=keyline(0x0a0f1e),foxKit=new Set(courierBody.children)
    let foxLined=typeof window==='undefined'
    backdrop.name='Fox backdrop';backdrop.scale.setScalar(.86);backdrop.visible=false
    const boss=drone(red,0xffb02e)
    boss.name='Warden'
    boss.scale.setScalar(1.08)
    const plates=new T.Group()
    plates.name='Plates'
    boss.add(plates)
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3
      const plate=box(plates,amber,Math.sin(a)*.36,.05,Math.cos(a)*.36,.2,.16,.035)
      plate.rotation.y=a
    }
    const warden=crew({object:boss,halo:badge(boss,.36,.24),sign:marker(['warden'],1.5),shell:keyline(0x0a0f1e),inked:false,
      skins:[],shells:[],mast:mast(boss,['warden'],.24),lamp:headlamp(),light:lampOf(boss),cell:-1,spawn:-1,kind:'warden',rest:0,recovered:false,on:false,armor:0,down:false})
    // A pursuer outside the frame is pinned to the screen edge as a small paper lantern in its own colour: an inked
    // outline, gores shaded from a lit centre to darker flanks, bamboo ribs and brass caps, with a brushed arrow tail
    // pointing its way. The marker follows the radar's rule: a hidden or knocked-out pursuer shows nothing.
    const chipShape=new T.BufferGeometry(),trimShape=new T.BufferGeometry(),arrowShape=new T.BufferGeometry()
    {
      const at=[],tone=[],dark=[.03,.04,.09],lit=[1,1,1],brass=[.96,.74,.36],cream=[1,.95,.8]
      const tri=(c,...p)=>{
        const ccw=(p[2]-p[0])*(p[5]-p[1])-(p[3]-p[1])*(p[4]-p[0])>0
        at.push(p[0],p[1],0,...(ccw?[p[2],p[3],0,p[4],p[5],0]:[p[4],p[5],0,p[2],p[3],0]));tone.push(...c,...c,...c)
      }
      const quad=(c,x0,y0,x1,y1,x2,y2,x3,y3)=>{tri(c,x0,y0,x1,y1,x2,y2);tri(c,x0,y0,x2,y2,x3,y3)}
      // The lantern's side is a squared-off oval, so it reads as a barrel of paper and not as a ball.
      const side=(x,w,h)=>h*Math.pow(Math.max(0,1-Math.pow(Math.abs(x)/w,2.6)),1/2.6)
      const barrel=(w,h,shades)=>{
        const n=shades.length
        for(let k=0;k<n;k++){
          const x0=-w+2*w*k/n,x1=-w+2*w*(k+1)/n,h0=side(x0,w,h),h1=side(x1,w,h),c=typeof shades[k]==='number'?[shades[k],shades[k],shades[k]]:shades[k]
          quad(c,x0,-h0,x1,-h1,x1,h1,x0,h0)
        }
      }
      // Ink first: the outline of the paper and of both caps.
      barrel(1.33,1.2,Array(14).fill(dark))
      quad(dark,-.66,1.02,.66,1.02,.56,1.5,-.56,1.5);quad(dark,-.66,-1.02,.66,-1.02,.56,-1.5,-.56,-1.5)
      // Paper gores in the pursuer's colour, lit off-centre like a lamp seen from the front.
      barrel(1.13,1.02,[.5,.62,.76,.9,1,1,.94,.84,.72,.6,.5])
      chipShape.setAttribute('position',new T.Float32BufferAttribute(at,3))
      chipShape.setAttribute('color',new T.Float32BufferAttribute(tone,3))
      at.length=tone.length=0
      // Trim keeps its own paint whatever the pursuer's colour: brass caps, inked ribs and a dry-brush highlight.
      quad(brass,-.5,1.1,.5,1.1,.43,1.37,-.43,1.37);quad(brass,-.5,-1.1,.5,-1.1,.43,-1.37,-.43,-1.37)
      quad(cream,-.36,1.27,.3,1.27,.27,1.33,-.33,1.33)
      for(const y of [-.56,0,.56]){const half=1.13*Math.pow(1-Math.pow(Math.abs(y)/1.02,2.6),1/2.6);quad(dark,-half,y-.035,half,y-.035,half,y+.035,-half,y+.035)}
      quad(cream,-.52,.14,-.36,.1,-.3,.5,-.44,.48);quad(cream,-.5,.66,-.36,.64,-.28,.84,-.38,.86)
      trimShape.setAttribute('position',new T.Float32BufferAttribute(at,3))
      trimShape.setAttribute('color',new T.Float32BufferAttribute(tone,3))
      at.length=tone.length=0
      // The tail is one tapered brush stroke: ink underneath, the pursuer's colour on top, a darker trailing edge.
      tri(dark,0,3.0,-1.0,1.66,1.0,1.66);tri(dark,-.4,1.74,.4,1.74,0,1.5)
      tri(lit,0,2.66,-.62,1.84,.62,1.84);tri([.62,.62,.62],-.62,1.84,.62,1.84,0,2.0)
      arrowShape.setAttribute('position',new T.Float32BufferAttribute(at,3))
      arrowShape.setAttribute('color',new T.Float32BufferAttribute(tone,3))
    }
    const trimPaint=new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide})
    const edgeAt=new T.Vector3(),edgeSize=new T.Vector3(),edgeTurn=new T.Quaternion(),edgeAxis=new T.Vector3(0,0,1),edgeLocal=new T.Matrix4()
    function edgeChip(hunter){
      const paint=new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide})
      const chip=new T.Mesh(chipShape,paint),arrow=new T.Mesh(arrowShape,paint),trim=new T.Mesh(trimShape,trimPaint)
      const edge={paint,show:false,veiled:false,away:false,near:0,angle:0,x:0,y:0,size:0}
      for(const part of [arrow,chip,trim]){
        part.frustumCulled=false;part.matrixAutoUpdate=false;part.renderOrder=998
        scene.add(part)
      }
      chip.name='Edge chip';arrow.name='Edge arrow';trim.name='Edge trim';arrow.renderOrder=997;trim.renderOrder=999
      // The trim is drawn after the lantern it sits on and borrows the matrix the lantern has just worked out.
      trim.onBeforeRender=()=>{trim.matrixWorld.copy(chip.matrixWorld)}
      // The tail is drawn first, so it works out where the marker sits for all three parts.
      arrow.onBeforeRender=(renderer,world,lens)=>{
        edge.size=0;edge.away=false
        if(edge.show&&hunter.on&&lens.isPerspectiveCamera){
          edgeAt.copy(hunter.object.position).applyMatrix4(lens.matrixWorldInverse)
          const half=Math.tan(lens.fov*Math.PI/360)/lens.zoom,wide=half*lens.aspect,m=lens.matrixWorldInverse.elements
          const X=edgeAt.x,Y=edgeAt.y,Z=edgeAt.z,depth=Math.max(.05,-Z)
          let x=X/(depth*wide),y=Y/(depth*half)
          // The marker comes on the moment any part of the pursuer is cut by the frame, not once it has all gone: its
          // arms, its head and mast, its feet and its near and far side are each tried against the frame's edge.
          const girth=hunter===warden?1.12:1.04,r=.43*girth,flat=Math.hypot(m[2],m[10])||1,fx=-m[2]/flat*r,fz=-m[10]/flat*r
          let seen=0,cut=0
          for(let k=0;k<7;k++){
            const h=k===5?.7*girth:k===6?-.34*girth:0,a=k===3?1:k===4?-1:0
            const px=X+(k===1?r:k===2?-r:0)+h*m[4]+a*(m[0]*fx+m[8]*fz),py=Y+h*m[5]+a*(m[1]*fx+m[9]*fz),pz=Math.max(.05,-(Z+h*m[6]+a*(m[2]*fx+m[10]*fz)))
            if(Math.abs(px)<=.985*pz*wide&&Math.abs(py)<=.985*pz*half&&Z<0)seen++;else cut++
          }
          // A body whose middle has left the frame takes its mast with it: no lone finial pokes in from the edge.
          edge.away=Math.abs(x)>1||Math.abs(y)>1||Z>=0
          if(cut&&(seen||!edge.veiled)){
            const tall=lens.aspect<1,unit=(tall?.046:.07)*(1+.22*edge.near)
            // The whole marker stays in the frame: the lantern is 1.33 wide and 1.5 tall about its middle and the
            // brushed tail reaches 3.0 along the way it points, so the middle is held back from each edge by that much.
            const way=Math.hypot(x*lens.aspect,y)||1,ax=Math.abs(x*lens.aspect)/way,ay=Math.abs(y)/way
            const limX=Math.min(tall?.8:.9,.975-Math.max(1.4,3.05*ax)*unit/lens.aspect),reach=.975-Math.max(1.56,3.05*ay)*unit
            const k=Math.max(Math.abs(x)/limX,y>0?y/Math.min(tall?.6:.66,reach):-y/Math.min(tall?.62:.8,reach),1e-4)
            x/=k;y/=k
            edge.x=x*wide;edge.y=y*half;edge.angle=Math.atan2(y,x*lens.aspect)-Math.PI/2
            edge.size=half*unit
          }
        }
        edgeLocal.compose(edgeAt.set(edge.x,edge.y,-1),edgeTurn.setFromAxisAngle(edgeAxis,edge.angle),edgeSize.setScalar(edge.size))
        arrow.matrixWorld.multiplyMatrices(lens.matrixWorld,edgeLocal)
      }
      chip.onBeforeRender=(renderer,world,lens)=>{
        edgeLocal.compose(edgeAt.set(edge.x,edge.y,-1),edgeTurn.identity(),edgeSize.setScalar(edge.size))
        chip.matrixWorld.multiplyMatrices(lens.matrixWorld,edgeLocal)
      }
      return edge
    }
    for(const hunter of [...hunters,warden])hunter.edge=edgeChip(hunter)
    // Sparks, shock rings and a flash give every pickup, counter and hit a visible beat.
    const sparkCount=280,sparkRng=random(77),tint=new T.Color()
    const sparkAt=new Float32Array(sparkCount*3).fill(-99),sparkTint=new Float32Array(sparkCount*3)
    const sparkSpeed=new Float32Array(sparkCount*3),sparkLife=new Float32Array(sparkCount)
    const sparkShape=new T.BufferGeometry()
    sparkShape.setAttribute('position',new T.BufferAttribute(sparkAt,3))
    sparkShape.setAttribute('color',new T.BufferAttribute(sparkTint,3))
    const sparks=new T.Points(sparkShape,new T.PointsMaterial({size:.075,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
    sparks.frustumCulled=false;sparks.name='Sparks'
    scene.add(sparks)
    let sparkNext=0
    function burst(at,color,count,speed=2.2,lift=1.7){
      tint.setHex(color)
      for(let n=0;n<count;n++){
        const i=3*(sparkNext++%sparkCount),a=sparkRng()*Math.PI*2,u=.25+.75*sparkRng()
        sparkAt[i]=at.x;sparkAt[i+1]=at.y;sparkAt[i+2]=at.z
        sparkSpeed[i]=Math.cos(a)*speed*u;sparkSpeed[i+1]=lift*(.3+sparkRng());sparkSpeed[i+2]=Math.sin(a)*speed*u
        sparkTint[i]=tint.r;sparkTint[i+1]=tint.g;sparkTint[i+2]=tint.b
        sparkLife[i/3]=.3+.35*sparkRng()
      }
    }
    const waves=Array.from({length:4},()=>{
      const object=ring(scene,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}),1,.03,0,.08,0)
      object.rotation.x=-Math.PI/2;object.visible=false
      return {object,age:1,reach:1}
    })
    let waveNext=0
    function shock(at,color,reach=2.4){
      const wave=waves[waveNext++%waves.length]
      wave.object.position.set(at.x,.08,at.z)
      wave.object.material.color.setHex(color)
      // A ring stays at the point of contact: a tile and a half at most, gone in a quarter of a second.
      wave.age=0;wave.reach=Math.min(reach,1.5);wave.object.visible=true
    }
    function flash(color,power){flare.color.setHex(color);flare.intensity=power}
    // Bespoke beats, all pooled: a column of light where something is collected or cleared, scrap that flies off
    // a pursuer and skitters on the paving, a ribbon behind the fox in flight or on overcharge, static over a stunned one.
    const additive=color=>new T.MeshBasicMaterial({color,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})
    const column=new T.CylinderGeometry(.09,.34,1,14,1,true).translate(0,.5,0)
    const beams=Array.from({length:4},()=>{
      const ink=additive(0xffffff),object=mesh(scene,column,ink,0,0,0)
      object.visible=false;object.name='Beam'
      return {object,ink,age:1,height:3}
    })
    let beamNext=0
    function beamUp(at,color,height=3){
      const shaft=beams[beamNext++%beams.length]
      shaft.object.position.set(at.x,.04,at.z);shaft.ink.color.setHex(color)
      shaft.age=0;shaft.height=height;shaft.object.visible=true
    }
    const scrapCount=32,scraps=new T.InstancedMesh(new T.TetrahedronGeometry(.05),new T.MeshBasicMaterial({color:0xffffff}),scrapCount)
    const scrapAt=new Float32Array(scrapCount*3),scrapSpeed=new Float32Array(scrapCount*3),scrapLife=new Float32Array(scrapCount)
    const dummy=new T.Object3D()
    dummy.scale.setScalar(0);dummy.updateMatrix()
    for(let i=0;i<scrapCount;i++){scraps.setMatrixAt(i,dummy.matrix);scraps.setColorAt(i,tint.setHex(0xffffff))}
    scraps.frustumCulled=false;scraps.name='Scrap'
    scene.add(scraps)
    let scrapNext=0,scrapBusy=false
    function scrap(at,color,count,speed=2.6,lift=2.6){
      tint.setHex(color)
      for(let n=0;n<count;n++){
        const i=scrapNext++%scrapCount,k=3*i,a=sparkRng()*Math.PI*2,u=.4+.6*sparkRng()
        scrapAt[k]=at.x;scrapAt[k+1]=Math.max(.2,at.y);scrapAt[k+2]=at.z
        scrapSpeed[k]=Math.cos(a)*speed*u;scrapSpeed[k+1]=lift*(.5+sparkRng());scrapSpeed[k+2]=Math.sin(a)*speed*u
        scrapLife[i]=.35+.3*sparkRng()
        scraps.setColorAt(i,tint)
      }
      scraps.instanceColor.needsUpdate=true;scrapBusy=true
    }
    const wakeN=14,wakeAt=new Float32Array(wakeN*6),wakePast=new Float32Array(wakeN*3),wakeShape=new T.BufferGeometry()
    {
      const fade=new Float32Array(wakeN*6),order=[]
      for(let i=0;i<wakeN;i++){
        fade.fill((1-i/(wakeN-1))**1.5,i*6,i*6+6)
        if(i<wakeN-1)order.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2)
      }
      wakeShape.setAttribute('position',new T.BufferAttribute(wakeAt,3))
      wakeShape.setAttribute('color',new T.BufferAttribute(fade,3))
      wakeShape.setIndex(order)
    }
    const wakeInk=additive(0x9ffff0)
    wakeInk.vertexColors=true
    const wake=new T.Mesh(wakeShape,wakeInk)
    wake.frustumCulled=false;wake.visible=false;wake.name='Wake'
    scene.add(wake)
    let wakeLive=0
    // Static over a stunned pursuer is a small four-point spark above its head, not a frame around its body.
    const zapInk=additive(0x9ffff0),zapStar=new T.Shape()
    for(let k=0;k<8;k++){const r=k%2?.028:.13,a=k*Math.PI/4;k?zapStar.lineTo(Math.cos(a)*r,Math.sin(a)*r):zapStar.moveTo(r,0)}
    const zapShape=new T.ShapeGeometry(zapStar)
    zapInk.opacity=.8
    for(const hunter of hunters){
      hunter.zap=mesh(hunter.object,zapShape,zapInk,.2,.56,0)
      hunter.zap.rotation.x=-Math.PI/2;hunter.zap.visible=false
    }
    // Springs for the fox: landing squash, a pop on a pickup, and a tail that swings past its rest and settles.
    const bounce={x:0,v:0},swish={x:0,v:0},footAt=new T.Vector3()
    let hopTime=1,seenCell=-1,seenHeading=0,seenCores=0,seenDamage=0,seenCounters=0,closeWas=9

    const H=1/120,TRANSIT=1.6
    const TILT_WIDE=.92,TILT_TALL=1.5,SLANT_WIDE=6.5,SLANT_TALL=4.48,LEAD_WIDE=[.45,.7]
    let aheadX=0,aheadZ=-1,lead=LEAD_WIDE,tall=false,slant=SLANT_WIDE
    function frame(){
      const at=courierBody.position,toLens=-(at.x*aheadX+at.z*aheadZ)
      let push,side=0
      if(tall){
        // A phone sees the board's whole depth, so the aim point travels less than the fox does: at the far wall the
        // fox rides high with the board below it, at the near wall it rides low with the board above, and the aim
        // leans a little toward the middle so the frame is filled with streets, not with what lies beyond them.
        push=T.MathUtils.lerp(-.31,.18,T.MathUtils.clamp((toLens+5.5)/11,0,1))*slant
        side=-.15*(at.z*aheadX-at.x*aheadZ)
      }else push=lead[0]+lead[1]*T.MathUtils.smoothstep(toLens,-1,5)
      pivot.set(at.x+aheadX*push-aheadZ*side,0,at.z+aheadZ*push+aheadX*side).multiplyScalar(1-zoom)
      pivot.y=.29
    }
    // Threats stay inside the frame. Each frame the lens takes the smallest slide and pull-back that puts the fox and
    // every live pursuer within three tiles wholly on screen: body, floor sign and mast. The lens keeps its direction,
    // so each edge of the frame is a linear bound on where the lens may stand and the answer is exact, with no search.
    // It tightens at once and relaxes slowly; a pursuer further off blends in over one tile, so the move is continuous.
    const nudge=new T.Vector3(),rig=new T.Vector3(),lensAt=new T.Vector3(),lensRight=new T.Vector3(),lensUp=new T.Vector3(),lensAhead=new T.Vector3()
    const edgeR=[0,0],edgeL=[0,0],edgeU=[0,0],edgeD=[0,0],spanX=[0,0],spanT=[0,0],spanB=[0,0]
    function keep(kind,x,y,z){
      const X=(x-lensAt.x)*lensRight.x+(y-lensAt.y)*lensRight.y+(z-lensAt.z)*lensRight.z
      const Y=(x-lensAt.x)*lensUp.x+(y-lensAt.y)*lensUp.y+(z-lensAt.z)*lensUp.z
      const Z=(x-lensAt.x)*lensAhead.x+(y-lensAt.y)*lensAhead.y+(z-lensAt.z)*lensAhead.z
      edgeR[kind]=Math.max(edgeR[kind],X-spanX[kind]*Z);edgeL[kind]=Math.min(edgeL[kind],X+spanX[kind]*Z)
      edgeU[kind]=Math.max(edgeU[kind],Y-spanT[kind]*Z);edgeD[kind]=Math.min(edgeD[kind],Y+spanB[kind]*Z)
    }
    function refit(dt){
      lensAt.copy(camera.position)
      lensRight.set(1,0,0).applyQuaternion(camera.quaternion);lensUp.set(0,1,0).applyQuaternion(camera.quaternion);lensAhead.set(0,0,-1).applyQuaternion(camera.quaternion)
      const halfY=Math.tan(camera.fov*Math.PI/360)/camera.zoom,halfX=halfY*camera.aspect
      // The fox is the subject: its body stays inside the central third of the frame, across and up.
      spanX[0]=.31*halfX;spanT[0]=.31*halfY;spanB[0]=.31*halfY
      spanX[1]=.965*halfX;spanT[1]=spanB[1]=.965*halfY
      for(let k=0;k<2;k++){edgeR[k]=edgeU[k]=-Infinity;edgeL[k]=edgeD[k]=Infinity}
      const at=courierBody.position
      keep(0,at.x,at.y,at.z)
      const flat=Math.hypot(lensAhead.x,lensAhead.z)||1,fx=lensAhead.x/flat,fz=lensAhead.z/flat
      if(transit<=0&&!over)for(const hunter of pack){
        if(hunter.down)continue
        // A countered pursuer is sent home in one step. The lens follows it there over half a second and then holds
        // it in frame while it is out cold, so nothing jumps when it is struck or when it wakes.
        const body=hunter.held
        if(hunter.rest>0&&dt>=0)body.lerp(hunter.object.position,1-Math.exp(-dt*5));else if(hunter.rest<=0)body.copy(hunter.object.position)
        const dx=body.x-at.x,dz=body.z-at.z
        // The fox covers a tile in two frames, so the blend is eased a little as well as ramped over distance.
        hunter.heed+=(T.MathUtils.clamp((8.5-Math.abs(dx)-Math.abs(dz))/3.2,0,1)-hunter.heed)*Math.min(1,dt*9)
        const w=steps(hunter.cell,player)<=3?1:hunter.heed
        if(w<=0)continue
        const big=hunter===warden,x=at.x+dx*w,z=at.z+dz*w,y=at.y+(body.y-at.y)*w
        // The body is 0.75 across its arms and stands 0.32 below to 0.48 above its centre, with a short mast to 0.66,
        // before scale: no pursuer is drawn larger than the fox.
        const girth=(big?1.12:1.04)*w,r=.43*girth,sign=(big?.96:.6)*w
        keep(1,x+lensRight.x*r,y,z+lensRight.z*r);keep(1,x-lensRight.x*r,y,z-lensRight.z*r)
        keep(1,x+fx*r,y,z+fz*r);keep(1,x-fx*r,y,z-fz*r)
        keep(1,x,y+.68*girth,z);keep(1,x,y-.34*girth,z)
        const floorY=y*(1-w)
        keep(1,x+lensRight.x*sign,floorY,z+lensRight.z*sign);keep(1,x-lensRight.x*sign,floorY,z-lensRight.z*sign)
        keep(1,x+fx*sign,floorY,z+fz*sign);keep(1,x-fx*sign,floorY,z-fz*sign)
      }
      nudge.multiplyScalar(Math.exp(-dt*2.2))
      let back=Math.min(0,nudge.z)
      for(let a=0;a<2;a++)for(let b=0;b<2;b++){
        back=Math.min(back,(edgeL[a]-edgeR[b])/(spanX[a]+spanX[b]),(edgeD[a]-edgeU[b])/(spanB[a]+spanT[b]))
      }
      // The fox is never drawn under about a tenth of the screen's height: the lens may back off only as far as that
      // allows, and a pursuer it cannot hold after sliding is handed to the edge marker instead.
      const foxDepth=(at.x-lensAt.x)*lensAhead.x+(at.y-lensAt.y)*lensAhead.y+(at.z-lensAt.z)*lensAhead.z
      back=Math.max(back,Math.min(0,foxDepth-.97/(2*halfY*(tall?.096:.104))),-1.35*slant)
      // The pursuers' bounds are met first and the fox's own bounds last, so where both cannot hold the fox wins.
      let x=nudge.x,y=nudge.y
      for(let k=1;k>=0;k--){
        const loX=edgeR[k]+spanX[k]*back,hiX=edgeL[k]-spanX[k]*back,loY=edgeU[k]+spanT[k]*back,hiY=edgeD[k]-spanB[k]*back
        x=loX>hiX?(loX+hiX)/2:T.MathUtils.clamp(x,loX,hiX);y=loY>hiY?(loY+hiY)/2:T.MathUtils.clamp(y,loY,hiY)
      }
      nudge.set(x,y,back)
      const share=(1-zoom)*(1-zoom)
      if(share<.001||lensAhead.y>-.05)return
      camera.position.addScaledVector(lensRight,nudge.x*share).addScaledVector(lensUp,nudge.y*share).addScaledVector(lensAhead,nudge.z*share)
      pivot.copy(camera.position).addScaledVector(lensAhead,(camera.position.y-.29)/-lensAhead.y)
    }
    const dir=['up','right','down','left']
    const compass=[[0,-1],[1,0],[0,1],[-1,0]]
    const takeoff=new T.Vector3()
    let program,level,L,pack,difficulty,chargeTime,totalCores
    let player,wanted,facing,angle,overview,zoom,elapsed,floorTime,clock,over
    let playerWait,hunterWait,wardenWait,cooldown,stunned,daze,surge,invincible,lives,collected,floorCores,last
    let flight,air,landingCell,heading,launch,vaultDelay,chain,deadline,points,notice,noticeEnd
    let rush,rushUntil,streak,counterRun,transit,swapped,sprint,sprintLeft,shake,previousCell,previousGoal,previousLevel
    let cleared,damage,floorDamage,floorCounters,onTime,maxChain,maxCounter,counters,secrets,armorBroken,dismantled,surges,vaults
    function signal(text,hold=.85){notice=text;noticeEnd=elapsed+hold}
    function place(object,cell){const pos=world(cell);object.position.x=pos.x;object.position.z=pos.z}
    const grounded=()=>air<=0&&flight<=0
    const shutSpan=()=>gateShut(api.mode)
    const closed=cell=>{
      const i=L.gates.indexOf(cell)
      return i>=0&&(floorTime+i*gateLag)%gateCycle>=gateCycle-shutSpan()
    }
    const passable=cell=>L.open.has(cell)&&!closed(cell)
    const vulnerable=h=>h.on&&!h.down&&h.rest<=0&&!h.recovered&&(surge>0||(stunned>0&&h.kind!=='warden'))
    const dangerous=h=>h.on&&!h.down&&h.rest<=0&&daze<=0&&!vulnerable(h)
    const done=()=>floorCores===L.parcelCells.length
    const sprintSpan=()=>[20,16,13][difficulty]
    function facts(won=false){
      return {acts:cleared,floors:program.length,cores:collected,damage,rush:onTime,maxChain,maxCounter,counters,
        secrets,secretsAll:secrets===program.filter(layout=>layout.secret!==null).length,armor:armorBroken,dismantled,
        power:surges,vaults,lives,time:Number(elapsed.toFixed(1)),perfect:won&&damage===0}
    }
    function enter(n){
      level=n;L=program[n]
      for(const [id,group] of blocks)group.visible=id===L.id
      if(!blocks.has(L.id))blocks.set(L.id,raise(L))
      floorTime=floorCores=floorDamage=floorCounters=0
      parcels.forEach((parcel,i)=>{
        parcel.live=i<L.parcelCells.length;parcel.rush=false
        parcel.object.visible=parcel.live
        if(parcel.live){parcel.cell=L.parcelCells[i];place(parcel.object,parcel.cell)}
      })
      cells.forEach((cell,i)=>{
        cell.live=i<L.powerCells.length
        cell.object.visible=cell.live
        if(cell.live){cell.cell=L.powerCells[i];place(cell.object,cell.cell)}
      })
      hidden.live=hidden.object.visible=L.secret!==null
      if(hidden.live){hidden.cell=L.secret;place(hidden.object,hidden.cell)}
      barriers.forEach((barrier,i)=>{
        barrier.object.visible=i<L.gates.length
        barrier.closed=false;barrier.height=0
        if(i<L.gates.length){
          barrier.cell=L.gates[i]
          place(barrier.object,barrier.cell)
          // A connector on an even column joins two rooms east to west.
          barrier.object.rotation.y=barrier.cell%size%2?Math.PI/2:0
        }
      })
      hunters.forEach((hunter,i)=>{
        hunter.on=hunter.object.visible=i<L.pack.length
        hunter.rest=0;hunter.recovered=false
        hunter.motion.speed=hunter.motion.bank=hunter.motion.bend=hunter.motion.whip=0
        if(hunter.on){
          hunter.kind=L.pack[i];hunter.spawn=hunter.cell=L.spawns[i]
          hunter.halo.color.setHex(tints[hunter.kind])
          place(hunter.object,hunter.cell)
          for(const kind in hunter.sign.shapes)hunter.sign.shapes[kind].visible=hunter.mast.tops[kind].visible=kind===hunter.kind
          hunter.light.color.setHex(tints[hunter.kind])
        }
        hunter.lamp.group.visible=false
        hunter.sign.group.visible=hunter.on
      })
      warden.on=boss.visible=!!L.warden
      warden.rest=0;warden.recovered=false;warden.down=false;warden.armor=L.warden||0
      warden.spawn=warden.cell=L.lair
      warden.halo.color.setHex(tints.warden)
      warden.sign.group.visible=warden.on
      warden.lamp.group.visible=false
      warden.light.color.setHex(tints.warden)
      place(boss,warden.cell)
      pack=[...hunters.filter(hunter=>hunter.on),...(warden.on?[warden]:[])]
      for(const hunter of pack){hunter.heed=0;hunter.held.copy(hunter.object.position)}
      player=L.start;heading=L.flip?3:1;wanted=landingCell=null;launch=false
      playerWait=air=flight=surge=stunned=daze=counterRun=0
      hunterWait=wardenWait=0
      if(rush)rush.rush=false
      rush=null;rushUntil=0;urgent.visible=false
      sprint=false;sprintLeft=0
      previousCell=previousGoal=null
      place(courierBody,player);courierBody.position.y=.79
      const exitAt=world(L.exit)
      gate.position.set(exitAt.x,.38,exitAt.z);beam.position.set(exitAt.x,.9,exitAt.z)
      signal((n+1)+'F '+L.name+' · '+L.brief,n?2.2:1.4)
    }
    function reset(){
      difficulty=modeIndex(api.mode);chargeTime=[5,7,8][difficulty]
      program=shifts(api.mode)
      totalCores=program.reduce((sum,layout)=>sum+layout.parcelCells.length,0)
      over=false;clock=0
      facing=0;angle=0;overview=false;zoom=0
      elapsed=cooldown=invincible=collected=vaultDelay=chain=deadline=points=noticeEnd=transit=shake=streak=0
      notice='';last='';swapped=false;rush=null;previousLevel=-1
      cleared=damage=onTime=maxChain=maxCounter=counters=secrets=armorBroken=surges=vaults=0
      dismantled=false
      lives=[4,3,3][difficulty]
      sparkAt.fill(-99);sparkLife.fill(0);sparkShape.attributes.position.needsUpdate=true
      for(const wave of waves){wave.age=1;wave.object.visible=false}
      for(const shaft of beams){shaft.age=1;shaft.object.visible=false}
      scrapLife.fill(0)
      for(let i=0;i<scrapCount;i++)scraps.setMatrixAt(i,dummy.matrix)
      scraps.instanceMatrix.needsUpdate=true;scrapBusy=false
      wake.visible=false;wakeLive=0
      bounce.x=bounce.v=swish.x=swish.v=0;hopTime=1;seenCell=-1;seenCores=seenDamage=seenCounters=0;closeWas=9;nudge.set(0,0,0)
      flare.intensity=0;aura.visible=false
      enter(0)
      courierBody.visible=true
      pulseRing.visible=false
    }
    reset()
    function press(action){
      if(over||transit>0)return
      if(action==='vault'&&!blocked(api,'vault',{cool:vaultDelay>0}))launch=true
      if(action==='turn'){facing++;api.sound?.('turn')}
      if(action==='map'){overview=!overview;api.sound?.('map')}
      if(action==='pulse'&&!blocked(api,'pulse',{cool:cooldown>0})){
        cooldown=chargeTime;stunned=[3,2.4,1.9][difficulty]
        place(pulseRing,player)
        shock(world(player),0x5affda,3.2)
        burst(courierBody.position,0x9ffff0,18,3.4,.3)
        api.sound?.('pulse')
      }
      if(dir.includes(action)) wanted=action
    }
    function dispatch(){
      if(rush)rush.rush=false
      // Every delivery starts a new deadline. Taking a gold core reroutes the job.
      rush=parcels.find(p=>p.live)||null
      if(rush){rush.rush=true;rushUntil=elapsed+[12,8,5][difficulty];api.sound?.('rush')}
    }
    function ahead(count){
      let cell=player
      for(let i=0;i<count;i++){
        const next=neighbor(cell,compass[heading])
        if(!L.open.has(next))break
        cell=next
      }
      return cell
    }
    // Four habits borrowed from 1980: follow, get in front, pincer with the leader, and lose nerve up close.
    function aim(hunter){
      // Nobody can walk into the bricked-up room, so the pack waits outside its old door.
      const prey=player===L.secret?L.secretDoor:player
      if(hunter.kind==='ambush'){
        const target=player===L.secret?prey:ahead([1,3,4][difficulty])
        return hunter.cell!==target&&world(hunter.cell).distanceTo(world(prey))>(difficulty===2?1:2)?target:prey
      }
      if(hunter.kind==='flank'){
        const [px,pz]=coordinates(ahead(2)),[lx,lz]=coordinates(hunters[0].cell)
        const goal=index(T.MathUtils.clamp(2*px-lx,1,size-2),T.MathUtils.clamp(2*pz-lz,1,size-2))
        if(steps(hunter.cell,prey)<=2)return prey
        let best=prey,gap=99
        for(const cell of L.open){
          const d=steps(cell,goal)
          if(d<gap&&cell!==L.secret){gap=d;best=cell}
        }
        return best
      }
      if(hunter.kind==='shy')return steps(hunter.cell,prey)>4?prey:hunter.spawn
      return prey
    }
    function advance(hunter){
      if(hunter.rest>0||hunter.down)return
      if(vulnerable(hunter)){
        let best=hunter.cell,gap=steps(hunter.cell,player)
        for(const way of compass){
          const next=neighbor(hunter.cell,way)
          if(passable(next)&&steps(next,player)>gap){gap=steps(next,player);best=next}
        }
        hunter.cell=best
        return
      }
      const next=route(hunter.cell,aim(hunter),L.open)
      if(!closed(next))hunter.cell=next
    }
    function hurt(text){
      chain=0;streak=0
      lives--;damage++;floorDamage++
      api.sound?.('damage')
      shake=.55;flash(0xff3355,5)
      burst(courierBody.position,0xff4466,46,3.2,2.4)
      shock(courierBody.position,0xff3355,2.6);shock(courierBody.position,0xffd0b0,1.2)
      scrap(courierBody.position,0xff9a3c,6,3,2.8)
      if(lives===0){
        over=true
        api.finish('通訊中斷','回收 '+collected+'/'+totalCores+' · '+points+' 分',points,false,facts())
        return
      }
      player=L.start;invincible=3;daze=1.5;cooldown=playerWait=air=flight=surge=stunned=counterRun=0
      signal(text)
      wanted=landingCell=null;launch=false;heading=L.flip?3:1;vaultDelay=0
      pulseRing.visible=false
      place(courierBody,player);courierBody.position.y=.79
      for(const hunter of pack){
        hunter.cell=hunter.spawn;hunter.rest=0;hunter.recovered=false
        place(hunter.object,hunter.spawn)
      }
      if(sprint)sprintLeft=sprintSpan()
    }
    function counter(hunter){
      const at=hunter.object.position.clone()
      hunter.cell=hunter.spawn;place(hunter.object,hunter.spawn)
      hunter.rest=[3,2.5,2][difficulty];hunter.recovered=true
      counterRun++;counters++;maxCounter=Math.max(maxCounter,counterRun)
      cooldown=Math.max(0,cooldown-1.5)
      // Overcharge cells are finite. Pulse counters pay in full six times a floor, so camping a spawn earns little.
      const spent=surge<=0&&++floorCounters>6
      let gain=spent?50:Math.min(2000,250*2**(counterRun-1))
      if(hunter===warden){
        warden.armor--;armorBroken++
        gain+=600
        if(warden.armor===0){
          warden.down=true;dismantled=true;gain+=1500
          signal('總管解體 +'+gain,1.6);api.sound?.('critical')
          burst(at,0xffd361,80,3.6,3);shake=.4
          scrap(at,0xffc45e,24,3.6,3.4);beamUp(at,0xffd361,5.5)
        }else{
          signal('裝甲擊破 '+(3-warden.armor)+'/3 +'+gain,1.2);api.sound?.('heavy')
          burst(at,0xffb02e,44,3,2.4);shake=.25
          scrap(at,0xffb02e,14,3,3)
        }
      }else{
        signal(spent?'反制 +50 · 本層脈衝獎金已領完':'反制 ×'+counterRun+' +'+gain)
        burst(at,tints[hunter.kind],30,2.6,2)
        scrap(at,tints[hunter.kind],5+2*Math.min(3,counterRun),2.6,2.8)
      }
      points+=gain
      shock(at,0x9cafff,1.8);flash(0x9cd0ff,3)
      api.sound?.('counter',0,1+.12*(counterRun-1))
    }
    function finishFloor(){
      const bonus=Math.max(0,600-Math.floor(floorTime*10))+(floorDamage?0:200)
      points+=bonus;cleared++
      burst(world(L.exit).setY(.6),0xffb23f,60,2.6,3.4);flash(0xffc65a,4)
      beamUp(gate.position,0xffc65a,6);shock(gate.position,0xffc65a,3)
      if(level===program.length-1){
        points+=lives*150+(sprintLeft>0?Math.ceil(sprintLeft)*40:0)
        over=true
        api.sound?.('perfect')
        api.finish('配送完成',points+' 分 · '+elapsed.toFixed(1)+' 秒',points,true,facts(true))
        return
      }
      transit=TRANSIT;swapped=false
      wanted=null;launch=false
      api.sound?.('gate')
      signal((level+1)+'F 通過 +'+bonus+(floorDamage?'':' · 無傷'),TRANSIT/2)
    }
    function tick(held,viewAngle){
      elapsed+=H
      if(transit>0){
        transit-=H
        if(!swapped&&transit<=TRANSIT/2){swapped=true;enter(level+1);invincible=1.5;api.sound?.('section')}
        return
      }
      floorTime+=H
      playerWait-=H;hunterWait-=H;wardenWait-=H;cooldown-=H;stunned-=H;daze-=H;surge-=H;invincible-=H
      flight-=H;air-=H;vaultDelay-=H
      for(const hunter of pack)hunter.rest-=H
      if(cooldown<=0&&cooldown+H>0)api.sound?.('ready')
      if((stunned<=0&&stunned+H>0&&cooldown>0&&surge<=0)||(surge<=0&&surge+H>0))api.sound?.('fade')
      if((air<=0&&air+H>0)||(flight<=0&&flight+H>0))api.sound?.('land')
      if(stunned<=0&&surge<=0){
        counterRun=0
        for(const hunter of pack)hunter.recovered=false
      }
      if(landingCell!==null&&air<=0){
        player=landingCell;landingCell=null
        place(courierBody,player);courierBody.position.y=.79
        playerWait=.03
        shock(courierBody.position,0xbfe9ff,.9);burst(courierBody.position,0xbfd3df,9,1.6,.2)
        seenCell=player;hopTime=1;bounce.v+=3.4
      }
      if(elapsed>deadline)chain=0
      if(rush&&elapsed>rushUntil){rush.rush=false;rush=null;streak=0;signal('急件逾時')}
      L.gates.forEach((cell,i)=>{
        const barrier=barriers[i],now=closed(cell)
        if(now!==barrier.closed&&steps(cell,player)<=3)api.sound?.(now?'lock':'release')
        barrier.closed=now
      })
      const input=wanted||dir.find(key=>held.has(key))
      if(input)heading=screenHeading(dir.indexOf(input),viewAngle)
      if(launch){
        launch=false
        const wallCell=neighbor(player,compass[heading])
        const landing=wallCell<0?-1:neighbor(wallCell,compass[heading])
        if(L.pads.includes(player)){
          flight=2.4;vaultDelay=3;vaults++;signal('升空 · 可越過牆面');api.sound?.('launch')
          shock(courierBody.position,0x5affda,1.5);beamUp(courierBody.position,0x2f8f8a,2.6)
        }else if(wallCell>=0&&!passable(wallCell)&&passable(landing)){
          takeoff.copy(courierBody.position)
          landingCell=landing;air=.34;vaultDelay=3;playerWait=.34;wanted=null;vaults++
          api.sound?.('vault');signal('越牆')
          burst(takeoff,0xbfd3df,9,1.5,.2)
        }else signal('朝向一道薄牆')
      }
      if(input&&playerWait<=0){
        const step=neighbor(player,compass[heading])
        wanted=null
        // A rejected turn must not consume a movement beat.
        playerWait=0
        if(flight>0&&step>=0&&!passable(step)){
          const far=neighbor(step,compass[heading])
          if(passable(far)){player=far;playerWait=.13}
        }
        if(passable(step)){player=step;playerWait=.13;api.sound?.('foot',0,(stunned>0||surge>0?1.55:1)*(1+player%2*.15))}
        else if(L.open.has(step)&&flight<=0)signal('閘門關閉 · 可越牆',.5)
      }
      const frozen=stunned>0||daze>0
      // A pack coming round needs a moment before its first step.
      if(frozen)hunterWait=Math.max(hunterWait,.3)
      if(hunterWait<=0&&!frozen&&!hunters.some(hunter=>hunter.on&&hunter.rest<=0&&hunter.cell===player)){
        for(const hunter of hunters)if(hunter.on)advance(hunter)
        // Carry fractional time into the next chase step without banking a stun.
        const pace=Math.max([.55,.28,.245][difficulty],[1.25,.92,.69][difficulty]-floorTime*.006-floorCores*.035-level*.07)
        hunterWait=Math.max(-H,hunterWait)+pace*(surge>0?1.5:1)
      }
      if(warden.on&&wardenWait<=0&&daze<=0&&warden.cell!==player){
        advance(warden)
        // Like the red ghost of 1980, the warden quickens as the floor empties.
        const pace=Math.max(.27,[.6,.5,.42][difficulty]-floorCores*.022)*(sprint?.8:1)
        wardenWait=Math.max(-H,wardenWait)+pace*(surge>0?1.6:1)
      }
      if(grounded())for(const hunter of pack){
        if(hunter.cell!==player)continue
        if(vulnerable(hunter))counter(hunter)
        else if(dangerous(hunter)&&invincible<=0){
          hurt(hunter===warden?'總管攔截，核心保留':'遭攔截，核心保留')
          if(over)return
          break
        }
      }
      if(grounded()){
        for(const parcel of parcels){
          if(!parcel.live||parcel.cell!==player)continue
          parcel.live=parcel.object.visible=false
          collected++;floorCores++;api.learn?.();chain=Math.min(chain+1,5);deadline=elapsed+6
          maxChain=Math.max(maxChain,chain)
          points+=100*chain;signal('核心 ×'+chain+'  +'+100*chain);api.sound?.('parcel',0,1+chain*.065)
          burst(parcel.object.position,0xffb02e,14+chain*4,1.8+chain*.2)
          beamUp(parcel.object.position,parcel===rush?0x69ffee:0xffc45e,1.6+.4*chain)
          if(parcel===rush){
            streak++;onTime++
            const bonus=Math.min(600,250+50*streak)
            points+=bonus;cooldown=0
            signal('急件 +'+bonus+(streak>1?' · 連續準點 ×'+streak:' · 脈衝就緒'));api.sound?.('express')
            shock(parcel.object.position,0x69ffee,1.6)
          }
          dispatch()
          if(done()){
            api.sound?.('route')
            if(level===program.length-1){
              sprint=true;sprintLeft=sprintSpan()
              signal(difficulty?'全層封鎖倒數 · 衝向出口':'出口開啟 · 越快獎金越高',1.3)
            }else signal('出口開啟 · 搭升降門上樓',1.1)
          }
        }
        for(const cell of cells){
          if(!cell.live||cell.cell!==player)continue
          cell.live=cell.object.visible=false
          surge=[7,6,5][difficulty];surges++;points+=50
          counterRun=0
          for(const hunter of pack)hunter.recovered=false
          signal('超載 · 追兵逃竄，撞上去',1.1);api.sound?.('burst')
          burst(cell.object.position,0xeafcff,40,2.8,2.6);shock(cell.object.position,0xeafcff,4.5);flash(0xdffcff,4)
          beamUp(cell.object.position,0xeafcff,4.6);shock(cell.object.position,0x5affda,2.2);scrap(cell.object.position,0xeafcff,10,2.4,3)
        }
        if(hidden.live&&hidden.cell===player){
          hidden.live=hidden.object.visible=false
          secrets++;points+=500
          signal('密件 +500',1.1);api.sound?.('gold')
          burst(hidden.object.position,0xb48cff,36,2.2,2.6);flash(0xb48cff,3)
          beamUp(hidden.object.position,0xb48cff,3.4);scrap(hidden.object.position,0xb48cff,10,2,2.8)
        }
      }
      if(sprint&&sprintLeft>0){
        sprintLeft-=H
        if(Math.ceil(sprintLeft)!==Math.ceil(sprintLeft+H)&&sprintLeft<=5&&sprintLeft>0)api.sound?.('count')
        if(sprintLeft<=0&&difficulty){
          hurt('封鎖落下，重新突圍')
          if(over)return
        }
      }
      if(grounded()&&player===L.exit&&done())finishFloor()
    }
    function showRoute(){
      const goal=done()?L.exit:rush?.cell??parcels.find(p=>p.live)?.cell
      if(previousCell===player&&previousGoal===goal&&previousLevel===level)return
      previousCell=player;previousGoal=goal;previousLevel=level
      let cell=player
      trail.forEach((dot,i)=>{
        dot.visible=i<[4,1,0][difficulty]&&cell!==goal
        if(dot.visible){
          cell=route(cell,goal,L.open);place(dot,cell)
          dot.material=goal===L.exit?amber:cyan
        }
      })
    }
    const session={
      portraits:[photoAnchor(courierBody,.24,1.04),photoAnchor(hunters[0].object,.21,1.12,'追擊者')],
      reset,press,pivot,
      cancelInput(){wanted=null;launch=false},
      get intensity(){return sprint?1:warden.on&&!warden.down?.8:surge>0?.9:Math.min(.7,.25+level*.2)},
      update(dt,active,held){
        angle+=(facing*Math.PI/2-angle)*Math.min(1,dt*8)
        zoom+=((overview?1:0)-zoom)*Math.min(1,dt*8)
        const aspect=camera.aspect
        const viewAngle=angle+(session.yaw||0)
        const diagonal=Math.abs(Math.sin(viewAngle))+Math.abs(Math.cos(viewAngle))
        // A phone looks down more steeply. Both aim ahead of the fox, further when it nears the edge closest
        // to the lens, so the board fills the frame and the fox rides in the lower half with the route above it.
        const tilt=T.MathUtils.lerp(TILT_TALL,TILT_WIDE,T.MathUtils.smoothstep(aspect,.7,1.1))
        const distance=Math.max(SLANT_WIDE,SLANT_TALL/aspect)/Math.hypot(1,tilt)
        const far=Math.max(5.05,3.48/aspect)*.08
        const height=Math.max(17.7,15.8/aspect)*diagonal
        aheadX=-Math.sin(viewAngle);aheadZ=-Math.cos(viewAngle)
        lead=LEAD_WIDE
        tall=aspect<1;slant=Math.max(SLANT_WIDE,SLANT_TALL/aspect)
        frame()
        const back=distance+(far-distance)*zoom
        camera.position.set(Math.sin(angle)*back,distance*tilt+(height-distance*tilt)*zoom,Math.cos(angle)*back).add(pivot)
        camera.lookAt(pivot)
        rig.subVectors(camera.position,pivot)
        const span=T.MathUtils.lerp(aspect<1?6.4:5.8,9.6,zoom)
        if(Math.abs(span-shadowSpan)>.02){
          shadowSpan=span
          Object.assign(key.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:1,far:26})
          key.shadow.camera.updateProjectionMatrix()
        }
        key.target.position.set(Math.round(pivot.x*8)/8,0,Math.round(pivot.z*8)/8)
        key.position.set(key.target.position.x-5,8,key.target.position.z+4)
        if(scene.environmentIntensity>1.05)scene.environmentIntensity=1.05
        rim.target.position.copy(pivot)
        rim.position.set(pivot.x-Math.sin(angle)*6,2.8,pivot.z-Math.cos(angle)*6)
        refit(dt)
        if(!active||over) return
        // Rules advance in fixed steps, so a 30 Hz phone and a 120 Hz monitor play the same chase.
        clock+=dt
        const count=Math.min(30,Math.floor((clock+1e-9)/H))
        for(let i=0;i<count;i++){
          clock-=H
          tick(held,viewAngle)
          if(over)return
        }
        if(clock>H)clock=0
        shower.position.y=-(elapsed*4%2)
        if(transit>0){
          const u=1-transit/TRANSIT,lift=u<.5?u*2:(1-u)*2
          place(courierBody,player)
          courierBody.position.y=.79+lift*lift*1.25
          if(Math.floor(elapsed*30)%2===0)burst(courierBody.position,0xffc65a,2,.7,-.6)
        }else{
          // Each step is a small hop that lands with a squash; the tail swings wide on a turn and settles.
          if(player!==seenCell){
            if(seenCell>=0&&grounded()){
              hopTime=0;swish.v+=(player%2?1:-1)*2.4
              burst(footAt.set(courierBody.position.x,.08,courierBody.position.z),0x9fb4c4,2,.6,.15)
            }
            seenCell=player
          }
          if(heading!==seenHeading){swish.v+=((heading-seenHeading+6)%4-2||1)*3.2;seenHeading=heading}
          const before=hopTime
          hopTime+=dt
          const hop=hopTime<.17?Math.sin(Math.PI*hopTime/.17):0
          if(before<.17&&hopTime>=.17)bounce.v+=1.7
          courierBody.position.lerp(world(player).setY(.79+.045*Math.sin(elapsed*6)+.2*hop),1-Math.exp(-dt*21))
          if(flight>0){
            const rise=T.MathUtils.smoothstep(2.4-flight,0,.17)*T.MathUtils.smoothstep(flight,0,.17)
            courierBody.position.y=T.MathUtils.lerp(.79,2.12+.12*Math.sin(elapsed*5),rise)
          }
          if(air>0){
            const progress=1-air/.34
            courierBody.position.lerpVectors(takeoff,world(landingCell).setY(.79),progress)
            courierBody.position.y+=Math.sin(progress*Math.PI)*.97
          }
        }
        // The gimbal keeps Mica's face readable as the pilot pans the camera.
        const sway=Math.sin(viewAngle+heading*Math.PI/2)
        frame();camera.position.copy(pivot).add(rig)
        if(collected!==seenCores){seenCores=collected;bounce.v-=2.4}
        if(damage!==seenDamage){bounce.v+=3.2;swish.v+=5}
        for(let left=Math.min(dt,.1);left>1e-6;left-=1/90){
          const h=Math.min(left,1/90)
          bounce.v+=(-170*bounce.x-12*bounce.v)*h;bounce.x+=bounce.v*h
          swish.v+=(-90*swish.x-7*swish.v)*h;swish.x+=swish.v*h
        }
        const hopNow=transit>0||hopTime>=.17?0:Math.sin(Math.PI*hopTime/.17),dizzy=daze>0?1:0
        const squash=T.MathUtils.clamp(bounce.x-.09*hopNow+.1*dizzy-(air>0||transit>0?.1:0),-.2,.22)
        const size=1.02*(1+.014*Math.sin(elapsed*2.4))*(surge>0?1.06:1)
        courierBody.scale.set(size*(1+.5*squash),size*(1-squash),size*(1+.5*squash))
        courierBody.rotation.set(-.46-.18*zoom-.16*hopNow,viewAngle+sway*.48+.08*Math.sin(elapsed*2)+(transit>0?elapsed*9:0),-.15*sway+.3*dizzy*Math.sin(elapsed*14))
        courierBody.rotation.order='YXZ'
        courierBody.userData.tails.forEach((tail,i)=>{
          tail.rotation.x=.15*Math.sin(elapsed*8+i)+Math.max(0,air)-.4*hopNow+2*Math.max(0,bounce.x)
          tail.rotation.y=.27*Math.sin(elapsed*5+i)+T.MathUtils.clamp(swish.x,-.9,.9)
        })
        // A ribbon trails the fox through a vault, a lift and the whole of an overcharge.
        const streaming=transit<=0&&(surge>0||air>0||flight>0)
        wakePast.copyWithin(3,0,(wakeN-1)*3)
        wakePast[0]=courierBody.position.x;wakePast[1]=courierBody.position.y;wakePast[2]=courierBody.position.z
        wakeLive=streaming?1:wakeLive-dt*4
        wake.visible=wakeLive>0
        if(wake.visible){
          for(let i=0;i<wakeN;i++){
            const k=3*i,j=6*i,half=.07*(1-i/wakeN)
            wakeAt[j]=wakeAt[j+3]=wakePast[k];wakeAt[j+2]=wakeAt[j+5]=wakePast[k+2]
            wakeAt[j+1]=wakePast[k+1]-.3+half;wakeAt[j+4]=wakePast[k+1]-.3-half
          }
          wakeShape.attributes.position.needsUpdate=true
          wakeInk.color.setHex(surge>0?0xdffcff:0x5affda);wakeInk.opacity=.24*wakeLive
        }
        // Recovery shows as a flickering shield, so the fox itself never drops out of a frame.
        shield.visible=invincible>0&&transit<=0&&Math.floor(elapsed*9)%2===0
        shield.position.copy(courierBody.position).setY(courierBody.position.y+.1)
        shield.quaternion.copy(camera.quaternion)
        footing.group.position.set(courierBody.position.x,.04,courierBody.position.z)
        footing.group.visible=transit<=0
        backdrop.visible=transit<=0&&zoom<.5
        if(!foxLined)for(const child of courierBody.children){
          if(foxKit.has(child))continue
          const skins=[]
          child.traverse(part=>{if(part.isMesh)skins.push(part)})
          for(const part of skins){
            const hull=new T.Mesh(part.geometry,foxInk)
            hull.scale.setScalar(1.06);hull.castShadow=hull.receiveShadow=false;hull.name='Fox keyline'
            part.add(hull)
          }
          foxLined=true
          break
        }
        backdrop.position.set(courierBody.position.x+aheadX*.47,courierBody.position.y+.08,courierBody.position.z+aheadZ*.47)
        backdrop.quaternion.copy(camera.quaternion)
        footing.group.rotation.z=elapsed*.9
        aura.visible=surge>0&&(surge>1.5||Math.floor(elapsed*10)%2===0)
        // The overcharge glow sits behind the fox from the lens and low on the paving, never over the body.
        aura.position.set(courierBody.position.x+aheadX*.75,.3,courierBody.position.z+aheadZ*.75)
        aura.material.opacity=.24
        aura.scale.setScalar(1.7+.25*Math.sin(elapsed*12))
        flare.position.copy(courierBody.position).setY(1.4)
        flare.intensity*=Math.exp(-dt*7)
        let closest=9
        for(const [i,hunter] of pack.entries()){
          const target=world(hunter.cell),big=hunter===warden
          const body=hunter.object,move=hunter.motion,fromX=body.position.x,fromZ=body.position.z
          body.position.x+=(target.x-fromX)*Math.min(1,dt*14)
          body.position.z+=(target.z-fromZ)*Math.min(1,dt*14)
          const resting=hunter.rest>0||hunter.down,weak=vulnerable(hunter)
          const jolted=weak||(stunned>0&&!big)
          // Weight: the body gathers itself just before a step, stretches along its travel, noses down at speed,
          // banks into a corner and settles; a knocked-out one lies tipped on the floor.
          move.speed+=(Math.min(1,Math.hypot(body.position.x-fromX,body.position.z-fromZ)/(dt*4.5||1))-move.speed)*Math.min(1,dt*12)
          const wait=big?wardenWait:hunterWait
          const crouch=resting||jolted?0:T.MathUtils.smoothstep(.16-wait,0,.16)*(1-move.speed)
          body.position.y=(resting?.3:big?.78:.61)+Math.sin(elapsed*6+i)*(resting?.02:.11)-crouch*.07
          const dx=target.x-body.position.x,dz=target.z-body.position.z
          if(Math.hypot(dx,dz)>.01)move.heading=Math.atan2(dx,dz)
          const swing=Math.atan2(Math.sin(move.heading-move.yaw),Math.cos(move.heading-move.yaw))*Math.min(1,dt*13)
          move.yaw+=swing
          move.bank+=(T.MathUtils.clamp(-swing/(dt||1)*.05,-.45,.45)-move.bank)*Math.min(1,dt*9)
          body.rotation.set(resting?.3:.32*move.speed-.14*crouch,move.yaw,(jolted?Math.sin(elapsed*12)*.45:0)+move.bank+(resting?.55:0))
          // Feelers trail the body on a spring and droop when it is frightened.
          for(let left=Math.min(dt,.1);left>1e-6;left-=1/90){
            const h=Math.min(left,1/90)
            move.whip+=((-.95*move.speed-.5*crouch+(weak?.7:0)-move.bend)*120-move.whip*10)*h
            move.bend+=move.whip*h
          }
          const cast=hunter.cast,gap=steps(hunter.cell,player),hot=!resting&&!weak&&daze<=0&&gap<=3
          cast.feelers.rotation.set(move.bend+.07*Math.sin(elapsed*5+i),0,.12*Math.sin(elapsed*3.3+i*1.7))
          const snap=hot?.5+.5*Math.sin(elapsed*(gap<=1?24:11)+i):.12
          cast.claws.scale.x=1+.75*snap;cast.claws.rotation.x=.2-.45*snap
          const blink=(elapsed*.31+i*.37)%1<.035
          cast.iris.scale.set(weak?.09:.075,resting||blink?.01:weak?.092:hot?.05:.075,.03)
          cast.face.visible=!resting
          const side=(courierBody.position.x-body.position.x)*Math.cos(move.yaw)-(courierBody.position.z-body.position.z)*Math.sin(move.yaw)
          cast.face.position.set(T.MathUtils.clamp(side*.03,-.024,.024),hot?.085:weak?.13:.1,.325)
          cast.rotors.visible=!resting
          if(hunter.zap){hunter.zap.visible=stunned>0&&surge<=0&&!resting;hunter.zap.rotation.z=Math.floor(elapsed*14)*1.3+i}
          if(dangerous(hunter))closest=Math.min(closest,gap)
          const ending=weak&&Math.max(surge,big?0:stunned)<1.2&&Math.floor(elapsed*10)%2===0
          const coat=coats[hunter.kind],scared=weak&&!ending
          // Two beats a second from the pursuer's colour up to white heat, in step with a hard stripe on the outline.
          const beat=.5+.5*Math.sin(elapsed*13+i),white=scared?tone.setHex(coat.live).lerp(heat,.1+.42*beat).getHex():0
          const shade=resting?coat.dim:scared?coat.hot:coat.live
          const paint=resting?coat.rest:scared?white:coat.live
          hunter.halo.color.setHex(scared?coat.live:shade)
          hunter.sign.ink.color.setHex(shade);hunter.sign.fill.color.setHex(shade)
          hunter.sign.pool.color.setHex(shade);hunter.sign.pool.opacity=resting?.16:.36
          hunter.mast.light.color.setHex(scared?coat.live:shade);hunter.mast.lantern.color.setHex(shade)
          hunter.object.userData.aura.material.color.setHex(shade)
          if(!hunter.inked)outline(hunter)
          
          const lit=L.dark?1.9:1
          for(const skin of hunter.skins){
            const role=skin.userData.role
            tone.setHex(paint)
            if(role===1)tone.lerp(big?brassy:cream,resting?.35:.7)
            else if(role===2)tone.multiplyScalar(.42).lerp(plum,.3)
            skin.color.copy(tone)
            if(!skin.emissive)continue
            skin.emissive.setHex(paint)
            skin.emissiveIntensity=role===3?(resting?.25:scared?1+.6*beat:1.5):lit*(resting?.06:scared?.3+.25*beat:role===2?.08:.14)
          }
          // The headlamp points along the last step taken. Knocked out, it goes dark.
          const lamp=hunter.lamp
          lamp.group.visible=!resting&&!weak&&hunter.object.visible
          lamp.group.position.set(hunter.object.position.x,.05,hunter.object.position.z)
          lamp.group.rotation.y=move.heading
          lamp.group.scale.setScalar(big?1.35:1)
          lamp.cast.color.setHex(shade);lamp.arrow.color.setHex(shade)
          hunter.sign.group.position.set(hunter.object.position.x,.04,hunter.object.position.z)
          hunter.sign.group.rotation.z=resting?0:elapsed*(big?-.6:.9)+i
          hunter.sign.group.scale.setScalar(resting?.7:1+.06*Math.sin(elapsed*5+i))
          const girth=(big?1.08:1)*(resting?.62:weak?.84:1)*(1+.016*Math.sin(elapsed*2.6+i*2)),stretch=.16*move.speed-.12*crouch
          body.scale.set(girth*(1-.4*stretch),girth*(1-.5*stretch),girth*(1+stretch))
          hunter.object.visible=!resting||hunter.down||Math.floor(elapsed*8)%2===0
          // The marker follows the radar's rule: on a blacked-out floor a pursuer more than three tiles off is marked
          // only while part of it can be seen in the frame anyway.
          hunter.edge.show=!resting&&zoom<.3&&transit<=0
          hunter.edge.veiled=L.dark&&stunned<=0&&surge<=0&&gap>3
          hunter.mast.post.visible=!hunter.edge.away
          hunter.edge.near=T.MathUtils.clamp((7-gap)/4,0,1)*(.75+.25*Math.sin(elapsed*9))
          hunter.edge.paint.color.setHex(scared?white:coat.live)
        }
        refit(0)
        shake=Math.max(0,shake-dt*1.8)
        if(shake>0){
          camera.position.x+=Math.sin(elapsed*71)*shake*.16
          camera.position.y+=Math.sin(elapsed*93)*shake*.12
        }
        rotorMap.rotation=stunned>0?Math.floor(elapsed*9)*.7:elapsed*31
        // A near miss: a pursuer was on the next tile and is not any more, with no hit and no counter in between.
        if(closeWas<=1&&closest>=2&&damage===seenDamage&&counters===seenCounters&&invincible<=0&&transit<=0){
          shock(courierBody.position,0xffffff,1.1);burst(courierBody.position,0xeafcff,10,2.6,.5);bounce.v-=1.2
        }
        closeWas=closest;seenDamage=damage;seenCounters=counters
        for(const shaft of beams){
          if(!shaft.object.visible)continue
          // A collected core leaves a faint shaft for a quarter of a second: it is under a quarter opaque from the
          // first frame, so the fox standing in it stays the clearest thing on screen.
          shaft.age+=dt*4
          const rise=1-(1-Math.min(1,shaft.age))**3
          shaft.object.scale.set(1.1-.8*shaft.age,Math.min(2.4,shaft.height)*rise,1.1-.8*shaft.age)
          shaft.ink.opacity=.22*Math.max(0,1-shaft.age)**1.2
          if(shaft.age>=1)shaft.object.visible=false
        }
        if(scrapBusy){
          scrapBusy=false
          for(let i=0;i<scrapCount;i++){
            if(scrapLife[i]<=0)continue
            const k=3*i
            scrapLife[i]-=dt
            scrapSpeed[k+1]-=7*dt
            scrapAt[k]+=scrapSpeed[k]*dt;scrapAt[k+1]+=scrapSpeed[k+1]*dt;scrapAt[k+2]+=scrapSpeed[k+2]*dt
            if(scrapAt[k+1]<.07){scrapAt[k+1]=.07;scrapSpeed[k+1]*=-.42;scrapSpeed[k]*=.6;scrapSpeed[k+2]*=.6}
            const live=scrapLife[i]>0
            dummy.position.set(scrapAt[k],scrapAt[k+1],scrapAt[k+2])
            dummy.rotation.set(scrapLife[i]*9+i,scrapLife[i]*7,i)
            dummy.scale.setScalar(live?Math.min(1,scrapLife[i]*3)*(.7+.6*(i%3)/2):0)
            dummy.updateMatrix();scraps.setMatrixAt(i,dummy.matrix)
            scrapBusy=scrapBusy||live
          }
          scraps.instanceMatrix.needsUpdate=true
        }
        if(warden.on){
          plates.rotation.y=elapsed*(sprint?4:1.6)
          plates.children.forEach((plate,i)=>{plate.visible=i<warden.armor})
        }
        for(const parcel of parcels){
          parcel.object.rotation.y=elapsed*1.7
          parcel.object.position.y=.52+Math.sin(elapsed*4+parcel.cell)*.09
          parcel.pool.visible=parcel.object.visible;parcel.pool.position.set(parcel.object.position.x,.035,parcel.object.position.z)
        }
        for(const cell of cells){cell.pool.visible=cell.object.visible;cell.pool.position.set(cell.object.position.x,.035,cell.object.position.z)}
        hidden.pool.visible=hidden.object.visible;hidden.pool.position.set(hidden.object.position.x,.035,hidden.object.position.z)
        pools.gold.opacity=.5+.14*Math.sin(elapsed*4);pools.white.opacity=.55+.2*Math.sin(elapsed*6)
        for(const cell of cells){
          cell.object.rotation.set(elapsed*.9,elapsed*1.3,0)
          cell.object.position.y=.56+Math.sin(elapsed*3+cell.cell)*.07
        }
        hidden.object.rotation.set(elapsed*1.1,elapsed*.7,0)
        hidden.object.position.y=.5+Math.sin(elapsed*2.4)*.06
        L.gates.forEach((cell,i)=>{
          const barrier=barriers[i]
          const left=gateCycle-shutSpan()-(floorTime+i*gateLag)%gateCycle
          if(barrier.closed&&!barrier.slammed)burst(footAt.set(barrier.object.position.x,.5,barrier.object.position.z),0xff4b5f,12,1.7,1.1)
          barrier.slammed=barrier.closed
          barrier.height+=((barrier.closed?1:0)-barrier.height)*Math.min(1,dt*16)
          barrier.shut.scale.y=Math.max(.001,.5*barrier.height)
          barrier.shut.position.y=.04+.25*barrier.height
          barrier.shut.visible=barrier.height>.02
          // The sill flashes for the last 0.7 seconds before the gate shuts.
          barrier.sill.material=!barrier.closed&&left<.7&&Math.floor(elapsed*12)%2?amber:barrier.closed?red:cyan
        })
        urgent.visible=!!rush
        if(rush){
          urgent.position.copy(rush.object.position)
          urgent.quaternion.copy(camera.quaternion)
          urgent.scale.setScalar(1+.15*Math.sin(elapsed*9))
        }
        for(let i=0;i<sparkCount;i++){
          if(sparkLife[i]<=0)continue
          const k=3*i
          sparkLife[i]-=dt
          if(sparkLife[i]<=0){sparkAt[k+1]=-99;continue}
          sparkSpeed[k+1]-=4.6*dt
          sparkAt[k]+=sparkSpeed[k]*dt;sparkAt[k+1]+=sparkSpeed[k+1]*dt;sparkAt[k+2]+=sparkSpeed[k+2]*dt
          const fade=Math.exp(-dt*4.5)
          sparkTint[k]*=fade;sparkTint[k+1]*=fade;sparkTint[k+2]*=fade
        }
        sparkShape.attributes.position.needsUpdate=sparkShape.attributes.color.needsUpdate=true
        for(const wave of waves){
          if(!wave.object.visible)continue
          wave.age+=dt*4
          wave.object.scale.setScalar(.2+wave.reach*(1-(1-Math.min(1,wave.age))**2))
          wave.object.material.opacity=Math.max(0,.7*(1-wave.age))
          if(wave.age>=1)wave.object.visible=false
        }
        pulseRing.visible=stunned>0&&cooldown>chargeTime-.25
        pulseRing.scale.setScalar(.6+(chargeTime-cooldown)*4.4)
        fog.density+=((L.dark?.092:.048)-fog.density)*Math.min(1,dt*3)
        showRoute()
        const open=done()
        gate.scale.setScalar(open ? 1.25+.13*Math.sin(elapsed*9) : .85)
        gate.rotation.y=.35+(open?elapsed*1.4:0)
        beam.visible=open
        beam.scale.setScalar(1.6+.3*Math.sin(elapsed*7))
        drawMap?.({
          visible:!overview,rotation:viewAngle,layout:L,player,open,
          rush:rush?rush.cell:null,
          cores:parcels.filter(p=>p.live).map(p=>p.cell),
          power:cells.filter(c=>c.live).map(c=>c.cell),
          closed:L.gates.filter(closed),
          hunters:[0,1,2,3].map(i=>hunters[i].on?hunters[i]:null).concat(warden.on?warden:null).map(h=>h&&{
            cell:h.cell,big:h===warden,
            state:h.down||h.rest>0?'rest':vulnerable(h)?'blue':L.dark&&stunned<=0&&surge<=0&&steps(h.cell,player)>3?'hidden':stunned>0&&h!==warden?'blue':''
          })
        })
        const status=(level+1)+'F 核心 '+floorCores+'/'+L.parcelCells.length+'　命 '+lives+'　脈衝 '+(cooldown>0?Math.ceil(cooldown)+'s':'就緒')
        const hud=status+'·越牆 '+(vaultDelay>0?Math.ceil(vaultDelay)+'s':'就緒')+'　'+points+' 分'
        if(hud!==last){api.stats(hud);last=hud}
        // Beginners can respond one corridor step earlier, even on a slow frame.
        const exposed=invincible<=0&&grounded()&&transit<=0
        const near=h=>{
          const gap=steps(h.cell,player)
          if(gap<=1)return true
          return !difficulty&&gap===2&&compass.some(way=>{
            const through=neighbor(player,way)
            return L.open.has(through)&&[1,size].includes(Math.abs(through-h.cell))
          })
        }
        const danger=exposed&&hunters.some(h=>dangerous(h)&&near(h))
        const looming=exposed&&dangerous(warden)&&steps(warden.cell,player)<=2
        api.suggest?.(danger&&cooldown<=0?'pulse':'')
        const text=danger&&cooldown<=0?'追兵靠近，發動脈衝':
          looming?'總管逼近 · 脈衝無效，越牆或繞路':
          elapsed<noticeEnd?notice:
          transit>0?'前往 '+(level+1)+'F':
          sprint?(sprintLeft>0?(difficulty?'封鎖倒數 ':'衝刺獎金 ')+Math.ceil(sprintLeft)+'s · 衝向出口':'前往琥珀色出口'):
          open?'前往琥珀色出口':
          surge>0?'超載 '+Math.ceil(surge)+'s · 撞擊追兵加倍':
          rush?'青環急件 '+Math.ceil(rushUntil-elapsed)+'s · +'+Math.min(800,300+100*streak):
          chain?'連收 ×'+chain+' · '+Math.ceil(deadline-elapsed)+'s':
          !floorCores?'收集金色核心':''
        api.cue(text,(danger&&cooldown<=0)||looming)
      }
    }
    // Read-only telemetry for scripted routes and tests. Nothing here can change the run.
    scene.userData.shift={
      get level(){return level},get layout(){return L},get program(){return program},get player(){return player},
      get busy(){return transit>0},get heading(){return heading},
      get cores(){return parcels.filter(p=>p.live).map(p=>p.cell)},
      get rush(){return rush?rush.cell:null},
      get power(){return cells.filter(c=>c.live).map(c=>c.cell)},
      get secret(){return hidden.live?hidden.cell:null},
      get hunters(){return pack.map(h=>({cell:h.cell,kind:h.kind,danger:dangerous(h),weak:vulnerable(h),rest:h.rest>0||!!h.down}))},
      get pulse(){return cooldown<=0},get vault(){return vaultDelay<=0},get surge(){return Math.max(0,surge)},
      get stun(){return Math.max(0,stunned)},get chain(){return chain},get streak(){return streak},get safe(){return Math.max(0,invincible)},
      get sprint(){return sprint?sprintLeft:null},get lives(){return lives},get score(){return points},
      get armor(){return warden.on?warden.armor:0},get grounded(){return grounded()},
      get facts(){return facts(false)},
      closed:cell=>closed(cell),passable:cell=>passable(cell)
    }
    // Frame cost on an integrated GPU is all fragment work, so nothing is shaded more richly than it shows.
    // The far city and the apron are dim, fogged scenery: they are lit by the simple diffuse model, without the
    // reflection probe. No surface samples the shadow map itself; cast shadows are laid on the streets by the
    // catcher alone, which is where they were ever visible.
    {
      const cheap=new Map(),bare=new Set()
      for(const group of [city,scene.getObjectByName('Apron')])group.traverse(part=>{
        const from=part.material
        if(!part.isMesh||!from.isMeshStandardMaterial)return
        if(!cheap.has(from))cheap.set(from,new T.MeshLambertMaterial({color:from.color,map:from.map,emissive:from.emissive,emissiveMap:from.emissiveMap,emissiveIntensity:from.emissiveIntensity}))
        part.material=cheap.get(from)
      })
      scene.traverse(part=>{
        const ink=part.material
        if(!part.isMesh||!ink||!(ink.isMeshStandardMaterial||ink.isMeshLambertMaterial)||bare.has(ink))return
        bare.add(ink)
        const paint=ink.onBeforeCompile,key=ink.customProgramCacheKey
        ink.onBeforeCompile=function(shader,renderer){
          paint.call(this,shader,renderer)
          shader.fragmentShader='#undef USE_SHADOWMAP\n'+shader.fragmentShader;shader.vertexShader='#undef USE_SHADOWMAP\n'+shader.vertexShader
        }
        ink.customProgramCacheKey=function(){return 'bare:'+key.call(this)+paint.toString()}
        ink.needsUpdate=true
      })
    }
    return session
  }
}
