import {modeIndex} from '../arcade/pace.js'
import {anchor as photoAnchor} from '../arcade/portrait.js'
import {T,mesh,box,ring,axis,game,neon,alloy,glow,weld,clamp,artifact} from './terminal.js'
import {atmosphere} from './cinema.js'
const V=(...p)=>new T.Vector3(...p)
const {sin,cos,PI,abs,sign:signOf,hypot,max,min,round,floor:floorOf}=Math
export const reach=(p,q,r)=>p.distanceToSquared(q)<=r*r
export function sling(body,velocity,anchor,dt){
 const line=anchor.clone().sub(body)
 const d=line.length()
 line.normalize()
 const stretch=Math.max(0,d-7)
 const force=Math.min(44,stretch*4+Math.max(0,-velocity.dot(line))*3)
 velocity.addScaledVector(line,force*dt)
 return force
}
// One run is a chain of foundry sections. Each ends at a smelter mouth, and the
// last one triggers the collapse. The three difficulties use different chains.
export const sections=[
 [{kind:'wall',name:'貨櫃走廊',short:'走廊',gates:3},{kind:'press',name:'衝壓機廊',short:'衝壓',gates:3},{kind:'escape',name:'崩塌逃脫',short:'逃脫',gates:2}],
 [{kind:'wall',name:'貨櫃走廊',short:'走廊',gates:4},{kind:'press',name:'衝壓機廊',short:'衝壓',gates:4,slag:1},{kind:'arm',name:'熔流旋臂',short:'旋臂',gates:4,slag:1},{kind:'escape',name:'崩塌逃脫',short:'逃脫',gates:3}],
 [{kind:'wall',name:'貨櫃走廊',short:'走廊',gates:4,slag:1},{kind:'press',name:'衝壓機廊',short:'衝壓',gates:5,slag:2},{kind:'arm',name:'熔流旋臂',short:'旋臂',gates:5,slag:2},{kind:'mixed',name:'崩裂爐心',short:'爐心',gates:4,slag:2},{kind:'escape',name:'崩塌逃脫',short:'逃脫',gates:5}]
]
export const quotas=[4,8,14]
export const SPACING=44,WALL=2.19,BEAM=1.1,MOUTH=3.4,GRAZE=.85
// First teach the diagonal, then cross sides and vary the distance to the winch.
const lanes=[2,-3,-5,4,5,-2,-5,6,-4,5,6,-3,-6,3,2,-4,5,-5,3,-2,4,-6,5,-3,2,-4,6,-2,3]
export function course(difficulty){
 const slots=[]
 let i=0
 sections[difficulty].forEach((part,section)=>{
   const slot=(kind,n,slag=0)=>{
     const x=lanes[i%lanes.length],sign=i%2?-1:1,z=-39-SPACING*i
     slots.push({kind,section,n,i,x,sign,z,slag});i++
   }
   for(let n=0;n<part.gates;n++)slot(part.kind==='escape'?'girder':part.kind==='mixed'?(n%2?'arm':'press'):part.kind,n,n?part.slag||0:0)
   slot(part.kind==='escape'?'exit':'furnace',part.gates)
 })
 return slots
}
export const loadValue=count=>{let sum=0;for(let k=0;k<count;k++)sum+=500+100*k;return sum}
// Gouache plates painted in code: seams, rivets, dry-brush streaks, grime and a lit
// edge, so welded steel sits in the same world as the painted backdrop.
const rgb=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255]
function paint(shade,size=128){
 const px=new Uint8Array(size*size*4)
 let seed=91
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const c=shade((x+.5)/size,(y+.5)/size,rnd),at=4*(y*size+x)
   for(let k=0;k<3;k++)px[at+k]=clamp(c[k]*255,0,255)
   px[at+3]=c.length>3?clamp(c[3]*255,0,255):255
 }
 const map=new T.DataTexture(px,size,size)
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true
 map.anisotropy=4;map.needsUpdate=true
 return map
}
const blend=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
const tone=(c,k)=>[c[0]*k,c[1]*k,c[2]*k]
// Dry-brush value shared by every plate: broad streaks, blotches and paper grain.
const brush=(u,v,rnd)=>1+.07*sin(u*37+sin(v*9)*2)+.05*sin(u*13-v*7+1)+.04*sin(v*71+u*5)+(rnd()-.5)*.12
const rivet=(u,v,n,rows,stretch)=>{
 let best=9
 for(const row of rows)best=min(best,hypot(((u*n)%1-.5)/n,(v-row)*stretch))
 return best
}
// Hazard paint is aged ochre, not signal yellow: only cores and the furnace mouth own pure gold.
const hazard=(t,k)=>tone(t%1<.5?rgb(0xa8803a):rgb(0x1b1c24),k)
// A steel panel: `tall` is the height of one tile relative to its width.
const plateShade=(base,lit,{tall=1,band=0,grooves=0}={})=>(u,v,rnd)=>{
 const k=brush(u,v,rnd)*(.74+.34*v)
 let c=tone(rgb(base),k)
 if(grooves)c=tone(c,.86+.2*(sin(v*grooves*6.283)>.2))
 if(band&&v<band)c=hazard(u*3+v*3*tall,k*1.05)
 const edge=min(u,1-u,v*tall,(1-v)*tall)
 if(edge<.03)c=tone(c,.5)
 else if(edge<.075)c=u<.1||v>.5?blend(c,rgb(lit),.6):tone(c,.72)
 const d=rivet(u,v,4,[.12/tall+band,1-.12/tall],tall)
 if(d<.03)c=d<.016?blend(c,rgb(lit),.7):tone(c,.5)
 // Rust weeps down from the upper seam.
 const weep=sin(u*23+2)*sin(u*57)
 if(weep>.55&&v>.55&&v<.97-.03/tall)c=blend(c,rgb(0x9a4a22),(weep-.55)*1.6*(v-.55)*2.2)
 return c
}
const painted=(map,metalness=.25,roughness=.72,glowing=.2)=>new T.MeshStandardMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:glowing,metalness,roughness})
const medals={practice:[6000,8600,10200],arcade:[10000,14500,17200],expert:[17500,22000,25500]}
const feats=[
 {id:'no-damage',name:'毫髮無傷',hint:'街機或挑戰不受傷逃出鑄場',test:(f,run)=>run.won&&run.mode!=='practice'&&f.damage===0},
 {id:'graze-five',name:'貼壁飛行',hint:'一局內擦身掠過障礙五次',test:f=>f.graze>=5},
 {id:'full-load',name:'滿載投遞',hint:'一次把四枚以上礦芯送進精煉爐',test:f=>f.bestLoad>=4},
 {id:'sling-three',name:'甩索採礦',hint:'繫著磁索或剛放開時採到三枚礦芯',test:f=>f.slings>=3},
 {id:'clean-sweep',name:'一枚不漏',hint:'挑戰難度把全部礦芯送進精煉爐並逃出',test:(f,run)=>run.won&&run.mode==='expert'&&f.delivered===f.available}
]
export const foundry=Object.assign(game('drift','左桿上下左右飛行，穿過貨櫃上方或下方。按住 A 繫住亮起的吊環，放開沿切線掠取金色礦芯。B 減速，可用來等旋臂轉開。採到的礦芯先載在船上，飛進每區盡頭的精煉爐口才算數，一次送越多越值錢，途中擦撞會掉一枚。貼著障礙邊緣掠過算擦身加分。受損時可走另一側，穿過青環修復船體。最後一座爐點燃後鑄場崩塌，全速衝向出口，別被熔流追上。','方向鍵 飛行　Space 磁索　X 煞車',[['action','磁索'],['alt','煞車']],({scene,camera,api})=>{
 atmosphere(scene,'courier','drift')
 // Calm the flight path: a dimmer painted plate and thicker navy haze let the far arches sink back,
 // so the tug, the cores and the gates stay the brightest, sharpest things in view.
 for(const o of scene.children)if(o.material?.uniforms?.skyGain)o.material.uniforms.skyGain.value=.11
 scene.fog=new T.FogExp2(0x1d3650,.021)
 const steel=alloy(0x566575),black=alloy(0x202739),gold=alloy(0xc26e2d),hot=neon(0xff8a26),mint=neon(0x5affef)
 const rust=alloy(0xb3371e,.08,.77),molten=neon(0xff5a1a,2.6),slagRock=new T.MeshStandardMaterial({color:0x4a2a20,emissive:0xff4a10,emissiveIntensity:.14,metalness:.2,roughness:.85,flatShading:true})
 const tiled=(shade,x,y)=>{const map=paint(shade);map.repeat.set(x,y);return map}
 // Large structure wears painted plates; small trim keeps the plain alloys.
 const column=painted(tiled(plateShade(0x2f3f55,0x8fa0ae,{tall:4}),1,3),.25,.72,.07)
 column.color.setRGB(.25,.27,.3);column.emissiveIntensity=.025
 // Side fins: two panels a tile, pale steel above navy, a recessed lamp strip down the middle,
 // hazard paint at the foot and furnace light bouncing up into every panel.
 const finLamp=(u,v)=>abs(u-.5)<.05&&(v*2)%1>.1&&(v*2)%1<.9
 const lampTone=v=>rgb(v>=.5?0x9af4ff:0xffc56a)
 const finShade=(u,v,rnd)=>{
   const k=brush(u,v,rnd),upper=v>=.5,pv=(v*2)%1,strip=abs(u-.5)
   let c=tone(rgb(upper?0x33597a:0x22335a),k*(.58+.5*pv))
   c=blend(c,rgb(0xe07a3a),.42*max(0,1-pv*2.4)*(upper?.55:1))
   if(strip<.12)c=tone(c,.42)
   const edge=min(u,1-u,pv*1.4,(1-pv)*1.4)
   if(edge<.03)c=tone(c,.38)
   else if(edge<.075)c=blend(c,rgb(0xf2cf9c),.6)
   const d=rivet(u,pv,4,[.14,.86],1.4)
   if(d<.03&&strip>.14)c=d<.016?blend(c,rgb(0xf2cf9c),.7):tone(c,.5)
   return c
 }
 const fin=new T.MeshStandardMaterial({
   map:tiled((u,v,rnd)=>finLamp(u,v)?lampTone(v):finShade(u,v,rnd),1,3),emissive:0xffffff,
   emissiveMap:tiled((u,v,rnd)=>finLamp(u,v)?tone(lampTone(v),.7):tone(finShade(u,v,rnd),.1),1,3),emissiveIntensity:.24,metalness:.25,roughness:.72})
 // The leaning fins frame the corridor, so they stay in shadow: the cores and rings carry the light.
 fin.color.setRGB(.17,.19,.21);fin.emissiveIntensity=.09
 const block=painted(tiled(plateShade(0x26334d,0x86d2de),1,1))
 const blockWarm=painted(tiled(plateShade(0x8a4a2c,0xf5dca6),1,1)),blockPale=painted(tiled(plateShade(0x4f7f96,0xe6f6ff),1,1))
 const deck=painted(tiled(plateShade(0x7a5a3a,0xc9b48c,{tall:1,grooves:5}),1,3),.2,.78,.06)
 deck.color.setScalar(.92)
 // Side structure beyond the flight corridor sits back in haze: muted pipes, banked kerb lights, darker ring blocks.
 const farPipe=alloy(0x24211f),farKerb=neon(0x5a3a26,.35),farSteel=alloy(0x222a32)
 // Round eight: the steelwork is scenery. Everything in the span that is not a catwalk deck is held to a
 // dark, grey-blue value, so the lane, the tug, the hazards and the cores are the only saturated, lit things.
 const bgSteel=alloy(0x27303a,.5,.6),bgBlack=alloy(0x12161f,.5,.6),bgEdge=alloy(0x33434c,.3,.6),bgHot=neon(0x6a4226,.45),bgMint=neon(0x2c6a66,.45)
 for(const m of [block,blockWarm,blockPale]){m.color.setRGB(.26,.28,.31);m.emissiveIntensity=.05}
 // Shipping container: corrugated sides, sun-faded top, grime at the sill.
 // Liveries alternate along the row, so the tug never flies at one unbroken red wall.
 const hulls=[0xc63c22,0x178a9c,0xc8881c].map(base=>painted(paint((u,v,rnd)=>{
   const fold=sin(u*9*6.283)
   let c=tone(rgb(base),brush(u,v,rnd)*(.7+.36*v)*(.86+.16*(fold>0)+.1*(fold>.86)))
   const edge=min(u,1-u,v,1-v)
   if(edge<.045)c=edge<.02?tone(c,.45):blend(c,rgb(0xffc58a),.35)
   // A stencilled panel and a pale stripe break up each side.
   if(abs(u-.5)<.2&&abs(v-.62)<.09)c=abs(u-.5)<.18&&abs(v-.62)<.07?tone(c,.62):blend(c,rgb(0xf2e2c0),.7)
   if(v>.86&&v<.9)c=blend(c,rgb(0xf2e2c0),.55)
   if(v<.2)c=blend(c,rgb(0x2a1714),(.2-v)*2.6)
   return c
 }),.2,.74,.36))
 // Hazard lips cap the face of the row top and bottom, out to the edge the hull really strikes.
 const hazBeam=painted(tiled((u,v,rnd)=>{
   const k=brush(u,v,rnd)
   let c=tone((u*2+v*.5)%1<.5?rgb(0xffc22a):rgb(0x15161e),k)
   if(min(v,1-v)<.1)c=tone(c,.5)
   return c
 },2,1),.2,.6,.8)
 // Rotor arm: hazard chevrons along both lips and a trough of melt down the middle.
 const trough=v=>abs(v-.5)<.13
 const armMap=tiled((u,v,rnd)=>{
   const k=brush(u,v,rnd)
   const lip=abs(v-.5)
   if(trough(v))return blend(rgb(0xffe07a),rgb(0xff5a14),clamp(lip/.13,0,1)**1.5*(.8+.4*sin(u*31+v*40)))
   if(lip<.18)return tone(rgb(0x2a2f3c),k*(lip<.155?.7:1.5))
   let c=tone((u*2.5+lip*2.4)%1<.5?rgb(0xffc22a):rgb(0x15161e),k*(.82+.3*lip))
   if(min(v,1-v)<.035)c=tone(c,.45)
   const d=rivet(u,v,8,[.085,.915],.5)
   if(d<.014)c=d<.007?rgb(0xffe6b0):tone(c,.4)
   return c
 },6,1)
 // The same amber and black stripe edges every solid thing in the lane, and nothing else in the foundry wears it.
 const hazEdge=painted(tiled((u,v,rnd)=>tone((u+v*.25)%1<.5?rgb(0xffc22a):rgb(0x15161e),brush(u,v,rnd)),18,1),.2,.6,.8)
 const armGlow=tiled((u,v)=>trough(v)?tone(blend(rgb(0xffd56a),rgb(0xff4a10),clamp(abs(v-.5)/.13,0,1)),.75+.25*sin(u*31+v*40)):[0,0,0],6,1)
 const armSkin=new T.MeshStandardMaterial({map:armMap,emissive:0xffffff,emissiveMap:armGlow,emissiveIntensity:1.5,metalness:.3,roughness:.6})
 // Fallen girder: red-oxide web with painted cross-bracing between stiffeners.
 // The web is cut away between the braces: a lattice the pilot can see the tunnel through.
 const web=painted(tiled((u,v,rnd)=>{
   let c=tone(rgb(0xb4462a),brush(u,v,rnd)*(.72+.36*v))
   const brace=min(abs(u-v),abs(u-(1-v)))
   const solid=brace>.062&&min(v,1-v)>.15&&min(u,1-u)>.055?0:1
   if(brace<.045)c=brace<.028?tone(c,.55):blend(c,rgb(0xffb888),.4)
   if(min(v,1-v)<.07)c=tone(c,.5)
   const d=rivet(u,v,4,[.14,.86],1)
   if(d<.03)c=d<.016?blend(c,rgb(0xffd0a0),.6):tone(c,.45)
   return [c[0],c[1],c[2],solid]
 },12,1),.25,.7,.36)
 web.alphaTest=.5;web.side=T.DoubleSide
 const flange=new T.MeshStandardMaterial({color:0x9a3a22,emissive:0x5a1c0e,emissiveIntensity:.7,metalness:.35,roughness:.6}),yellow=alloy(0xa87c30,.3,.6),bolt=alloy(0xc9d3da,.6,.35),lampRed=neon(0xff3a1c,2.4)
 const edge=alloy(0x6f97a8,.3,.55)
 // Arch trim is kept dull and sparse: it rings the vanishing point the pilot is steering into.
 const dull=alloy(0x3a3228,.4,.6),ember=neon(0x6a3c1c,.5)
 // Things the pilot must find wear reserved light that the haze never dims: white-gold for cores
 // and the furnace mouth, white-mint for the winch ring and the exit. Each sits on a dark backing
 // and under a tall beacon streak, so it reads through the steelwork.
 const oreSkin=new T.MeshStandardMaterial({color:0xffc21e,emissive:0xffa000,emissiveIntensity:1.25,metalness:.1,roughness:.35,flatShading:true,fog:false})
 const oreInk=new T.MeshBasicMaterial({color:0x160a02,side:T.BackSide,fog:false})
 const oreFacet=new T.MeshBasicMaterial({color:0xfffbe0,wireframe:true,fog:false})
 const beaconSkin=new T.MeshBasicMaterial({color:new T.Color(0xfff2a8).multiplyScalar(1.5),fog:false})
 const pinSkin=new T.MeshBasicMaterial({color:new T.Color(0xd8fff6).multiplyScalar(1.5),fog:false})
 const mouthSkin=new T.MeshBasicMaterial({color:new T.Color(0xffe27a).multiplyScalar(1.6),fog:false})
 const doorSkin=new T.MeshBasicMaterial({color:new T.Color(0xb8fff2).multiplyScalar(1.6),fog:false})
 const soft=glow(new T.Group(),0xffffff,1,0,0,0).material.map
 const lit=(parent,color,w,h,opacity,z=0)=>{const s=glow(parent,color,1,0,0,z,opacity);s.scale.set(w,h,1);s.material.fog=false;return s}
 const backed=(parent,size,opacity=.6)=>{
   const s=new T.Sprite(new T.SpriteMaterial({map:soft,color:0x02060d,transparent:true,opacity,depthWrite:false,fog:false}))
   s.scale.setScalar(size);s.renderOrder=-2;parent.add(s)
   return s
 }
 const ship=artifact(scene,'Winch',0,0,0,.71),tugModel=ship.children[0]
 const kit=tugModel.getObjectByName('hull'),mast=tugModel.getObjectByName('mast'),flaps=[0,1].map(k=>tugModel.getObjectByName('flap'+k))
 const {dark:tugDark,lamp:roseLamp}=tugModel.userData.skins
 const geo=new T.Group()
 scene.add(geo)
 const lights=[new T.PointLight(0xff8325,75,22),new T.PointLight(0x7bdbff,63,22),new T.PointLight(0xff3a12,0,40)]
 scene.add(...lights)
 // The tug owns rose-magenta: no girder, core, ring or furnace in the foundry wears it.
 const coarse=typeof matchMedia!=='undefined'&&matchMedia('(pointer: coarse)').matches
 // The nose lamp throws a short warm beam ahead: a second cue for which end leads.
 const beamGeo=new T.ConeGeometry(1,1,12,4,true).rotateX(PI/2).translate(0,0,-.5)
 {
   const at=beamGeo.attributes.position,fade=new Float32Array(at.count*3)
   for(let i=0;i<at.count;i++)fade.fill((1+at.getZ(i))**1.7,i*3,i*3+3)
   beamGeo.setAttribute('color',new T.BufferAttribute(fade,3))
 }
 const beam=mesh(ship,beamGeo,new T.MeshBasicMaterial({color:0xffe9b0,vertexColors:true,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}),0,.06,-2.74)
 beam.scale.set(1.25,.8,6.5)
 const noseGlow=glow(ship,0xfff0c4,.8,0,.06,-2.8,.7)
 noseGlow.material.fog=false
 // Parts that move on their own: a whip aerial, two elevons and the engine flames.
 const flameGeo=new T.ConeGeometry(1,1,10,5,true).rotateX(PI/2).translate(0,0,.5)
 {
   // The plume burns out along its length instead of ending in a point of solid colour.
   const at=flameGeo.attributes.position,fade=new Float32Array(at.count*3)
   for(let i=0;i<at.count;i++)fade.fill((1-at.getZ(i))**1.6,i*3,i*3+3)
   flameGeo.setAttribute('color',new T.BufferAttribute(fade,3))
 }
 const flameOut=new T.MeshBasicMaterial({color:0xff2f8a,vertexColors:true,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false})
 const flameIn=new T.MeshBasicMaterial({color:0xffd8ec,vertexColors:true,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,fog:false})
 const flames=[-1,1].map(s=>[mesh(ship,flameGeo,flameOut,s*.74,0,1.3),mesh(ship,flameGeo,flameIn,s*.74,0,1.3)])
 // The tether is a braided line that sags when slack and snaps straight under load.
 const SEG=12
 const cable=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({fog:false}),SEG)
 cable.frustumCulled=false;cable.visible=false;scene.add(cable)
 {
   const strand=new T.Color()
   for(let k=0;k<SEG;k++)cable.setColorAt(k,strand.setHex(k%2?0xff4f9a:0xffe9d2))
 }
 const claw=ring(scene,roseLamp,.52,.075,0,0,0),pulse=glow(scene,0xffb0d8,1.2,0,0,0,.9)
 claw.visible=pulse.visible=false;pulse.material.fog=false
 const knot=new T.Object3D(),ropeA=V(),ropeB=V()
 // Cores in the hold ride round the hull on the magnet, each a little behind the last.
 const nugget=new T.IcosahedronGeometry(.13,0)
 const haul=Array.from({length:8},()=>{
   const stone=mesh(scene,nugget,oreSkin,0,0,0)
   stone.visible=false
   return {stone,on:0}
 })
 const sink=V()
 // Pooled effects, all built here so every shader is compiled with the scene.
 const hoopGeo=new T.TorusGeometry(1,.03,5,48)
 const hoops=Array.from({length:10},()=>{
   const m=mesh(scene,hoopGeo,new T.MeshBasicMaterial({transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false}),0,0,0)
   m.visible=false;m.frustumCulled=false
   return {m,life:0,span:1,from:1,to:1,ride:false}
 })
 const FLAKES=44
 const flakes=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({fog:false}),FLAKES)
 flakes.frustumCulled=false;scene.add(flakes)
 const flake=Array.from({length:FLAKES},()=>({p:V(),v:V(),life:0,span:1,size:.1,spin:0}))
 const blasts=[0,1,2].map(()=>{
   const sprite=glow(scene,0xffffff,1,0,0,0,0)
   sprite.material.fog=false;sprite.visible=false
   return {sprite,life:0,span:1,size:1}
 })
 const tint=new T.Color()
 let hoopIndex=0,flakeIndex=0,blastIndex=0,fxSeed=7,flakesLive=true
 const fxRand=()=>(fxSeed=fxSeed*16807%2147483647)/2147483647
 function hoop(at,color,from,to,seconds=.45,ride=false){
   const h=hoops[hoopIndex++%hoops.length]
   h.life=h.span=seconds;h.from=from;h.to=to;h.ride=ride
   h.m.position.copy(at);h.m.material.color.setHex(color);h.m.material.opacity=.95
   h.m.scale.setScalar(from);h.m.visible=true
 }
 function shatter(at,color,amount,speed,size,back=0){
   for(let i=0;i<amount;i++){
     const k=flakeIndex++%FLAKES,f=flake[k]
     f.p.copy(at);f.v.set((fxRand()-.5)*speed,(fxRand()-.3)*speed,(fxRand()-.5)*speed+back)
     f.life=f.span=.4+.5*fxRand();f.size=size*(.6+.8*fxRand());f.spin=6+10*fxRand()
     flakes.setColorAt(k,tint.setHex(color))
   }
   flakes.instanceColor.needsUpdate=true;flakesLive=true
 }
 function blast(at,color,size,seconds=.3){
   const b=blasts[blastIndex++%blasts.length]
   b.life=b.span=seconds;b.size=size
   b.sprite.position.copy(at);b.sprite.material.color.setHex(color);b.sprite.material.opacity=.95
   b.sprite.scale.setScalar(size*.5);b.sprite.visible=true
 }
 for(let k=0;k<FLAKES;k++)flakes.setColorAt(k,tint.setHex(0))
 // Backdrop haze: a navy veil between the steelwork and the painted plate, so the plate's yellow
 // girders and furnace glow fall back in value while the tunnel in front keeps its contrast.
 const veil=mesh(scene,new T.SphereGeometry(74,24,12),new T.MeshBasicMaterial({color:0x0d1828,transparent:true,opacity:.8,side:T.BackSide,depthWrite:false,fog:false}),0,0,0)
 veil.frustumCulled=false;veil.renderOrder=-90
 // The key light travels with the tug, so its shadow and the rotor's fall across crates and decks.
 const key=scene.children.find(o=>o.isDirectionalLight&&o.castShadow)
 if(key){
   scene.add(key.target)
   Object.assign(key.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.5,far:38})
   key.shadow.mapSize.set(coarse?512:1024,coarse?512:1024);key.shadow.bias=-.0008
 }
 // Sky light is the plate's teal vault; the bounce from below is furnace orange.
 const dome=scene.children.find(o=>o.isHemisphereLight)
 if(dome){dome.color.setHex(0x9fd4e6);dome.groundColor.setHex(0x8a4a2c)}
 const jet=[-1,1].map(s=>glow(ship,0xff4fa8,1,s*.74,0,1.34,.5))
 // The tug has to read at a glance on a phone: white-hot engine cores, a soft dark
 // backing that lifts it off the clutter, a warm halo, and an ink shell once the model loads.
 const core=[-1,1].map(s=>glow(ship,0xffd6ea,.5,s*.74,0,1.4,.8))
 const backing=new T.Sprite(new T.SpriteMaterial({map:jet[0].material.map,color:0x02070f,transparent:true,opacity:.62,depthWrite:false}))
 backing.position.set(0,.1,-1.6);backing.scale.set(8.4,6.2,1)
 const halo=glow(ship,0xff8ac0,4.8,0,.15,-1.2,.07)
 ship.add(backing)
 // Two keylines: ink against bright plates, then a pale rim against red, yellow and shadow.
 const ink=new T.MeshBasicMaterial({color:0x040a16,side:T.BackSide})
 // A warm-white rim from above and ahead, kept short so it paints the hull and not the far columns.
 const rimLight=new T.PointLight(0xffe6d2,11,5.5)
 ship.add(rimLight);rimLight.position.set(0,2.6,-2.4)
 // Light that the glowing things really throw: the engines wash decks and crates behind the tug,
 // the next core gilds the steel around it, and the winch ring lends its mint to its mast.
 const burn=new T.PointLight(0xff5a9c,40,11)
 ship.add(burn);burn.position.set(0,-.5,2.4)
 const oreLight=new T.PointLight(0xffb030,0,17),pinLight=new T.PointLight(0x6affe0,0,12)
 scene.add(oreLight,pinLight)
 // The engines wash the catwalk the tug is flying beside: a rose pool on each deck that follows it.
 const wash=[-1,1].map(s=>{
   const m=mesh(scene,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:soft,color:0xff5a9c,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false}),s*9.4,-7.46,0)
   m.rotation.x=-PI/2;m.scale.set(3.4,8,1)
   return m
 })
 let inked=false
 // The tunnel span and the cargo row are welded once and shared by every gate.
 // Round nine: the span is dark but it is lit. Light that falls on steel is painted in as additive pools and
 // emissive strips, welded with the span, so it costs no lamps: the gate's warm spill on its own ring, decks and
 // columns; practical lamps along both catwalks, each with a pool on the planks; and a lamp band on every arch,
 // so the rings count off into the haze. Far spans go pale in the fog, near ones stay dark and sharp.
 const pool=(color,opacity)=>new T.MeshBasicMaterial({map:soft,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,fog:false,side:T.DoubleSide})
 const warmPool=pool(0xff8a3a,.5),lampPool=pool(0xffc98a,.42),archWash=pool(0x4fd0c4,.11),warmWash=pool(0xff7a2e,.17)
 const bulb=new T.MeshBasicMaterial({color:new T.Color(0xffd9a0).multiplyScalar(1.25)}),archLamp=neon(0x49b8ae,1.1),gateLamp=neon(0xff8a3a,1.5)
 const flat=new T.PlaneGeometry(1,1)
 const decal=(surface,x,y,z,w,d,rx=-PI/2,ry=0)=>{const m=mesh(span,flat,surface,x,y,z);m.rotation.set(rx,ry,0);m.scale.set(w,d,1);return m}
 const span=new T.Group()
 for(let j=0;j<4;j++){
   // Arch lamps: a band of short strips under the crown and a wash on the blocks behind them.
   for(let i=2;i<=14;i++){
     const a=i*PI/16,x=12.95*cos(a),y=12.95*sin(a)
     if(i%2===0)box(span,j===0?gateLamp:archLamp,x,y,j*11+.1,.2,.09,.5).rotation.z=a+PI/2
   }
   decal(j===0?warmWash:archWash,0,10.5,j*11+.55,24,9,0)
   for(const s of [-1,1]){
     // A lamp post on the outer rail of each catwalk, with its pool on the planks.
     box(span,bgSteel,s*10.55,-6.6,j*11+3.2,.09,1.9,.09)
     box(span,bgSteel,s*10.3,-5.68,j*11+3.2,.6,.07,.09)
     box(span,bulb,s*10.05,-5.76,j*11+3.2,.2,.09,.16)
     decal(lampPool,s*9.5,-7.48,j*11+3.2,3.1,4.4)
     decal(lampPool,s*11.05,-5.4,j*11+3.2,3.4,4.6,0,-s*PI/2)
   }
 }
 // The gate's own light: it stands at the head of the span and spills warm on the nearest decks and columns.
 for(const s of [-1,1]){
   decal(warmPool,s*9.4,-7.47,.4,3,9)
   decal(warmWash,s*11.05,-1,.2,7,15,0,-s*PI/2)
 }
 for(let j=0;j<4;j++){
   for(let i=0;i<32;i++){
     const a=i*PI/16
     const x=13.66*cos(a),y=13.66*sin(a)
     box(span,i%16===3?blockWarm:i%8===1?blockPale:block,x,y,j*11,.94,1.33,.95).rotation.z=a
     if(i%2===0)for(const s of [-1,1])box(span,i%8?dull:ember,x-.32*s*sin(a),y+.32*s*cos(a),j*11+.5,.86,.24,.07).rotation.z=a+.39
   }
   ring(span,bgSteel,14,.37,0,0,j*11)
   ring(span,j===0?gateLamp:archLamp,13.55,.07,0,0,j*11)
   for(const s of [-1,1]){
     box(span,column,s*11.8,0,j*11,1.4,17,1.3)
     for(const y of [-5.7,0,5.7])box(span,farSteel,s*11.8,y,j*11,1.62,.34,1.52)
     box(span,deck,s*9.4,-7.7,j*11,2.7,.41,8)
     box(span,bgEdge,s*8.02,-7.52,j*11,.07,.07,8)
     box(span,farKerb,s*8.1,-7.5,j*11,.12,.16,7)
   }
 }
 // Round ten: nothing that is only scenery leans or runs across the lane. The fins stand upright against the
 // columns and the overhead rails are gone, so every diagonal left in the frame is something that can be hit.
 const leanY=1,leanZ=0,pipe=new T.CylinderGeometry(.17,.17,44,8)
 for(const s of [-1,1]){
   for(let j=0;j<6;j++){
     // Every other fin only, and no pale lip: fewer diagonals cross a wide frame.
     if(j%2)continue
     box(span,fin,s*11.1,1.5,-j*7,1.1,12,.53)
     // Clamp bands and hazard caps ride the lean of the fin.
     const on=(surface,along,w,h,d)=>{box(span,surface,s*11.1,1.5+along*leanY,-j*7+along*leanZ,w,h,d)}
     for(const along of [-4,0,4])on(bgBlack,along,1.26,.24,.7)
     on(bgBlack,5.85,1.2,.42,.64);on(bgBlack,-5.85,1.2,.42,.64)
   }
   // Service pipes run behind the fins, with a railed catwalk and a lit kerb under them.
   for(const [y,out,surface] of [[-2.7,11.35,gold],[-3.2,11.1,steel],[1.3,11.4,steel],[1.75,11.2,gold]]){
     mesh(span,pipe,surface===gold?farPipe:farSteel,s*out,y,-15).rotation.x=PI/2
     for(let k=0;k<6;k++)box(span,bgBlack,s*out,y,-k*7-3.5,.46,.46,.3)
   }
   box(span,deck,s*10.15,-6.9,-17,1.5,.14,36)
   box(span,farKerb,s*9.38,-6.99,-17,.07,.09,36)
   for(const y of [-6.25,-5.75])box(span,bgEdge,s*9.42,y,-17,.05,.05,36)
   for(let k=0;k<10;k++)box(span,bgSteel,s*9.42,-6.3,1-k*4,.06,1.2,.06)
   // Furnace light pooling at the foot of each wall.
   for(const z of [-8,-26])glow(span,0xd8642a,11,s*11.2,-5.6,z,.04)
 }
 weld(span)
 for(const piece of span.children)piece.castShadow=false
 const crate=new T.Group()
 for(let j=-3;j<=3;j++){
   box(crate,hulls[(j+3)%3],j*3.45,0,0,3.37,3.4,3.5)
   for(let k=-1;k<=1;k++)box(crate,steel,j*3.45+k*1.46,0,1.8,.11,3.32,.18)
   for(let rib=-3;rib<=3;rib+=3)box(crate,steel,j*3.45+rib*.347,0,1.755,.118,2.88,.05)
   for(const s of [-1,1]){
     box(crate,gold,j*3.45+s*1.41,0,1.95,.073,2.94,.083)
     box(crate,steel,j*3.45,s*1.46,1.93,3.2,.17,.12)
     box(crate,hot,j*3.45+s*1.12,1.25,1.84,.51,.116,.045)
   }
   // The hot strip marks the ore side, the mint strip marks the repair side.
   for(const side of [-1,1]){
     box(crate,hazBeam,j*3.45,side*1.95,1.63,3.45,.42,.36)
     box(crate,side>0?hot:mint,j*3.45,side*1.95,1.84,2.9,.11,.12)
   }
 }
 // The way past a container row is over it or under it. Round ten: the marker is part of the row, not a frame
 // hung in the air. Chevrons are painted on the container faces, pointing over the top and under the keel, and a
 // rank of hooded dock lamps stands on each lip: gold on the core side and mint on the repair side.
 const paintGold=new T.MeshStandardMaterial({color:0xffd27a,emissive:0xffa62a,emissiveIntensity:.75,metalness:.05,roughness:.7})
 const paintMint=new T.MeshStandardMaterial({color:0xa8fff0,emissive:0x3fe0c8,emissiveIntensity:.7,metalness:.05,roughness:.7})
 const gapGold=new T.MeshBasicMaterial({color:new T.Color(0xffd76a).multiplyScalar(1.5),fog:false}),gapMint=new T.MeshBasicMaterial({color:new T.Color(0x9dfff0).multiplyScalar(1.4),fog:false})
 for(const side of [-1,1]){
   const skin=side>0?gapGold:gapMint,daub=side>0?paintGold:paintMint
   for(const x of [-3.45,0,3.45])for(const y of [.5,1.08])for(const t of [-1,1]){
     box(crate,daub,x+t*.36,side*y,1.83,.98,.17,.05).rotation.z=-side*t*.72
   }
   for(const x of [-5.175,-1.725,1.725,5.175]){
     box(crate,steel,x,side*2.26,1.62,.2,.3,.2)
     box(crate,black,x,side*2.42,1.74,.62,.1,.46)
     box(crate,skin,x,side*2.35,1.76,.46,.07,.34)
   }
 }
 weld(crate)
 // Winch mast: a steel I-column with clamp collars and a mint lamp strip, yoked at each end.
 // Whichever end meets the ring carries it; the other runs out into the span.
 const davit=new T.Group()
 box(davit,steel,0,0,0,.2,7,.5)
 for(const x of [-.17,.17])box(davit,edge,x,0,0,.08,7,.62)
 box(davit,pinSkin,0,0,.27,.06,6.2,.04)
 for(const y of [-2.4,-1.2,0,1.2,2.4])box(davit,black,0,y,0,.52,.16,.72)
 for(const s of [-1,1]){
   box(davit,black,0,s*3.3,0,.7,.4,.8)
   mesh(davit,new T.CylinderGeometry(.2,.2,.9,10).rotateZ(PI/2),steel,0,s*3.42,0)
   for(const x of [-.38,.38])box(davit,pinSkin,x,s*3.42,.36,.1,.1,.1)
 }
 weld(davit)
 for(const piece of davit.children)piece.castShadow=false
 // Rotor dressing, welded once: bolted hub, lamp housing, clamp bands and striped tips.
 const armKit=new T.Group()
 for(const z of [-.75,.75])ring(armKit,steel,1.74,.15,0,0,z)
 mesh(armKit,new T.CylinderGeometry(1.42,1.5,.14,16),yellow,0,0,.8).rotation.x=PI/2
 mesh(armKit,new T.CylinderGeometry(.98,.98,.1,16),black,0,0,.86).rotation.x=PI/2
 for(let i=0;i<8;i++){
   const a=i*PI/4+PI/8
   mesh(armKit,new T.CylinderGeometry(.13,.13,.2,6),bolt,1.2*cos(a),1.2*sin(a),.9).rotation.x=PI/2
   box(armKit,black,1.2*cos(a+PI/8),1.2*sin(a+PI/8),.88,.3,.09,.04).rotation.z=a+PI/8
 }
 mesh(armKit,new T.CylinderGeometry(.56,.66,.3,12),steel,0,0,1).rotation.x=PI/2
 mesh(armKit,new T.SphereGeometry(.44,14,8,0,PI*2,0,PI/2),lampRed,0,0,1.12).rotation.x=PI/2
 // Teeth round the hub: the rotor reads as a saw, not as another ring.
 for(let i=0;i<10;i++){
   const a=i*PI/5
   mesh(armKit,new T.ConeGeometry(.3,.8,4),i%2?yellow:lampRed,2.08*cos(a),2.08*sin(a),.55).rotation.z=a-PI/2
 }
 for(const s of [-1,1]){
   for(const x of [2.5,6,9.5]){
     box(armKit,steel,s*x,0,0,.3,2.36,1.08)
     for(const y of [-.86,.86])mesh(armKit,new T.CylinderGeometry(.09,.09,.1,6),bolt,s*x,y,.57).rotation.x=PI/2
   }
   // Gussets brace the arm against the hub.
   for(const y of [-1,1])box(armKit,steel,s*2.05,y*.72,.5,1.5,.14,.2).rotation.z=-s*y*.42
   box(armKit,yellow,s*12.6,0,.97,1.34,2.84,.07)
   for(let k=-2;k<=2;k++)box(armKit,black,s*12.6,k*.56,1,1.5,.17,.05).rotation.z=s*.6
   for(const y of [-1.72,1.72])mesh(armKit,new T.SphereGeometry(.2,10,8),lampRed,s*12.6,y,.6)
 }
 weld(armKit)
 // The sweep trails each tip and fades along its length.
 const sweepGeo=new T.TorusGeometry(13.5,.1,5,22,.5)
 {
   const at=sweepGeo.attributes.position,shade=new Float32Array(at.count*3)
   for(let i=0;i<at.count;i++){
     const fade=clamp(1-Math.atan2(at.getY(i),at.getX(i))/.5,0,1)**2
     shade.set([fade,fade*.52,fade*.14],i*3)
   }
   sweepGeo.setAttribute('color',new T.BufferAttribute(shade,3))
 }
 const sweepInk=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})
 // I-beam dressing for the fallen girder: flanges, stiffeners and splice plates.
 const girderKit=new T.Group()
 for(const y of [-1,1]){
   box(girderKit,flange,0,y*1.01,0,27.2,.2,2.1)
   box(girderKit,hazEdge,0,y*.86,1.04,27.2,.3,.08)
 }
 for(let k=0;k<=12;k++)box(girderKit,flange,(k-6)*2.25,0,0,.16,1.84,1.92)
 for(const x of [-6.75,6.75]){
   box(girderKit,steel,x,0,.9,1.5,1.3,.08)
   for(const a of [-1,1])for(const b of [-1,1])mesh(girderKit,new T.CylinderGeometry(.1,.1,.08,6),bolt,x+a*.5,b*.42,.96).rotation.x=PI/2
 }
 weld(girderKit)
 // See-through copies of the bar materials. Only the bar beside the tug ever wears them.
 const ghosts=new Map()
 const ghostOf=solid=>{
   if(!ghosts.has(solid)){
     const copy=solid.clone()
     copy.transparent=true;copy.depthWrite=false
     if(copy.alphaTest)copy.alphaTest=.03
     ghosts.set(solid,copy)
   }
   return ghosts.get(solid)
 }
 // Spikes for the slag, merged once: twelve dark thorns with hot tips.
 const thorns=new T.Group(),tips=new T.Group()
 {
   const at=new T.IcosahedronGeometry(1,0).attributes.position,seen=new Set(),axis=V(),yUp=V(0,1,0)
   for(let k=0;k<at.count;k++){
     axis.fromBufferAttribute(at,k).normalize()
     const id=axis.toArray().map(v=>v.toFixed(2)).join()
     if(seen.has(id))continue
     seen.add(id)
     const thorn=mesh(thorns,new T.ConeGeometry(.3,.62,4),slagRock,axis.x*1.38,axis.y*1.38,axis.z*1.38)
     thorn.quaternion.setFromUnitVectors(yUp,axis)
     const tip=mesh(tips,new T.ConeGeometry(.12,.26,4),lampRed,axis.x*1.6,axis.y*1.6,axis.z*1.6)
     tip.quaternion.copy(thorn.quaternion)
   }
 }
 weld(thorns);weld(tips)
 const spikeGeo=thorns.children[0].geometry,tipGeo=tips.children[0].geometry
 // The warning diamond: a square on its corner with a bar through it, painted once into a small plate.
 const warnData=new Uint8Array(64*64*4)
 for(let k=0;k<4096;k++){
   const x=(k%64-31.5)/32,y=(floorOf(k/64)-31.5)/32,d=abs(x)+abs(y)
   const frame=abs(d-.82)<.09&&min(abs(x),abs(y))>.1,stripe=((x-y)*3.5%1+1)%1<.5
   warnData.set(frame?(stripe?[255,194,42,255]:[21,22,30,255]):d<.75?[24,4,2,80]:[0,0,0,0],k*4)
 }
 const warnMap=new T.DataTexture(warnData,64,64)
 warnMap.colorSpace=T.SRGBColorSpace;warnMap.magFilter=T.LinearFilter;warnMap.needsUpdate=true
 const warnSkin=new T.SpriteMaterial({map:warnMap,transparent:true,depthWrite:false,fog:false})
 const count=max(...[0,1,2].map(d=>course(d).length))
 const rigs=Array.from({length:count},(_,n)=>{
   const group=span.clone()
   geo.add(group)
   const cargo=new T.Group()
   for(const piece of crate.children){
     const part=piece.clone()
     part.material=piece.material.clone()
     cargo.add(part)
   }
   const post=davit.clone()
   post.position.set(0,0,9);group.add(post)
   // One bar serves as the rotating melt arm and as a fallen girder.
   const bar=new T.Group()
   const beam=box(bar,armSkin,0,0,0,27,BEAM*2,.9),girder=box(bar,web,0,0,0,27,BEAM*2,1.7)
   const hub=mesh(bar,new T.CylinderGeometry(1.7,1.7,1.5,10),black,0,0,0)
   hub.rotation.x=PI/2
   // Dressing rides on the piece it belongs to, so it shows and hides with it.
   // The collision test still reads only the bar's angle and BEAM.
   const dress=armKit.clone()
   dress.rotation.x=-PI/2
   // Arms alternate direction with the slot index, and so does the trailing sweep.
   for(const turn of [0,PI]){
     const sweep=mesh(dress,sweepGeo,sweepInk,0,0,.2)
     sweep.rotation.set(n%2?0:PI,0,n%2?turn:-turn)
   }
   const lamp=glow(dress,0xff4a22,3.4,0,0,1.5,.7)
   hub.add(dress)
   const truss=girderKit.clone()
   truss.scale.set(1/27,1/(BEAM*2),1/1.7)
   girder.add(truss)
   // Half the modelled depth: the lattice reads as a truss, not a slab. Collision never reads the mesh.
   girder.scale.z=.85
   for(const s of [-1,1])box(bar,steel,s*12.6,0,0,1.7,3.2,1.9)
   const flare=glow(bar,0xff6a1e,9,0,0,.4,.4)
   group.add(cargo,bar)
   // Every solid piece of the bar, so the one beside the tug can be swapped to see-through copies.
   const barParts=[]
   bar.traverse(o=>{if(o.isMesh&&o.material!==sweepInk){o.userData.solid=o.material;barParts.push(o)}})
   const pin=ring(scene,mint,.79,.106,0,0,0)
   // Winch ring: a wider white-mint bracket, four ticks and a glow around the ring the cable takes.
   ring(pin,pinSkin,1.22,.05,0,0,0)
   for(let k=0;k<4;k++)box(pin,pinSkin,1.5*cos(k*PI/2),1.5*sin(k*PI/2),0,.42,.09,.09).rotation.z=k*PI/2
   backed(pin,4.4,.5);lit(pin,0x7dffe6,5.2,5.2,.5)
   const ore=mesh(scene,new T.IcosahedronGeometry(.83,0),oreSkin,0,0,0)
   // The pickup reach is 2.1 or more, so the stone can be drawn half as large again.
   ore.scale.setScalar(1.5)
   mesh(ore,new T.IcosahedronGeometry(.85,0),oreFacet,0,0,0)
   mesh(ore,new T.IcosahedronGeometry(.97,0),oreInk,0,0,0)
   // A thin white-gold hoop turns with the stone, so even a far core flashes like a coin.
   ring(ore,beaconSkin,1.22,.045,0,0,0)
   backed(ore,4.4);ore.userData.bloom=lit(ore,0xffb52d,3.6,3.6,.5);ore.userData.streak=lit(ore,0xffe9a0,.8,15,.6)
   ore.name='Ore'
   const repair=ring(scene,mint,1.43,.11,0,0,0)
   // The next core's halo pulses and is drawn over the steelwork in front of it.
   const beacon=ring(scene,beaconSkin,1.58,.06,0,0,0)
   const flareOn=lit(beacon,0xffd76a,3.4,3.4,.3)
   beacon.userData.flare=flareOn
   flareOn.material.depthTest=false
   const rocks=[0,1].map(()=>{
     const rock=mesh(scene,new T.IcosahedronGeometry(1.2,0),slagRock,0,0,0)
     mesh(rock,new T.IcosahedronGeometry(1.26,0),new T.MeshBasicMaterial({color:0xff7a2a,wireframe:true}),0,0,0)
     glow(rock,0xff5a1a,2.2,0,0,0,.3)
     // A hazard is never round: the slag is a spiked lump inside a red warning diamond.
     mesh(rock,spikeGeo,slagRock,0,0,0);mesh(rock,tipGeo,lampRed,0,0,0)
     const sign=new T.Sprite(warnSkin);sign.scale.setScalar(4.3);rock.add(sign)
     rock.name='Slag'
     return rock
   })
   const mouth=new T.Group()
   ring(mouth,molten,MOUTH,.3,0,0,0);ring(mouth,steel,MOUTH+.75,.55,0,0,.4)
   for(let i=0;i<8;i++){
     const a=i*PI/4
     box(mouth,i%2?gold:black,(MOUTH+.9)*cos(a),(MOUTH+.9)*sin(a),.2,1.5,.8,1.3).rotation.z=a
   }
   const ember=glow(mouth,0xff8a26,11,0,0,-.4,.55)
   mouth.userData.ember=ember
   ember.material.fog=false
   // A white-gold lip and four inward darts mark where the load goes; a tall streak finds it from afar.
   ring(mouth,mouthSkin,MOUTH-.42,.1,0,0,.25)
   for(let k=0;k<4;k++){
     const a=k*PI/2+PI/4,dart=mesh(mouth,new T.ConeGeometry(.34,.9,3),mouthSkin,(MOUTH-1.15)*cos(a),(MOUTH-1.15)*sin(a),.25)
     dart.rotation.z=a+PI/2
   }
   mouth.userData.streak=lit(mouth,0xffd27a,1.1,26,.5,.2)
   mouth.name='Furnace'
   const door=new T.Group()
   ring(door,mint,6.4,.28,0,0,0);ring(door,steel,7.3,.6,0,0,.5)
   ring(door,doorSkin,5.9,.12,0,0,.2)
   glow(door,0x8ffff0,22,0,0,-3,.6).material.fog=false
   lit(door,0xb8fff2,1.6,40,.5,.2)
   door.name='Exit'
   const mark=new T.Object3D()
   mark.name='Gate'
   scene.add(mouth,door,mark)
   return {group,cargo,post,bar,barParts,ghosted:false,beam,girder,hub,flare,lamp,pin,ore,repair,beacon,rocks,mouth,ember,door,mark,hook:V(),used:false}
 })
 // A soft navy shade far down the tunnel darkens the painted plate around the centre line.
 const shade=new T.Sprite(new T.SpriteMaterial({map:jet[0].material.map,color:0x060d1a,transparent:true,opacity:.92,depthWrite:false,fog:false}))
 shade.scale.set(330,270,1);shade.renderOrder=-50
 scene.add(shade)
 const wall=mesh(scene,new T.CircleGeometry(15,40),new T.MeshBasicMaterial({color:0xff5216,transparent:true,opacity:.3,depthWrite:false,side:T.DoubleSide}),0,0,0)
 const wallGlow=glow(wall,0xff7a1e,44,0,0,-1,.7)
 wall.name='Meltwall'
 const motes=Array.from({length:72},()=>{
   const sprite=glow(scene,0xffffff,.5,0,0,9,0)
   sprite.visible=false
   return {sprite,v:V(),life:0,span:1}
 })
 let moteIndex=0,grain=11
 const scorched=new T.Color(0x3a1410)
 const noise=()=>(grain=grain*16807%2147483647)/2147483647
 function sparks(at,color,amount=8,speed=6,size=.5){
   for(let i=0;i<amount;i++){
     const m=motes[moteIndex++%motes.length]
     m.sprite.visible=true
     m.sprite.position.copy(at)
     m.sprite.material.color.setHex(color)
     m.sprite.scale.setScalar(size*(.6+noise()))
     m.v.set((noise()-.5)*speed,(noise()-.5)*speed,(noise()-.2)*speed+velocity.z*.6)
     m.life=m.span=.35+.5*noise()
   }
 }
 let gates,velocity,life,t,idx,invincible,tension,linked,restored,difficulty,quota,cruise,spent,clean,chain,notice,until
 let roll=0,rollV=0,pitch=0,pitchV=0,sway=0,swayV=0,punch=0,wobble=0,surge=0,reel=0,mend=0,puff=0,hauled=0,sunk=false
 let hold,delivered,collected,lost,score,section,escape,melt,grazeChain,released,shake,kick,done,won,facts,available,dropped,banner,bannerAt
 const p=ship.position
 function place(rig,slot){
   const {kind,x,sign,z,i,n}=slot
   Object.assign(rig,slot,{used:false,hit:false,passed:false,cy:0,angle:0,alive:[false,false],live:true})
   rig.group.position.z=z
   rig.group.visible=true
   const solid=kind==='wall'||kind==='press',turning=kind==='arm'||kind==='girder'
   rig.cargo.visible=solid;rig.bar.visible=turning
   rig.cargo.position.y=0
   rig.cargo.rotation.z=sign>0?0:PI
   rig.amp=kind==='press'?[1.6,2,2][difficulty]:0
   rig.rate=[1.1,1.6,2.3][difficulty];rig.phase=i*1.7
   rig.spin=kind==='arm'?[.5,.7,.95][difficulty]*(i%2?-1:1):0
   rig.base=kind==='arm'?i*.9:(n%2?-1:1)*.55
   rig.beam.visible=rig.flare.visible=kind==='arm';rig.girder.visible=kind==='girder';rig.hub.visible=kind==='arm'
   let ox=x,oy=4*sign
   if(kind==='arm'){const a=sign*PI/2-x*.1;ox=4.4*cos(a);oy=4.4*sin(a)}
   if(kind==='girder'){ox=-4.3*sin(rig.base)*sign;oy=4.3*cos(rig.base)*sign}
   rig.hasOre=solid||turning
   rig.ore.position.set(ox,oy,z-2)
   rig.ore.visible=rig.hasOre;rig.ore.rotation.y=0
   rig.repair.position.set(-ox,-oy,z-2)
   rig.beacon.position.copy(rig.ore.position)
   rig.hook.set(clamp(ox*1.6,-8,8),sign*6,z+9)
   rig.pin.position.copy(rig.hook)
   rig.post.position.set(rig.hook.x,rig.hook.y+sign*4,9)
   rig.post.visible=rig.hasOre
   rig.mouth.position.set(x*.6,sign*1.4,z)
   rig.door.position.set(0,0,z)
   rig.mark.position.set(0,0,z)
   const speed=[0,3.2,4.6][difficulty]
   rig.rocks.forEach((rock,j)=>{
     rig.alive[j]=j<slot.slag
     rock.userData={x0:((i*3.7+j*9)%18)-9,vx:(j?-1:1)*speed,alive:rig.alive[j]}
     rock.position.set(rock.userData.x0,slot.slag>1?(j?.8:-.8):0,z+22-j*3)
   })
 }
 const drift=(rock,time)=>((rock.userData.x0+rock.userData.vx*time+9)%18+18)%18-9
 function reset(){
   difficulty=modeIndex(api.mode);quota=quotas[difficulty];cruise=[8,10,12.5][difficulty]
   spent=done=won=escape=false;clean=chain=bannerAt=0;banner='';notice='';until=0
   p.set(0,0,0);velocity=V(0,0,-cruise);life=5;restored=t=idx=invincible=tension=0;linked=null
   hold=delivered=collected=lost=score=section=melt=grazeChain=shake=kick=dropped=0;released=-9
   const slots=course(difficulty)
   available=slots.filter(s=>s.section<sections[difficulty].length-1&&s.kind!=='furnace').length
   gates=slots.map((slot,i)=>{place(rigs[i],slot);return rigs[i]})
   for(const rig of rigs.slice(slots.length)){
     rig.live=false;rig.mark.userData={}
     for(const part of [rig.group,rig.pin,rig.ore,rig.repair,rig.beacon,rig.mouth,rig.door,...rig.rocks])part.visible=false
   }
   for(const m of motes){m.life=0;m.sprite.visible=false}
   grain=11;moteIndex=0
   roll=rollV=pitch=pitchV=sway=swayV=punch=wobble=surge=reel=mend=puff=hauled=0;sunk=false;fxSeed=7
   for(const h of hoops){h.life=0;h.m.visible=false}
   for(const f of flake)f.life=0
   for(const b of blasts){b.life=0;b.sprite.visible=false}
   for(const c of haul){c.on=0;c.stone.visible=false}
   flakesLive=true;claw.visible=pulse.visible=false
   facts={acts:0,ores:0,delivered:0,available,lost:0,damage:0,graze:0,maxGraze:0,slings:0,bestLoad:0,repairs:0,salvage:0,margin:0}
   cable.visible=wall.visible=false
   scene.fog.color.setHex(0x1d3650)
   lights[0].color.setHex(0xff8325);lights[2].intensity=0
 }
 reset()
 function press(a){if(a==='action'&&!done){
   const gate=gates[idx]
   if(gate?.hasOre&&p.z-gate.hook.z>=22)api.feedback?.('按住磁索，進入範圍自動連接',.62,false)
   api.sound?.('cast')
 }}
 const say=(text,seconds=.95)=>{notice=text;until=t+seconds}
 function hurt(what){
   life--;invincible=1;chain=grazeChain=0;facts.damage++;shake=.55
   dropped=0
   if(hold>0){hold--;lost++;facts.lost++;dropped=1}
   if(escape)melt-=[6,9,10][difficulty]
   sparks(p,0xff8a3a,12,9)
   // Plating flies off in the tug's own colours and the hull rings like a struck bell.
   shatter(p,0xffe9d2,9,8,.17,4);shatter(p,0xff3f8e,7,9,.14,4)
   // The flash sits ahead of the hull, so the struck tug stays drawn over it.
   hoop(p,0xff5a8a,.7,3.2,.24);blast(ropeA.copy(p).setZ(p.z-1.8),0xffc8dc,6,.2)
   punch=wobble=1;sunk=false
   notice=what;api.sound?.('damage')
 }
 function finish(title,line){
   if(done)return
   done=true
   const margin=won?max(0,round(melt-p.z)):0
   if(won)score+=1000+life*80+margin*20
   score=round(score)
   Object.assign(facts,{ores:collected,delivered,margin,perfect:facts.damage===0,time:round(t*10)/10,score})
   api.finish(title,line+' · 投遞 '+delivered+'/'+quota+' 枚 · 擦身 '+facts.graze+' 次',score,won,facts)
 }
 function crossed(gate){
   gate.passed=true
   const {kind}=gate
   if(kind==='furnace'){
     const inside=hypot(p.x-gate.mouth.position.x,p.y-gate.mouth.position.y)<MOUTH
     if(inside&&hold){
       score+=loadValue(hold);delivered+=hold;facts.bestLoad=max(facts.bestLoad,hold)
       say('投遞 '+hold+' 枚'+(hold>1?'　滿載 ×'+hold:''),1.3)
       sparks(gate.mouth.position,0xffc35a,18,12,.8);shake=.3;kick=1
       // The load dives into the mouth and the furnace answers: a gulp of light, then a widening lip of fire.
       sink.copy(gate.mouth.position);sunk=true
       hoop(sink,0xffffff,MOUTH*.95,MOUTH*.25,.32);hoop(sink,0xffe27a,MOUTH*.5,MOUTH*2.1,.7);hoop(sink,0xff8a26,MOUTH*.4,MOUTH*1.5,.5)
       blast(sink,0xffc35a,15,.45)
       hold=0;api.sound?.('gate')
     }else if(hold)say('錯過爐口　礦芯留在船上',1.3)
     const last=gate.section===sections[difficulty].length-2
     facts.acts++
     if(last&&delivered<quota)return finish('配額不足','只送進 '+delivered+' 枚礦芯')
     section=gate.section+1
     if(last){
       escape=true;melt=p.z+[40,28,24][difficulty];kick=1.4;shake=.7
       // The last furnace blows its lid: a red shock front fills the tunnel and slag rains past.
       sink.set(0,0,gate.z)
       hoop(sink,0xff5a1a,3,17,1);hoop(sink,0xffc35a,2,11,.7);blast(sink,0xff6a1e,34,.6)
       shatter(sink,0x3b2620,12,16,.34,-8);shatter(sink,0xff7a2a,10,18,.16,-8)
       say('鑄場崩塌　全速衝向出口',2.2)
       api.sound?.('burst');api.sound?.('rush',0,1,.25)
     }else{
       banner='第'+'一二三四五'[section]+'區　'+sections[difficulty][section].name;bannerAt=max(t,until)
       api.sound?.('section')
     }
     return
   }
   if(kind==='exit'){
     // The closing frame: the exit ring peals in mint and rose and the tug stretches for daylight.
     sink.set(0,0,gate.z-2)
     hoop(sink,0xb8fff2,3.2,7.5,.9);hoop(sink,0xff6ab4,2.2,5.6,.7);hoop(sink,0xffffff,1.4,3.6,.5)
     blast(sink,0xb8fff2,16,.6);sparks(p,0xff6ab4,10,9,.6);sparks(p,0x8ffff0,10,11,.6)
     surge=1.6
     won=true;facts.acts++;api.sound?.('wave');return finish('鑄場重啟','逃出崩塌的鑄場')
   }
   if(gate.hit||invincible>0)return
   const gap=kind==='wall'||kind==='press'?abs(p.y-gate.cy)-WALL:abs(p.x*sin(gate.angle)-p.y*cos(gate.angle))-BEAM
   if(gap>0&&gap<GRAZE){
     grazeChain++;facts.graze++;facts.maxGraze=max(facts.maxGraze,grazeChain)
     score+=150*min(5,grazeChain)
     say('擦身 ×'+min(5,grazeChain)+'　+'+150*min(5,grazeChain))
     sparks(p,0x8ffff0,7,5);api.sound?.('pass',signOf(p.x)*.5,1+.05*grazeChain)
     // A graze peels a mint shock off the hull and leaves paint streaks hanging in the slipstream.
     hoop(p,0x8ffff0,1.1,3.3,.26,true);shatter(p,0x8ffff0,6,3,.07,9)
   }
 }
 function update(dt,active,h){
   lights[0].position.set(-3,-4,p.z-6)
 {
   const near=gates[idx]
   const gilded=!!near&&near.hasOre&&near.ore.visible,ringed=!!near&&near.hasOre&&p.z>near.hook.z-4
   oreLight.intensity=gilded?120+20*sin(t*4.2):0;pinLight.intensity=ringed?70:0
   if(gilded)oreLight.position.copy(near.ore.position).z+=1.2
   if(ringed)pinLight.position.copy(near.hook).z+=1
 }
   lights[1].position.set(4,6,p.z-1)
   const braking=h.has('alt')
   const dx=axis(h)*(this.throttle||1),dy=(Number(h.has('up'))-Number(h.has('down')))*(this.liftStrength||1)
   if(active&&!done){
     t+=dt;invincible-=dt;restored-=dt
     if(banner&&t>=bannerAt){say(banner,1.6);banner=''}
     for(const gate of gates){
       gate.cy=gate.amp*sin(gate.rate*t+gate.phase)
       gate.angle=gate.base+gate.spin*t
     }
     const gate=gates[idx]
     const attached=linked
     if(!h.has('action')){linked=null;spent=false}
     else if(!spent&&!linked&&gate?.hasOre&&p.z-gate.hook.z<22&&p.z>gate.hook.z)linked=gate
     if(linked&&p.z<linked.hook.z-5){linked=null;spent=true}
     if(linked!==attached){
       api.sound?.(linked?'link':'unlink')
       if(!linked)released=t
       // The claw bites with a tightening ring; letting go throws one outward.
       if(linked){reel=0;hoop(linked.hook,0xff6ab4,1.9,.55,.2)}
       else hoop(attached.hook,0xffb0d8,.6,1.9,.24)
     }
     const pace=cruise*(escape?1.5:1)*(escape&&linked?1.2:1)
     velocity.x+=dx*dt*34;velocity.y+=dy*dt*34
     velocity.z+=((braking?-4:-pace)-velocity.z)*dt*3
     velocity.x*=Math.exp(-dt*(braking?6:3.3));velocity.y*=Math.exp(-dt*(braking?6:3.3))
     tension=linked?sling(p,velocity,linked.hook,dt):0
     const oldZ=p.z,oldY=p.y
     p.addScaledVector(velocity,dt)
     p.x=clamp(p.x,-8,8);p.y=clamp(p.y,-6.4,6.4)
     if(gate){
       const {kind}=gate
       if(kind==='wall'||kind==='press'){
         // Invulnerability only prevents another debit. Keep collision solid
         // while sliding along either the front face or the top/bottom face.
         const c=gate.cy
         if(abs(gate.z-p.z)<2.82&&abs(p.y-c)<WALL){
           gate.hit=true
           if(invincible<=0)hurt(kind==='press'?'擦撞，看準衝壓機的空隙':'擦撞，避開貨櫃')
           if(oldZ>=gate.z+2.82){
             p.z=gate.z+2.82;velocity.z=0
             const side=dy||signOf(p.y-c)||1
             velocity.y=signOf(side)*max(6,abs(velocity.y))
           }else{
             p.y=c+(signOf(oldY-c)||1)*WALL;velocity.y=0
           }
         }
       }else if(kind==='arm'||kind==='girder'){
         if(abs(gate.z-p.z)<1.3&&abs(p.x*sin(gate.angle)-p.y*cos(gate.angle))<BEAM){
           gate.hit=true
           if(invincible<=0){hurt(kind==='arm'?'擦撞，等旋臂轉開':'擦撞，繞過鋼梁');velocity.z*=.5}
         }
       }
       gate.rocks.forEach((rock,j)=>{
         if(gate.alive[j]&&abs(p.z-rock.position.z)<1.5&&hypot(p.x-rock.position.x,p.y-rock.position.y)<1.75){
           gate.alive[j]=rock.userData.alive=false
           sparks(rock.position,0xff7a2a,10,8,.7)
           shatter(rock.position,0x3b2620,9,7,.3);hoop(rock.position,0xff7a2a,.8,3,.3)
           if(invincible<=0)hurt('擦撞，避開飄移熔渣')
         }
       })
       if(life>0&&gate.hasOre&&gate.ore.visible&&reach(gate.ore.position,p,[2.7,2.45,2.12][difficulty])){
         gate.ore.visible=false;collected++;api.learn();api.sound?.('collect')
         sparks(gate.ore.position,0xffd76a,9,6)
         // The magnet takes the core: a gold ring closes on the stone and a second one rides the hull.
         hoop(gate.ore.position,0xffd76a,1.5,.3,.2);hoop(p,0xfff2a8,.4,1.05,.22,true)
         if(escape){score+=400;facts.salvage++;say('搶救礦芯 +400')}
         else hold++
         const swung=!!linked||t-released<1
         if(swung){score+=200;facts.slings++}
         if(invincible<=0){
           clean+=min(5,++chain)*70;score+=min(5,chain)*70
           if(!escape)say((swung?'甩採 +200　':'')+'無傷採集 ×'+min(5,chain),.85)
         }else if(swung&&!escape)say('甩採 +200',.85)
       }
       if(life>0&&life<5&&!gate.used&&gate.hasOre&&reach(gate.repair.position,p,1.99)){
         gate.used=true;life++;restored=1;facts.repairs++;api.sound?.('heal')
         sparks(gate.repair.position,0x5affef,8,5)
         // Repair: the mint ring opens and two bands sweep the hull shut again.
         hoop(gate.repair.position,0x5affef,1.4,3.6,.5);hoop(p,0x8ffff0,2.8,.7,.45,true);hoop(p,0xd8fff6,1.9,.5,.6,true)
         mend=1
       }
       if(!gate.passed&&p.z<=gate.z)crossed(gate)
       if(!done&&p.z<gate.z-5){if(gate.hasOre&&gate.ore.visible)chain=0;idx++}
     }
     if(!done&&escape){
       melt-=cruise*1.5*[.8,.97,1][difficulty]*dt
       if(melt<=p.z+1.5){
         life=0;sparks(p,0xff5a1a,16,10,.9)
         shatter(p,0xffe9d2,12,9,.2);shatter(p,0xff5a1a,12,12,.16);blast(p,0xff6a1e,12,.5);hoop(p,0xff5a1a,.8,6,.5)
         finish('熔流吞沒','被熔流追上')
       }
     }
     if(!done){
       const left=gates.slice(idx).filter(g=>g.hasOre&&g.ore.visible&&g.section<sections[difficulty].length-1).length
       if(life<=0){
         shatter(p,0xffe9d2,12,10,.2);shatter(p,0xff3f8e,10,11,.16);blast(p,0xffc8dc,11,.5);hoop(p,0xff3f8e,.8,6.5,.5)
         finish('拖船返航','船體耗盡')
       }
       else if(!escape&&delivered+hold+left<quota)finish('配額不足','剩下的礦芯不夠 '+quota+' 枚')
     }
   }
   if(active&&!done){
     const gate=gates[idx],part=sections[difficulty][section]
     api.suggest?.(!linked&&!spent&&gate?.hasOre&&p.z>gate.hook.z&&p.z-gate.hook.z<22?'action':'')
     const where=escape?'熔流 '+max(0,round(melt-p.z))+'m':gate?.kind==='furnace'?'爐口':part.short+' '+min(part.gates,(gate?.n??0)+1)+'/'+part.gates
     api.stats('礦芯 '+delivered+'/'+quota+'　船體 '+life+'　載運 '+hold+'　'+where)
     const target=gate&&(gate.kind==='furnace'?gate.mouth.position:gate.kind==='exit'?gate.door.position:gate.ore.visible?gate.ore.position:null)
     const offset=(d,a,b)=>abs(d)<1?'':d>0?a:b
     const align=target?offset(target.x-p.x,'右','左')+offset(target.y-p.y,'上','下'):''
     const label=gate?.kind==='furnace'?'爐口　':gate?.kind==='exit'?'出口　':''
     const cue=target?label+(align||'已對準')+'　'+max(0,round(p.z-target.z))+' m'+(life<5?'　青環修復':''):''
     api.cue(restored>0?'船體修復':invincible>.45?notice+(dropped?'　掉了一枚礦芯':''):until>t?notice:spent?'鬆開磁索才能再連':linked?'鬆開滑行 · '+(align||'已對準'):cue)
   }
   const now=t
   for(const c of gates){
     const show=p.z-c.z<96&&p.z-c.z> -44
     c.group.visible=show
     c.pin.visible=show&&c.hasOre
     c.repair.visible=show&&c.hasOre&&!c.used&&life<5
     c.mouth.visible=show&&c.kind==='furnace'
     c.door.visible=show&&c.kind==='exit'
     if(p.z-c.z< -44&&c.hasOre)c.ore.visible=false
     c.beacon.visible=c===gates[idx]&&c.hasOre&&c.ore.visible&&p.z>c.ore.position.z
     if(c.beacon.visible)c.beacon.scale.setScalar(1.5+.22*sin(now*7))
     c.ore.rotation.y+=dt
     c.pin.material=c===linked?hot:mint
     c.cargo.position.y=c.cy
     // A press shudders as it bottoms out. Collision reads only cy, never the row's x.
     c.cargo.position.x=c.amp?.07*max(0,abs(sin(c.rate*now+c.phase))-.93)/.07*sin(now*58):0
     if(c.ore.visible)c.ore.scale.setScalar(1.5*(1+.07*sin(now*4.2+c.i*1.3)))
     c.bar.rotation.z=c.angle
     if(c.kind==='arm'||c.kind==='girder'){
       // Once the tug is through, the bar folds flat before it can sweep across the lens.
       // Its collision ends 1.3 behind the bar, so nothing solid is left between the lens and the tug.
       const k=T.MathUtils.smoothstep(p.z-c.z,-2.3,-1.3)
       c.bar.visible=k>.01
       c.bar.scale.set(1,max(k,.01),max(k,.01))
       // Alongside the tug the bar turns to glass, so it never covers the craft or the way ahead.
       const clear=T.MathUtils.smoothstep(p.z-c.z,-.6,3.2),ghosted=clear<1
       if(ghosted!==c.ghosted){
         c.ghosted=ghosted
         for(const part of c.barParts)part.material=ghosted?ghostOf(part.userData.solid):part.userData.solid
       }
       if(ghosted)for(const part of c.barParts)part.material.opacity=clear
     }
     c.mouth.rotation.z+=dt*.6
     c.ember.material.opacity=.45+.2*sin(now*6+c.i)
     c.lamp.material.opacity=sin(now*9+c.i)>0?.85:.2
     const seen=c.mark.userData
     seen.kind=c.kind;seen.section=c.section;seen.cy=c.cy;seen.angle=c.angle;seen.spin=c.spin;seen.passed=c.passed
     c.rocks.forEach((rock,j)=>{
       rock.visible=show&&c.alive[j]
       rock.position.x=drift(rock,now)
       rock.rotation.x+=dt*.7;rock.rotation.y+=dt*.5
     })
   }
   for(const m of motes)if(m.life>0){
     m.life-=dt
     m.sprite.position.addScaledVector(m.v,dt)
     m.sprite.material.opacity=max(0,m.life/m.span)*.9
     if(m.life<=0)m.sprite.visible=false
   }
   cable.visible=claw.visible=pulse.visible=!!linked
   if(linked){
     // Paid out over a tenth of a second, then hung as a sagging line: slack droops, load pulls it straight and makes it sing.
     reel=min(1,reel+dt*9)
     const length=p.distanceTo(linked.hook),taut=clamp(tension/26,0,1)
     const droop=(1-taut)*clamp(1.9-.12*length,.25,1.5)+.02,hum=taut*.05*sin(now*64)
     ropeA.copy(p)
     for(let k=0;k<SEG;k++){
       const u=(k+1)/SEG*reel,bow=4*u*(1-u)
       ropeB.copy(p).lerp(linked.hook,u)
       ropeB.y-=droop*bow;ropeB.x+=hum*bow*sin(k*1.9)
       knot.position.copy(ropeA).lerp(ropeB,.5);knot.lookAt(ropeB)
       knot.scale.set(.085+.03*(k%2),.085+.03*(k%2),ropeA.distanceTo(ropeB)+.02)
       knot.updateMatrix();cable.setMatrixAt(k,knot.matrix)
       ropeA.copy(ropeB)
     }
     cable.instanceMatrix.needsUpdate=true
     claw.position.copy(ropeB);claw.rotation.z=now*5;claw.scale.setScalar(1+.25*taut)
     const run=(now*1.9)%1,ride=4*run*(1-run)
     pulse.position.copy(p).lerp(linked.hook,run*reel);pulse.position.y-=droop*ride
     pulse.scale.setScalar(.7+.9*taut)
   }
   // Hold cargo rides under the hull; a delivered load dives for the mouth, a dropped core tumbles away.
   const carried=escape?0:min(haul.length,hold)
   for(let k=0;k<haul.length;k++){
     const c=haul[k],want=k<carried
     if(!want&&c.on<=0){c.stone.visible=false;continue}
     const a=now*1.7+k*PI*2/max(carried,hauled,1),at=c.stone.position
     if(want){
       if(c.on<=0)at.copy(p)
       c.on=min(1,c.on+dt*4)
       // The load hangs in a row under the keel, clear of the hull's paint.
       const row=(k-(max(carried,1)-1)/2)*.34
       at.x+=(p.x+row-at.x)*min(1,dt*(9-k*.5));at.y+=(p.y-.62+.05*sin(a)-at.y)*min(1,dt*(9-k*.5));at.z+=(p.z+.35-at.z)*min(1,dt*14)
     }else{
       c.on-=dt*(sunk?2.6:1.7)
       if(sunk)at.lerp(sink,min(1,dt*9))
       else{at.y-=dt*5*(1.2-c.on);at.z+=dt*6}
     }
     c.stone.visible=c.on>0
     c.stone.scale.setScalar(max(.01,c.on)*(1+.12*sin(now*5+k)))
     c.stone.rotation.set(now*1.3+k,now*1.9,0)
   }
   hauled=carried
   for(const h of hoops)if(h.life>0){
     h.life-=dt
     const k=1-max(0,h.life)/h.span,ease=1-(1-k)*(1-k)
     if(h.ride)h.m.position.copy(p)
     h.m.scale.setScalar(h.from+(h.to-h.from)*ease)
     h.m.material.opacity=min(.95*(1-k*k),h.span-h.life>.25&&h.m.scale.x>1.2?.22:1)
     if(h.life<=0)h.m.visible=false
   }
   for(const b of blasts)if(b.life>0){
     b.life-=dt
     const k=1-max(0,b.life)/b.span
     b.sprite.scale.setScalar(b.size*(.5+.5*k));b.sprite.material.opacity=min(.95*(1-k)*(1-k),b.span-b.life>.25?.22:1)
     if(b.life<=0)b.sprite.visible=false
   }
   if(flakesLive){
     flakesLive=false
     for(let k=0;k<FLAKES;k++){
       const f=flake[k]
       if(f.life>0){
         f.life-=dt;f.v.y-=9*dt;f.p.addScaledVector(f.v,dt);flakesLive=true
         const size=f.size*min(1,f.life*4)
         knot.position.copy(f.p);knot.rotation.set(f.spin*f.life,f.spin*f.life*.7,0);knot.scale.set(size,size*.35,size*1.6)
       }else{knot.position.set(0,0,0);knot.scale.setScalar(0)}
       knot.updateMatrix();flakes.setMatrixAt(k,knot.matrix)
     }
     flakes.instanceMatrix.needsUpdate=true
   }
   // The collapse turns the foundry red and throws embers past the tug.
   const heat=escape?clamp(1-(melt-p.z)/40,.15,1):0
   wall.visible=escape
   wall.position.set(0,0,melt)
   wallGlow.material.opacity=.4+.4*heat
   lights[2].position.set(0,0,p.z+7);lights[2].intensity=escape?90+160*heat:0
   if(escape){
     scene.fog.color.lerp(scorched,min(1,dt*2))
     lights[0].color.setHex(0xff3a12)
     if(active&&!done&&noise()<dt*(14+30*heat)){
       const m=motes[moteIndex++%motes.length]
       m.sprite.visible=true
       m.sprite.position.set(p.x+(noise()-.5)*14,p.y+(noise()-.5)*10,p.z+6)
       m.sprite.material.color.setHex(0xff7a2a)
       m.sprite.scale.setScalar(.3+.3*noise())
       m.v.set(0,0,velocity.z*1.7)
       m.life=m.span=.7
     }
   }
   shake=max(0,shake-dt*1.5);kick=max(0,kick-dt*1.2)
   // The hull answers on springs: it leans into a turn a beat late, overshoots and settles, the aerial
   // whips after it, the elevons lead with the stick, and a hit squashes the frame and rings it.
   const tick=min(dt,.05)
   rollV+=((-velocity.x*.05-roll)*70-rollV*9)*tick;roll+=rollV*tick
   pitchV+=((velocity.y*.034-pitch)*70-pitchV*9)*tick;pitch+=pitchV*tick
   swayV+=((velocity.x*.07-roll*.6-sway)*46-swayV*3.4)*tick;sway+=swayV*tick
   punch=max(0,punch-dt*3.4);wobble=max(0,wobble-dt*1.5);mend=max(0,mend-dt*1.6)
   surge+=(clamp(braking?-1:kick+(escape?.45:0)+tension/40,-1,1.6)-surge)*min(1,dt*7)
   const idle=sin(now*2.3)
   // Over the catwalks the drawn bank is held nearly flat, so a wing never dips through the planks.
   const level=1-.85*T.MathUtils.smoothstep(-p.y,3.4,5.4)*T.MathUtils.smoothstep(abs(p.x),3.8,6)
   ship.rotation.set(pitch+.018*idle+.09*punch*sin(now*38),-velocity.x*.034,(roll+.32*wobble*wobble*sin(now*19))*level)
   ship.scale.set(.71*(1+.13*punch-.04*surge),.71*(1-.17*punch+.02*idle),.71*(1+.11*surge-.05*punch))
   mast.rotation.set(-.25-.5*surge*.3+pitchV*.2,0,sway)
   flaps.forEach((flap,k)=>{flap.rotation.x+=(clamp(-dy*.55+(k?-1:1)*dx*.4+(braking?.9:0),-1,1)-flap.rotation.x)*min(1,dt*14)})
   const thrust=braking?.35+.2*(sin(now*61)>0):1.25+.75*max(0,surge)+tension*.012
   flames.forEach(([outer,inner],k)=>{
     const lick=1+.13*sin(now*43+k*2)+.07*sin(now*97+k)
     outer.scale.set(.27,.27,thrust*.85*lick);inner.scale.set(.13,.13,thrust*.5*lick)
   })
   flameOut.color.setHex(mend>0?0x6affe0:escape?0xff5a6a:0xff2f8a)
   jet.forEach(o=>o.scale.setScalar(braking?.6:1.05+tension*.012+(escape?.3:0)))
   core.forEach(o=>o.scale.setScalar(braking?.3:.5+.06*sin(now*31)))
   halo.material.color.setHex(mend>0?0x8ffff0:0xff8ac0);halo.material.opacity=.07+.3*mend
   rimLight.intensity=11+16*punch+12*mend
   burn.intensity=braking?10:24+16*max(0,surge)
   // Exhaust puffs lag the hull in world space, so a hard turn leaves a short bent trail.
   if(active&&!done&&(puff-=dt)<=0){
     puff=braking?.11:.045
     const m=motes[moteIndex++%motes.length]
     m.sprite.visible=true
     m.sprite.position.set(p.x+(moteIndex%2?.53:-.53),p.y+.02,p.z+1.15)
     m.sprite.material.color.setHex(escape?0xff6a5a:0xff5aa8)
     m.sprite.scale.setScalar(braking?.2:.3)
     // Puffs keep most of the tug's pace: they trail off the nozzles and never drift up to the lens.
     m.v.set(velocity.x*.5,velocity.y*.5,velocity.z*.72)
     m.life=m.span=braking?.16:.26
   }
   if(key){key.position.set(p.x-5,p.y+9,p.z+4);key.target.position.copy(p)}
   veil.position.copy(camera.position);veil.material.color.setHex(0x0d1828).lerp(scene.fog.color,.35)
   // The melt wall boils: it turns and swells instead of sliding forward as a flat disc.
   if(escape){wall.rotation.z+=dt*.5;wall.scale.setScalar(1+.035*sin(now*8))}
   if(!inked&&ship.userData.ready){
     inked=true
     const parts=[]
     for(const child of [kit,mast,...flaps])child.traverse(o=>{if(o.isMesh)parts.push(o)})
     for(const part of parts){
       part.geometry.computeBoundingBox()
       const shell=new T.Mesh(part.geometry,ink),mid=part.geometry.boundingBox.getCenter(V())
       // Grow about the hull's own centre so the outline is even all round.
       shell.scale.setScalar(1.09);shell.position.copy(mid).multiplyScalar(-.09)
       part.add(shell)
     }
   }
   const portrait=camera.aspect<1
   camera.fov=(portrait?78:64)+(escape?5:0)+3*kick;camera.updateProjectionMatrix()
   const jolt=(shake+(escape?.12*heat:0))*.3
   // A tall screen has height to spare: the lens comes closer and looks higher, so the tug sits in the lower
   // third and what it is flying at fills the height above it.
   // The lens rides well above the tug and looks over it, so the gate, cores and hazards ahead show above
   // the hull instead of behind it.
   camera.position.set(p.x*.86+jolt*sin(now*83),p.y*.86+(portrait?1.75:2.75)+jolt*sin(now*61),p.z+(portrait?7.5:6.1))
   camera.lookAt(p.x*.75,p.y*.82+(portrait?3.1:.95),p.z-9)
   shade.position.set(p.x*.4,p.y*.4,p.z-92)
   for(const m of wash){
     const reach=hypot(p.x-m.position.x,p.y+7.4)
     m.position.z=p.z+2.2;m.material.opacity=(braking?.25:.6)*max(0,1-reach/15)
   }
   // A beacon streak or furnace glow that has come up right behind the hull is thinned, so the tug's own
   // outline and whatever is ahead of it stay readable.
   for(const c of gates){
     if(!c.live)continue
     const thin=T.MathUtils.smoothstep(p.z-c.z,5,24)
     if(c.ore.visible){
       // The bloom is for finding a far core. As the tug closes it falls away, so the stone itself is what is taken.
       const far=T.MathUtils.smoothstep(p.z-c.ore.position.z,5,24)
       c.ore.userData.streak.material.opacity=.6*far
       c.ore.userData.bloom.material.opacity=.14+.36*far
       c.beacon.userData.flare.material.opacity=.06+.24*far
     }
     if(c.mouth.visible){c.mouth.userData.streak.material.opacity=.5*thin;c.mouth.userData.ember.material.opacity*=.4+.6*thin}
   }
   // A winch post thins away as the lens reaches it instead of sweeping across the frame.
   for(const c of gates)if(c.hasOre&&c.group.visible){
     const k=T.MathUtils.smoothstep(camera.position.z-(c.z+9),portrait?15:1.5,portrait?23:7)
     c.post.visible=k>.02;c.post.scale.set(k,1,k)
     c.pin.scale.setScalar(max(.001,1.3*T.MathUtils.smoothstep(camera.position.z-c.hook.z,portrait?14:0,portrait?21:3)))
   }
   // Fade only the obstacle behind the tug, never the entire tunnel.
   for(const c of gates)if(c.group.visible&&c.cargo.visible){
     // A phone camera sits further back and sees the whole row under the tug: clear it sooner there.
     const alpha=portrait?T.MathUtils.smoothstep(p.z-c.z,.4,5.6):T.MathUtils.smoothstep(p.z-c.z,-2.6,.6)
     for(const part of c.cargo.children){
       const m=part.material
       if(m.transparent!==(alpha<1)){
         m.transparent=alpha<1;m.depthWrite=alpha===1;m.needsUpdate=true
       }
       m.opacity=alpha
       part.visible=alpha>0
     }
   }
 }
 return {portraits:[photoAnchor(ship,.42,1.24)],press,reset,update,get intensity(){return max(tension/44,escape?.8:0)},get ambience(){return {speed:-velocity.z/10,brake:velocity.z> -6}}}
}),{medals,feats})
