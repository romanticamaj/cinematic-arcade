import {anchor as photoAnchor} from '../arcade/portrait.js'
import {modeIndex,rhythmRules} from '../arcade/pace.js'
import {cloudBank,atmosphere, wetFloor, neon, alloy, glow, weld} from './cinema.js'
import {fit} from './models.js'
import {T, box, ring, mesh, random} from './stage.js'
import {sparks} from './sparks.js'
// A damped spring for the dancer's reach, leap and slump. Long frames are clamped so it cannot run away.
const spring=(s,goal,dt,k=190,c=12)=>{
 const h=Math.min(dt,.034)
 s.v+=((goal-s.x)*k-s.v*c)*h;s.x+=s.v*h
 return s.x
}
// Eight dance poses, one a beat: left arm, right arm, twist, dip, tilt.
const moves=[[1.9,.25,.4,0,.09],[.5,.5,0,-.13,0],[.25,1.9,-.4,0,-.09],[.5,.5,0,-.13,0],[1.6,1.6,0,.07,0],[1,.15,.55,-.06,.13],[.15,1,-.55,-.06,-.13],[1.25,1.25,0,-.17,0]]
const lead=2.25
const hitZ=2.7
const velocity=11.5
const lanes=[-2.15,0,2.15]
const colors=[0x68eeff,0xff9cdf,0xffd98c]
const beat=60/112
const opening=3
const phrases=[
 [0,1,2,1,0,2,1,2],[1,0,1,2,1,2,0,2],[0,2,1,0,2,1,2,0],[2,1,0,1,2,0,1,2]
]
// Every chart is cut from the same 112 BPM loop in 32-beat sections.
// Each section adds one idea: 長尾與雙環、雙押、滑軌、反拍、疾速安可。
export const programme={
 practice:[['主歌','跟著正拍'],['副歌','雙押登場 · 兩鍵同按'],['終章','長按接雙押']],
 arcade:[['主歌','長尾與雙環'],['副歌','雙押登場 · 兩鍵同按'],['間奏 SOLO','滑軌登場 · 按住再接'],['終章','全部一起來']],
 expert:[['主歌','半拍連打'],['副歌','長按中換手'],['間奏 SOLO','短滑軌連發'],['反拍橋段','踩在拍子之間'],['安可','疾速 · 三押收尾']]
}
function compose(mode){
 const notes=[],level=['practice','arcade','expert'].indexOf(mode)
 let groups=0
 const add=(b,lane,extra)=>{
   const note={lane,time:opening+b*beat,beat:b,section:Math.floor(b/32),...extra}
   notes.push(note)
   return note
 }
 const chord=(b,lanes,extra)=>{const pair=++groups;for(const lane of lanes)add(b,lane,{pair,...extra})}
 const slide=(b,from,to,span,extra)=>{
   const head=add(b,from,{hold:span-.5,...extra})
   head.slide=add(b+span,to,extra)
 }
 const kinds=programme[mode].map(([name])=>name)
 for(const [s,name] of kinds.entries())for(let p=0;p<4;p++){
   const base=s*32+p*8,odd=p%2,at=k=>base+k
   const a=odd?2:0,c=2-a
   if(name==='主歌')for(let k=0;k<8;k++){
     const i=p*8+k,lane=phrases[p][k]
     add(base+k,lane,k===7?{ring:true}:k===3?{hold:.76}:undefined)
     if(level===1&&i>=16&&k===6)add(base+k+.5,(lane+1)%3)
     if(level===2&&k%4===2)add(base+k+.5,(lane+1)%3)
   }
   if(name==='副歌'){
     const held=[1,0,1,2][p],free=[0,1,2].filter(l=>l!==held)
     chord(at(0),[0,2])
     add(at(1),1);add(at(2),a);add(at(3),c)
     add(at(4),held,{hold:2})
     if(level===2){add(at(5),free[0]);add(at(5.5),free[1])}
     add(at(6),free[odd])
     if(level)add(at(6.5),free[1-odd])
     add(at(7),odd?c:1,odd?{ring:true}:undefined)
   }
   if(name==='間奏 SOLO'&&level===1){
     slide(at(0),a,c,2)
     add(at(3),1);add(at(3.5),a)
     slide(at(4),c,a,2)
     add(at(6.5),1)
     if(p===3)chord(at(7),[0,2]);else add(at(7),c)
   }
   if(name==='間奏 SOLO'&&level===2){
     slide(at(0),a,c,1);add(at(1.5),1)
     slide(at(2),c,a,1);add(at(3.5),1)
     chord(at(4),[0,2]);add(at(5),1);add(at(5.5),a)
     slide(at(6),a,c,1);add(at(7.5),1)
   }
   if(name==='反拍橋段'){
     chord(at(0),[0,2])
     add(at(1),1);add(at(1.5),a);add(at(2.5),c);add(at(3.5),1)
     add(at(4),a,{hold:1.5});add(at(5),c)
     add(at(6),1);add(at(6.5),c)
     add(at(7),odd?a:c,odd?{ring:true}:undefined)
   }
   if(name==='終章'){
     chord(at(0),[0,2])
     add(at(1),1);add(at(2),a)
     if(level)add(at(2.5),1)
     add(at(3),c)
     if(level)slide(at(4),a,c,2)
     else{add(at(4),a,{hold:2});add(at(6),c)}
     if(level)add(at(6.5),1)
     if(p===3)chord(at(7),[0,2]);else add(at(7),a,{ring:true})
   }
   if(name==='安可'){
     const fast={fast:true}
     chord(at(0),[0,2],fast)
     add(at(.5),1,fast);add(at(1),a,fast);add(at(1.5),c,fast)
     slide(at(2),a,c,1,fast);add(at(3.5),1,fast)
     chord(at(4),[0,2],fast);add(at(4.5),1,fast)
     add(at(5),a,{hold:1,...fast});add(at(5.5),c,fast)
     add(at(6),1,fast);add(at(6.5),c,fast)
     if(p===3)chord(at(7),[0,1,2],fast);else add(at(7),a,fast)
   }
 }
 return notes.sort((x,y)=>x.time-y.time||x.lane-y.lane)
}
export const charts={practice:compose('practice'),arcade:compose('arcade'),expert:compose('expert')}
// The arcade chart keeps its old name for scripts that play the default run.
export const chart=charts.arcade
const modeNames=['practice','arcade','expert']

