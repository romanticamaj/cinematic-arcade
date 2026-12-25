import {anchor as photoAnchor} from '../arcade/portrait.js'
import {T,mesh,box,ring,artifact,game,neon,alloy,glow,weld} from './terminal.js'
import {atmosphere} from './cinema.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {modeIndex} from '../arcade/pace.js'
import {wrapIndex} from '../arcade/inputs.js'
const {sin,cos,PI}=Math
const slot=n=>wrapIndex(n,8)
// A damped spring for squash, hops and follow-through. Long frames are clamped so it cannot run away.
const spring=(s,goal,dt,k=260,c=11)=>{
 const h=Math.min(dt,.034)
 s.v+=((goal-s.x)*k-s.v*c)*h;s.x+=s.v*h
 return s.x
}
export const WILD=4,BOMB=5,ASH=6
// A shuffled bag ensures every colour can be played, even on a bad streak.
export function seeds(rng=Math.random){
 const bag=[]
 return ()=>{
   if(!bag.length)bag.push(0,1,2,3)
   return bag.splice(Math.floor(rng()*bag.length),1)[0]
 }
}
// A prism stands in for any colour. Ash and live bombs never join a line.
function alike(line){
 let colour=-1
 for(const x of line){
   if(!x||x.color>WILD)return false
   if(x.color===WILD)continue
   if(colour<0)colour=x.color
   else if(colour!==x.color)return false
 }
 return true
}
export function clearCrystal(stacks){
 const remove=new Set()
 for(let i=0;i<8;i++)for(let y=0;y<stacks[i].length;y++){
   for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
     const line=[0,1,2].map(k=>stacks[slot(i+k*dx)][y+dy*k])
     if(alike(line))line.forEach(x=>remove.add(x))
   }
 }
 return remove
}
// Land one seed on a ring and settle every consequence. The rules live here so
// the cabinet, the tests and the route planner all resolve a board identically.
export function resolve(row,j,color){
 const cell={color,locked:false}
 row[j].push(cell)
 const out={cell,blast:[],waves:[],removed:0,thawed:0,ash:0,columns:new Set()}
 const mark=dead=>{
   for(let k=0;k<8;k++){
     row[k].forEach((c,h)=>{if(dead.has(c)){c.at=h;c.col=k;out.columns.add(k)}})
     row[k]=row[k].filter(c=>!dead.has(c))
   }
 }
 const tally=c=>{if(c.color===ASH)out.ash++;else out.removed++}
 if(color===BOMB){
   const y=row[j].length-1,dead=new Set([cell])
   for(const d of [-1,0,1])row[slot(j+d)].forEach((c,h)=>{if(Math.abs(h-y)<=1)dead.add(c)})
   out.blast=[...dead].filter(c=>c!==cell)
   out.blast.forEach(tally)
   mark(dead)
 }
 for(;;){
   const hit=clearCrystal(row)
   if(!hit.size)break
   const wave={removed:[],thawed:[],ash:[]},dead=new Set()
   for(const c of hit){
     if(c.locked){c.locked=false;wave.thawed.push(c);out.thawed++}
     else{dead.add(c);wave.removed.push(c)}
   }
   // Ash crumbles when a neighbour blooms.
   for(let k=0;k<8;k++)row[k].forEach((c,h)=>{
     if(c.color!==ASH)return
     const near=[row[k][h-1],row[k][h+1],row[slot(k-1)][h],row[slot(k+1)][h]]
     if(near.some(n=>n&&n.color!==ASH&&dead.has(n)))wave.ash.push(c)
   })
   wave.ash.forEach(c=>dead.add(c))
   wave.removed.forEach(tally);wave.ash.forEach(tally)
   out.waves.push(wave)
   mark(dead)
 }
 return out
}
// Layouts list each column from the base upward. Adding 10 freezes a crystal.
const pair=(l,j)=>[(l+j)%4,(l+j)%4]
const ridge=frost=>(l,j)=>{
 const a=(2*l+2*(j>>2))%4,b=(a+1)%4
 return [[a,b],[a,frost?b+10:b],[],[b,b]][j&3]
}
const glaze=(l,j)=>[(l+j)%4+10,(l+j)%4+10]
// Summer overgrowth hides a three-step chain in each half ring. One seed in the
// empty column clears a line, drops the next line into place, then closes a column.
const cascade=(l,j)=>{
 const tones=g=>[0,1,2,3].map(n=>(l+2*g+n)%4),g=j>>2
 const [a,b,c,d]=tones(g),[,nb,,nd]=tones(g+1)
 return [[a,c,c,b,c],[a,d,a,b],[],[nd,nd,nb]][j&3]
}
const wither=(l,j)=>{
 const a=(l+(j>>2))%4,b=(a+1)%4,c=(a+2)%4
 return [[ASH,a,a],[b,b,ASH],[c,ASH],[c]][j&3]
}
const act=(name,line,quota,layout,interval,supply={})=>({name,line,quota,layout,interval,...supply})
const garden=(buds,need,interval,supply)=>({
 name:'盛開',line:'終幕 盛開　讓金色花苞那一柱開花',quota:buds.length,interval,buds,need,...supply,
 layout:(l,j)=>{
   const tone=(l+j)%4,under=(tone+2)%4
   if(!buds.some(([r,s])=>r===l&&s===j))return [under]
   return need>1?[under,under,tone,tone]:[tone,tone]
 }
})
const sprout=(quota,interval)=>act('萌芽','第一幕 萌芽　對齊兩顆同色晶體',quota,pair,interval)
const frost=(quota,interval)=>act('霜期','第二幕 霜期　冰封晶要開花兩次',quota,ridge(true),interval,{wild:5})
const summer=(quota,interval)=>act('盛夏','第三幕 盛夏　爆晶炸開九格，留意連鎖',quota,cascade,interval,{bomb:3,wild:5})
export const programmes=[
 {time:120,relay:4,bonus:15,penalty:0,acts:[
   sprout(21,8),
   act('稜光','第二幕 稜光　白稜鏡可當任何顏色',24,ridge(false),8,{wild:4}),
   act('初霜','第三幕 初霜　冰封晶要開花兩次',21,glaze,8,{wild:4}),
   garden([[1,0],[1,4]],1,8,{wild:4})]},
 {time:95,relay:2,bonus:12,penalty:3,acts:[
   sprout(24,5),frost(27,5),summer(33,4.5),
   act('枯季','第四幕 枯季　灰晶要靠旁邊開花帶走',27,wither,4.5,{bomb:5,wild:7}),
   garden([[1,0],[1,4],[0,2],[0,6]],1,4.5,{wild:5})]},
 {time:76,relay:1,bonus:10,penalty:3,acts:[
   sprout(24,4),frost(30,3.8),summer(36,3.6),
   act('枯季','第四幕 枯季　灰晶會落下，在旁邊開花帶走',30,wither,3.4,{bomb:4,wild:7,ashfall:5}),
   act('寒夜','第五幕 寒夜　整座溫室結冰，還會再凍',30,glaze,3.2,{bomb:5,wild:6,frostbite:4}),
   garden([[1,0],[1,3],[1,6],[0,1],[0,4],[0,7]],2,3,{wild:6})]}
]
export const multiplier=streak=>1+.25*Math.min(8,Math.max(0,streak-1))
const medals={practice:[13000,24000,40000],arcade:[20000,42000,80000],expert:[28000,58000,100000]}
const feats=[
 {id:'triple-chain',name:'三重連鎖',hint:'一顆晶種引發三段連鎖',test:f=>f.maxChain>=3},
 {id:'streak-six',name:'花信不斷',hint:'連續六次落子都開花',test:f=>f.maxStreak>=6},
 {id:'relay-five',name:'雙環接力',hint:'一局內雙環接力五次並過關',test:(f,run)=>run.won&&f.relays>=5},
 {id:'tidy-garden',name:'分寸不亂',hint:'街機或挑戰過關，沒有滿柱也沒有自動落下',test:(f,run)=>run.won&&run.mode!=='practice'&&f.full===0&&f.auto===0},
 {id:'winter-bloom',name:'枯季逢春',hint:'挑戰難度過關，並清掉十顆以上灰晶',test:(f,run)=>run.won&&run.mode==='expert'&&f.ash>=10}
]
export const crystal=Object.assign(game('bloom','左右旋轉溫室，A 放入晶種。上下切換內外環，B 與下一顆交換。環向、垂直或斜向三連都能開花。一局分成數個花期：冰封晶要開花兩次，白稜鏡可當任何顏色，爆晶炸開周圍九格，灰晶要靠旁邊開花帶走。連續開花會累積連開倍率，交替在兩環開花可加時並加倍。終幕讓每個金色花苞所在的柱開花，溫室就會盛開。','← → 旋轉　↑ ↓ 切環　X 交換　Space 落下',[['left','←'],['right','→'],['up','內環'],['down','外環'],['alt','交換'],['action','落下']],({scene,camera,api})=>{
 atmosphere(scene,'courier','bloom')
 // The key light is tightened onto the board so every crystal throws a crisp shadow across it.
 const coarse=typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches
 {
   const key=scene.children.find(o=>o.isDirectionalLight&&o.castShadow)
   Object.assign(key.shadow.camera,{left:-6.6,right:6.6,top:6.6,bottom:-6.6,near:1,far:24})
   key.shadow.mapSize.set(coarse?512:1024,coarse?512:1024)
   key.shadow.bias=-.0005
 }
 // Calm the painted plate so the crystals, not the backdrop peonies, carry the frame:
 // lower the plate's exposure, then hang a soft plum mist far behind the board.
 const skyGain=scene.children.find(o=>o.material?.uniforms?.skyGain)?.material.uniforms.skyGain??{value:0}
 skyGain.value=.58
 // On a wide screen the plate's peony corners sit beside the board, so the mist turns into a
 // vignette there: it thickens toward the frame edge instead of thinning out.
 const wide={value:0}
 const mist=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{wide},
   vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 p;uniform float wide;
     void main(){
       float r=length(p);
       float tall=mix(.84,.52,smoothstep(.08,.6,r))*(1.-smoothstep(.72,1.,r));
       float broad=mix(.86,.66,smoothstep(.04,.3,r))+.3*smoothstep(.3,.62,r);
       float a=mix(tall,broad,wide);
       vec3 c=mix(vec3(.035,.05,.085),vec3(.1,.055,.12),smoothstep(0.,.9,r));
       c=mix(c,vec3(.03,.025,.05),wide*smoothstep(.3,.66,r));
       gl_FragColor=vec4(c,a);
       #include <colorspace_fragment>
     }`}))
 mist.renderOrder=-90;mist.frustumCulled=false
 scene.add(mist)
 const aim=new T.Vector3()
 const atrium=new T.Group()
 const frame=alloy(0x7b4421,.69,.31),trim=alloy(0xffc36c),jade=alloy(0x063524,.31,.51)
 // Suspension wires hang only behind the board, thin and dull, so none of them crosses a signboard.
 const wire=alloy(0x8a6a3e,.4,.6)
 wire.envMapIntensity=.3
 scene.add(atrium)
 for(const r of [5.3,5.38,5.75,7.4])ring(atrium,trim,r,.049,0,-.81,0).rotation.x=PI/2
 for(let j=0;j<20;j++){
   const a=j*PI/10
   const x=sin(a),z=cos(a)
   box(atrium,frame,x*5.85,-.88,z*5.85,.19,.2,3.44).rotation.y=a
   if(z<.5){
     if(j%2===0)artifact(scene,'Herbarium',x*7.36,-.93,z*7.36,.65+(j%3)*.19)
     if(z<-.8)box(atrium,wire,x*8,4,z*8,.045,14,.045)
   }
   for(let k=0;k<4;k++){
     const leaf=mesh(atrium,new T.SphereGeometry(1,8,5),jade,(5.2+.47*k)*x,-.75+.18*k,(5.2+.47*k)*z)
     leaf.scale.set(.29,.084,1.48)
     leaf.rotation.order='YXZ';leaf.rotation.y=a+k*.24;leaf.rotation.x=.18-k*.16
   }
 }
 // The board is a matt, near-black slab: saturated crystals read against it, not against reflections.
 const slab=new T.MeshStandardMaterial({color:0x04110d,metalness:0,roughness:.94,envMapIntensity:.15})
 mesh(atrium,new T.CylinderGeometry(4.5,4.95,.47,64),slab,0,-.47,0)
 // The slab stands on a stepped plinth with a lit band and a tapering keel, so the board is a raised
 // pedestal with depth below it and not a disc lying on the backdrop.
 const plinth=alloy(0x2c1e40,.3,.7),keel=alloy(0x150f24,.2,.85)
 plinth.envMapIntensity=keel.envMapIntensity=.3
 mesh(atrium,new T.CylinderGeometry(5,5.15,.4,64),plinth,0,-.9,0)
 mesh(atrium,new T.CylinderGeometry(5.1,3,1.7,48),keel,0,-1.95,0)
 mesh(atrium,new T.CylinderGeometry(2.9,.4,1.5,24),keel,0,-3.5,0)
 ring(atrium,neon(0xffb44a,1.6),4.98,.045,0,-.705,0).rotation.x=PI/2
 ring(atrium,neon(0x7fe6d8,1.1),4.52,.022,0,-.232,0).rotation.x=PI/2
 for(let j=0;j<16;j++){
   const a=j*PI/8
   box(atrium,trim,5.08*sin(a),-.9,5.08*cos(a),.09,.3,.09).rotation.y=a
 }
 // The lotuses are scenery: dusk rose, small and set back past the rim, so nothing pale near the
 // board can be taken for a crystal.
 const petals=[0x7d2a48,0x9a4a66,0xa97f78].map(c=>alloy(c,.07,.5))
 for(const m of petals)m.envMapIntensity=.25
 for(let i=0;i<9;i++){
   const a=i*2*PI/9,x=6.6*sin(a),z=6.6*cos(a)
   for(let j=0;j<18;j++){
     const b=j*2.4,r=.42-.019*j
     const petal=mesh(atrium,new T.IcosahedronGeometry(1,0),petals[Math.floor(j/6)],x+r*sin(b),-.34+j*.023,z+r*cos(b))
     petal.scale.set(.166,.073,r+.09)
     petal.rotation.set(-.27-.049*j,b,0,'YXZ')
   }
 }
 weld(atrium)
 // The slab's face is painted: a jade wash under the inner lane, plum under the outer, alternating sectors,
 // brass inlay and brush grain, so the board is a lit surface and not a black disc.
 const inlayMap=(()=>{
   if(typeof document==='undefined')return null
   const sheet=document.createElement('canvas');sheet.width=sheet.height=512
   const pen=sheet.getContext('2d'),c=256,px=256/4.5
   let seed=5
   const rnd=()=>(seed=seed*16807%2147483647)/2147483647
   pen.fillStyle='#1a2a33';pen.fillRect(0,0,512,512)
   const band=(r0,r1,even,odd)=>{for(let k=0;k<8;k++){
     pen.fillStyle=k%2?odd:even
     pen.beginPath();pen.arc(c,c,r1*px,(k-.5)*PI/4,(k+.5)*PI/4);pen.arc(c,c,r0*px,(k+.5)*PI/4,(k-.5)*PI/4,true);pen.closePath();pen.fill()
   }}
   band(3.12,4.5,'#3c2c5c','#33254f');band(1.3,3.04,'#1f5a55','#1a4c4a')
   const heart=pen.createRadialGradient(c,c,0,c,c,1.3*px)
   heart.addColorStop(0,'#5a3a78');heart.addColorStop(1,'#2a2446')
   pen.fillStyle=heart;pen.beginPath();pen.arc(c,c,1.3*px,0,2*PI);pen.fill()
   pen.lineCap='round'
   for(let k=0;k<420;k++){
     const r=(.3+4.2*rnd())*px,a=rnd()*2*PI,len=.1+.3*rnd()
     pen.strokeStyle='rgba('+(rnd()<.5?'214,236,220':'10,8,24')+','+(.04+.09*rnd())+')';pen.lineWidth=1.5+5*rnd()
     pen.beginPath();pen.arc(c,c,r,a,a+len);pen.stroke()
   }
   pen.strokeStyle='rgba(214,166,96,.8)';pen.lineWidth=2.5
   for(const r of [1.3,3.08,4.42]){pen.beginPath();pen.arc(c,c,r*px,0,2*PI);pen.stroke()}
   for(let k=0;k<8;k++){
     const a=(k+.5)*PI/4
     pen.beginPath();pen.moveTo(c+1.3*px*cos(a),c+1.3*px*sin(a));pen.lineTo(c+4.42*px*cos(a),c+4.42*px*sin(a));pen.stroke()
   }
   const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   return map
 })()
 const inlay=mesh(scene,new T.CircleGeometry(4.5,64),new T.MeshStandardMaterial({color:inlayMap?0xffffff:0x1a2a33,map:inlayMap,roughness:.85,metalness:0,envMapIntensity:.2}),0,-.228,0)
 inlay.rotation.x=-PI/2;inlay.receiveShadow=true
 const pivot=new T.Group();scene.add(pivot)
 const dark=alloy(0x1d1426,.3,.8),brass=alloy(0xb67d45),white=neon(0x98fefe),laneLine=neon(0xffe6b0,.9)
 dark.envMapIntensity=.3
 const laneIn=alloy(0x2a6660,.15,.8),laneOut=alloy(0x4a3670,.15,.8)
 laneIn.envMapIntensity=laneOut.envMapIntensity=.25
 // Four clearly separate hues taken from the greenhouse itself: garnet rose, lapis, honey and jade.
 const colors=[0xc81444,0x1f4fe0,0xf08a00,0x0a8a58,0xdff2ff,0x3a1626,0x6f6a78]
 const lathe=(points,sides,turn=0)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),sides,turn)
 const forms=[new T.OctahedronGeometry(.435),lathe([[0,-.36],[.41,-.1],[.41,.19],[.27,.34],[0,.34]],4,PI/4),new T.DodecahedronGeometry(.41),lathe([[0,-.35],[.39,-.15],[.24,.19],[0,.46]],6),
   new T.IcosahedronGeometry(.43,0),new T.IcosahedronGeometry(.4,1),
   // Ash is a withered bud: closed petals, squat and smaller than a living crystal.
   lathe([[0,-.3],[.27,-.2],[.35,-.02],[.3,.14],[.15,.25],[.07,.37],[0,.39]],5,PI/5)]
 // Broad in the beam: the stones are as wide as their columns allow and keep their stacking height.
 // Capped: a stone is narrower than its cell and shorter than a storey, so the ring and lane lines show between pieces.
 forms.forEach(f=>f.scale(1.3,.94,1.3))
 const cuts=forms.map(f=>new T.EdgesGeometry(f))
 // Facet lines and a back-face shell in the same ink give every crystal a hand-drawn keyline.
 const edgeMaterial=new T.LineBasicMaterial({color:0x2a1436,transparent:true,opacity:.3})
 const inkMaterial=new T.MeshBasicMaterial({color:0x10061a,side:T.BackSide})
 // The shell is welded into the crystal's own geometry as a second material group, so a stone stays one object.
 const gems=forms.map((f,i)=>{
   const body=f.index?f.toNonIndexed():f.clone()
   if(i===WILD){
     // The prism stands for any colour: each facet carries a cool, pale tint of one of them,
     // which also keeps it apart from anything cream or pink around the board.
     const n=body.attributes.position.count,shade=new Float32Array(n*3),tint=new T.Color()
     const tints=[0xeaf6ff,0x9fd6ff,0xc9b8ff,0xa8f2e0,0xffffff,0x8fbfff,0xffd3ea]
     for(let v=0;v<n;v+=3){
       tint.set(tints[(v/3*3)%tints.length])
       for(let k=0;k<3;k++)shade.set([tint.r,tint.g,tint.b],(v+k)*3)
     }
     body.setAttribute('color',new T.BufferAttribute(shade,3))
   }
   if(i===ASH){
     // Painted from a charred plum foot through dusty mauve to a pale, dry tip, facet by facet.
     const at=body.attributes.position,shade=new Float32Array(at.count*3),tint=new T.Color(),low=new T.Color(0x150e1e),midTone=new T.Color(0x43365a),tip=new T.Color(0xe2cdb4)
     for(let v=0;v<at.count;v+=3){
       // Carved, not moulded: each facet is graded foot to tip, chisel bands run round it and alternate
       // faces sit in shadow.
       const odd=(v/3)%2?.56:1.16
       for(let k=0;k<3;k++){
         const f=Math.min(1,Math.max(0,(at.getY(v+k)/.94+.3)/.68)),band=.72+.4*Math.round(.5+.5*sin(f*19))
         if(f<.5)tint.copy(low).lerp(midTone,f*2);else tint.copy(midTone).lerp(tip,f*2-1)
         shade.set([tint.r*odd*band,tint.g*odd*band,tint.b*odd*band],(v+k)*3)
       }
     }
     body.setAttribute('color',new T.BufferAttribute(shade,3))
   }
   if(i<WILD||i===BOMB){
     // Painted like cut glass: every facet runs from a deep, cool foot to a pale warm crown, neighbouring
     // facets differ a little, and the facet that faces the key light is the highlight.
     const at=body.attributes.position,n=at.count,shade=new Float32Array(n*3)
     const base=new T.Color(colors[i]),foot=base.clone().multiplyScalar(.36).lerp(new T.Color(0x2a1040),.2),crown=base.clone().lerp(new T.Color(0xfff0d0),.07),tint=new T.Color()
     const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),keyDir=new T.Vector3(-5,8,4).normalize()
     let lo=Infinity,hi=-Infinity,best=-2,lit=0
     for(let v=0;v<n;v++){lo=Math.min(lo,at.getY(v));hi=Math.max(hi,at.getY(v))}
     for(let v=0;v<n;v+=3){
       a.fromBufferAttribute(at,v);b.fromBufferAttribute(at,v+1);c.fromBufferAttribute(at,v+2)
       const facing=b.sub(a).cross(c.sub(a)).normalize().dot(keyDir),odd=[1.06,.9,.98][(v/3)%3]
       if(facing>best){best=facing;lit=v}
       for(let k=0;k<3;k++){
         const t=(at.getY(v+k)-lo)/(hi-lo)
         tint.copy(foot).lerp(base,Math.min(1,t*1.7)).lerp(crown,Math.max(0,t*1.7-.7)/1).multiplyScalar(odd)
         shade.set([tint.r,tint.g,tint.b],(v+k)*3)
       }
     }
     tint.copy(base).lerp(new T.Color(0xffffff),.3)
     for(let k=0;k<3;k++)shade.set([tint.r,tint.g,tint.b],(lit+k)*3)
     body.setAttribute('color',new T.BufferAttribute(shade,3))
   }
   const shell=body.clone().scale(1.055,1.045,1.055)
   return mergeGeometries([body,shell],true)
 })
 // Low environment reflection keeps the hues from washing out to pastel under the bright plate.
 const surfaces=colors.map((c,i)=>new T.MeshPhysicalMaterial({color:c,metalness:.05,roughness:i===ASH?.92:.3,clearcoat:i===ASH?0:.5,clearcoatRoughness:.2,flatShading:true,envMapIntensity:.3,
   emissive:i===BOMB?0xff5a1e:i===WILD?0x3f8fe0:i===ASH?0x3a2030:c,emissiveIntensity:i===BOMB?.8:i===WILD?.42:i===ASH?.3:.34,vertexColors:true}))
 // The body colour is painted into the facets; a grazing facet also lets light through its edge.
 const rimmed=(m,i)=>{
   if(i===ASH)return m
   m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     {float thin=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.2);totalEmissiveRadiance+=diffuseColor.rgb*thin*.14;}`)}
   m.customProgramCacheKey=()=>'gem-rim'
   return m
 }
 surfaces.forEach((m,i)=>{m.color.setHex(0xffffff);rimmed(m,i)})
 // The keyline is a deep tone of the stone's own colour, not black, and thin.
 const inks=colors.map(c=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(.3).lerp(new T.Color(0x1a0c28),.4),side:T.BackSide}))
 surfaces[WILD].color.setHex(0xffffff);surfaces[ASH].color.setHex(0xffffff)
 const selected=surfaces.map((m,i)=>{const v=rimmed(m.clone(),i);v.emissiveIntensity=i===ASH?.12:i===BOMB?1.3:.42;v.clearcoat=1;return [v,inks[i]]})
 const subdued=surfaces.map((m,i)=>{const v=rimmed(m.clone(),i);v.color.multiplyScalar(.47);v.emissiveIntensity*=.3;return [v,inks[i]]})
 const skins=surfaces.map((m,i)=>[m,inks[i]])
 // Frost is a rim of ice crystals round the foot of a stone and a small cap of snow on its crown. Nothing
 // veils the stone, so its colour reads at full strength.
 const iceGeometry=(()=>{
   // One faceted collar of rime hugs the foot. It is a single ring, so it can never read as loose flakes.
   const g=lathe([[.47,-.41],[.58,-.43],[.65,-.37],[.61,-.29],[.5,-.27],[.44,-.32]],9).toNonIndexed()
   g.computeVertexNormals()
   const at=g.attributes.position,shade=new Float32Array(at.count*3)
   for(let v=0;v<at.count;v+=3){
     const f=[1,.84,.94,.76][(v/3)%4]*(.82+.6*(at.getY(v)+.42))
     for(let q=0;q<3;q++)shade.set([.56*f,.82*f,1*f],(v+q)*3)
   }
   g.setAttribute('color',new T.BufferAttribute(shade,3))
   g.deleteAttribute('uv')
   return g
 })()
 const ice=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.25,metalness:0,emissive:0x5fb4f0,emissiveIntensity:.35,flatShading:true,envMapIntensity:.4})
 const glintGeometry=lathe([[0,.5],[.16,.47],[.27,.4],[.31,.33],[.2,.3],[0,.3]],7)
 const glint=new T.MeshStandardMaterial({color:0xf4fbff,roughness:.7,metalness:0,emissive:0x9fc8ee,emissiveIntensity:.4,flatShading:true})
 const freeze=obj=>{
   const shell=mesh(obj,iceGeometry,ice,0,0,0)
   mesh(shell,glintGeometry,glint,0,0,0)
   return shell
 }
 const pools=[new T.Group(),new T.Group()]
 const flower=artifact(scene,'Sage',0,1.1,0,.92)
 const aura=glow(scene,0xff61cb,5,0,1.7,0)
 // Light on and around the pedestal: the gardener's glow pools on the slab, a cool glow hangs under
 // the keel, lanterns float at three depths behind the board and fireflies drift through the frame.
 const boardGlow=mesh(scene,new T.CircleGeometry(4.5,48),new T.MeshBasicMaterial({map:aura.material.map,color:0xc070ff,transparent:true,opacity:.34,blending:T.AdditiveBlending,depthWrite:false}),0,-.226,0)
 boardGlow.rotation.x=-PI/2
 glow(scene,0x46d9c4,15,0,-2.9,0,.2)
 const lanterns=[[-9.5,3.4,-7,0xffc46a,2.6],[9,2.2,-8.5,0xff8fd8,2.9],[-12.5,5.6,-13,0xffe0a0,3.4],[12,5,-12,0x9affec,3.2],[-6.5,6.4,-15,0xff9a6a,3.6],[6,7,-16,0xffd98a,3.8]].map(([x,y,z,tint,size],i)=>{
   const lamp=glow(scene,tint,size,x,y,z,.5)
   mesh(lamp,forms[0],new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(1.6),fog:false}),0,0,0).scale.setScalar(.12/size*2.4)
   return {lamp,y,phase:i*1.7}
 })
 const fireflies=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:0xffe9a8,size:.1,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false}))
 {
   const at=new Float32Array(72*3)
   let seed=53
   const rnd=()=>(seed=seed*16807%2147483647)/2147483647
   for(let i=0;i<72;i++){
     const a=rnd()*2*PI,r=5.6+6*rnd()
     at.set([r*sin(a),-.5+7*rnd(),r*cos(a)],i*3)
   }
   fireflies.geometry.setAttribute('position',new T.BufferAttribute(at,3))
   fireflies.frustumCulled=false
 }
 scene.add(fireflies)
 // The seed about to fall lights the stones around its landing in its own colour.
 const seedLamp=new T.PointLight(0xffffff,9,5.5)
 scene.add(seedLamp)
 for(const [i,group] of pools.entries()){
   pivot.add(group)
   const r=2.15+i*1.83
   for(const k of [-1,1])ring(group,brass,r+k*.47,.07,0,-.1,0).rotation.x=PI/2
   // A brass divider with a pale inlay between neighbouring cells keeps the lanes readable under a full board.
   for(let j=0;j<8;j++){
     const a=(j+.5)*PI/4
     box(group,brass,r*sin(a),-.1,r*cos(a),.07,.1,.9).rotation.y=a
     box(group,laneLine,r*sin(a),-.05,r*cos(a),.025,.03,.8).rotation.y=a
   }
   for(let j=0;j<8;j++){
     const a=j*PI/4
     box(group,i?laneOut:laneIn,r*sin(a),-.26,r*cos(a),1.17,.34,1.12).rotation.y=a
     box(group,white,r*sin(a),-.04,r*cos(a),.64,.03,.08).rotation.y=a
   }
   weld(group)
 }
 const column=mesh(scene,new T.CylinderGeometry(.57,.57,5.6,12,1,true),new T.MeshBasicMaterial({color:0x9affec,opacity:.033,transparent:true,depthWrite:false}),0,2.8,0)
 const cursor=ring(scene,neon(0xffe8a1,3),.62,.056,0,0,0);cursor.rotation.x=PI/2
 const baseGlow=mesh(scene,new T.CylinderGeometry(.59,.65,.11,36),neon(0xffae38,1.7),0,.024,0)
 const notch=mesh(scene,new T.ConeGeometry(.16,.33,3),neon(0xffdf99),0,.15,0)
 notch.rotation.x=-PI/2
 const halo=artifact(scene,'Dock',0,-.6,0,1.1)
 halo.rotation.x=PI/2
 const preview=[new T.Group(),new T.Group()]
 preview.forEach((g,i)=>{g.name=i?'Next seed':'Current seed';scene.add(g);gems.forEach((geo,i)=>mesh(g,geo,skins[i],0,0,0))})
 // The falling seed is the piece in play, and it is dressed as nothing else on the board is: a cream
 // keyline round the stone, a turning halo, and a soft shaft of its own colour down to the landing ring.
 const paper=new T.Color(0xfff3cf)
 const seedLine=new T.MeshBasicMaterial({color:0xfff3cf,side:T.BackSide})
 const outline=new T.Group();scene.add(outline)
 forms.forEach(f=>mesh(outline,f,seedLine,0,0,0).scale.setScalar(1.27))
 const shadeMap=new T.DataTexture(new Uint8Array(32*32*4),32,32)
 for(let k=0;k<1024;k++){
   const d=Math.hypot((k%32-15.5)/16,(Math.floor(k/32)-15.5)/16),e=Math.min(1,Math.max(0,(1-d)/.45))
   shadeMap.image.data.set([255,255,255,Math.round(255*e*e*(3-2*e))],4*k)
 }
 shadeMap.magFilter=shadeMap.minFilter=T.LinearFilter;shadeMap.needsUpdate=true
 const seedShade=mesh(scene,new T.PlaneGeometry(2.1,2.1),new T.MeshBasicMaterial({map:shadeMap,color:0x120818,transparent:true,opacity:.62,depthWrite:false,fog:false}),0,0,0)
 seedShade.rotation.x=-PI/2;seedShade.renderOrder=1
 cursor.visible=false
 const shaftMap=new T.DataTexture(new Uint8Array(32*16*4),32,16)
 for(let k=0;k<512;k++){
   const u=(k%32-15.5)/16,v=Math.floor(k/32)/15
   shaftMap.image.data.set([255,255,255,Math.round(255*Math.exp(-u*u*5)*(1-u*u)*(.35+.65*(1-v)))],4*k)
 }
 shaftMap.magFilter=shaftMap.minFilter=T.LinearFilter;shaftMap.needsUpdate=true
 const shaft=mesh(scene,new T.PlaneGeometry(1.5,1),new T.MeshBasicMaterial({map:shaftMap,color:0xffffff,transparent:true,opacity:.34,depthWrite:false,fog:false}),0,0,0)
 column.visible=false
 // Streak pips ring the gardener. Each consecutive bloom lights one more.
 const pipOn=neon(0xff8fd8,2.2),pipOff=alloy(0x3b2a48,.2,.7)
 const pips=Array.from({length:8},(_,i)=>{
   const a=i*PI/4,pip=mesh(scene,new T.OctahedronGeometry(.11),pipOff,1.05*sin(a),.3,1.05*cos(a))
   pip.scale.y=1.7
   return pip
 })
 const sweep=ring(scene,new T.MeshBasicMaterial({color:0xffe3a0,transparent:true,opacity:0,depthWrite:false}),1,.045,0,.12,0)
 sweep.rotation.x=PI/2
 const motes=Array.from({length:84},()=>{
   const sprite=glow(scene,0xffffff,.34,0,-9,0,0)
   sprite.visible=false
   return {sprite,v:new T.Vector3(),life:0,span:1}
 })
 let moteIndex=0,grain=7
 const noise=()=>(grain=grain*16807%2147483647)/2147483647
 const at=new T.Vector3()
 // Pooled petals and shards: every bloom opens into petals of its own colour, ice breaks into pale
 // slivers, ash falls as grey flakes. One instanced mesh, capped lower on a phone.
 const PETALS=coarse?64:112
 const petalMesh=new T.InstancedMesh(new T.OctahedronGeometry(.5).scale(.5,.1,1),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),PETALS)
 petalMesh.frustumCulled=false
 scene.add(petalMesh)
 const flakes=Array.from({length:PETALS},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0,span:1,size:1,thin:1,spin:0,fall:0}))
 const leaf=new T.Object3D(),leafTint=new T.Color()
 let flakeIndex=0,flakesBusy=true
 for(let i=0;i<PETALS;i++)petalMesh.setColorAt(i,leafTint.set(0xffffff))
 function scatter(obj,color,n,speed,lift,size,fall,gain=1.5,thin=1){
   obj.updateWorldMatrix(true,false)
   at.setFromMatrixPosition(obj.matrixWorld)
   for(let k=0;k<n;k++){
     const i=flakeIndex++%PETALS,f=flakes[i],a=(k+noise())*2*PI/n,u=.5+.7*noise()
     f.p.copy(at)
     f.v.set(cos(a)*speed*u,lift*(.6+.8*noise()),sin(a)*speed*u)
     f.life=f.span=.7+.5*noise();f.size=size*(.7+.6*noise());f.thin=thin;f.spin=(noise()-.5)*12;f.fall=fall
     petalMesh.setColorAt(i,leafTint.set(color).multiplyScalar(gain*(.75+.5*noise())))
   }
   petalMesh.instanceColor.needsUpdate=true
 }
 function stepPetals(dt){
   let any=false
   for(let i=0;i<PETALS;i++){
     const f=flakes[i]
     if(f.life>0){
       any=true
       f.life-=dt;f.v.y-=f.fall*dt;f.p.addScaledVector(f.v,dt);f.v.multiplyScalar(Math.exp(-dt*1.8))
       const left=Math.max(0,f.life)/f.span,open=Math.min(1,(1-left)*5)*Math.min(1,left*2.5)
       leaf.position.copy(f.p)
       leaf.rotation.set(.6*sin(f.life*f.spin),Math.atan2(f.v.x,f.v.z),f.life*f.spin*.4)
       leaf.scale.set(f.size*open*f.thin,f.size*open,f.size*open)
     }else leaf.scale.setScalar(0)
     if(any||flakesBusy){leaf.updateMatrix();petalMesh.setMatrixAt(i,leaf.matrix)}
   }
   if(any||flakesBusy)petalMesh.instanceMatrix.needsUpdate=true
   flakesBusy=any
 }
 // Pooled rings that open flat on the board. Each owns its material from scene creation.
 const ringGeometry=new T.TorusGeometry(1,.035,6,48).rotateX(PI/2)
 const pulses=Array.from({length:10},()=>{
   const m=mesh(scene,ringGeometry,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}),0,0,0)
   m.visible=false
   return {m,life:0,span:1,wait:0,from:1,to:2,gain:1}
 })
 let pulseIndex=0
 function pulse(x,y,z,color,from,to,span=.45,gain=.8,wait=0){
   const r=pulses[pulseIndex++%pulses.length]
   r.m.position.set(x,y,z);r.m.material.color.set(color)
   r.life=r.span=span;r.wait=wait;r.from=from;r.to=to;r.gain=gain
 }
 function pulseAt(obj,drop,color,from,to,span,gain,wait){
   obj.updateWorldMatrix(true,false)
   at.setFromMatrixPosition(obj.matrixWorld)
   pulse(at.x,at.y-drop,at.z,color,from,to,span,gain,wait)
 }
 function stepPulses(dt){
   for(const r of pulses){
     if(r.life<=0){r.m.visible=false;continue}
     if(r.wait>0){r.wait-=dt;continue}
     r.life-=dt
     const t=1-Math.max(0,r.life)/r.span,k=1-(1-t)*(1-t)
     r.m.visible=r.life>0
     r.m.scale.setScalar(r.from+(r.to-r.from)*k)
     r.m.material.opacity=r.gain*(1-t)
   }
 }
 // Springs: the gardener's hop and shiver, the pop of a swapped seed, the blast of a burst crystal.
 const hop={x:0,v:0},shiver={x:0,v:0},swapPop={x:0,v:0}
 const blast=glow(scene,0xffa245,1,0,-9,0,0)
 let blastLife=0
 function burst(obj,color,count=5,speed=2.4){
   obj.updateWorldMatrix(true,false)
   at.setFromMatrixPosition(obj.matrixWorld)
   for(let i=0;i<count;i++){
     const m=motes[moteIndex++%motes.length],a=noise()*2*PI,u=.35+noise()
     m.sprite.visible=true
     m.sprite.position.copy(at)
     m.sprite.material.color.setHex(color)
     m.v.set(cos(a)*speed*u,1.2+2.6*noise(),sin(a)*speed*u)
     m.life=m.span=.5+.45*noise()
   }
 }
 // Two lacquer signboards hang in the empty sides of a wide frame. The left one carries the season
 // and its goal, the right one frames the next seed and the streak multiplier. They are painted on
 // a canvas and redrawn only when one of those values changes.
 const INK='#ffd98a',FONT='"Noto Serif TC","Songti TC","PMingLiU","Microsoft JhengHei",serif'
 const cord=new T.MeshBasicMaterial({color:0x8a6a3a})
 const signs=[0,1].map(side=>{
   const group=new T.Group()
   group.name=side?'Next sign':'Season sign'
   group.visible=false
   scene.add(group)
   for(const s of [-1,1])box(group,cord,s*1.1,6.4,0,.035,8,.035)
   if(typeof document==='undefined')return {group,key:''}
   const plate=document.createElement('canvas'),sheet=document.createElement('canvas')
   plate.width=sheet.width=384;plate.height=sheet.height=576
   const pen=plate.getContext('2d')
   const wash=pen.createLinearGradient(0,0,384,576)
   wash.addColorStop(0,'#2d1a44');wash.addColorStop(.55,'#1c1230');wash.addColorStop(1,'#33183a')
   pen.fillStyle='#000';pen.fillRect(0,0,384,576)
   pen.fillStyle=wash;pen.beginPath();pen.roundRect(6,6,372,564,26);pen.fill()
   // Broad dry strokes, then a gold rule drawn three times a little out of register.
   let seed=41+side*7
   const rnd=()=>(seed=seed*16807%2147483647)/2147483647
   pen.lineCap='round'
   for(let k=0;k<46;k++){
     pen.strokeStyle=k%3?'rgba(120,70,150,.10)':'rgba(255,170,120,.06)';pen.lineWidth=10+22*rnd()
     const y=20+536*rnd(),x=20+120*rnd()
     pen.beginPath();pen.moveTo(x,y);pen.quadraticCurveTo(190,y+30*(rnd()-.5),364-120*rnd(),y+18*(rnd()-.5));pen.stroke()
   }
   for(let k=0;k<3;k++){
     pen.strokeStyle=['rgba(255,217,138,.9)','rgba(190,125,60,.7)','rgba(255,240,200,.35)'][k];pen.lineWidth=[4,7,1.5][k]
     pen.beginPath();pen.roundRect(17+k*1.5+2*rnd(),17+k*1.5+2*rnd(),350-k*3,542-k*3,20);pen.stroke()
   }
   for(const [cx,cy] of [[40,40],[344,40],[40,536],[344,536]]){
     pen.fillStyle='#ffd98a';pen.beginPath();pen.moveTo(cx,cy-11);pen.lineTo(cx+8,cy);pen.lineTo(cx,cy+11);pen.lineTo(cx-8,cy);pen.fill()
   }
   const grain=pen.getImageData(0,0,384,576),px=grain.data
   for(let k=0;k<px.length;k+=4){
     const n=.84+.3*rnd()
     px[k]*=n;px[k+1]*=n;px[k+2]*=n
   }
   pen.putImageData(grain,0,0)
   const map=new T.CanvasTexture(sheet)
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   mesh(group,new T.PlaneGeometry(3.3,4.95),new T.MeshBasicMaterial({map,fog:false}),0,0,0)
   return {group,key:'',plate,map,ink:sheet.getContext('2d')}
 })
 function paintSign(sign,key,draw){
   if(!sign.ink||sign.key===key)return
   sign.key=key
   const pen=sign.ink
   pen.drawImage(sign.plate,0,0)
   pen.textAlign='center';pen.textBaseline='middle';pen.fillStyle=INK
   draw(pen,(text,size,y,weight=600)=>{pen.font=weight+' '+size+'px '+FONT;pen.fillText(text,192,y)})
   sign.map.needsUpdate=true
 }
 const rule=(pen,y)=>{pen.fillStyle='rgba(255,217,138,.55)';pen.fillRect(70,y,244,2);pen.fillStyle=INK}
 const side=new T.Vector3(),lift=new T.Vector3(),ahead=new T.Vector3(),perch=new T.Vector3()
 const board=new T.Object3D()
 board.name='Board'
 scene.add(board)
 const budGold=alloy(0xffc94f,.5,.3)
 // A bud petal is a plump, inked leaf painted from a deep rose hinge to a pale tip.
 const budPetal=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.5,metalness:0,envMapIntensity:.3}),budInk=new T.MeshBasicMaterial({color:0x4a1432,side:T.BackSide})
 const petalCut=new T.SphereGeometry(.5,6,4).scale(.46,.3,1.02).toNonIndexed()
 {
   const at=petalCut.attributes.position,shade=new Float32Array(at.count*3),tint=new T.Color(),hinge=new T.Color(0x9a2a5a),mid=new T.Color(0xd9558a),tip=new T.Color(0xffc9a8)
   for(let v=0;v<at.count;v++){
     const t=at.getZ(v)/1.02+.5,odd=Math.floor(v/3)%2?.9:1.05
     if(t<.55)tint.copy(hinge).lerp(mid,t/.55);else tint.copy(mid).lerp(tip,(t-.55)/.45)
     shade.set([tint.r*odd,tint.g*odd,tint.b*odd],v*3)
   }
   petalCut.setAttribute('color',new T.BufferAttribute(shade,3))
 }
 // Petal and keyline are one mesh with two material groups, so a bud stays the same handful of objects.
 const petalForm=mergeGeometries([petalCut,petalCut.clone().scale(1.1,1.25,1.05)],true),petalSkins=[budPetal,budInk]
 const blooming=[],buds=[]
 let previous,relay
 let stacks,idx,level,current,next,total,time,points,flash,combo,timer
 let pick,difficulty,programme,stage,progress,full,busy,ending,won,done
 let streak,supplied,landed,shake,clock,facts,wave,probed='',match=false,closeUp=1
 const season=()=>programme.acts[stage]
 const interval=()=>season().interval
 const guide=ring(scene,new T.MeshBasicMaterial({color:0xffedba}),.82,.045,0,0,0)
 guide.name='Landing'
 guide.rotation.x=-PI/2
 // The landing marker: a broad lit ring on an ink bed with four ticks, at the height the seed will rest.
 ring(guide,new T.MeshBasicMaterial({color:0x2a1638}),.82,.062,0,0,-.03)
 for(let k=0;k<4;k++)box(guide,guide.material,.98*cos(k*PI/2),.98*sin(k*PI/2),0,k%2?.05:.2,k%2?.2:.05,.04)
 const radius=l=>2.15+l*1.83
 function stone(l,j,height,color,locked,y){
   const obj=mesh(pools[l],gems[color],skins[color],0,5,0)
   obj.castShadow=obj.receiveShadow=true
   obj.userData.q={x:0,v:0};obj.userData.air=y!==undefined
   obj.add(new T.LineSegments(cuts[color],edgeMaterial))
   const a=j*PI/4
   obj.position.set(radius(l)*sin(a),y??.45+height*.95,radius(l)*cos(a))
   if(locked)freeze(obj)
   return obj
 }
 function add(l,j,color,locked=false,y){
   const cell={color,locked,obj:stone(l,j,stacks[l][j].length,color,locked,y)}
   stacks[l][j].push(cell)
   return cell
 }
 function plant(rise){
   const {layout,buds:marked=[]}=season()
   for(let l=0;l<2;l++)for(let j=0;j<8;j++)layout(l,j).forEach((spec,h)=>add(l,j,spec%10,spec>=10,rise?-1.4-h*.5:undefined))
   for(const [l,j] of marked){
     const a=j*PI/4,group=new T.Group()
     group.position.set(radius(l)*sin(a),.02,radius(l)*cos(a))
     ring(group,budGold,.66,.05,0,0,0).rotation.x=PI/2
     const leaves=Array.from({length:6},(_,i)=>{
       const hinge=new T.Group()
       hinge.rotation.order='YXZ';hinge.rotation.y=i*PI/3;hinge.rotation.x=-1.15
       mesh(hinge,petalForm,petalSkins,0,0,.5)
       group.add(hinge)
       return hinge
     })
     // A small warm glow in the cup marks a bud that still has to open; no shaft rises from it.
     const light=glow(group,0xffd978,1.5,0,.5,0,.4)
     pools[l].add(group)
     buds.push({ring:l,slot:j,left:season().need,group,leaves,light,open:0})
   }
 }
 function clearBoard(pop){
   for(const cell of stacks.flat(2)){
     if(pop)blooming.push({obj:cell.obj,y:cell.obj.position.y,t:-noise()*.35,color:cell.color})
     else cell.obj.removeFromParent()
   }
   for(const bud of buds)bud.group.removeFromParent()
   buds.length=0
   stacks=pools.map(()=>Array.from({length:8},()=>[]))
 }
 function sync(){
   Object.assign(board.userData,{rings:stacks,buds,ring:level,slot:slot(idx),busy:busy>0||ending>0,act:stage,season:season().name,streak,current,next,score:points,time})
 }
 function supply(){
   const {bomb,wild}=season()
   supplied++
   if(bomb&&supplied%bomb===0)return BOMB
   if(wild&&supplied%wild===0)return WILD
   return pick()
 }
 function reset(){
   for(const {obj} of blooming)obj.removeFromParent()
   blooming.length=0
   pivot.rotation.y=0
   closeUp=1
   pools.forEach(g=>g.rotation.y=0)
   if(stacks)clearBoard(false)
   else stacks=pools.map(()=>Array.from({length:8},()=>[]))
   for(const m of motes){m.life=0;m.sprite.visible=false}
   for(const f of flakes)f.life=0
   for(const r of pulses){r.life=0;r.m.visible=false}
   flakeIndex=pulseIndex=blastLife=0;flakesBusy=true
   hop.x=hop.v=shiver.x=shiver.v=swapPop.x=swapPop.v=0
   previous=-1;relay=false;grain=7;moteIndex=0
   difficulty=modeIndex(api.mode);programme=programmes[difficulty]
   pick=seeds(api.rng)
   idx=total=points=flash=combo=full=stage=progress=busy=ending=streak=supplied=landed=shake=clock=wave=0
   won=done=false;probed=''
   time=programme.time;timer=interval();level=1;current=0;next=2
   facts={acts:0,blooms:0,maxChain:0,maxStreak:0,relays:0,full:0,auto:0,thawed:0,bombed:0,ash:0,buds:0,drops:0}
   flower.scale.setScalar(.92)
   sweep.material.opacity=0
   plant(false)
   sync()
 }
 function advance(){
   facts.acts++
   points+=500*facts.acts
   time+=programme.bonus
   stage++;progress=0;supplied=landed=0
   busy=1.5;wave=.9;shake=.3
   // A season turns: three rings roll out across the board and the gardener leaps.
   hop.v=9
   for(let k=0;k<3;k++)pulse(0,.1,0,[0xffe3a0,0xff8fd8,0x9affec][k],.6,5.2,.9,.24,k*.14)
   clearBoard(true)
   plant(true)
   timer=interval()
   api.sound?.('wave')
 }
 function drop(auto){
   const row=stacks[level],j=slot(idx)
   if(row[j].length>=6){
     time-=programme.penalty;timer=interval();full=1;streak=0;facts.full++
     // A full column refuses the seed: a red ring closes on it and the gardener shudders.
     shiver.v=10
     pulseAt(cursor,0,0xff5544,1.5,.6,.4,.9)
     api.sound?.('empty')
     return
   }
   const kind=current,height=row[j].length
   const out=resolve(row,j,kind)
   out.cell.obj=stone(level,j,height,kind,false,6.2)
   current=next;next=supply();combo=0;flash=full=0
   hop.v=-5;swapPop.v=7
   facts.drops++;landed++
   if(auto)facts.auto++
   const bloomed=out.blast.length>0||out.waves.length>0
   if(bloomed){
     relay=previous>=0&&previous!==level
     if(relay){
       time+=programme.relay;facts.relays++;api.sound?.('relay')
       // A relay: a cyan ring runs from the ring just left to the one now in bloom.
       pulse(0,.12,0,0x9affec,radius(previous),radius(level),.5,.9)
     }
     previous=level
     streak++
     if(streak===3||streak===6||streak===9)api.sound?.('combo',0,1+streak*.04,.2)
   }else{streak=0;relay=false}
   facts.maxStreak=Math.max(facts.maxStreak,streak)
   const gain=multiplier(streak)*(relay?2:1)*(season().buds?2:1)
   if(kind===BOMB){
     blooming.push({obj:out.cell.obj,y:.45+height*.95,t:0,color:BOMB,bomb:true})
     for(const c of out.blast)blooming.push({obj:c.obj,y:.45+c.at*.95,t:.02,color:c.color})
     points+=out.blast.length*60*gain
     facts.bombed+=out.blast.length;shake=.45;hop.v=7
     api.sound?.('burst',0,1,.16)
   }
   out.waves.forEach((w,n)=>{
     combo=n+1
     // Resolve the board now, but keep each winning stone until the
     // falling seed touches its stack. Cascade waves open in sequence.
     for(const c of [...w.removed,...w.ash])blooming.push({obj:c.obj,y:.45+c.at*.95,t:-n*.13,color:c.color})
     for(const c of w.thawed)blooming.push({obj:c.obj,t:-n*.13,thaw:true})
     points+=combo*w.removed.length*100*gain+w.thawed.length*30+w.ash.length*50
     flash=.8
     api.learn();api.sound?.('flower',0,1+combo*.11,.09*combo)
     if(w.thawed.length)api.sound?.('shell',0,1.2,.2+.09*combo)
   })
   if(bloomed){
     flash=.8
     hop.v=Math.max(hop.v,5+1.5*combo)
     shake=Math.max(shake,.1*combo)
     facts.maxChain=Math.max(facts.maxChain,combo)
     facts.thawed+=out.thawed;facts.ash+=out.ash;facts.blooms+=out.removed
     total+=out.removed
     if(season().buds){
       for(const bud of buds)if(bud.left>0&&bud.ring===level&&out.columns.has(bud.slot)){
         bud.left--
         if(!bud.left){
           progress++;facts.buds++;points+=400;api.sound?.('gate',0,1+.06*progress,.25)
           // A golden bud opens: pink petals and two gold rings.
           scatter(bud.group,0xff9cc8,12,3.2,3.4,.6,5,1.6)
           pulseAt(bud.group,-.1,0xffd978,.5,2.4,.6,.9);pulseAt(bud.group,-.1,0xfff2c8,.3,1.5,.5,.8,.12)
         }
       }
     }else progress+=out.removed
   }
   const {ashfall}=season()
   if(ashfall&&landed%ashfall===0){
     // Wilting drops grey ash on a different column every few seeds.
     for(let n=0;n<16;n++){
       const k=(landed*3+n)%16,l=k>>3,c=k&7
       if(stacks[l][c].length<5){add(l,c,ASH,false,6.6);break}
     }
   }
   const {frostbite}=season()
   if(frostbite&&landed%frostbite===0){
     // Night frost reseals the top crystal of one column at a time.
     for(let n=0;n<16;n++){
       const k=(landed*5+n)%16,top=stacks[k>>3][k&7].at(-1)
       if(top&&!top.locked&&top.color<WILD){
         top.locked=true;freeze(top.obj);api.sound?.('freeze',0,1.3,.3)
         // Night frost closes in on the stone as a pale ring and a few falling slivers.
         pulseAt(top.obj,0,0xcfefff,1.9,.7,.5,.9)
         scatter(top.obj,0xdff4ff,2,1.2,1.6,.22,7,1.4,.4)
         break
       }
     }
   }
   timer=interval()
   api.sound?.('seed')
   if(progress>=season().quota){
     if(season().buds){
       won=true;ending=1.4;wave=.9;shake=.4;api.sound?.('wave')
       hop.v=12
       for(let k=0;k<4;k++)pulse(0,.1,0,[0xffe08a,0xff7fd0,0x9affec,0xffffff][k],.5,6.5,1.1,.9,k*.16)
     }
     else advance()
   }
 }
 function press(a){
   if(busy>0||ending>0||done)return
   if(a==='left'||a==='right')api.sound?.('facet',a==='left'?-.45:.45)
   if(a==='up'&&level===1)api.sound?.('inner')
   if(a==='down'&&level===0)api.sound?.('outer')
   if(a==='alt')api.sound?.('swap')
   if(a==='left')idx--
   if(a==='right')idx++
   if(a==='up')level=0
   if(a==='down')level=1
   if(a==='alt'){[current,next]=[next,current];swapPop.v=9}
   if(a==='action')drop(false)
   sync()
 }
 function finish(){
   if(done)return
   done=true
   if(won)points+=2000+Math.max(0,Math.floor(time))*20
   points=Math.round(points)
   Object.assign(facts,{acts:facts.acts+(won?1:0),perfect:facts.full===0&&facts.auto===0,time:Math.round(clock*10)/10,timeLeft:Math.max(0,Math.round(time*10)/10),score:points})
   api.finish(won?'溫室盛開':'日照結束',(won?'全部花期完成':'停在'+season().name)+' · '+total+' 顆晶體 · 最長連開 '+facts.maxStreak,points,won,facts)
 }
 reset()
 const probe=[]
 function update(dt,active){
   if(active&&!done){
     clock+=dt
     if(ending>0){
       ending-=dt
       if(ending<=0)finish()
     }else if(busy>0)busy-=dt
     else{
       time-=dt;timer-=dt;flash-=dt;full-=dt
       if(timer<=0)drop(true)
     }
   }
   if(active&&!done){
     const act=season(),col=stacks[level][slot(idx)]
     // Preview the landing with the real rules, but only when something changed.
     const state=[level,slot(idx),current,facts.drops,stage,busy>0||ending>0].join()
     if(state!==probed){
       probed=state;match=false
       if(col.length<6&&busy<=0&&ending<=0){
         for(let k=0;k<8;k++)probe[k]=stacks[level][k].map(c=>({color:c.color,locked:c.locked}))
         const trial=resolve(probe,slot(idx),current)
         match=trial.blast.length>0||trial.waves.length>0
       }
     }
     api.suggest?.(match?'action':'')
     api.stats(act.name+' '+progress+'/'+act.quota+'　'+(level?'外環':'內環')+' '+(slot(idx)+1)+'/8　'+Math.max(0,Math.ceil(time))+'s'+(streak>1?'　連開 '+streak:''))
     const penalty=programme.penalty
     api.cue(ending>0?'溫室盛開':busy>0?act.line:full>0?(penalty?'滿柱 −'+penalty+' 秒，請換位':'滿柱，請換位'):col.length>=6?'已滿，左右換位':
       flash>0?(relay?'雙環開花　加 '+programme.relay+' 秒':combo>1?'連鎖 ×'+combo+(streak>1?'　連開 ×'+streak:''):streak>1?'連開 ×'+streak:'晶花 ×'+combo):
       timer<2?'自動落下 '+Math.ceil(timer):match?(current===BOMB?'爆晶　炸開周圍九格':current===WILD?'白稜鏡　落下可三連':'落下可三連'):
       current===BOMB?'爆晶　找最高的一疊':act.buds?'讓金色花苞那一柱開花':previous>=0?(previous?'內環雙倍':'外環雙倍'):'對齊兩顆同色晶體')
     if(time<=0&&ending<=0)finish()
     sync()
   }
   for(let k=blooming.length-1;k>=0;k--){
     const b=blooming[k],obj=b.obj
     b.t+=dt
     if(b.thaw){
       if(b.t>.18){
         const shell=obj.children.find(c=>c.material===ice)
         if(shell){
           // The ice breaks away as slivers that fall, with a pale ring where it stood.
           burst(obj,0xbdf1ff,6,2.8)
           scatter(obj,0xe4f6ff,3,2.2,2.2,.24,9,1.4,.35)
           shell.removeFromParent()
         }
         blooming.splice(k,1)
       }
       continue
     }
     obj.position.y+=(b.y-obj.position.y)*Math.min(1,dt*22)
     obj.rotation.y+=dt*3
     if(b.t>.18){
       const t=Math.min(1,(b.t-.18)/.22)
       if(!b.lit){
         b.lit=true;burst(obj,b.bomb?0xffa245:colors[b.color],b.bomb?14:4,b.bomb?4.6:2.4)
         if(b.bomb){
           // A burst crystal: a fireball, two rings of fire and a spray of embers.
           scatter(obj,0xff8a2a,16,5.5,4.5,.5,9,2)
           pulseAt(obj,.3,0xffa245,.5,3.4,.5,1);pulseAt(obj,.3,0xfff0c2,.3,2.2,.4,.9,.06)
           blast.position.copy(at);blastLife=1
         }else if(b.color===ASH){
           // Ash only crumbles: grey flakes that fall straight down.
           scatter(obj,0x8f8496,7,1.2,.6,.34,8,.9,.6)
         }else{
           // A bloom opens into six petals of the crystal's colour over a ring of the same.
           scatter(obj,colors[b.color],6,2.7,3.2,.62,4.5,1.5)
           pulseAt(obj,.35,colors[b.color],.4,1,.3,.5)
         }
       }
       obj.scale.setScalar((1-t)*(1+(b.bomb?.45:.22)*Math.sin(t*Math.PI)))
       obj.children[0].visible=true
       if(t===1){obj.removeFromParent();blooming.splice(k,1)}
     }
   }
   stepPetals(dt);stepPulses(dt)
   blastLife=Math.max(0,blastLife-dt*4.5)
   blast.material.opacity=.7*blastLife
   blast.scale.setScalar(1.5+3.5*(1-blastLife))
   for(const m of motes)if(m.life>0){
     m.life-=dt
     m.sprite.position.addScaledVector(m.v,dt)
     m.v.y-=4.2*dt
     m.sprite.material.opacity=Math.max(0,m.life/m.span)*.9
     if(m.life<=0)m.sprite.visible=false
   }
   pivot.rotation.y+=(-idx*PI/4-pivot.rotation.y)*Math.min(1,dt*14)
   for(let l=0;l<2;l++){
     pools[l].visible=l===0||level===1
     pools[l].rotation.y+=( (level===1&&l===0?PI/8:0)-pools[l].rotation.y)*Math.min(1,dt*15)
     stacks[l].forEach((col,j)=>col.forEach(({obj,color},k)=>{
       const activeColumn=l===level&&j===slot(idx)
       obj.material=(activeColumn?selected:l===level?skins:subdued)[color]
       obj.children[0].visible=l===level
       // Weight: a stone stretches as it falls, squashes when it lands and sends a shudder down its column.
       const u=obj.userData,gap=obj.position.y-(k*.95+.45)
       obj.position.y+=(k*.95+.45-obj.position.y)*Math.min(1,dt*15)
       if(!u.air&&Math.abs(gap)>.5)u.air=true
       else if(u.air&&Math.abs(gap)<.14){
         u.air=false;u.q.v=-6.5
         if(gap>0){
           for(const below of col)if(below.obj!==obj)below.obj.userData.q.v-=2.2
           burst(obj,0xe8d8ff,2,1.5)
         }
       }
       const q=spring(u.q,u.air?Math.min(.22,Math.abs(gap)*.07):0,dt)+(activeColumn?.025*sin(clock*4+k):0)+(color===BOMB?.06*sin(clock*11):0)
       obj.scale.set(1-.5*q,1+q,1-.5*q)
       obj.rotation.y+=dt*(color===BOMB?2.4:.42)
     }))
   }
   for(const bud of buds){
     const open=bud.left?0:1
     bud.open+=(open-bud.open)*Math.min(1,dt*7)
     for(const [i,hinge] of bud.leaves.entries())hinge.rotation.x=-1.15+.72*bud.open+.05*sin(clock*3.1+i*1.3)
     bud.light.visible=bud.left>0
     bud.group.rotation.y+=dt*(.3+2*bud.open*(1-bud.open))
   }
   const r=radius(level)
   const turn=pivot.rotation.y+idx*PI/4
   cursor.position.set(sin(turn)*r,.154,cos(turn)*r)
   cursor.scale.setScalar(1+.06*sin(clock*5))
   const height=stacks[level][slot(idx)].length
   guide.position.copy(cursor.position).y=.3+.95*height
   guide.material.color.setHex(height>=6?0xff5544:0xffedba)
   baseGlow.position.set(cursor.position.x,.036,cursor.position.z)
   notch.position.set(cursor.position.x,.149,cursor.position.z+.91)
   column.position.x=cursor.position.x;column.position.z=cursor.position.z
   // Wide screens are short: bring the waiting seeds down toward the stacks and move the
   // camera in and lower, so the board and its crystals fill the frame height.
   const wideness=Math.min(1,Math.max(0,(camera.aspect-.87)/.25)),hover=7.42-1.02*wideness
   // A tall screen looks down steeply instead, so the round board fills the height as well as the width.
   const tall=T.MathUtils.clamp((.95-camera.aspect)/.4,0,1)
   // The falling seed waits a little above where it will land, never higher than the old hover.
   const wait=Math.min(hover,guide.position.y+2.1)
   preview.forEach((g,i)=>{
     g.position.set(i?1.76:cursor.position.x,i?hover:wait,i?1:cursor.position.z)
     g.children.forEach((obj,k)=>obj.visible=k===(i?next:current))
     g.rotation.y+=dt
   })
   // The waiting seed bobs, trembles as the automatic drop nears, and both pop when they change.
   spring(swapPop,0,dt,220,10);spring(hop,0,dt,150,9);spring(shiver,0,dt,300,9)
   const nervous=timer<1.2&&busy<=0&&ending<=0?1-timer/1.2:0
   preview[0].position.y+=.09*sin(clock*2.4)
   preview[0].position.x+=.035*nervous*sin(clock*47)
   preview[0].scale.setScalar(1+.28*swapPop.x)
   seedLamp.color.setHex(current===BOMB?0xff5a1e:colors[current])
   outline.position.copy(preview[0].position);outline.rotation.y=preview[0].rotation.y;outline.scale.copy(preview[0].scale)
   outline.children.forEach((o,k)=>o.visible=k===current)
   const fallSpan=Math.max(.1,preview[0].position.y-guide.position.y)
   seedShade.position.set(cursor.position.x,guide.position.y-.02,cursor.position.z)
   seedShade.scale.setScalar(.72+.28*Math.min(1,fallSpan/4))
   shaft.position.set(cursor.position.x,guide.position.y+fallSpan/2,cursor.position.z)
   shaft.scale.y=fallSpan;shaft.rotation.y=Math.atan2(camera.position.x-shaft.position.x,camera.position.z-shaft.position.z)
   shaft.material.color.copy(seedLamp.color).lerp(paper,.45)
   seedLamp.position.set(cursor.position.x,guide.position.y+.9,cursor.position.z)
   seedLamp.intensity=7+3*sin(clock*5)+14*Math.max(0,flash)
   boardGlow.material.opacity=.18+.04*sin(clock*1.6)+.2*Math.max(0,flash)+.03*Math.min(8,streak)
   for(const l of lanterns)l.lamp.position.y=l.y+.25*sin(clock*.7+l.phase)
   fireflies.rotation.y=clock*.03;fireflies.position.y=.25*sin(clock*.5)
   pips.forEach((pip,i)=>{
     pip.material=i<streak?pipOn:pipOff
     pip.position.y=.3+(i<streak?.1*sin(clock*5+i):0)
   })
   wave=Math.max(0,wave-dt);shake=Math.max(0,shake-dt*1.6)
   sweep.scale.setScalar(1+(1-wave/.9)*7)
   sweep.material.opacity=wave>0?.24*wave:0
   const grown=.92*(1+.06*stage)*(won?1.5:1)
   flower.scale.setScalar(flower.scale.x+(grown-flower.scale.x)*Math.min(1,dt*4))
   // The gardener breathes, dips to cast each seed, hops when it blooms and shudders at a full column.
   flower.scale.y=flower.scale.x*(1+.16*hop.x+.03*sin(clock*2.1))
   flower.position.set(.12*shiver.x,1.1+.22*Math.max(0,hop.x)+.05*sin(clock*2.1),0)
   flower.rotation.z=.05*sin(clock*1.3)+.25*shiver.x
   flower.rotation.y+=dt*(.82+.25*streak+(won?5:0))
   aura.material.opacity=Math.min(1,.16+Math.max(0,flash)*.5+.04*streak+(won?.5:0))
   aura.scale.setScalar(5+Math.min(8,streak)*.22+(won?3:0))
   if(won&&ending>0&&noise()<dt*30)burst(flower,[0xff7fd0,0xffe08a,0x9affec][moteIndex%3],3,5)
   const jolt=shake*.16
   const far=Math.max(12.2,(10.55-.4*tall)/camera.aspect)
   // With the next seed moved to its signboard the top of a wide frame is free, so the lens steps in.
   const room=T.MathUtils.smoothstep(camera.aspect,1.45,1.6)
   camera.position.set(jolt*sin(clock*71),11.8-2.8*wideness-.42*room+jolt*sin(clock*53),far+(11-far)*wideness-.65*room);camera.lookAt(0,2.15-.3*wideness,0)
   if(tall>0){
     // Same distance, swung up to a steep angle and aimed a little past the centre: the board sits in the
     // lower two thirds and the signboards hang in the space above it.
     // While only the inner ring is in play the lens steps in until that ring spans the frame; the outer ring
     // brings it back out.
     closeUp=1
     const near=T.MathUtils.lerp(1,closeUp,tall)
     const reachOut=Math.hypot(far,9.65)*near,pitch=T.MathUtils.lerp(Math.atan2(9.65,far),1.16,tall)
     camera.position.set(jolt*sin(clock*71),2.15+reachOut*sin(pitch)+jolt*sin(clock*53),reachOut*cos(pitch)-1.2*tall*near)
     camera.lookAt(0,2.15+tall*(1.1*near-2.2*(1-near)),-2.5*tall*near)
   }
   aim.set(0,.6,0).sub(camera.position).normalize()
   mist.position.copy(camera.position).addScaledVector(aim,64)
   mist.quaternion.copy(camera.quaternion)
   wide.value=wideness
   skyGain.value=.58-.2*wideness
   mist.scale.setScalar(64*(1.9+1.3*wideness))
   // Signboards sit on a plane twelve units ahead of the lens. A wide frame hangs them small in its two
   // empty sides, 76% of the way to either edge; a tall frame hangs them side by side above the board.
   side.set(1,0,0).applyQuaternion(camera.quaternion);lift.set(0,1,0).applyQuaternion(camera.quaternion);ahead.set(0,0,-1).applyQuaternion(camera.quaternion)
   const span=12*Math.tan(camera.fov*PI/360),shown=Math.max(room,tall>.6?(tall-.6)/.4:0)
   const reach=tall>0?.42*span*camera.aspect:.76*span*camera.aspect
   // On a phone they hang below the status strip the cabinet lays over the top of the frame.
   const signSize=tall>0?Math.min(.46,.56*span*camera.aspect/3.3)*shown:.8*room,signLift=tall>0?.53*span:.7
   signs.forEach((sign,i)=>{
     const g=sign.group
     g.visible=shown>.02
     if(!g.visible)return
     g.position.copy(camera.position).addScaledVector(ahead,12).addScaledVector(side,i?reach:-reach).addScaledVector(lift,signLift)
     g.quaternion.copy(camera.quaternion);g.scale.setScalar(signSize)
   })
   // The next seed leaves its place beside the falling one and hangs in the well of the right sign.
   perch.copy(camera.position).addScaledVector(ahead,11.3).addScaledVector(side,reach*11.3/12).addScaledVector(lift,(signLift+.17*signSize)*11.3/12-.1*signSize)
   preview[1].position.lerp(perch,shown)
   preview[1].scale.setScalar((1+(tall>0?-.05:.1)*shown)*(1+.28*swapPop.x))
   if(shown>.02){
     const act=season(),last=stage===programme.acts.length-1
     paintSign(signs[0],[stage,progress].join(),(pen,write)=>{
       write('花　期',34,66,500)
       rule(pen,98)
       write(act.name,act.name.length>2?92:124,196,700)
       write(last?'終　幕':'第'+'一二三四五六'[stage]+'幕',38,300,500)
       rule(pen,340)
       write(Math.min(progress,act.quota)+' / '+act.quota,74,408,700)
       pen.fillStyle='rgba(255,217,138,.22)';pen.fillRect(62,462,260,16)
       pen.fillStyle='#ff8fd8';pen.fillRect(62,462,260*Math.min(1,progress/act.quota),16)
       pen.fillStyle=INK
       write(act.buds?'金色花苞':'開花晶體',30,516,500)
     })
     const gain=multiplier(streak)
     paintSign(signs[1],String(gain),(pen,write)=>{
       write('下一顆',52,72,700)
       rule(pen,112)
       pen.fillStyle='rgba(8,4,16,.55)';pen.beginPath();pen.arc(192,268,112,0,2*PI);pen.fill()
       pen.strokeStyle='rgba(255,217,138,.8)';pen.lineWidth=4;pen.beginPath();pen.arc(192,268,112,0,2*PI);pen.stroke()
       pen.fillStyle=INK
       rule(pen,418)
       write('連開倍率',30,456,500)
       write('×'+gain,64,514,700)
     })
   }
 }
 return {portraits:[photoAnchor(flower,.46,2.3)],press,reset,update,get intensity(){return Math.min(1,streak/8)}}
},true),{medals,feats})