export const rhythm={
 title:'Cloudline',era:'2000 · 音樂節奏',theme:'#ffd59a',art:'rhythm',
 description:'讓星羽 LYRA 隨節拍展翼。主歌、副歌、間奏一段段加入長按、雙押與滑軌，把完美連成一串，點燃 FEVER 衝向終章。',
 guide:'用 D／F／J 或點左／中／右滑道，在音符抵達發光線時按下。中鍵切換上下軌，倒飛時左右完美命中多 80 分。長尾按到尾端得護盾，可抵銷一次漏拍。雙環同拍只選一個：金環完美加 180 分，青環補護盾。白色橫桿連著的是雙押，要同時按下。斜向光帶是滑軌：按住起點，滑到另一側再按終點。每 8 連擊加一倍，最高 4 倍。連續 PERFECT 會點亮頭上的星冠，每 4 個再加 0.25 倍。完美累積熱度，滿了自動進入 16 拍 FEVER，得分加倍，漏拍會提早熄滅。誤按斷連並扣 50 分。練習三段、街機四段、挑戰五段含疾速安可。命中數與準度都要達標。',
 keys:'D 左　F 中　J 右　 在音符抵達發光線時按下',
 buttons:[['lane0','左 · D'],['lane1','中 · F'],['lane2','右 · J']],
 medals:{practice:[4000,30000,90000],arcade:[6000,45000,130000],expert:[14000,80000,240000]},
 feats:[
  {id:'full-combo',name:'一氣呵成',hint:'街機或挑戰整首不漏任何一拍',test:(facts,run)=>run.won&&run.mode!=='practice'&&facts.hits===facts.total},
  {id:'fever-twice',name:'熱浪不退',hint:'一局點燃 FEVER 兩次以上',test:facts=>facts.fevers>=2},
  {id:'gold-rush',name:'金環獵人',hint:'整首的雙環全部選金環並完美命中',test:facts=>facts.rings>0&&facts.golds===facts.rings},
  {id:'rail-master',name:'滑軌大師',hint:'完成一局裡的每一條滑軌',test:facts=>facts.slideTotal>0&&facts.slides===facts.slideTotal},
  {id:'encore-s',name:'安可滿分',hint:'在挑戰難度拿到 S 評價',test:(facts,run)=>run.won&&run.mode==='expert'&&facts.rankS===true}
 ],
 create({scene,camera,api}){
  atmosphere(scene,'rhythm','cloudline');cloudBank(scene)
  // The key light follows the dancer's stage and its shadow frustum is kept tight around her.
  const coarse=typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches
  const key=scene.children.find(o=>o.isDirectionalLight&&o.castShadow)
  key.shadow.mapSize.set(coarse?512:1024,coarse?512:1024)
  key.shadow.bias=-.0006
  scene.add(key.target)
  let shadowSpan=0
  // Every hit throws its lane's colour across the rails, the stage and the dancer.
  const hitLamp=new T.PointLight(0xffd98c,0,10)
  hitLamp.position.set(0,.9,hitZ)
  scene.add(hitLamp)
  scene.fog=new T.FogExp2(0xf8aabb,.026)
  const pivot=new T.Vector3()
  const rim=alloy(0x9581b4),line=neon(0xffdfa5),pearl=alloy(0x514568,.67,.28),carbon=alloy(0x16152e)
  wetFloor(scene,new T.PlaneGeometry(7.1,58),0x0b0c25,0,-18)
  const city=new T.Group()
  scene.add(city)
  for(const x of [-3.5,-1.08,1.08,3.5]){
    box(city,rim,x,.025,-16,.085,.045,47)
    box(city,line,x,.052,-16,.018,.012,47)
  }
  box(city,carbon,0,.04,hitZ,6.95,.068,.59)
  const baseRail=neon(0xffdd5a,2.8)
  box(city,baseRail,0,.09,hitZ,7.3,.064,.34)
  // Ink keylines fore and aft, and a gold post at each end, so the bar reads as one solid stroke.
  const railEdge=new T.MeshBasicMaterial({color:0x07081a})
  for(const side of [-1,1]){
    box(city,railEdge,0,.1,hitZ+side*.21,7.4,.05,.075)
    box(city,railEdge,side*3.74,.14,hitZ,.2,.2,.62)
    box(city,baseRail,side*3.74,.2,hitZ,.12,.16,.5)
  }
  for(const x of lanes)for(const s of [-1,1])box(city,line,x+s*.87,.11,hitZ,.082,.05,.61)
  // Vivid lane inks: cyan, magenta and gold stay apart at phone size and against the navy deck.
  const vivid=[0x16ccff,0xff48b8,0xffbe26]
  const inks=vivid.map(color=>neon(color,1.12))
  const shades=vivid.map(color=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(.42)}))
  const keyline=new T.MeshBasicMaterial({color:0x07081a}),chalk=neon(0xfff8e4,1.15)
  // The top face of a note is a lighter tint of its lane colour: with the shade band below, a bevelled disc.
  const lights=vivid.map(color=>new T.MeshBasicMaterial({color:new T.Color(color).lerp(new T.Color(0xffffff),.16).multiplyScalar(1.12)}))
  // Notes keep their full colour at the far end of the deck instead of fading into the haze.
  for(const ink of [...inks,...shades,...lights,keyline,chalk])ink.fog=false
  const flare=glow(scene,0xffffff,.01,0,-9,0,0).material.map
  const wash=(color,opacity)=>new T.MeshBasicMaterial({color,map:flare,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})
  const flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  // The hit line is a lit bar: a white-hot core on the gold rail and a pool of light on the deck.
  const coreInk=neon(0xfff6d8,1.5)
  box(scene,coreInk,0,.124,hitZ,7.3,.012,.15).name='HitCore'
  const poolInk=wash(0xffc45a,.4)
  const pool=mesh(scene,flat,poolInk,0,.03,hitZ)
  pool.scale.set(9.4,1,1.7);pool.name='HitPool'
  // One receptor per lane, cut to the same footprint as a note so the target is unmistakable.
  const pill=(group,surface,y,h,half,r)=>{
    box(group,surface,0,y,0,half*2,h,r*2)
    for(const side of [-1,1])mesh(group,new T.CylinderGeometry(r,r,h,20),surface,side*half,y,0)
  }
  const socket=new T.Group()
  for(const side of [-1,1]){
    const arc=mesh(socket,new T.TorusGeometry(.66,.045,6,18,Math.PI),chalk,side*.36,0,0)
    arc.rotation.set(Math.PI/2,0,-side*Math.PI/2)
    box(socket,chalk,0,0,side*.66,.72,.09,.09)
    box(socket,chalk,side*.8,0,0,.05,.05,.36)
  }
  weld(socket)
  const socketGeo=socket.children[0].geometry
  const padGroup=new T.Group()
  pill(padGroup,chalk,0,.01,.36,.6)
  weld(padGroup)
  const padGeo=padGroup.children[0].geometry
  const beamGeo=new T.PlaneGeometry(1,1)
  const receptors=lanes.map((x,lane)=>{
    const dock=new T.Group()
    dock.name='Receptor'+lane
    scene.add(dock)
    dock.position.set(x,0,hitZ)
    const ringInk=neon(vivid[lane],1.05)
    mesh(dock,socketGeo,ringInk,0,.15,0)
    const padInk=new T.MeshBasicMaterial({color:vivid[lane],transparent:true,opacity:.2,depthWrite:false})
    mesh(dock,padGeo,padInk,0,.135,0)
    const flashInk=new T.MeshBasicMaterial({color:vivid[lane],transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false})
    const flash=mesh(dock,padGeo,flashInk,0,.17,0)
    const beamInk=wash(vivid[lane],0)
    const beam=mesh(dock,beamGeo,beamInk,0,.15,.02)
    beam.scale.set(.8,1.8,1)
    flash.visible=beam.visible=false
    return {dock,ringInk,padInk,flash,flashInk,beam,beamInk}
  })
  // Past the line the deck carries each lane's colour toward the player's thumbs.
  const apron=new T.Group()
  scene.add(apron)
  for(const [lane,x] of lanes.entries()){
    const dim=new T.MeshBasicMaterial({color:vivid[lane],transparent:true,opacity:.11,depthWrite:false})
    for(let i=0;i<4;i++)for(const side of [-1,1]){
      const stroke=box(apron,dim,x+side*.3,.02,hitZ+1.35+i*1.25,.72-.08*i,.02,.13)
      stroke.rotation.y=-side*.62
    }
    const sheen=mesh(apron,flat,wash(vivid[lane],.13),x,.016,hitZ+3.4)
    sheen.scale.set(2.6,1,8.6)
  }
  weld(apron)
  apron.name='Apron'
  // The deck near the hit line is a painted surface laid on the mirror: deep indigo with a wash of each
  // lane's colour that strengthens toward the bar, paper grain, pale seams and a cool light along both edges.
  // It fades out up the track, where the mirror takes over.
  {
    const w=96,h=192,px=new Uint8Array(w*h*4)
    let seed=211
    const rnd=()=>(seed=seed*16807%2147483647)/2147483647
    const tints=[[22,204,255],[255,72,184],[255,190,38]]
    for(let y=0;y<h;y++){
      // v runs from the foot of the frame (0) to the far end (1); the bar sits at 0.53.
      const v=y/(h-1),far=Math.min(1,(1-v)/.3),alpha=far*far*(3-2*far),near=Math.exp(-(((v-.275)/.12)**2)),streak=.9+.2*rnd()
      for(let x=0;x<w;x++){
        const u=x/(w-1),lane=Math.min(2,Math.floor(u*3)),inLane=u*3-lane,mid=1-Math.abs(inLane-.5)*2
        const tint=(.07+.13*near)*(.45+.55*mid),seam=Math.exp(-((Math.min(inLane,1-inLane)*26)**2)),edge=Math.exp(-((Math.min(u,1-u)*16)**2))
        const grain=(.86+.28*rnd())*streak
        const c=[20,20,54].map((base,k)=>Math.min(255,(base*(1-tint)+tints[lane][k]*tint+seam*26+edge*[30,80,120][k])*grain))
        px.set([c[0],c[1],c[2],Math.round(255*alpha)],4*(y*w+x))
      }
    }
    const paint=new T.DataTexture(px,w,h)
    paint.colorSpace=T.SRGBColorSpace;paint.magFilter=paint.minFilter=T.LinearFilter;paint.needsUpdate=true
    const calm=mesh(scene,new T.PlaneGeometry(6.96,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:paint,transparent:true,opacity:.94,depthWrite:false,fog:false}),0,.011,hitZ-9)
    calm.name='CalmDeck';calm.renderOrder=-2
  }
  const strips=Array.from({length:28},(_,i)=>box(scene,rim,0,.012,-36+i*1.55,6.98,.022,.035))
  // Life on the deck. A sheen of the sunset lies on the far half of the lanes and drifts toward the
  // player; a soft pulse of each lane's colour rides in on every beat and reaches the bar exactly on it;
  // runway studs along both edges chase toward the bar in time.
  const sheenMap=(()=>{
    const w=32,h=128,px=new Uint8Array(w*h*4)
    let seed=97
    const rnd=()=>(seed=seed*16807%2147483647)/2147483647
    const streak=Array.from({length:h},()=>.55+.45*rnd())
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const v=y/(h-1),band=.5+.5*Math.sin(v*40+x*.5)*streak[y]
      px.set([255,255,255,Math.round(255*streak[y]*(.45+.55*band)*(1-Math.abs(x-15.5)/22))],4*(y*w+x))
    }
    const map=new T.DataTexture(px,w,h)
    map.wrapT=T.RepeatWrapping;map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
    return map
  })()
  const sheenTint=new Float32Array(4*3)
  // Far edge first: rose at the horizon, nothing at the bar.
  ;[[1.7,.95,.75],[1.7,.95,.75],[.12,.05,.1],[.12,.05,.1]].forEach((c,i)=>sheenTint.set(c,i*3))
  const sheenGeo=new T.PlaneGeometry(6.9,44).rotateX(-Math.PI/2)
  sheenGeo.setAttribute('color',new T.BufferAttribute(sheenTint,3))
  const sheenInk=new T.MeshBasicMaterial({map:sheenMap,vertexColors:true,transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false,fog:false})
  const sheen=mesh(scene,sheenGeo,sheenInk,0,.014,hitZ-22.4)
  sheen.name='DeckSheen'
  const PULSES=12
  const lanePulse=new T.InstancedMesh(flat,new T.MeshBasicMaterial({map:flare,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,fog:false}),PULSES)
  lanePulse.frustumCulled=false;lanePulse.name='LanePulse'
  scene.add(lanePulse)
  const STUDS=56
  const studs=new T.InstancedMesh(new T.BoxGeometry(.16,.09,.52),new T.MeshBasicMaterial({color:0xffffff,fog:false}),STUDS)
  studs.frustumCulled=false;studs.name='EdgeLights'
  scene.add(studs)
  const stamp=new T.Object3D(),paint=new T.Color(),studCool=new T.Color(0x49dcff),studWarm=new T.Color(0xffc24a),laneTints=vivid.map(c=>new T.Color(c))
  for(let i=0;i<STUDS;i++)studs.setColorAt(i,paint.set(0xffffff))
  for(let i=0;i<PULSES;i++)lanePulse.setColorAt(i,paint.set(0xffffff))
  // Pooled motes and flat shock rings for every judgement. Nothing is created after the scene is built.
  const motes=sparks(scene,coarse?72:120,.26)
  motes.points.material.fog=false
  const ringGeo=new T.TorusGeometry(1,.03,6,48).rotateX(Math.PI/2)
  const shocks=Array.from({length:8},()=>{
    const m=mesh(scene,ringGeo,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false}),0,0,0)
    m.visible=false;m.name='Shock'
    return {m,life:0,span:1,wait:0,from:1,to:2,gain:1}
  })
  let shockIndex=0
  const spot=new T.Vector3()
  function shock(x,y,z,color,from,to,span=.4,gain=.8,wait=0){
    const r=shocks[shockIndex++%shocks.length]
    r.m.position.set(x,y,z);r.m.material.color.set(color)
    r.life=r.span=span;r.wait=wait;r.from=from;r.to=to;r.gain=gain
  }
  // The spotlight behind the far stage: a low sun with a ring of ticks that kicks on the beat.
  const sun=glow(scene,0xffe2a0,1,0,-9,0,0)
  sun.material.fog=false
  const dial=new T.Group()
  dial.name='StageDial'
  scene.add(dial)
  {
    const ink=neon(0xfff0c2,1.3)
    ink.fog=false;ink.transparent=true;ink.opacity=.85;ink.depthWrite=false
    ring(dial,ink,1,.012,0,0,0)
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12
      box(dial,ink,1.12*Math.cos(a),1.12*Math.sin(a),0,i%2?.1:.2,.022,.02).rotation.z=a
    }
    weld(dial)
    dial.children[0].castShadow=dial.children[0].receiveShadow=false
  }
  dial.visible=false
  // Hoops are painted solids with an ink keyline, not pale glass: plum on the shadow side, lit by the key and the rim light.
  const hoopSkin=new T.MeshStandardMaterial({color:0x7c6a9c,roughness:.5,metalness:.1,envMapIntensity:.4}),hoopInk=new T.MeshBasicMaterial({color:0x3d2f6b,side:T.BackSide})
  const portals=Array.from({length:6},(_,i)=>{
    const hoop=new T.Group()
    scene.add(hoop)
    ring(hoop,hoopSkin,5.45,.148,0,0,0)
    ring(hoop,hoopInk,5.45,.215,0,0,0)
    ring(hoop,rim,5.28,.034,0,0,0)
    for(let j=0;j<25;j++){
      const a=j*Math.PI/24
      box(hoop,carbon,5.45*Math.cos(a),5.45*Math.sin(a),0,.42,.09,.41).rotation.z=a
    }
    weld(hoop)
    for(const side of [-1,1])glow(hoop,colors[i%3],3,side*5,1.74,.2)
    return hoop
  })
  const rng=random(2780)
  const spireSkin=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.9,metalness:0,envMapIntensity:.25,fog:false}),spireCap=new T.MeshStandardMaterial({color:0x7a62a6,flatShading:true,roughness:.7,metalness:.1,envMapIntensity:.3})
  const spireFoot=new T.Color(0xe9a9bd),spireMid=new T.Color(0x8a66b8),spireTip=new T.Color(0xffe4c0)
  for(let i=0;i<36;i++){
    const x=(i%2?1:-1)*(7+rng()*23),z=-46+rng()*55,y=rng()*9-9,r=.3+rng()
    // No spire stands where the dancer's wide-screen stage is.
    if(x<0&&x>-17&&z>-15&&z<4)continue
    // Each spire is a faceted tower painted from a hazy foot through violet shadow to a sunlit cream tip,
    // with its shaded side baked in, and a dark cap and collar to give it an outline.
    const tower=new T.CylinderGeometry(r*.25,r,18,7,6)
    const at=tower.attributes.position,nor=tower.attributes.normal,tint=new Float32Array(at.count*3)
    for(let k=0;k<at.count;k++){
      const v=(at.getY(k)+9)/18,side=.58+.42*Math.max(0,-.7*nor.getX(k)+.6*nor.getZ(k)+.25)
      if(v<.45)paint.copy(spireFoot).lerp(spireMid,v/.45);else paint.copy(spireMid).lerp(spireTip,(v-.45)/.55)
      // Distance is painted in as well: the further a spire stands, the more of the cloud colour it takes.
      paint.multiplyScalar(side*(Math.round(v*6)%2?.9:1)).lerp(spireFoot,Math.min(.6,Math.max(0,(4-z)/70))).toArray(tint,k*3)
    }
    tower.setAttribute('color',new T.BufferAttribute(tint,3))
    mesh(city,tower,spireSkin,x,y-9,z)
    mesh(city,new T.ConeGeometry(r*.34,r*1.1+.5,7),spireCap,x,y+.1+(r*1.1+.5)/2,z)
    mesh(city,new T.CylinderGeometry(r*.36,r*.4,.3,7),spireCap,x,y-2.6,z)
    ring(city,line,r*.33,.035,x,y-1,z).rotation.x=Math.PI/2
    box(city,line,x,y,z,.029,1.8,.029)
  }
  weld(city)
  const runner=new T.Group()
  const hips=new T.Group()
  hips.name='LyraPivot'
  scene.add(hips)
  hips.add(runner)
  // Lyra never stands in a lane. A wide screen gives her a hover stage beside the hit line; a tall one
  // puts the stage on the apron in front of the bar, where no note is still in play. The tested pivot stays
  // on the rail: only her figure, halo, crown and bloom are carried across by `shift`.
  runner.position.set(0,-.68,-.45)
  const shift=new T.Vector3(),unturn=new T.Quaternion(),cast=new T.Object3D()
  let slim=0,tucked=0,trail=1,dressed=null
  const pose0=new T.Vector3(),turned=new T.Quaternion(),twist=new T.Euler()
  const BACK=.6
  // Reach of each arm toward a struck lane, the leap on a perfect and the slump after a miss.
  const reachL={x:0,v:0},reachR={x:0,v:0},leap={x:0,v:0},slump={x:0,v:0}
  let missLane=1,missAt=-9,struck=-9,struckLane=1
  // Her far stage sits deep in the haze, so the loaded figure gets its own unfogged copies of its materials.
  const clearOfHaze=part=>{
    if(!part.isMesh||!part.material.fog)return
    part.material=part.material.clone();part.material.fog=false
  }
  hips.add(cast)
  const podium=new T.Group()
  podium.name='LyraStage'
  scene.add(podium)
  mesh(podium,new T.CylinderGeometry(.66,.5,.07,28),pearl,0,-.045,0)
  mesh(podium,new T.CylinderGeometry(.5,.2,.1,28),carbon,0,-.13,0)
  ring(podium,line,.66,.022,0,-.01,0).rotation.x=Math.PI/2
  ring(podium,line,.36,.012,0,-.008,0).rotation.x=Math.PI/2
  weld(podium)
  glow(podium,0x68eaff,1.9,0,-.2,0,.5)
  // Her stage is part of the track: on a wide screen the hit bar runs on past its left post as a gold
  // outrigger and ends in a round lit platform; on a tall one she dances on the deck in front of the bar.
  podium.visible=false
  const wing=new T.Group()
  wing.name='LyraWing'
  scene.add(wing)
  const wingBeam=box(wing,baseRail,0,.09,0,1,.064,.22)
  const wingEdge=box(wing,railEdge,0,.07,0,1,.07,.36)
  const wingPad=new T.Group()
  wing.add(wingPad)
  mesh(wingPad,new T.CylinderGeometry(1,.86,.12,36),carbon,0,.02,0)
  mesh(wingPad,new T.CylinderGeometry(.78,.78,.03,36),new T.MeshStandardMaterial({color:0x2a2a5c,roughness:.6,metalness:.2}),0,.09,0)
  ring(wingPad,baseRail,1,.035,0,.085,0).rotation.x=Math.PI/2
  ring(wingPad,line,.62,.018,0,.108,0).rotation.x=Math.PI/2
  weld(wingPad)
  wingPad.children.forEach(m=>{m.castShadow=false})
  const footGlow=mesh(scene,flat,wash(0x68eaff,.3),0,.02,0)
  // A calm backing stands behind her wherever she dances: a deep indigo screen with a gilt rim, so her head
  // and scarf are read against one dark tone and never against the clouds.
  const screen=new T.Group();scene.add(screen)
  {
    const px=new Uint8Array(64*64*4)
    for(let k=0;k<4096;k++){
      const u=(k%64-31.5)/32,v=(Math.floor(k/64)-31.5)/32,r=Math.hypot(u,v),lit=.75+.25*Math.max(0,1-Math.hypot(u+.2,v-.3)*1.4)
      px.set([Math.round(30*lit+18),Math.round(26*lit+14),Math.round(84*lit+30),r<.985?235:0],4*k)
    }
    const paintMap=new T.DataTexture(px,64,64);paintMap.colorSpace=T.SRGBColorSpace;paintMap.magFilter=paintMap.minFilter=T.LinearFilter;paintMap.needsUpdate=true
    mesh(screen,new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:paintMap,transparent:true,depthWrite:false,fog:false}),0,0,0)
    ring(screen,new T.MeshBasicMaterial({color:new T.Color(0xffdd5a).multiplyScalar(1.3),fog:false}),1,.022,0,0,.01)
    ring(screen,new T.MeshBasicMaterial({color:0x07081a,fog:false}),1.035,.03,0,0,0)
    // The backing is kept out of the deck's mirror, so no pale disc is reflected across the lanes.
    screen.traverse(part=>part.layers.set(1));camera.layers.enable(1)
    screen.visible=false
  }
  const restInk=new T.Color(0x5a54b4)
  const reverseRail=new T.Group()
  scene.add(reverseRail)
  reverseRail.name='UpperRail'
  // The upper rail is a slim lit line, not a slab of glow: notes arriving under it stay readable.
  const tick=neon(0xffdd5a,1.25)
  tick.transparent=true;tick.depthWrite=false
  for(const x of lanes)for(const side of [-1,1]){
    box(reverseRail,tick,x+side*.87,2.18,hitZ,.05,.03,.34)
    box(reverseRail,tick,x+side*.705,2.18,hitZ,.3,.022,.06)
  }
  box(reverseRail,tick,0,2.23,hitZ,7.3,.035,.1)
  // No gantry: the line floats, with a small gilt cap at each end and a hair of ink under it for contrast on cloud.
  {
    const gilt=new T.MeshBasicMaterial({color:new T.Color(0xffdd5a).multiplyScalar(1.5)}),dark=new T.MeshBasicMaterial({color:0x07081a})
    box(reverseRail,dark,0,2.205,hitZ,7.3,.016,.1)
    for(const side of [-1,1])box(reverseRail,gilt,side*3.7,2.225,hitZ,.12,.09,.16)
  }
  weld(reverseRail)
  reverseRail.visible=false
  mesh(runner,new T.SphereGeometry(1,40,20),pearl,0,.27,0).scale.set(.52,.17,1.14)
  mesh(runner,new T.SphereGeometry(1,32,20),carbon,0,.38,-.18).scale.set(.27,.16,.61)
  for(const side of [-1,1]){
    const x=side*.47
    mesh(runner,new T.SphereGeometry(1,32,16),pearl,x,.27,.22).scale.set(.14,.145,.68)
    mesh(runner,new T.CylinderGeometry(.107,.152,.39,32),carbon,x,.26,.78).rotation.x=Math.PI/2
    ring(runner,line,.094,.025,x,.26,.98)
    box(runner,rim,x,.42,.48,.045,.28,.39).rotation.z=-side*.54
  }
  weld(runner)
  fit(runner,'LyraRun')
  // Her costume gives the slight racing figure some mass and a face that reads at a glance: a larger head with
  // ink eyes, blush and a silver cap of hair, puffed shoulders and a flared saffron skirt, all with an ink edge.
  const costume=new T.Group()
  {
    const tone=(geo,low,high)=>{
      geo.computeBoundingBox()
      const at=geo.attributes.position,lo=geo.boundingBox.min.y,span=geo.boundingBox.max.y-lo||1,col=new Float32Array(at.count*3),a=new T.Color(low),b=new T.Color(high),c=new T.Color()
      for(let k=0;k<at.count;k++){c.copy(a).lerp(b,(at.getY(k)-lo)/span);col.set([c.r,c.g,c.b],k*3)}
      geo.setAttribute('color',new T.BufferAttribute(col,3))
      return geo
    }
    const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:0,emissive:0xffffff,emissiveIntensity:.0,fog:false,side:T.DoubleSide})
    const flatPaint=new T.MeshBasicMaterial({vertexColors:true,fog:false})
    const ink=new T.MeshBasicMaterial({color:0x0b0c22,fog:false}),edge=new T.MeshBasicMaterial({color:0x0b0c22,side:T.BackSide,fog:false})
    const blush=new T.MeshBasicMaterial({color:0xff8a8a,fog:false})
    const head=new T.Group();head.position.set(0,1.3,-.43);costume.add(head)
    mesh(head,tone(new T.SphereGeometry(.2,20,14),0xe9b48a,0xffe6c8),flatPaint,0,0,0)
    mesh(head,new T.SphereGeometry(.2,16,12),edge,0,0,0).scale.setScalar(1.11)
    // Hair: a cap over the crown and the back of the head, and a fringe above the brow.
    const cap=mesh(head,tone(new T.SphereGeometry(.215,18,10,0,Math.PI*2,0,Math.PI*.56),0xb9bfe6,0xffffff),flatPaint,0,.012,.03);cap.rotation.x=.5
    const fringe=mesh(head,tone(new T.SphereGeometry(.212,14,6,0,Math.PI*2,0,Math.PI*.3),0xd8dcf6,0xffffff),flatPaint,0,.02,-.012);fringe.rotation.x=-.5
    for(const side of [-1,1]){
      mesh(head,new T.SphereGeometry(.034,10,8),ink,side*.078,.0,-.186).scale.set(1,1.45,.5)
      mesh(head,new T.SphereGeometry(.011,6,6),new T.MeshBasicMaterial({color:0xffffff,fog:false}),side*.078+.012,.02,-.202)
      mesh(head,new T.SphereGeometry(.036,8,6),blush,side*.125,-.06,-.158).scale.set(1,.6,.4)
    }
    const smile=mesh(head,new T.TorusGeometry(.034,.009,5,10,Math.PI),ink,0,-.07,-.19);smile.rotation.z=Math.PI
    // Shoulders and skirt.
    for(const side of [-1,1]){
      mesh(costume,tone(new T.SphereGeometry(.13,12,10),0x1c3a9c,0x4f7fe6),flatPaint,side*.26,1.04,-.24)
      mesh(costume,new T.SphereGeometry(.13,10,8),edge,side*.26,1.04,-.24).scale.setScalar(1.14)
    }
    const flare=tone(new T.CylinderGeometry(.19,.5,.36,14,1,true),0xffb640,0xff7410)
    const skirt=mesh(costume,flare,paint,.02,.6,.02);skirt.rotation.x=-.2
    const skirtEdge=mesh(costume,new T.CylinderGeometry(.21,.54,.4,14,1,true),edge,.02,.595,.02);skirtEdge.rotation.x=-.2
    mesh(costume,tone(new T.CylinderGeometry(.2,.2,.07,14),0xfff0c8,0xfff8e4),flatPaint,.02,.78,-.02).rotation.x=-.2
    const hem=mesh(costume,tone(new T.CylinderGeometry(.455,.505,.06,14,1,true),0xfff8e4,0xfff0c8),flatPaint,.02,.452,.05);hem.rotation.x=-.2;hem.material=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide})
    costume.traverse(part=>{if(part.isMesh){part.castShadow=false;part.receiveShadow=false}})
    paint.emissive.setHex(0xff8a1e);paint.emissiveIntensity=.25
  }
  runner.add(costume)
  const edgeLight=new T.PointLight(0x63eaff,1.1,2.6)
  edgeLight.position.set(-.78,.76,.44)
  runner.add(edgeLight)
  // Flowing cloth strips: the collar follows the shoulders. The free end
  // trails the turn and rises on the updraft, with a separate gold hem.
  const silk=new T.MeshStandardMaterial({fog:false,vertexColors:true,emissive:0xc74100,emissiveIntensity:.055,side:T.DoubleSide,roughness:.58})
  // The third strip is her hair: pale, shorter, tied at the crown and thrown about by every beat.
  const ribbons=[0,1,2].map(j=>{
    const geo=new T.PlaneGeometry(1,1,3,26)
    const colors=new Float32Array(geo.attributes.position.count*3)
    for(let k=0;k<colors.length/3;k++)new T.Color(j===2?(k%4===0?0xc9d2ff:0xf6f2ff):k%4===0?0xffcd7b:0xd95804).toArray(colors,k*3)
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    const strip=mesh(runner,geo,silk,0,0,0)
    strip.frustumCulled=false
    return geo
  })
  function wind(t,drift,spin,side,thud,sway){
    for(const [j,g] of ribbons.entries()){
      const hair=j===2
      for(let k=0;k<=26;k++){
        const u=k/26,phase=u*9-t*6+j
        let x=.05+u*(.63+.19*j-drift*u)+Math.sin(phase)*u*.18
        // Beside a phone's deck the sash streams behind her and to the outside, never back across the lanes.
        if(slim>0)x=T.MathUtils.lerp(x,side*Math.min(side*x*.5,.1),slim)
        if(hair)x=Math.sin(phase)*u*.1-(drift*.5+sway)*u*u
        const y=hair?1.46+.1*u*Math.sin(phase*.8)-u*u*(.42-.5*thud)-spin*u*u*.3:1.12+(.25-.25*j)*Math.sin(u*3)+u*.12*Math.sin(phase*.81)-spin*u*u*.39+.2*thud*u*u
        // Beside the bar she faces the lens, so sash and hair stream away behind her, never across her figure.
        const z=tucked?(hair?-.26+.8*trail*u:-.23+trail*(j?1.3:1.7)*u):hair?.02+.92*u:-.23+(j?1.65:2.13)*u
        if(tucked&&!hair)x*=.55
        for(let s=0;s<=3;s++){
          const w=[-1,-.84,.1,1][s]*(hair?.11*(1-.55*u):j?.065:.095)*(1+.26*Math.sin(phase))
          g.attributes.position.setXYZ(k*4+s,x+w*Math.cos(phase),y+w*Math.sin(phase),z-.28*w)
        }
      }
      g.attributes.position.needsUpdate=true;g.computeVertexNormals()
    }
  }
  // Leave a print where the note was struck until the skates arrive.
  const prints=lanes.map((x,i)=>{
    const ink=neon(colors[i],2)
    ink.transparent=true;ink.depthWrite=false;ink.side=T.DoubleSide
    const mark=mesh(scene,new T.RingGeometry(.56,.68,32),ink,x,0,hitZ)
    mark.rotation.x=-Math.PI/2;mark.name='Print'+i
    return {mark,at:-1,duration:0}
  })
  // Notes are drawn from small pools. The chart itself is plain data per difficulty.
  // Every kind has its own cut: a pill to tap, a hexagon with a socket to hold, a white-framed
  // pill for chords, an arrowhead that points down its slide and a diamond where the slide lands.
  const unseen=new T.MeshBasicMaterial({visible:false})
  const prism=(group,surface,sides,r,y,h,long,deep,x=0,turn=Math.PI/2)=>{
    const part=mesh(group,new T.CylinderGeometry(r,r,h,sides),surface,x,y,0)
    part.rotation.y=turn;part.scale.set(deep,1,long)
    return part
  }
  // Each cut is a dark footplate, a band of shade and a bright body, so the outline shows
  // from above and the lane colour still faces a low camera.
  const cuts={tap:new T.Group(),pair:new T.Group(),hold:new T.Group(),slide:new T.Group(),land:new T.Group()}
  for(const [kind,frame] of [['tap',keyline],['pair',chalk]]){
    pill(cuts[kind],frame,-.105,.05,.36,kind==='tap'?.67:.62)
    pill(cuts[kind],shades[0],-.055,.05,.36,kind==='tap'?.56:.5)
    pill(cuts[kind],inks[0],.06,.18,.36,kind==='tap'?.52:.46)
    pill(cuts[kind],lights[0],.158,.02,.36,kind==='tap'?.4:.34)
  }
  box(cuts.tap,chalk,0,.172,-.14,.62,.012,.11)
  for(const side of [-1,1])box(cuts.pair,chalk,side*.2,.172,0,.14,.012,.5)
  prism(cuts.hold,keyline,6,.64,-.105,.05,1.55,1)
  prism(cuts.hold,shades[0],6,.58,-.055,.05,1.55,1)
  prism(cuts.hold,inks[0],6,.54,.06,.18,1.55,1)
  prism(cuts.hold,lights[0],6,.42,.158,.02,1.55,1)
  prism(cuts.hold,chalk,20,.27,.172,.012,1,1)
  prism(cuts.hold,keyline,20,.16,.174,.014,1,1)
  prism(cuts.slide,keyline,3,.72,-.105,.05,1.8,1,-.325)
  prism(cuts.slide,shades[0],3,.64,-.055,.05,1.8,1,-.325)
  prism(cuts.slide,inks[0],3,.59,.06,.18,1.8,1,-.325)
  prism(cuts.slide,lights[0],3,.44,.158,.02,1.8,1,-.325)
  for(const side of [-1,1])box(cuts.slide,chalk,.02,.172,side*.14,.44,.012,.1).rotation.y=side*.66
  prism(cuts.land,keyline,4,.64,-.105,.05,1.5,.95)
  prism(cuts.land,shades[0],4,.57,-.055,.05,1.5,.95)
  prism(cuts.land,inks[0],4,.52,.06,.18,1.5,.95)
  prism(cuts.land,lights[0],4,.4,.158,.02,1.5,.95)
  prism(cuts.land,chalk,4,.2,.172,.012,1.5,.95)
  for(const cut of Object.values(cuts))weld(cut)
  const underInks=vivid.map(color=>wash(color,.3))
  // A bright outline in the note's footprint is drawn over everything, so a note passing behind Lyra still shows.
  const ghostInks=vivid.map(color=>new T.MeshBasicMaterial({color:new T.Color(color).lerp(new T.Color(0xffffff),.35),transparent:true,opacity:.78,depthTest:false,depthWrite:false,fog:false}))
  const blocks=lanes.map((x,lane)=>Array.from({length:8},()=>{
    const body=box(scene,unseen,x,.14,0,1.78,.27,.79)
    body.name='Beat';body.visible=false
    // Children are modelled in world units. Only the height follows the beat pulse.
    const art=new T.Group()
    art.scale.set(1/1.78,1/.27,1/.79)
    body.add(art)
    const forms={}
    for(const [kind,cut] of Object.entries(cuts)){
      const form=forms[kind]=cut.clone()
      for(const part of form.children)part.material=part.material===inks[0]?inks[lane]:part.material===shades[0]?shades[lane]:part.material===lights[0]?lights[lane]:part.material
      form.visible=false
      art.add(form)
    }
    const under=mesh(art,flat,underInks[lane],0,-.14,0)
    under.scale.set(3.3,1,2.5)
    mesh(art,socketGeo,ghostInks[lane],0,.1,0).renderOrder=6
    return {body,forms,kind:''}
  }))
  // Each phrase closes with one choice. Both markers share a single timing window.
  const cyan=neon(0x2ff5e0),gold=neon(0xffa51e,1.1)
  cyan.fog=gold.fog=false
  const gemGeo=new T.OctahedronGeometry(.17)
  const hoops=[0,1].map(()=>{
    const safe=ring(scene,cyan,.49,.1,0,0,0),prize=ring(scene,gold,.49,.1,0,0,0)
    safe.name='SafeRing';prize.name='GoldRing'
    // A dark keyline behind each hoop, a shield bar for the safe one and a jewel for the prize.
    for(const hoop of [safe,prize]){
      ring(hoop,keyline,.49,.135,0,0,-.03).scale.z=.3
      // Each hoop stands on a note-shaped plate in its own colour, so ring notes are drawn like every other note.
      const plate=new T.Group()
      pill(plate,keyline,-.105,.05,.3,.5)
      pill(plate,hoop.material,.0,.16,.3,.42)
      pill(plate,chalk,.085,.016,.3,.26)
      weld(plate);hoop.add(plate);hoop.userData.plate=plate
    }
    box(safe,chalk,0,0,0,.5,.1,.06)
    box(safe,chalk,0,0,0,.1,.5,.06)
    mesh(prize,gemGeo,chalk,0,0,0)
    return {safe,gold:prize}
  })
  const tails=lanes.map((x,lane)=>[0,1].map(()=>{
    const tail=box(scene,unseen,x,.115,0,1,1,1)
    tail.name='Tail'
    box(tail,keyline,0,-.07,0,1.08,.04,1)
    box(tail,inks[lane],0,.015,0,.8,.13,1)
    box(tail,chalk,0,.088,0,.13,.016,1)
    tail.userData.cap=box(tail,chalk,0,.02,-.5,1.34,.15,.1)
    return tail
  }))
  // A white bar ties notes that must be struck together. A slanted band is a slide.
  const pale=neon(0xfff6dc,1.6)
  const links=[0,1,2].map(()=>{
    const bar=box(scene,pale,0,0,0,1,.1,.26)
    bar.name='ChordBar'
    box(bar,keyline,0,-.35,0,1,1,1.7)
    return bar
  })
  const band=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.94,side:T.DoubleSide,depthWrite:false})
  const edges=[-.6,-.45,-.45,.45,.45,.6]
  const rails=[0,1,2].map(()=>{
    const geo=new T.PlaneGeometry(1,1,5,1)
    const tint=new Float32Array(36)
    for(let k=0;k<12;k++)new T.Color(k%6>1&&k%6<4?0xfff0b8:0x07081a).toArray(tint,k*3)
    geo.setAttribute('color',new T.BufferAttribute(tint,3))
    const strip=mesh(scene,geo,band,0,0,0)
    strip.name='SlideRail';strip.frustumCulled=false
    return {strip,geo}
  })
  const drawn=[...blocks.flat().map(b=>b.body),...hoops.flatMap(h=>[h.safe,h.gold]),...tails.flat(),...links,...rails.map(r=>r.strip)]
  // Section gates sweep down the lanes when the song changes gear.
  const gateInk=new T.MeshBasicMaterial({color:0xfff0b8,transparent:true,opacity:.8,depthWrite:false})
  const gate=ring(scene,gateInk,3.9,.06,0,1.2,0)
  gate.name='SectionGate';gate.scale.y=.42;gate.visible=false
  // Sparks fan out of the struck lane. Gold for a perfect, lane colour otherwise.
  const bursts=lanes.map((x,lane)=>{
    const fan=new T.Group()
    scene.add(fan)
    const ink=new T.MeshBasicMaterial({color:colors[lane],transparent:true,depthWrite:false,blending:T.AdditiveBlending})
    for(let i=0;i<10;i++){
      const a=Math.PI*(i+.5)/10
      box(fan,ink,Math.cos(a)*.62,Math.sin(a)*.62,0,.3,.035,.035).rotation.z=a
    }
    weld(fan)
    fan.name='HitBurst';fan.visible=false;fan.position.set(x,.2,hitZ)
    return {fan,ink,at:-1,perfect:false}
  })
  const exhaust=[-1,1].map(side=>{
    const flame=mesh(runner,new T.ConeGeometry(.079,1,16),new T.MeshBasicMaterial({
      color:0x77faff,transparent:true,opacity:.65,blending:T.AdditiveBlending,depthWrite:false
    }),side*.248,.111,.59)
    flame.rotation.x=-Math.PI/2
    return flame
  })
  const skates=[-1,1].map((side,i)=>{
    const foot=new T.Group()
    runner.add(foot)
    foot.position.set(side*.248,.124,side>0?.004:.476)
    foot.add(exhaust[i])
    glow(foot,0x68eaff,.85,0,.01,.15,.39)
    return foot
  })
  const limbs=[]
  function bindLimbs(){
    if(limbs.length||!runner.getObjectByName('LegL'))return
    for(const [i,suffix] of ['L','R'].entries()){
      const arm=runner.getObjectByName('Arm'+suffix),leg=runner.getObjectByName('Leg'+suffix)
      weld(arm);weld(leg)
      const foot=skates[i]
      foot.position.sub(leg.position)
      leg.add(foot)
      limbs.push({arm,leg,side:i?1:-1})
    }
  }
  // Curve the held ribbon out of the moving skate midpoint. The last
  // vertex follows the same clock and scrolling speed as the unheld tail.
  const ribbon=new T.PlaneGeometry(1,1,1,16)
  const link=mesh(scene,ribbon,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.78,depthWrite:false}),0,0,0)
  link.name='HeldRibbon';link.frustumCulled=false
  const anchor=new T.Vector3()
  const pace=note=>velocity*(note.fast?1.3:1)
  function drawHold(height){
    link.visible=!!hold
    if(!hold)return
    // The ribbon leaves the rail where the hold was struck. Lyra herself dances off the lanes.
    // On a tall screen it stays in its own lane, so a cut made mid-hold cannot drag it across the others.
    anchor.set(T.MathUtils.lerp(hips.position.x,lanes[hold.lane],slim),height,hitZ-.3)
    link.material.color.setHex(colors[hold.lane])
    const pos=ribbon.attributes.position
    for(let i=0;i<=16;i++){
      const u=i/16,k=ease(u*1.8),width=.08+.25*k
      const x=T.MathUtils.lerp(anchor.x,lanes[hold.lane],k)
      const y=T.MathUtils.lerp(anchor.y,height,k)
      const z=T.MathUtils.lerp(anchor.z,hitZ-(hold.end-time)*pace(hold),u)
      pos.setXYZ(i*2,x-width,y,z);pos.setXYZ(i*2+1,x+width,y,z)
    }
    pos.needsUpdate=true
  }
  const aura=glow(runner,0x50eeff,1.1,0,.08,.25)
  // Fever wraps Lyra in a warm bloom. The halo ring marks a banked shield,
  // and one gem lights above her for every step of the perfect streak.
  const blaze=glow(hips,0xffb14a,4.2,0,.3,-.5,0)
  blaze.name='FeverBloom'
  const ward=ring(hips,cyan,.74,.022,0,.1,0)
  ward.name='ShieldHalo';ward.rotation.x=Math.PI/2;ward.visible=false
  const gem=new T.OctahedronGeometry(.07)
  const crown=[0,1,2,3].map(i=>{
    const jewel=mesh(hips,gem,gold,(i-1.5)*.21,1.36+.05*Math.abs(i-1.5),0)
    jewel.name='CrownGem';jewel.visible=false
    return jewel
  })
  let startX,startFlip,turnAt,flipAt
  const ease=v=>T.MathUtils.smootherstep(v,0,1)
  const travel=()=>ease((time-turnAt)/.17)
  const laneX=()=>T.MathUtils.lerp(startX,lanes[lane],travel())
  const inversion=()=>T.MathUtils.lerp(startFlip,Number(ceiling),ease((time-flipAt)/.24))
  let ceiling=false,altitude=0,skyHits=0
  let time,lane,combo,best,score,hits,message,until,hold,perfects,shields
  let difficulty,required,total,grace,precise,early,late,mistakes,minimum
  let cues=[],plan,length,finale,section,banner,bannerUntil,gateAt
  let heat,burning,feverUntil,fevers,feverHits,flow,bestFlow,armed,misses
  let slides,slideTotal,doubles,pairTotal,sustains,holdTotal,golds,cyans,ringTotal,absorbed
  const accuracy=()=>Math.floor(hits*100/Math.max(1,hits+mistakes))
  const fever=()=>time<feverUntil
  const multiplier=()=>Math.min(4,1+Math.floor(combo/8))
  // Unbroken perfects add a quarter step every four, on top of the combo rate.
  const flair=()=>Math.min(4,Math.floor(flow/4))
  const rate=()=>multiplier()*(1+.25*flair())*(fever()?2:1)
  function cool(){
    if(!burning)return
    burning=false;feverUntil=Math.min(feverUntil,time);heat=0
    api.sound?.('fade')
  }
  function miss(text){
    api.sound?.(text==='MISS'&&shields?'absorb':'drop')
    if(text==='MISS'&&shields){shields=0;absorbed++;message='護盾吸收'}
    else{combo=0;flow=0;message=text;cool();if(!fever())heat=Math.max(0,heat-12)}
    // A dropped beat: the lane's socket goes red, grey motes fall from the bar and the dancer slumps.
    // An absorbed one bursts the shield into cyan rings instead.
    const y=ceiling?2.18:.2
    if(message==='護盾吸收'){
      shock(lanes[missLane],y,hitZ,0x2ff5e0,.4,.6,.4,.9);shock(lanes[missLane],y,hitZ,0x9ffff2,.3,.6,.35,.7,.08)
      motes.emit(spot.set(lanes[missLane],y,hitZ),0x7ffcf0,14,4,2,.6)
    }else{
      missAt=time;slump.v=8
      motes.emit(spot.set(lanes[missLane],y,hitZ),0xff6a5a,8,2,0,.5)
      shock(lanes[missLane],y,hitZ,0xff4a3a,.6,.5,.3,.8)
    }
    until=time+.31
  }
  function reset(){
    difficulty=modeIndex(api.mode)
    required=rhythmRules[difficulty].hits
    minimum=rhythmRules[difficulty].accuracy
    grace=[.21,.165,.117][difficulty]
    precise=[.104,.076,.055][difficulty]
    early=late=mistakes=misses=absorbed=0
    ceiling=false;altitude=skyHits=0;hold=armed=null;perfects=shields=0;time=0;lane=1;combo=best=score=hits=0;message='';until=0
    heat=feverUntil=fevers=feverHits=flow=bestFlow=0;burning=false
    slides=doubles=sustains=golds=cyans=0
    plan=programme[modeNames[difficulty]]
    length=plan.length*32
    section=-1;banner='';bannerUntil=0;gateAt=-9
    const source=charts[modeNames[difficulty]]
    cues=source.map(note=>({...note,done:false,hit:false}))
    for(const [i,note] of source.entries()){
      const cue=cues[i]
      if(note.slide){cue.slide=cues[source.indexOf(note.slide)];cue.slide.from=cue}
      if(note.hold)cue.end=cue.time+note.hold*beat
      if(note.ring)cue.alternate=note.lane===0?2:0
    }
    total=cues.length
    finale=cues.at(-1).time
    slideTotal=cues.filter(note=>note.slide).length
    holdTotal=cues.filter(note=>note.hold&&!note.slide).length
    ringTotal=cues.filter(note=>note.ring).length
    pairTotal=new Set(cues.filter(note=>note.pair).map(note=>note.pair)).size
    startX=startFlip=0;turnAt=flipAt=-1
    hips.position.set(0,.81,hitZ-.2)
    hips.rotation.set(0,0,0)
    reverseRail.visible=link.visible=gate.visible=ward.visible=false
    blaze.material.opacity=0
    for(const object of drawn)object.visible=false
    for(const jewel of crown)jewel.visible=false
    for(const burst of bursts){burst.at=-1;burst.fan.visible=false}
    for(const print of prints){print.at=-1;print.mark.visible=false}
    motes.reset()
    for(const r of shocks){r.life=0;r.m.visible=false}
    shockIndex=0;missLane=1;missAt=struck=-9;struckLane=1
    for(const s of [reachL,reachR,leap,slump])s.x=s.v=0
  }
  reset()
  function press(action){
    if(!action.startsWith('lane'))return
    time=api.clock?.()??time

    const requested=Number(action.at(-1))
    let closest
    for(const note of cues){
      if((note.lane===requested||note.alternate===requested)&&!note.done&&Math.abs(note.time-time)<=grace&&
        (!closest||Math.abs(note.time-time)<Math.abs(closest.time-time)))closest=note
    }
    if(!closest){
      if(time<opening-grace)api.feedback?.('等光環到線',Math.min(.6,opening-grace-time))
      if(time>=opening-grace&&time<finale+grace){
        mistakes++;missLane=requested
        score=Math.max(0,score-50)
        miss('錯拍 −50 · 準度 '+accuracy()+'%')
      }
      return
    }
    // Retarget from the current pose, including overlapping half-beats.
    startX=laneX();turnAt=time;lane=requested
    if(lane===1){api.sound?.('flip');startFlip=inversion();flipAt=time;ceiling=!ceiling}
    const print=prints[lane]
    print.at=time;print.duration=lane===1?.24:.17
    print.mark.position.y=ceiling?2.14:.164
    const perfect=Math.abs(closest.time-time)<precise
    closest.done=closest.hit=true;combo++;hits++;best=Math.max(best,combo)
    flow=perfect?flow+1:0;bestFlow=Math.max(bestFlow,flow)
    if(fever())feverHits++
    score+=Math.round((perfect?100:65)*rate())
    if(combo>=3)api.learn?.()
    if(perfect)perfects++
    if(ceiling&&lane!==1&&perfect){score+=80;skyHits++}
    if(!perfect){if(time<closest.time)early++;else late++}
    message=perfect?(flow>=4?'PERFECT ×'+flow:'PERFECT'):time<closest.time?'GOOD · 偏早':'GOOD · 偏晚';until=time+.41
    const burst=bursts[lane]
    burst.at=time;burst.perfect=perfect
    // The dancer answers every hit: an arm thrown toward the struck lane, a leap on a perfect.
    struck=time;struckLane=lane
    if(lane<2)reachL.v=lane?6:10
    if(lane>0)reachR.v=lane<2?6:10
    leap.v=perfect?5:2.5
    const fxY=ceiling?2.1:.3
    motes.emit(spot.set(lanes[lane],fxY-.1,hitZ+.85),perfect?0xffd76a:vivid[lane],perfect?6:3,1.5,ceiling?-1:.3,.34)
    if(perfect)shock(lanes[lane],fxY-.1,hitZ,0xffe9a8,.5,.6,.28,.7)
    if(closest.ring){
      if(lane===closest.alternate){
        api.sound?.('protect');shields=1;cyans++;message='青環 · 護盾'
        // The cyan ring closes round the lane as a shield.
        shock(lanes[lane],fxY,hitZ,0x2ff5e0,.6,.6,.4,.9);shock(lanes[lane],fxY,hitZ,0x9ffff2,.6,.45,.4,.7,.08)
      }else if(perfect){
        score+=180;golds++;message='金環 +180'
        // The gold ring pays out in a fountain of coins.
        motes.emit(spot,0xffc23a,10,1.8,.5,.45)
        shock(lanes[lane],fxY,hitZ,0xffc23a,.5,.6,.4,.9)
      }
    }
    if(closest.pair){
      const mates=cues.filter(note=>note.pair===closest.pair)
      if(mates.every(note=>note.hit)){
        const bonus=Math.round(60*mates.length*rate())
        score+=bonus;doubles++;message=(mates.length>2?'三押 +':'雙押 +')+bonus
        // A chord struck together: a white ring on each pad it spans, never one across the lanes.
        for(const mate of mates){
          shock(lanes[mate.lane],fxY,hitZ,0xfff6dc,.55,.6,.3,.7)
          motes.emit(spot.set(lanes[mate.lane],fxY-.1,hitZ+.85),0xfff6dc,3,1.5,.3,.34)
        }
        api.sound?.('collect')
      }
    }
    if(closest.from&&armed===closest){
      const bonus=Math.round(150*rate())
      score+=bonus;slides++;armed=null;message='滑軌 +'+bonus
      // A finished slide leaves a comet of motes from the lane it began in to the one it landed in.
      for(let k=0;k<6;k++)motes.emit(spot.set(T.MathUtils.lerp(lanes[closest.from.lane],lanes[lane],k/5),fxY-.1,hitZ+.6+.08*k),0xfff0b8,2,1.2,.3,.4)
      shock(lanes[lane],fxY,hitZ,0xfff0b8,.4,.6,.35,.9)
      api.sound?.('relay')
    }
    if(!fever()){
      heat=Math.min(100,heat+(perfect?3:1))
      if(heat>=100){
        feverUntil=time+16*beat;burning=true;fevers++;message='FEVER ×2';until=time+.9
        // Fever ignites at the two posts of the bar: gold rings and sparks there, nothing across the lanes.
        leap.v=11
        for(const side of [-1,1])for(let k=0;k<2;k++)shock(side*3.74,fxY,hitZ,k?0xfff0c2:0xffb14a,.25,.6,.5,.9,k*.12)
        for(const side of [-1,1])motes.emit(spot.set(side*3.6,fxY,hitZ),0xffb14a,16,4,7,.9)
        api.sound?.('gate')
      }
    }
    if(combo%8===0){
      // A multiplier step sparks at both posts of the bar.
      api.sound?.('combo')
      for(const side of [-1,1]){shock(side*3.74,fxY,hitZ,0xffffff,.25,.6,.3,.8);motes.emit(spot.set(side*3.74,fxY,hitZ),0xfff6dc,5,2,4,.4)}
    }
    if(closest.end){api.sound?.('hold');hold=closest;message=closest.slide?'按住 · 滑向另一側':'按住';until=hold.end}
    api.sound?.(perfect?'exact':'good',(lane-1)*.72,[1,1.25,1.5][lane])
  }
  function finish(){
    const passed=hits>=required&&accuracy()>=minimum
    const rankS=hits===total&&perfects>=total*.85
    const grade=rankS?'S':hits>=total*.88&&best>=24?'A':hits>=total*.7?'B':'C'
    const advice=mistakes>6?'先認滑道，再按鍵':early>late?'下一輪晚一點按':late>early?'下一輪早一點按':'看準光環抵線'
    const reason=hits<required?'再試一次，還差 '+(required-hits)+' 拍':'準度未達 '+minimum+'%'
    // A cleared song ends in fireworks over the far end of the track.
    if(passed){
      leap.v=12
      for(let k=0;k<5;k++)motes.emit(spot.set((k-2)*3.2,5+1.5*(k%2),hitZ-14-2*(k%3)),[0xffd76a,0xff9cdf,0x68eeff][k%3],16,6,2,1.1)
    }
    api.finish(passed?'滑道完成 · '+grade:reason,
      '命中 '+hits+'/'+total+' · 準度 '+accuracy()+'% · 完美 '+perfects+' · 最長連擊 '+best+' · '+(passed?'FEVER '+fevers+' 次 · 反軌完美 '+skyHits:advice),score,passed,
      {sections:plan.length,hits,total,perfects,accuracy:accuracy(),maxCombo:best,maxFlow:bestFlow,misses,mistakes,absorbed,
       fevers,feverHits,slides,slideTotal,doubles,pairTotal,holds:sustains,holdTotal,golds,cyans,rings:ringTotal,skyHits,
       rankS:passed&&rankS,perfect:passed&&perfects===total,time:Math.round(time*10)/10})
  }
  function update(dt,active,held,clock){
    if(active)time=clock
    bindLimbs()
    motes.update(dt)
    for(const r of shocks){
      if(r.life<=0){r.m.visible=false;continue}
      if(r.wait>0){r.wait-=dt;continue}
      r.life-=dt
      const t=1-Math.max(0,r.life)/r.span
      r.m.visible=r.life>0
      r.m.scale.setScalar(r.from+(r.to-r.from)*(1-(1-t)*(1-t)))
      r.m.material.opacity=r.gain*(1-t)
    }
    const flip=inversion(),sweep=Math.sin(flip*Math.PI)
    const turn=4*travel()*(1-travel())
    const direction=(lanes[lane]-startX)/4.3
    const lean=direction*turn
    const spin=ceiling?sweep:-sweep
    const phase=(time-opening)*Math.PI/beat
    const glide=Math.sin(phase)
    const facing=Math.cos(flip*Math.PI)
    const railY=T.MathUtils.lerp(.125,2.18,flip)
    const hot=fever()?Math.min(1,(time-(feverUntil-16*beat))*5,(feverUntil-time)*3):0
    altitude=flip*1.5
    tick.opacity=.8*ease((flip-.75)*4)
    reverseRail.visible=tick.opacity>0
    baseRail.color.setHex(0xffdd5a).multiplyScalar(2.8).lerp(restInk,.85*flip)
    for(const {mark,at,duration} of prints){
      const age=time-at
      mark.visible=at>=0&&age<duration+.1
      if(!mark.visible)continue
      mark.scale.setScalar(.9-.36*ease(age/duration)+.2*ease((age-duration)/.1))
      mark.material.opacity=1-ease((age-duration)/.1)
    }
    for(const [i,burst] of bursts.entries()){
      const age=time-burst.at
      burst.fan.visible=burst.at>=0&&age<.26
      if(!burst.fan.visible)continue
      // The fan lies flat and opens toward the lens: sparks spread below the strike line, never up the lane.
      burst.fan.position.set(lanes[i],railY+.04*facing,hitZ+.12)
      burst.fan.rotation.set(Math.PI/2,0,0)
      burst.fan.scale.setScalar(.5+age*(burst.perfect?2.2:1.7))
      burst.ink.color.setHex(burst.perfect?0xffd76a:colors[i])
      burst.ink.opacity=1-age/.26
    }
    coreInk.color.setHex(0xfff6d8).multiplyScalar(1.5-1.3*flip)
    poolInk.opacity=(.3+.1*Math.cos(phase*2))*(1-.8*flip)
    for(const [i,dock] of receptors.entries()){
      const age=time-bursts[i].at,lit=bursts[i].at>=0&&age<.24
      dock.dock.position.y=railY-.125
      dock.flash.visible=lit;dock.beam.visible=false
      dock.ringInk.color.setHex(lit&&bursts[i].perfect?0xffe27a:vivid[i]).multiplyScalar(lit?2-age*4:1.05)
      if(i===missLane&&time-missAt<.3&&time>=missAt)dock.ringInk.color.setHex(0xff4a3a).multiplyScalar(1.6-3*(time-missAt))
      dock.dock.scale.setScalar(lit?1+.16*(1-age/.24):1)
      if(!lit)continue
      // The hit flash is a brief tint on the socket, thin enough that the next note shows through it.
      dock.flashInk.opacity=.2*(1-age/.24)
      dock.beamInk.opacity=.22*(1-age/.24)
      dock.beam.scale.y=1.8+age*3
    }
    const bank=(.26*lean+.041*glide)*facing
    hips.rotation.set(0,-.17*lean-.065*glide,Math.PI*flip-bank,'YXZ')
    // The figure turns about its hips. Lift the inner skate during a cut
    // and clear the lower rail with the outside blade throughout the roll.
    const lift=.30*Math.abs(bank)+.06*turn+.11*sweep
    hips.position.set(laneX(),railY+(.676+lift)*facing+.16*sweep,hitZ-.2)
    // The dance: a pose struck on every beat and eased into over the first third of it, a thud that
    // squashes her on the beat, and springs for the reach, the leap and the slump.
    const count=(time-opening)/beat,step=Math.floor(count),into=count-step,snap=1-(1-Math.min(1,into/.32))**3
    const was=moves[((step-1)%8+8)%8],now=moves[(step%8+8)%8],vigour=1+.3*hot,thud=Math.exp(-9*into)
    const pose=i=>T.MathUtils.lerp(was[i],now[i],snap)
    spring(reachL,0,dt);spring(reachR,0,dt);spring(leap,0,dt,150,9);spring(slump,0,dt,90,9)
    for(const {arm,leg,side} of limbs){
      const push=Math.max(0,side*(glide*.37-lean*facing))
      const raise=Math.max(0,pose(side<0?0:1)*vigour+1.2*(side<0?reachL.x:reachR.x)-.6*slump.x)
      arm.rotation.z=side*(.12*Math.cos(phase)+.57*sweep+raise)-lean*facing*.52
      arm.rotation.y=side*(.33*glide+.35*turn)
      arm.rotation.x=-.25*raise*Math.sin(phase*.5)
      leg.rotation.z=side*(.33*push+.19*sweep+.1*thud)
      leg.rotation.x=-side*.14*push+(step%2?side:-side)*.22*thud
    }
    wind(time,1.63*direction*facing*Math.sin(Math.PI*ease((time-turnAt)/.34)),spin,facing<0?-1:1,thud,pose(2)*(1-snap)*2)
    // How much of the hit line the lens can see decides where the stage stands.
    const sight=Math.tan(camera.fov*Math.PI/360)*camera.aspect/camera.zoom*Math.hypot(camera.position.y-.34,camera.position.z-hitZ)
    const beside=sight>=5.45
    slim=T.MathUtils.clamp((1-camera.aspect)/.38,0,1)
    tucked=1
    let grown,baseX,baseZ,baseY=.125
    if(beside){
      // A wide screen has open sky left of the deck, and more of it a little way up the track. She dances there on
      // a balcony joined to the deck's edge, grown to fill that sky with her arms out and wholly inside the frame.
      const halfH=Math.tan(camera.fov*Math.PI/360)/camera.zoom*Math.hypot(camera.position.y-.34,camera.position.z-hitZ+BACK)
      grown=T.MathUtils.clamp(.74*halfH/1.95,1.1,2.2)
      baseX=-(3.86+.66*grown)+hips.position.x*.06;baseZ=hitZ-BACK;trail=1
    }else{
      // A tall screen has no sky beside the deck and every lane below the bar is in play. Its spare room is the
      // sky over the far end of the track: she dances there on a floating platform, as tall as that sky allows.
      baseZ=hitZ-37;baseY=3.2
      const reach=Math.hypot(camera.position.y-baseY,camera.position.z-baseZ)
      grown=T.MathUtils.clamp(.155*2*reach*Math.tan(camera.fov*Math.PI/360)/camera.zoom/1.95,1.22,7)
      baseY=1.4+.5*grown;baseX=hips.position.x*.2*grown;trail=.5
    }
    podium.position.set(baseX,baseY,baseZ)
    wingBeam.visible=wingEdge.visible=beside
    wing.position.set(baseX,baseY-.125,baseZ)
    if(beside){
      const span=-3.5-baseX
      wingBeam.position.x=wingEdge.position.x=span/2;wingBeam.scale.x=wingEdge.scale.x=span
    }
    wingPad.scale.set(.62*grown,beside?1:grown,.62*grown)
    screen.position.set(baseX,baseY+1.02*grown,baseZ-.9*grown)
    screen.scale.set(1.5*grown,1.32*grown,1)
    screen.rotation.y=Math.atan2(camera.position.x-screen.position.x,camera.position.z-screen.position.z)
    footGlow.position.set(baseX,baseY-.1,baseZ);footGlow.scale.set(2.2*grown,1,2.2*grown)
    footGlow.material.opacity=.22+.12*thud+.2*hot
    dial.visible=false;sun.material.opacity=0
    // Key light and shadow follow her; the frustum is refitted only when she changes size.
    key.target.position.set(baseX,baseY+.8*grown,baseZ)
    key.position.copy(key.target.position).add(spot.set(-5,8,4).multiplyScalar(.6+.5*grown))
    if(Math.abs(grown-shadowSpan)>.05){
      shadowSpan=grown
      const half=1.9*grown
      Object.assign(key.shadow.camera,{left:-half,right:half,top:half,bottom:-half,near:.5,far:(.6+.5*grown)*21})
      key.shadow.camera.updateProjectionMatrix()
    }
    edgeLight.distance=2.6*grown;edgeLight.intensity=1.1*grown*grown
    const flashAge=time-struck
    hitLamp.color.setHex(vivid[struckLane])
    hitLamp.position.y=railY+.8*facing
    hitLamp.intensity=flashAge>=0&&flashAge<.3?46*(1-flashAge/.3):0
    ward.scale.setScalar(Math.max(1,grown/1.22))
    // The tested pivot rolls over with the rail; her figure does not. She stays on her feet on her own stage and
    // answers each change of rail with a pirouette, so she is never seen hanging upside down.
    unturn.copy(hips.quaternion).invert()
    pose0.set(baseX,baseY,baseZ).sub(hips.position)
    const put=(o,dx,dy,dz)=>o.position.set(pose0.x+dx,pose0.y+dy,pose0.z+dz).applyQuaternion(unturn)
    runner.scale.set(grown*(1+.05*thud),grown*(1-.07*thud+.07*leap.x),grown*(1+.05*thud))
    runner.quaternion.copy(unturn).multiply(turned.setFromEuler(twist.set(.4*slump.x,Math.PI+pose(2)*vigour+2*Math.PI*ease(flip),pose(4)+.06*Math.sin(phase*.5))))
    const kit=runner.children[runner.children.length-1]
    if(kit!==dressed&&!kit.isMesh&&!kit.isLight){dressed=kit;kit.traverse(clearOfHaze)}
    put(runner,0,grown*(pose(3)-.05*thud+.2*Math.max(0,leap.x)),0)
    put(cast,0,.68,.45);cast.quaternion.copy(unturn);cast.scale.setScalar(grown)
    put(blaze,0,.98*grown,-.3)
    put(ward,0,.8*grown,0);ward.quaternion.copy(unturn).multiply(turned.setFromEuler(twist.set(Math.PI/2,0,time*2.4)))
    for(let i=0;i<crown.length;i++)put(crown[i],(i-1.5)*.17*grown,(1.95+.04*Math.abs(i-1.5))*grown,0)
    pivot.set(hips.position.x*.08,.34+altitude*.75,camera.aspect<1?-6.6:-9.2)
    let eyeY=4.33,eyeZ=Math.max(11.2,3+7.6/camera.aspect)
    if(camera.aspect<1){
      // A tall screen looks down more steeply from the same distance, so the lanes keep
      // their width while the deck runs off the bottom edge instead of ending in open sky.
      // The aim holds the hit line 42% below centre, clear of the touch keys.
      const tall=T.MathUtils.clamp((1-camera.aspect)/.38,0,1)
      const reach=Math.hypot(5.4,eyeZ-hitZ)
      eyeY=5.4+3.6*tall
      const back=Math.sqrt(reach*reach-eyeY*eyeY)
      eyeZ=hitZ+back
      pivot.z=eyeZ-(eyeY-.34)/Math.tan(Math.atan2(eyeY,back)-Math.atan(.42*Math.tan(camera.fov*Math.PI/360)))
    }
    camera.position.set(hips.position.x*.24,eyeY-.16*hot,eyeZ-.5*hot)
    camera.lookAt(pivot)
    if(!active)return
    for(const flame of exhaust){
      // Beside the bar the skate jets are kept short, so they never streak out of the frame.
      flame.scale.y=(.19*multiplier()+(hold ? .49 : 0)+.5*hot+.06*Math.sin(time*45))*(tucked?.3:1)
      flame.position.set(0,0,.12+flame.scale.y/2)
    }
    aura.material.opacity=.11*multiplier()+.09*Math.cos(phase*2)
    blaze.material.opacity=hot*(.34+.12*Math.cos(phase*2))
    ward.visible=shields>0
    crown.forEach((jewel,i)=>{
      jewel.visible=i<flair()
      jewel.rotation.y=time*3+i
    })
    // Announce each section as its first bar arrives.
    const part=Math.max(0,Math.min(plan.length-1,Math.floor((time-opening)/beat/32)))
    if(time>=opening-beat*4&&part!==section&&time<opening+length*beat){
      section=part
      banner=plan[section][0]+' · '+plan[section][1];bannerUntil=time+(section?1.5:Math.max(0,opening-time))
      if(section){
        gateAt=time;api.sound?.('section')
        // A new section: streamers from both ends of the bar.
        for(const side of [-1,1])motes.emit(spot.set(side*3.74,railY+.2,hitZ),[0x68eeff,0xff9cdf,0xffd98c][section%3],14,3,8,1)
      }
    }
    gate.visible=time-gateAt<.5
    if(gate.visible){
      const age=(time-gateAt)/.5
      gate.position.z=hitZ-2+age*9
      gate.scale.set(.92+age*.3,.3+age*.12,1)
      gateInk.opacity=.2*(1-age)
    }
    if(burning&&!fever())cool()
    if(hold){
      if(time>=hold.end-.04){
        if(hold.slide){
          armed=hold.slide;message='滑過去';until=time+.3
        }else{
          const bonus=Math.round(120*multiplier()*Math.max(1,Math.round(hold.hold))*(fever()?2:1))
          shields=1;sustains++;score+=bonus;message='延音 +'+bonus;until=time+.25
          // A held note released on time: the tail bursts upward in its lane's colour.
          motes.emit(spot.set(lanes[hold.lane],railY+.1*facing,hitZ+.85),vivid[hold.lane],8,1.5,.4*facing,.4)
          shock(lanes[hold.lane],railY+.1*facing,hitZ,vivid[hold.lane],.5,.6,.4,.9);shock(lanes[hold.lane],railY+.1*facing,hitZ,0xffffff,.3,.6,.3,.7,.07)
          leap.v=6
          api.sound?.('sustain')
        }
        hold=null
      }else if(!held.has('lane'+hold.lane)){hold=null;miss('太早放開')}
    }
    drawHold(railY+.18*facing)
    for(const object of drawn)object.visible=false
    const used=[0,0,0],tailed=[0,0,0]
    let choosing=false,guide='',hoop=0,bar=0,rail=0
    const noteY=railY+.18*facing
    for(const note of cues){
      const remaining=note.time-time,speed=pace(note)
      if(!note.done&&remaining< -grace){
        note.done=true;misses++;missLane=note.lane
        if(armed===note)armed=null
        miss('MISS')
      }
      if(!difficulty&&!note.done&&Math.abs(remaining)<=grace){
        guide+=(guide?' ':'')+'lane'+note.lane+(note.ring?' lane'+note.alternate:'')
      }
      const z=hitZ-remaining*speed
      const visible=!note.done&&remaining<=lead*velocity/speed
      if(note.slide&&!note.slide.done&&(visible||hold===note||armed===note.slide)&&rail<rails.length){
        // Draw the band from wherever the head has reached to the far lane.
        const {strip,geo}=rails[rail++]
        const span=note.slide.time-note.time
        const u=T.MathUtils.clamp((time-note.time)/span,0,1)
        const x0=T.MathUtils.lerp(lanes[note.lane],lanes[note.slide.lane],u)
        const z0=Math.min(hitZ,z+u*span*speed),z1=hitZ-(note.slide.time-time)*speed
        const pos=geo.attributes.position,x1=lanes[note.slide.lane],bandY=noteY-.06
        // On a tall screen a full band would lie across all three lanes as a pale diagonal. It is cut back there to a
        // short thin lead-in inside the landing lane: the arrowhead says which way, the lead-in says where.
        const wide=1-.74*slim,from=.84*slim
        const xa=T.MathUtils.lerp(x0,x1,from),za=T.MathUtils.lerp(z0,z1,from)
        for(let c=0;c<6;c++){pos.setXYZ(c,xa+edges[c]*wide,bandY,za);pos.setXYZ(6+c,x1+edges[c]*wide,bandY,z1)}
        band.opacity=.94-.34*slim
        pos.needsUpdate=true
        strip.visible=true
      }
      if(!visible)continue
      if(note.ring){
        if(hoop<hoops.length){
          const {safe,gold:prize}=hoops[hoop++]
          safe.visible=prize.visible=true
          safe.position.set(lanes[note.alternate],railY+.57*facing,z)
          prize.position.set(lanes[note.lane],railY+.57*facing,z)
          safe.userData.plate.position.y=prize.userData.plate.position.y=-.4*facing
        }
        if(remaining<1.1)choosing=true
        continue
      }
      if(note.end&&!note.slide&&tailed[note.lane]<2){
        const tail=tails[note.lane][tailed[note.lane]++]
        const duration=Math.max(.001,note.end-note.time)
        tail.visible=true
        tail.scale.z=duration*speed
        tail.userData.cap.scale.z=.2/tail.scale.z
        tail.position.set(lanes[note.lane],noteY,hitZ-(remaining+duration/2)*speed)
      }
      if(note.pair&&bar<links.length){
        const mates=cues.filter(mate=>mate.pair===note.pair&&!mate.done)
        if(mates[0]===note&&mates.length>1){
          const link2=links[bar++],left=lanes[mates[0].lane],right=lanes[mates.at(-1).lane]
          link2.visible=true
          link2.position.set((left+right)/2,noteY+.22*facing,z)
          link2.scale.x=right-left
        }
      }
      if(used[note.lane]>=blocks[note.lane].length)continue
      const block=blocks[note.lane][used[note.lane]++],{body}=block
      body.visible=true
      body.position.set(lanes[note.lane],noteY,z)
      body.scale.y=.27*(.86+Math.max(0,.15-Math.abs(remaining))*.9)
      const kind=note.slide?'slide':note.from?'land':note.end?'hold':note.pair?'pair':'tap'
      if(block.kind!==kind){
        if(block.kind)block.forms[block.kind].visible=false
        block.forms[kind].visible=true;block.kind=kind
      }
      if(note.slide)block.forms.slide.scale.x=note.slide.lane<note.lane?-1:1
    }
    const flowing=velocity*(1+.5*hot)
    strips.forEach((strip,i)=>strip.position.z=-36+(i*1.55+time*flowing)%43)
    // Lane pulses arrive on the beat; the sheen drifts; the studs chase toward the bar and turn gold in fever.
    const beatInto=((time-opening)/beat%1+1)%1,deckY=railY-.105
    for(let i=0;i<PULSES;i++){
      const laneIndex=i%3,ahead=Math.floor(i/3)+1-beatInto,far=ahead/4
      stamp.position.set(lanes[laneIndex],deckY+.012*facing,hitZ-ahead*beat*velocity)
      stamp.scale.set(2.1,1,4.6-1.6*far)
      stamp.updateMatrix();lanePulse.setMatrixAt(i,stamp.matrix)
      lanePulse.setColorAt(i,paint.copy(laneTints[laneIndex]).multiplyScalar((.5-.2*far)*(.8+.5*hot)*Math.min(1,ahead*3)))
    }
    lanePulse.instanceMatrix.needsUpdate=lanePulse.instanceColor.needsUpdate=true
    sheenMap.offset.y=-time*.09
    sheenInk.opacity=(.8+.15*Math.exp(-6*beatInto)+.2*hot)*(1-.7*flip)
    for(let i=0;i<STUDS;i++){
      const side=i%2?1:-1,z=-36+((i>>1)*1.55+time*flowing)%43
      const chase=Math.exp(-3.2*(((hitZ-z)/(beat*velocity)-(1-beatInto))%1+1)%1)
      stamp.position.set(side*3.62,.075,z);stamp.scale.setScalar(1)
      stamp.updateMatrix();studs.setMatrixAt(i,stamp.matrix)
      studs.setColorAt(i,paint.copy(studCool).lerp(studWarm,Math.max(hot,(i>>1)%4?0:1)).multiplyScalar(.35+2.1*chase))
    }
    studs.instanceMatrix.needsUpdate=studs.instanceColor.needsUpdate=true
    portals.forEach((portal,i)=>{
      portal.position.z=-41+(i*7+time*velocity)%(wing.visible?38.5:42)
      portal.rotation.z=.15*Math.sin(time*1.4+i)
      // Seen from the steep phone camera a hoop's crown would lie across the far lanes, so tall screens get wider hoops that clear them.
      portal.scale.setScalar((1+.8*slim)*(1+(.045+.05*hot)*Math.exp(-7*((time+beat-opening%beat)%beat))))
      // They also stand taller there, so every crown passes above the far stage and never across the dancer.
      portal.scale.y*=1+.9*slim
      // On a wide screen each gate opens out and leaves the frame before it reaches her balcony.
      if(wing.visible){const open=T.MathUtils.smoothstep(portal.position.z,-11,-2.5);portal.scale.multiplyScalar(1+1.3*open*open)}
    })
    api.suggest?.(guide)
    api.stats(score+'　連擊 '+combo+' ×'+multiplier()+'　命中 '+hits+'/'+required+'　'+(shields?'護盾 ':'')+(fever()?'FEVER '+Math.ceil((feverUntil-time)/beat):'熱度 '+heat+'%'))
    const announce=time<bannerUntil&&time>=opening-beat
    // A section title yields to anything but a plain judgement.
    const plain=/^(PERFECT|GOOD)/.test(message)
    api.cue(time<opening-beat ? '準備 · '+Math.ceil(opening-time) : announce&&!(until>time&&(!plain||section===0)) ? banner : until>time ? message : choosing?'青環護盾 · 金環加分':'',until>time||announce)
    if(time>opening+length*beat+.55)finish()
  }
  return {portraits:[photoAnchor(cast,.66,1.05)],reset,press,update,pivot,get bank(){return hips.position.x*.022}}
 }
}
