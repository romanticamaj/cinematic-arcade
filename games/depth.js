import {anchor as photoAnchor} from '../arcade/portrait.js'
import {blocked} from '../arcade/locks.js'
import {modeIndex} from '../arcade/pace.js'
import {T,mesh,box,ring,alloy,neon,glow,weld,game,axis,artifact,clamp} from './terminal.js'
import {atmosphere} from './cinema.js'
const {sin,cos,abs,PI}=Math,tau=PI*2
const V=(...p)=>new T.Vector3(...p)
const diff=(a,b)=>Math.atan2(sin(a-b),cos(a-b))
// Gouache on paper, drawn once into a canvas. Headless rule tests get no texture.
function paint(w,h,draw){
 if(typeof document==='undefined')return null
 const sheet=document.createElement('canvas')
 sheet.width=w;sheet.height=h
 draw(sheet.getContext('2d'),w,h)
 const map=new T.CanvasTexture(sheet)
 map.colorSpace=T.SRGBColorSpace
 return map
}
function hall(scene,hue){
 atmosphere(scene,hue,'echo')
 scene.fog=new T.FogExp2(hue==='courier'?0x0e2344:0x63345b,.021)
 const dark=alloy(0x253549),light=new T.MeshBasicMaterial({color:0x87cecc})
 // The tunnel is a painted wall, not a cage of lines: gouache panels on a faceted tube that the
 // ball's lamp rakes as it flies, with a window cut in every other panel onto the painted sky.
 const wallMap=paint(512,256,(pen,w,h)=>{
   let seed=77
   const rnd=()=>(seed=seed*16807%2147483647)/2147483647
   const wash=pen.createLinearGradient(0,0,0,h)
   wash.addColorStop(0,'#3d3e58');wash.addColorStop(.5,'#30324a');wash.addColorStop(1,'#413e5c')
   pen.fillStyle=wash;pen.fillRect(0,0,w,h)
   pen.lineCap='round'
   // Dry-brush strokes run down the tunnel.
   for(let k=0;k<260;k++){
     const x=rnd()*w,y=rnd()*h,len=30+rnd()*120,warm=rnd()<.3
     pen.strokeStyle='rgba('+(warm?'136,112,136':rnd()<.5?'112,118,152':'18,20,40')+','+(.05+.11*rnd())+')'
     pen.lineWidth=2+rnd()*12
     pen.beginPath();pen.moveTo(x,y);pen.lineTo(x+(rnd()-.5)*8,y+len);pen.stroke()
     if(y+len>h){pen.beginPath();pen.moveTo(x,y-h);pen.lineTo(x,y+len-h);pen.stroke()}
   }
   // A soft seam between panels and a shaded lip where each section meets its rib.
   for(const x of [0,w/2,w]){
     pen.fillStyle='rgba(10,12,34,.55)';pen.fillRect(x-5,0,10,h)
     pen.fillStyle='rgba(168,150,200,.22)';pen.fillRect(x+5,0,3,h)
   }
   for(const y of [0,h]){
     const lip=pen.createLinearGradient(0,y-34,0,y+34)
     lip.addColorStop(0,'rgba(8,10,30,0)');lip.addColorStop(.5,'rgba(8,10,30,.6)');lip.addColorStop(1,'rgba(8,10,30,0)')
     pen.fillStyle=lip;pen.fillRect(0,y-34,w,68)
   }
   const pane=(x0,y0,x1,y1,wob)=>{
     pen.beginPath()
     for(let k=0;k<=40;k++){
       const t=k/40*tau,c=cos(t),d=sin(t),sq=Math.max(abs(c),abs(d))**.6
       const x=(x0+x1)/2+(x1-x0)/2*c/sq+wob*sin(k*.8+x0),y=(y0+y1)/2+(y1-y0)/2*d/sq+wob*cos(k*.6+x0)
       k?pen.lineTo(x,y):pen.moveTo(x,y)
     }
     pen.closePath()
   }
   // The solid panel carries a brushed inset.
   pane(52,62,204,194,2);pen.strokeStyle='rgba(12,14,40,.5)';pen.lineWidth=7;pen.stroke()
   pane(56,66,208,198,2);pen.strokeStyle='rgba(150,160,220,.16)';pen.lineWidth=3;pen.stroke()
   // The other one is a window with a brass-painted frame.
   // The other panel carries a lit portal: a brass frame round amber glass, glazed in four. It is paint and
   // light, not a hole, so the frame edge can never chop it into a dark blob.
   pane(346,84,422,172,2);pen.strokeStyle='#2a2030';pen.lineWidth=12;pen.stroke()
   pane(346,84,422,172,2);pen.strokeStyle='#8a6a48';pen.lineWidth=6;pen.stroke()
   pane(346,84,422,172,2);pen.strokeStyle='rgba(236,200,150,.7)';pen.lineWidth=1.5;pen.stroke()
   pane(350,88,418,168,2);pen.fillStyle='#5a3c2c';pen.fill()
   const grain=pen.getImageData(0,0,w,h),px=grain.data
   for(let k=0;k<px.length;k+=4){
     const n=.84+.32*rnd()
     px[k]*=n;px[k+1]*=n;px[k+2]*=n
   }
   pen.putImageData(grain,0,0)
 })
 // The glass glows by itself: a second small sheet, black but for the panes, drives the wall's emission.
 const glassMap=paint(256,128,(pen,w,h)=>{
   pen.fillStyle='#000';pen.fillRect(0,0,w,h)
   const lamp=pen.createLinearGradient(0,44,0,84)
   lamp.addColorStop(0,'#ffd890');lamp.addColorStop(.6,'#f09a48');lamp.addColorStop(1,'#a8522c')
   pen.fillStyle=lamp;pen.beginPath();pen.roundRect(176,45,32,38,7);pen.fill()
   pen.fillStyle='#000';pen.fillRect(191,45,2,38);pen.fillRect(176,63,32,2)
 })
 for(const m of [wallMap,glassMap])if(m){m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(2,7);m.offset.x=.25;m.anisotropy=4}
 const wall=new T.MeshStandardMaterial({color:0xffffff,map:wallMap,side:T.BackSide,roughness:.9,metalness:0,envMapIntensity:.3,emissive:glassMap?0xffffff:0,emissiveMap:glassMap,emissiveIntensity:.9})
 mesh(scene,new T.CylinderGeometry(6.3,6.3,56,24,7,true),wall,0,0,-15).rotation.x=PI/2
 // One broad painted rib per section replaces the old stack of thin rings, ticks and spokes.
 const ribMap=paint(128,128,(pen,w,h)=>{
   let seed=41
   const rnd=()=>(seed=seed*16807%2147483647)/2147483647
   pen.fillStyle='#b9a58f';pen.fillRect(0,0,w,h)
   for(let k=0;k<160;k++){
     pen.strokeStyle='rgba('+(rnd()<.5?'255,236,200':'70,44,40')+','+(.08+.16*rnd())+')'
     pen.lineWidth=1+rnd()*5
     const x=rnd()*w,y=rnd()*h
     pen.beginPath();pen.moveTo(x,y);pen.lineTo(x+20+rnd()*50,y+(rnd()-.5)*5);pen.stroke()
   }
 })
 if(ribMap){ribMap.wrapS=ribMap.wrapT=T.RepeatWrapping;ribMap.repeat.set(12,1)}
 const rib=new T.MeshStandardMaterial({color:0x6b4a3f,map:ribMap,roughness:.7,metalness:.15,flatShading:true})
 const hoop=new T.TorusGeometry(6.16,.36,4,24)
 for(let i=0;i<7;i++)mesh(scene,hoop,rib,0,0,5-i*8)
 const flags=new T.Group()
 // Fittings give the wall its architecture: a bracketed lantern on each diagonal of every section and a
 // pair of pennants on every rib, all running down the tunnel in perspective toward the ring.
 {
   const fittings=new T.Group(),iron=new T.MeshStandardMaterial({color:0x3a2c3c,roughness:.6,metalness:.4}),lampSkin=new T.MeshBasicMaterial({color:new T.Color(0xffc878).multiplyScalar(1.25)}),lampInk=new T.MeshBasicMaterial({color:0x140a18,side:T.BackSide})
   const cloth=[0x3fb6a8,0xe8dcc0].map(c=>new T.MeshStandardMaterial({color:c,roughness:.8,metalness:0,side:T.DoubleSide,emissive:c,emissiveIntensity:.18}))
   const body=new T.BoxGeometry(.3,.44,.3)
   // A banner is a swallow-tailed cloth facing down the tunnel, with an ink border and a pale stripe.
   const cut=(w,h,notch)=>{const f=new T.Shape();f.moveTo(-w/2,0);f.lineTo(w/2,0);f.lineTo(w/2,-h);f.lineTo(0,-h+notch);f.lineTo(-w/2,-h);f.closePath();return new T.ShapeGeometry(f)}
   const clothGeo=cut(.84,2.5,.42),edgeGeo=cut(1.02,2.68,.42),stripeGeo=cut(.2,2.1,.1),edge=new T.MeshBasicMaterial({color:0x140a18}),stripe=new T.MeshBasicMaterial({color:0xf4e6c4})
   for(let i=0;i<7;i++){
     for(const deg of [48,132,228,312]){
       const a=deg*PI/180,x=sin(a),y=cos(a),z=1-i*8
       const arm=box(fittings,iron,5.9*x,5.9*y,z,.09,.62,.09);arm.rotation.z=-a
       const lampAt=mesh(fittings,body,lampSkin,5.5*x,5.5*y,z);lampAt.rotation.z=-a
       mesh(fittings,body,lampInk,5.5*x,5.5*y,z).scale.setScalar(1.3)
       fittings.children[fittings.children.length-1].rotation.z=-a
     }
     if(i<3)for(const side of [-1,1]){
       const x=side*5.35,z=4.4-i*8,k=(i+(side>0?1:0))%2
       box(flags,iron,side*5.7,1.42,z,1.5,.09,.09)
       mesh(flags,edgeGeo,edge,x,1.45,z-.02)
       mesh(flags,clothGeo,cloth[k],x,1.36,z)
       mesh(flags,stripeGeo,k?edge:stripe,x,1.2,z+.02)
     }
   }
   weld(fittings);weld(flags)
   for(const part of [...fittings.children,...flags.children])part.castShadow=part.receiveShadow=false
   scene.add(fittings,flags)
 }
 return {dark,light,wall,rib,flags}
}
// A damped spring for recoil, squash and follow-through. Long frames are clamped so it cannot run away.
const spring=(s,goal,dt,k=170,c=14)=>{
 const h=Math.min(dt,.034)
 s.v+=((goal-s.x)*k-s.v*c)*h;s.x+=s.v*h
 return s.x
}
// Pooled shock rings. Each ring owns its material from scene creation, so firing one compiles nothing.
function ringPool(scene,count=8,tube=.03){
 const geo=new T.TorusGeometry(1,tube,6,56)
 const items=Array.from({length:count},()=>{
   const m=mesh(scene,geo,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false}),0,0,0)
   m.visible=false;m.frustumCulled=false
   return {m,life:0,span:1,wait:0,from:1,to:2,gain:1,drift:V()}
 })
 let next=0
 return {
   fire(at,color,from,to,span=.5,gain=.8,wait=0){
     const r=items[next++%count]
     r.m.position.copy(at);r.m.rotation.set(0,0,0);r.m.material.color.set(color)
     r.life=r.span=span;r.wait=wait;r.from=from;r.to=to;r.gain=gain;r.drift.set(0,0,0)
     return r
   },
   step(dt){
     for(const r of items){
       if(r.life<=0){r.m.visible=false;continue}
       if(r.wait>0){r.wait-=dt;r.m.visible=false;continue}
       r.life-=dt
       const t=1-Math.max(0,r.life)/r.span,k=1-(1-t)*(1-t)
       r.m.visible=r.life>0
       r.m.position.addScaledVector(r.drift,dt)
       r.m.scale.setScalar(r.from+(r.to-r.from)*k)
       r.m.material.opacity=r.gain*(1-t)
     }
   },
   clear(){next=0;for(const r of items){r.life=0;r.m.visible=false}}
 }
}
// Pooled debris with weight: tumbling slivers of armour or glass that fly, fall and shrink away.
function debrisPool(scene,geometry,count,surface){
 const inst=new T.InstancedMesh(geometry,surface,count)
 inst.frustumCulled=false
 scene.add(inst)
 const bits=Array.from({length:count},()=>({p:V(),v:V(),size:V(1,1,1),life:0,span:1,spin:0,fall:0}))
 const o=new T.Object3D(),tint=new T.Color()
 let next=0,seed=19
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<count;i++){o.scale.setScalar(0);o.updateMatrix();inst.setMatrixAt(i,o.matrix);inst.setColorAt(i,tint.set(0xffffff))}
 return {
   // `push` is the direction the pieces are thrown in; `spread` scatters them around it.
   burst(at,color,n,push,speed,spread,sx,sy,sz,span=.8,fall=0,gain=1){
     for(let k=0;k<n;k++){
       const i=next++%count,b=bits[i]
       b.p.copy(at)
       b.v.set(rnd()*2-1,rnd()*2-1,rnd()*2-1).multiplyScalar(spread).addScaledVector(push,speed*(.55+.6*rnd()))
       b.size.set(sx,sy,sz).multiplyScalar(.6+.7*rnd())
       b.life=b.span=span*(.6+.5*rnd());b.spin=(rnd()-.5)*14;b.fall=fall
       inst.setColorAt(i,tint.set(color).multiplyScalar(gain*(.7+.5*rnd())))
     }
     inst.instanceColor.needsUpdate=true
   },
   step(dt){
     let any=false
     for(let i=0;i<count;i++){
       const b=bits[i]
       if(b.life<=0)continue
       any=true
       b.life-=dt;b.v.y-=b.fall*dt;b.p.addScaledVector(b.v,dt);b.v.multiplyScalar(Math.exp(-dt*1.4))
       const left=Math.max(0,b.life)/b.span
       o.position.copy(b.p);o.rotation.set(b.life*b.spin,b.life*b.spin*.7,i)
       o.scale.copy(b.size).multiplyScalar(b.life>0?Math.min(1,left*2.2):0)
       o.updateMatrix();inst.setMatrixAt(i,o.matrix)
     }
     if(any||inst.userData.busy)inst.instanceMatrix.needsUpdate=true
     inst.userData.busy=any
   },
   clear(){
     next=0;seed=19
     for(let i=0;i<count;i++){bits[i].life=0;o.scale.setScalar(0);o.updateMatrix();inst.setMatrixAt(i,o.matrix)}
     inst.instanceMatrix.needsUpdate=true
   }
 }
}
// One small spark pool per scene. Visual only; its generator never feeds the rules.
function sparkPool(scene,count=64){
 const inst=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffffff}),count)
 inst.frustumCulled=false;inst.name='Sparks'
 scene.add(inst)
 const bits=Array.from({length:count},()=>({p:V(),v:V(),life:0,span:1,size:.1}))
 const o=new T.Object3D(),tint=new T.Color()
 let next=0,seed=7
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<count;i++)inst.setColorAt(i,tint.set(0xffffff))
 return {
   get live(){return bits.filter(b=>b.life>0).length},
   burst(at,color,n=10,speed=5,size=.11,span=.6){
     for(let k=0;k<n;k++){
       const i=next++%count,b=bits[i]
       const a=rnd()*tau,u=rnd()*2-1,r=Math.sqrt(1-u*u)
       b.p.copy(at);b.v.set(r*cos(a),r*sin(a),u).multiplyScalar(speed*(.35+rnd()))
       b.life=b.span=span*(.55+.6*rnd());b.size=size
       inst.setColorAt(i,tint.set(color).multiplyScalar(2.2))
     }
     inst.instanceColor.needsUpdate=true
   },
   step(dt){
     for(let i=0;i<count;i++){
       const b=bits[i]
       if(b.life>0){
         b.life-=dt;b.p.addScaledVector(b.v,dt);b.v.multiplyScalar(Math.exp(-dt*2.7))
         o.position.copy(b.p);o.rotation.set(b.life*7,b.life*5,0)
         o.scale.setScalar(b.life>0?b.size*b.life/b.span:0)
       }else o.scale.setScalar(0)
       o.updateMatrix();inst.setMatrixAt(i,o.matrix)
     }
     inst.instanceMatrix.needsUpdate=true
   },
   clear(){next=0;seed=7;for(const b of bits)b.life=0}
 }
}
const ease=t=>t*t*(3-2*t)
// A brilliant-cut stone: crown, girdle and pavilion, with every facet painted its own
// tint so it reads as cut glass under any light.
function gemCut(tints,key=.5){
 // Listed base to tip so the lathe winds its facets outwards.
 const profile=[[0,-1.25],[.46,-.62],[1,.16],[1,.3],[.5,.86],[0,1.2]].map(([r,y])=>new T.Vector2(r,y))
 const cut=new T.LatheGeometry(profile,8).toNonIndexed()
 cut.computeVertexNormals()
 const at=cut.attributes.position,shade=new Float32Array(at.count*3),tint=new T.Color()
 for(let i=0;i<at.count;i+=6){
   const facet=i/6,column=Math.floor(facet/5),row=facet%5
   tint.set(tints[(column*3+row*2)%tints.length]).multiplyScalar(key*(row>2?1:row===2?.7:.86-.2*(column%2)))
   for(let k=0;k<6;k++)shade.set([tint.r,tint.g,tint.b],(i+k)*3)
 }
 cut.setAttribute('color',new T.BufferAttribute(shade,3))
 return cut
}
// A sliver of broken glass with real thickness: a skewed bipyramid whose facets are painted from a
// bright bevel to a deep edge, so it glints as it tumbles in any light.
function glassShard(depth=1.1){
 const cut=new T.OctahedronGeometry(.5)
 const at=cut.attributes.position,shade=new Float32Array(at.count*3)
 for(let i=0;i<at.count;i++){
   const x=at.getX(i),y=at.getY(i),z=at.getZ(i)
   at.setXYZ(i,x<-.4?-.36:y>.4?.14:y<-.4?-.1:x,x<-.4?.12:y,z*depth*2)
 }
 const facets=[1.9,1.05,.6,.85,1.3,.5,.72,1.1]
 for(let i=0;i<at.count;i++)shade.fill(facets[Math.floor(i/3)%8],i*3,i*3+3)
 cut.setAttribute('color',new T.BufferAttribute(shade,3))
 cut.computeVertexNormals()
 return cut
}
const gemSkin=(glowTint,strength)=>new T.MeshStandardMaterial({vertexColors:true,flatShading:true,metalness:.15,roughness:.18,emissive:glowTint,emissiveIntensity:strength})
const gemInk=new T.MeshBasicMaterial({color:0x2a1238,side:T.BackSide})
// Echo Rally: each difficulty is its own programme of acts ending at the Aperture.
export const echoActs=[
 [['straight',5],['curve',6],['boss',10]],
 [['straight',7],['curve',8],['split',10],['boss',18]],
 [['curve',7],['split',8],['feint',8],['boss',20]]
]
const echoNames={straight:'直球',curve:'曲球',split:'分裂',feint:'反相',boss:'光圈'}
const echoNotes={straight:'直球：落點固定',curve:'曲球：墨圈會滑移',split:'分裂：連接兩顆殘響',feint:'反相：落點翻到對側',boss:'光圈守門：每次回擊剝一片'}
const echoVolleys=[['straight','curve'],['straight','curve','split','curve'],['feint','split','curve','feint','split']]
const echoTints={straight:0xffe6ac,curve:0x7fe9ff,split:0xffa64a,feint:0xff6fd0}
export const tunnel=Object.assign(game('echo','左右繞環接球，把青色球拍對準收縮的墨圈。一局分成數幕：直球、會滑移的曲球、一分為二的分裂球、落點翻面的反相球，最後剝光「光圈」守門的護片。按住 B 前壓到內環提早截球，得雙倍分數、補一格慢放，對光圈一次剝兩片。連續接球累積連段倍率，漏接歸零。去程出現的金色泛音可以繞過去掃下加分，但要趕得回來。回程按 A 慢放。','← → 繞環　Space 發球／慢放　X 前壓',[['action','發球'],['alt','前壓']],({scene,camera,api})=>{
 const {light,dark,wall,rib,flags}=hall(scene,'courier')
 const skyGain=scene.children.find(o=>o.material?.uniforms?.skyGain)?.material.uniforms.skyGain??{value:0}
 const skyBase=skyGain.value
 // A smoked-glass sleeve just inside the tunnel wall. Everything the player reads (ball, trail,
 // paddle, ink ring, pips) lives inside it and keeps full strength; the wall and the painted
 // plate behind it sink as the run heats up, so late stages gain colour without losing contrast.
 // The room light is turned down here, so the ball's own lamp is what paints the wall.
 for(const lamp of scene.children){if(lamp.isHemisphereLight)lamp.intensity*=.5;else if(lamp.isDirectionalLight)lamp.intensity*=.55}
 const sleeve=mesh(scene,new T.CylinderGeometry(6.7,6.7,60,32,1,true),new T.MeshBasicMaterial({color:0x05040c,transparent:true,opacity:.4,side:T.DoubleSide,depthWrite:false,fog:false}),0,0,-15)
 sleeve.rotation.x=PI/2;sleeve.renderOrder=-70
 // A flange at its mouth carries the shade out to the frame edge on a tall screen.
 mesh(scene,new T.RingGeometry(6.7,70,32),sleeve.material,0,0,13).renderOrder=-70
 const warm=neon(0xff9921,3)
 const lens=artifact(scene,'Aperture',0,0,-24,4.8)
 // The ball carries the scene's key light: it rakes the ribs and rings as it flies past them.
 const flare=new T.PointLight(0xffd9a8,210,20,1.6)
 scene.add(flare)
 // A second lamp behind the keeper takes the act's colour and rims the far ribs from behind.
 const backLamp=new T.PointLight(0x4fdcff,120,30)
 backLamp.position.set(0,0,-16.5)
 scene.add(backLamp)
 // The ball is electric blue with a white glint, an ink rim and a pale keyline: a colour no wall, wash or act uses.
 const ballSkin=new T.MeshBasicMaterial({color:new T.Color(0x2a6cff).multiplyScalar(1.25)})
 const bat=artifact(scene,'Baton'),ball=mesh(scene,new T.SphereGeometry(.36,26,16),ballSkin,0,0,0)
 // The halo hangs behind the ball, so it never lightens the ink rim.
 ball.name='Resonator';glow(ball,0x6aa8ff,1.5,0,0,-.75,.28)
 // A dark rim keeps the ball readable where the painted tunnel is the same orange.
 mesh(ball,new T.SphereGeometry(.5,22,14),new T.MeshBasicMaterial({color:0x030c18,side:T.BackSide}),0,0,0)
 mesh(ball,new T.SphereGeometry(.585,22,14),new T.MeshBasicMaterial({color:0xfff6e0,side:T.BackSide}),0,0,-.04)
 // A lighter band low on the ball and a small hot glint high on it: painted volume, not a flat disc.
 mesh(ball,new T.SphereGeometry(.3,18,12),new T.MeshBasicMaterial({color:new T.Color(0x7fc0ff).multiplyScalar(1.2)}),.05,.06,.1)
 // A white-hot core stands proud of the amber shell on the camera side: the brightest point in the frame.
 const core=mesh(ball,new T.SphereGeometry(.12,14,10),new T.MeshBasicMaterial({color:new T.Color(0xffffff).multiplyScalar(2.4)}),-.1,.13,.27)
 const softMap=ball.children[0].material.map
 // A dark halo rides behind the ball, toward the wall: its contact shadow, and its contrast in the red act.
 const ballShade=new T.Sprite(new T.SpriteMaterial({map:softMap,color:0x01040a,transparent:true,opacity:.62,depthWrite:false}))
 ballShade.scale.set(2.5,2.5,1);scene.add(ballShade)
 const pad=new T.Group()
 pad.rotation.order='ZYX'
 scene.add(pad)
 // A soft shadow on the wall behind the paddle lifts it off the rings.
 const padShade=new T.Sprite(new T.SpriteMaterial({map:softMap,color:0x01040a,transparent:true,opacity:.66,depthWrite:false}))
 padShade.scale.set(8,3,1);scene.add(padShade)
 // The paddle wears a white-hot spine, an ink outline and a spring-green glow: a hue the
 // painted tunnel never uses, so it reads on a phone. The catch window is unchanged.
 const padSkin=new T.MeshStandardMaterial({color:0x16e07a,emissive:0x16e07a,emissiveIntensity:.62,roughness:.35,metalness:0})
 const padLine=new T.MeshBasicMaterial({color:0xfff1cf,side:T.BackSide})
 const padSpine=new T.MeshBasicMaterial({color:new T.Color(0xf4fff8).multiplyScalar(1.8)})
 const padInk=new T.MeshBasicMaterial({color:0x02110b,side:T.BackSide})
 const padAura=new T.MeshBasicMaterial({color:0x1dff8e,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false})
 const padArc=(tube,skin,z=0)=>mesh(pad,new T.TorusGeometry(3.8,tube,10,44,1.16),skin,0,0,z).rotation.z=-PI/2-.58
 // The glow is pressed flat and laid behind the ink, so nothing additive ever washes over the keyline.
 padArc(.24,padSkin);padArc(.07,padSpine,.2);padArc(.4,padInk);padArc(.6,padAura,-.5)
 // A cream keyline outside the ink: the paddle keeps a light edge when the tunnel turns furnace red.
 padArc(.47,padLine,-.03)
 pad.children[3].scale.z=.04
 for(const s of [-1,1]){
   // Rounded, inked tips close the arc.
   const tip=mesh(pad,new T.SphereGeometry(.3,14,10),padSkin,3.8*sin(s*.58),-3.8*cos(s*.58),0)
   mesh(tip,new T.SphereGeometry(.45,14,10),padInk,0,0,0)
   mesh(tip,new T.SphereGeometry(.52,14,10),padLine,0,0,-.03)
 }
 const padGlows=[-.42,0,.42].map(a=>glow(pad,0x2bff9a,2.5,3.8*sin(a),-3.8*cos(a),-.6,.34))
 // Contact flash: a burst and a ring thrown from the point where the ball meets the paddle.
 const strike=glow(scene,0xeafff2,1,0,0,0,0)
 const strikeRing=ring(scene,new T.MeshBasicMaterial({color:new T.Color(0xffd27a).multiplyScalar(1.5),transparent:true,opacity:0,depthWrite:false}),.5,.06,0,0,0)
 const strikeAt=V()
 let hit=0
 const target=ring(scene,new T.MeshBasicMaterial({color:0x261631}),.62,.091,0,0,0),outer=ring(scene,dark,3.8,.058,0,0,0)
 ring(scene,light,3.8,.035,0,0,-4)
 // The landing spot is a solid, lit lens: a glass disc in the delivery's colour inside a broad ink rim
 // with a bright inner band and its own glow, so it cannot be mistaken for part of the tunnel.
 const inkRim=new T.MeshBasicMaterial({color:0x0d0616})
 const spotFill=new T.MeshBasicMaterial({color:0xffe6ac,transparent:true,opacity:.13,depthWrite:false})
 const spotBand=new T.MeshBasicMaterial({color:0xffe6ac})
 // Three things can sit on the paddle ring and each has its own shape. A landing spot is a pair of bevelled
 // arrowheads that pinch the track from inside and outside; a pickup is a gem; the held half is a small ball.
 // None of them is ever drawn on the paddle's own band.
 const wedgeGeo=new T.ConeGeometry(.3,.36,3).scale(1,1,.32),wedgeInk=new T.MeshBasicMaterial({color:0x0d0616,side:T.BackSide}),wedgeLight=new T.MeshBasicMaterial({color:0xfffbee})
 const brackets=(o,skin,size)=>{
   for(const s of [-1,1]){
     for(const [m,grow,z] of [[skin,1,0],[wedgeInk,1.34,0],[wedgeLight,.42,.09]]){
       const w=mesh(o,wedgeGeo,m,0,s*(.95+(grow<1?.05:0))*size,z)
       w.rotation.z=s>0?PI:0;w.scale.setScalar(size*grow)
     }
   }
   o.material.visible=false
 }
 const spotGlow=glow(target,0xffe6ac,1.1,0,0,-.4,.16)
 brackets(target,spotBand,1)
 const trail=Array.from({length:18},()=>V())
 // Comet trail: beads run from cream to ember and each carries an ink rim, so the
 // path stays legible over both the blue and the orange of the backdrop.
 const streak=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.MeshBasicMaterial({color:0xffffff}),trail.length)
 const streakInk=new T.InstancedMesh(streak.geometry,new T.MeshBasicMaterial({color:0x030c18,side:T.BackSide}),trail.length)
 streak.frustumCulled=streakInk.frustumCulled=false
 {
   const tint=new T.Color(),tail=new T.Color(0x2a6cff)
   for(let i=0;i<trail.length;i++)streak.setColorAt(i,tint.set(0xf2f8ff).lerp(tail,i/(trail.length-1)).multiplyScalar(1.7-i*.03))
 }
 scene.add(streak,streakInk)
 // An ember sheath of soft light wraps the beads, so the trail reads as fire and not as a string of pearls.
 const sheath=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:softMap,color:new T.Color(0x3f7dff).multiplyScalar(1.2),transparent:true,opacity:.12,blending:T.AdditiveBlending,depthWrite:false,fog:false}),trail.length)
 sheath.frustumCulled=false;sheath.visible=false
 scene.add(sheath)
 const sample=new T.Object3D()
 const halo=ring(target,new T.MeshBasicMaterial({color:0xffe6ac}),1.04,.03,0,0,.01)
 halo.visible=false
 const arc=new T.Group()
 scene.add(arc)
 const trailMarks=Array.from({length:7},()=>mesh(arc,new T.SphereGeometry(.066,8,6),light,0,0,0))
 target.name='Intercept'
 // Second half of a split ball and where it will land.
 const ghost=neon(0x7fe9ff,2.3)
 const twinBall=mesh(scene,new T.SphereGeometry(.3,20,12),ghost,0,0,0)
 twinBall.name='Echo twin';glow(twinBall,0x7fe9ff,2.3,0,0,0,.5)
 const target2=ring(scene,new T.MeshBasicMaterial({color:0x2c6f86}),.5,.05,0,0,0)
 target2.name='Second intercept'
 brackets(target2,ghost,.86)
 const heldHalf=mesh(scene,new T.SphereGeometry(.2,14,10),ballSkin,0,0,0)
 heldHalf.name='Held half'
 mesh(heldHalf,new T.SphereGeometry(.28,12,8),new T.MeshBasicMaterial({color:0x0d0616,side:T.BackSide}),0,0,0)
 // Optional pickup on the paddle ring.
 const overtone=new T.Group()
 overtone.name='Overtone'
 scene.add(overtone)
 const gold=neon(0xffd45a,2.8)
 // The pickup hangs just inside the paddle ring, so the paddle sweeps past it and never under it.
 const charm=new T.Group();overtone.add(charm)
 mesh(charm,new T.OctahedronGeometry(.24),gold,0,0,0).scale.y=1.5
 mesh(charm,new T.OctahedronGeometry(.3),new T.MeshBasicMaterial({color:0x0d0616,side:T.BackSide}),0,0,0).scale.y=1.5
 mesh(charm,new T.OctahedronGeometry(.1),wedgeLight,-.05,.12,.14)
 // Combo pips sit just outside the paddle ring.
 const pips=Array.from({length:10},()=>mesh(scene,new T.SphereGeometry(.085,10,8),dark,0,0,0))
 // The Aperture keeper: armour petals around the far lens.
 const keeper=new T.Group()
 keeper.name='Keeper'
 keeper.position.z=-21.2
 scene.add(keeper)
 const dormant=alloy(0x3a2c4a,.7,.4),calm=neon(0x7fe9ff,1.7),angry=neon(0xff5a3c,2.5)
 const petals=Array.from({length:22},()=>box(keeper,dormant,0,0,0,.5,.3,.16))
 const eye=glow(scene,0xff7a3a,6.5,0,0,-21.6,0)
 const wave=ring(scene,new T.MeshBasicMaterial({color:0xffb45a,transparent:true,opacity:0,depthWrite:false}),1,.026,0,0,0)
 wave.name='Shock ring'
 const fx=sparkPool(scene)
 const spot=V()
 // Bespoke effects, all pooled: shock rings, armour chips, a mirror bar for the feint and a star for the overtone.
 const rings=ringPool(scene,10)
 const chips=debrisPool(scene,new T.BoxGeometry(1,1,1),40,new T.MeshBasicMaterial({color:0xffffff}))
 const toLens=V(0,0,1)
 const mirrorBar=box(scene,new T.MeshBasicMaterial({color:new T.Color(0xff6fd0).multiplyScalar(1.7),transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}),0,0,0,.09,.09,1)
 mirrorBar.visible=false
 const mirrorFrom=V(),mirrorTo=V(),starAt=V()
 const starH=glow(scene,0xfff1b0,1,0,0,0,0),starV=glow(scene,0xfff1b0,1,0,0,0,0)
 starH.visible=starV.visible=false
 // Springs give the paddle, the ball and the keeper their weight.
 const recoil={x:0,v:0},squash={x:0,v:0},pop={x:0,v:0},bank={x:0,v:0},keeperKick={x:0,v:0},puff={x:0,v:0}
 const hurtTint=new T.Color(0xff3a2a)
 let lastAngle=0,mirror=0,star=0,cheer=0,hurt=0
 // Escalation dressing, driven only by how far the run has come and how long the rally is.
 // Six stage rings switch on down the tunnel, a wash tints the painted plate from blue through
 // violet to furnace red, speed streaks lengthen, and the far lens swells.
 const stops=[0x4fdcff,0x8fa2ff,0xffcf4a,0xff5fb0,0xff5a2c].map(c=>new T.Color(c)),washStops=[0x0a2a6a,0x10506a,0x5a2a8a,0x8a1a5a,0xb0201a].map(c=>new T.Color(c))
 const hue=new T.Color(),washHue=new T.Color(),unlit=new T.Color(0x16304e),white=new T.Color(0xfff2d8),fogBase=scene.fog.color.clone(),lightBase=light.color.clone(),darkBase=dark.color.clone(),ribBase=rib.color.clone()
 const ramp=(list,out,t)=>{const k=clamp(t,0,1)*(list.length-1),i=Math.min(list.length-2,Math.floor(k));return out.copy(list[i]).lerp(list[i+1],k-i)}
 // Each stage light is a brushed band of paint laid on the crest of its rib, ragged at both edges.
 const bandMap=paint(256,32,(pen,w,h)=>{
   let seed=13
   const rnd=()=>(seed=seed*16807%2147483647)/2147483647
   pen.fillStyle='#000';pen.fillRect(0,0,w,h)
   pen.lineCap='round'
   for(let x=0;x<w;x+=2){
     const top=6+4*rnd()*rnd(),bottom=h-6-4*rnd()*rnd(),g=150+Math.floor(105*rnd())
     pen.strokeStyle='rgb('+g+','+g+','+g+')';pen.lineWidth=4
     pen.beginPath();pen.moveTo(x,top);pen.lineTo(x,bottom);pen.stroke()
   }
 })
 if(bandMap){bandMap.wrapS=T.RepeatWrapping;bandMap.repeat.x=6}
 const bandGeo=new T.CylinderGeometry(5.79,5.79,.62,48,1,true)
 const stageRings=[5,-3,-11,-19,-27,-35].map(z=>{
   const skin=new T.MeshBasicMaterial({color:unlit.clone(),alphaMap:bandMap,transparent:true,depthWrite:false,side:T.BackSide})
   // The two bands beside the play plane are narrower and held to half strength.
   const near=z>-4
   const band=mesh(scene,bandGeo,skin,0,0,z)
   band.rotation.x=PI/2;band.scale.y=near?.55:1
   const bloom=glow(scene,0xffffff,1,0,0,z,0)
   return {skin,bloom,on:0,z,gain:near?.5:1}
 }).reverse()
 const wash=mesh(scene,new T.PlaneGeometry(420,420),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0,depthWrite:false,fog:false}),0,0,-74)
 wash.renderOrder=-80
 const farGlow=glow(scene,0x4fdcff,10,0,0,-23,0)
 const STREAKS=20
 const speedLines=new T.InstancedMesh(new T.BoxGeometry(.035,.035,1),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false,fog:false}),STREAKS)
 speedLines.frustumCulled=false
 const lineSpec=new Float32Array(STREAKS*3),lineAt=new T.Object3D()
 {
   let seed=131
   const rnd=()=>(seed=seed*16807%2147483647)/2147483647
   for(let i=0;i<STREAKS;i++)lineSpec.set([i*tau/STREAKS+rnd()*.12,5.3+.6*rnd(),rnd()*42],i*3)
 }
 scene.add(speedLines)
 speedLines.visible=false
 // A dark iris sits in front of the far hub, so the ball is never the same value as what it flies toward.
 const hubShade=new T.Sprite(new T.SpriteMaterial({map:softMap,color:0x04020a,transparent:true,opacity:.7,depthWrite:false}))
 hubShade.scale.set(6.5,6.5,1);hubShade.position.set(0,0,-20.2);scene.add(hubShade)
 // Painted guide strips run down the tunnel at twelve and six o'clock: chevrons that lead the eye to the ring
 // and fill the top and bottom of a tall frame with the tunnel's own perspective.
 const guideMap=paint(64,128,(pen,w,h)=>{
   pen.clearRect(0,0,w,h)
   pen.strokeStyle='rgba(255,232,190,.9)';pen.lineWidth=7;pen.lineCap='round';pen.lineJoin='round'
   pen.beginPath();pen.moveTo(10,84);pen.lineTo(32,50);pen.lineTo(54,84);pen.stroke()
   pen.strokeStyle='rgba(255,232,190,.4)';pen.lineWidth=3
   for(const x of [5,59]){pen.beginPath();pen.moveTo(x,0);pen.lineTo(x,h);pen.stroke()}
 })
 if(guideMap){guideMap.wrapT=T.RepeatWrapping;guideMap.repeat.set(1,16)}
 const guideSkin=new T.MeshBasicMaterial({map:guideMap,transparent:true,opacity:.3,depthWrite:false,fog:true})
 for(const side of [-1,1]){
   const strip=mesh(scene,new T.PlaneGeometry(1.5,44),guideSkin,0,side*6.12,-9)
   strip.rotation.set(side*PI/2,0,0);strip.visible=!!guideMap
 }
 // On a tall screen two lacquer plaques hang in the tunnel mouth above and below the ring: the act and its
 // quota on one, the rally and the hull on the other. Each is repainted only when its figures change.
 const FONT='"Noto Serif TC","Songti TC","PMingLiU","Microsoft JhengHei",serif'
 const plaques=[1,-1].map(()=>{
   const board=mesh(scene,new T.PlaneGeometry(3.7,1.16),new T.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false}),0,0,0)
   board.visible=false;board.renderOrder=5
   if(typeof document==='undefined')return {board,key:''}
   const sheet=document.createElement('canvas');sheet.width=512;sheet.height=160
   board.material.map=new T.CanvasTexture(sheet);board.material.map.colorSpace=T.SRGBColorSpace
   return {board,key:'',pen:sheet.getContext('2d')}
 })
 const plaque=(p,key,draw)=>{
   if(!p.pen||p.key===key)return
   p.key=key
   const pen=p.pen
   pen.clearRect(0,0,512,160)
   const wash=pen.createLinearGradient(0,0,512,160)
   wash.addColorStop(0,'#2a1c44');wash.addColorStop(.6,'#191230');wash.addColorStop(1,'#31183a')
   pen.fillStyle='#0a0612';pen.beginPath();pen.roundRect(2,2,508,156,26);pen.fill()
   pen.fillStyle=wash;pen.beginPath();pen.roundRect(8,8,496,144,22);pen.fill()
   pen.strokeStyle='rgba(255,217,138,.85)';pen.lineWidth=3;pen.beginPath();pen.roundRect(15,15,482,130,17);pen.stroke()
   pen.fillStyle='#ffd98a';pen.textBaseline='middle'
   draw(pen)
   p.board.material.map.needsUpdate=true
 }
 const plaqueUp=V(),plaqueAhead=V()
 const ballGlow=ball.children[0],padTint=padSkin.color.clone(),beadTint=new T.Color(1,1,1)
 let stageNow=0,heat=0,rush=0,travel=0
 let charges,focus,difficulty,plan,quota,kind
 let angle,base,bend,launch,depth,z,hits,life,started,forward,points,early,flash
 let act,prog,combo,maxCombo,earlies,misses,slows,tones,toneSeen,launches,volley,rage
 let held,heldEarly,charged,flipped,banner,bannerText,elapsed,shake,kick,pulse,over
 let launchDepth=0
 const twin={on:false,z:0,goal:0},tone={on:false,angle:0}
 const actKind=()=>plan[Math.min(act,plan.length-1)][0]
 function reset(){
   difficulty=modeIndex(api.mode);plan=echoActs[difficulty]
   act=prog=combo=maxCombo=earlies=misses=slows=tones=launches=volley=0
   quota=plan[0][1];kind=plan[0][0];toneSeen=rage=held=heldEarly=flipped=over=false
   launchDepth=0;charges=[3,2,1][difficulty];focus=false;hit=0
   angle=base=bend=launch=depth=hits=points=z=flash=banner=elapsed=shake=kick=pulse=0
   bannerText='';charged=1
   life=[5,3,3][difficulty];started=false;forward=true;early=false
   twin.on=tone.on=false
   fx.clear();rings.clear();chips.clear()
   for(const s of [recoil,squash,pop,bank,keeperKick,puff])s.x=s.v=0
   lastAngle=mirror=star=cheer=hurt=0
   stageNow=heat=rush=0
 }
 reset()
 const pace=()=>[13,17,19][difficulty]+[[0,1,2],[0,1.5,2,2.4],[0,1.5,2.5,2.5]][difficulty][act]+Math.min(prog,8)*[.5,.6,.6][difficulty]+(rage?1.5:0)
 const aim=()=>base+bend*ease(clamp((z+20)/12,0,1))
 const rim=(a,r=3.8)=>spot.set(r*sin(a),-r*cos(a),depth)
 function facts(won){
   return {acts:won?plan.length:act,catches:hits,early:earlies,maxCombo,damage:misses,slow:slows,
     overtones:tones,overtonesAll:tones===plan.length,perfect:misses===0,boss:won,time:Math.round(elapsed*10)/10}
 }
 function end(won){
   over=true
   const score=points+(won?500+life*150+Math.max(0,Math.round(([80,120,110][difficulty]-elapsed)*10)):0)
   api.finish(won?'訊號送達':'訊號中斷',hits+' 次回擊 · '+(won?'擊破光圈':'止於'+echoNames[actKind()]),score,won,facts(won))
 }
 function press(a){
   if(a!=='action'||over)return
   if(!started){
     launch=base=angle;bend=0;launchDepth=z=depth;started=true;charged=1;api.sound?.('serve')
     // The serve: the paddle thrusts down the tunnel and throws a small green ring.
     recoil.v=-11;pop.v=6
     rings.fire(rim(angle),0x8dffc4,.5,1.8,.32,.8)
   }
   else if(!blocked(api,'echo',{forward,focus,empty:!charges})){focus=true;charges--;slows++;api.sound?.('slow')}
 }
 function nextAct(){
   act++;prog=0;launches=0;toneSeen=false
   quota=plan[act][1]
   points+=300*act
   charges=Math.min(3,charges+1)
   // A cleared act mends one point of durability. Expert only gets it before the keeper.
   if(life<[5,3,3][difficulty]&&(difficulty<2||plan[act][0]==='boss')){life++;api.sound?.('heal')}
   banner=1.9;bannerText='第 '+'一二三四'[act]+' 幕　'+echoNotes[plan[act][0]]
   pulse=1
   api.sound?.(plan[act][0]==='boss'?'wave':'section')
   fx.burst(rim(angle),0x7fe9ff,18,7,.13,.8)
   // An act change sends three rings racing down the tunnel in the new act's colour.
   for(let k=0;k<3;k++)rings.fire(spot.set(0,0,depth),hue,5.5,5.5,.9,.8,k*.12).drift.set(0,0,-34)
 }
 // The ball reaches the far lens: the keeper answers with this act's delivery.
 function turn(speed){
   forward=false;early=false;flipped=false
   if(actKind()==='boss'){
     volley++
     const before=prog
     prog=Math.min(quota,prog+charged)
     for(let i=before;i<prog;i++){
       fx.burst(petals[i].getWorldPosition(spot),charged>1?0xffd45a:0xff8a4a,9,6,.15,.7)
       // The struck petal breaks into plates that tumble up the tunnel toward the player.
       chips.burst(spot,rage?0xff5a3c:0x7fe9ff,4,toLens,9,2.6,.34,.2,.1,1,0,1.7)
     }
     keeperKick.v=charged>1?12:7
     rings.fire(spot.set(0,0,-20.4),charged>1?0xffd45a:0xff8a4a,1.2,3.6,.4,.8)
     api.sound?.('chip',0,charged>1?1.35:1)
     kick=charged>1?.5:.25
     if(prog>=quota){
       // The Aperture gives way: its last plates blow out and white rings run the length of the tunnel.
       cheer=1e-4
       chips.burst(spot.set(0,0,-21),0xfff0c2,26,toLens,13,6,.4,.24,.12,1.5,0,2)
       for(let k=0;k<4;k++)rings.fire(spot,k%2?0xffb45a:0xfff4d8,1.5,7.5,.9,.9,k*.13).drift.set(0,0,16)
       fx.burst(spot.set(0,0,-21),0xfff0c2,30,10,.2,1)
       api.sound?.('burst')
       end(true)
       return
     }
     if(!rage&&prog*2>=quota){
       rage=true;banner=1.6;bannerText='光圈過載　球速提升';api.sound?.('round')
       keeperKick.v=-10
       for(let k=0;k<2;k++)rings.fire(spot.set(0,0,-20.4),0xff5a3c,2,7.5,.7,.9,k*.15)
     }
     kind=echoVolleys[difficulty][(volley-1)%echoVolleys[difficulty].length]
   }else kind=actKind()
   const side=hits%2?1:-1,mag=1.17+.35*sin(hits*2+life)
   bend=0;twin.on=false
   if(kind==='straight')base=launch+side*mag
   else if(kind==='curve'){
     base=launch+side*(mag-.45)
     bend=side*(hits%3===2?-1:1)*[.6,.8,1][difficulty]
     api.sound?.('spin',Math.sin(base)*.5,1.2)
   }else if(kind==='feint')base=launch+side*(.72+.1*sin(hits*1.7))
   else{
     base=launch+side*mag*.8
     twin.on=true
     twin.goal=base-side*[1.3,1.5,1.8][difficulty]
     twin.z=z-speed*[.62,.56,.44][difficulty]
   }
   // The keeper spits the ball back: its petals snap open and a ring in the delivery's colour leaves the lens.
   puff.v=9
   rings.fire(spot.set(0,0,-20.2),echoTints[kind]||0xffe6ac,.8,kind==='split'?4.4:2.8,.38,.7)
   if(kind==='split')rings.fire(spot,0x7fe9ff,.5,3.2,.5,.7,.08)
   api.sound?.('return',Math.sin(base)*.7)
 }
 function miss(){
   life--;misses++;combo=0
   focus=started=held=twin.on=tone.on=false
   forward=true;z=0;shake=.42;charged=1
   fx.burst(rim(angle),0xff5a3c,16,6,.14,.7)
   // A miss: the paddle flinches red, splinters fly and a red ring closes in from the wall.
   hurt=1;squash.v=-9;puff.v=5
   chips.burst(spot,0xff5a3c,10,toLens,4,5,.26,.1,.07,.7,0,1.5)
   rings.fire(spot.set(0,0,depth),0xff3a2a,5.7,4.2,.5,.9)
   api.sound?.('damage')
 }
 function grab(offset,spill){
   early=depth< -3
   hits++
   points+=Math.round((early?200:100)*(10+Math.min(combo,10))/10)
   combo++;maxCombo=Math.max(maxCombo,combo)
   if(early){earlies++;charges=Math.min(3,charges+1)}
   focus=false;tone.on=false
   if(offset>.22)api.learn()
   const at=aim()+depth*.084
   fx.burst(rim(at),early?0x7fe9ff:0xffbc3b,early?16:9,early?8:5,.12,.55)
   strikeAt.copy(spot);hit=1
   // Knocked back by the catch, then springing forward again. A forward press throws rings down the tunnel.
   recoil.v=early?13:8;squash.v=7;pop.v=early?10:7
   rings.fire(spot,early?0x7fe9ff:echoTints[kind]||0xffbc3b,.5,2.3,.4,.8)
   if(early)for(let k=0;k<3;k++)rings.fire(spot,0x7fe9ff,1,.7,.5,.8,.04+k*.07).drift.set(-spot.x*1.5,-spot.y*1.5,-36)
   pulse=1;kick=early?.34:.16
   api.sound?.(early?'early':'catch',Math.sin(angle)*.6,1+offset*.24)
   if(actKind()!=='boss')prog++
   if(twin.on){
     // First half is held on the paddle until its echo arrives.
     twin.on=false;held=true;heldEarly=early
     z=twin.z;base=twin.goal;bend=0
     return
   }
   charged=1+(early||held&&heldEarly?1:0)
   held=false
   flash=.55;forward=true;launchDepth=depth;z=depth-spill;launch=base=at;bend=0
   launches++
   if(actKind()!=='boss'&&prog>=quota)nextAct()
   else if(!toneSeen&&launches>=2){
     // Placed against the coming return, so fetching it costs the trip back.
     toneSeen=tone.on=true
     tone.angle=launch-(hits%2?1:-1)*2.3
   }
 }
 function update(dt,active,h){
   if(active&&!over){
     elapsed+=dt
     angle+=axis(h)*dt*3.9*(this.throttle||1)
     depth+=((h.has('alt')?-4:0)-depth)*Math.min(1,dt*13)
     flash-=dt;banner-=dt
     shake=Math.max(0,shake-dt);kick*=Math.exp(-dt*9);pulse=Math.max(0,pulse-dt*2.4)
     if(tone.on&&abs(diff(angle,tone.angle))<.3){
       tone.on=false;tones++;points+=400
       fx.burst(rim(tone.angle),0xffd45a,20,7,.13,.8)
       // The overtone rings like a struck bell: a four-point star and two gold rings.
       star=1;starAt.copy(spot)
       rings.fire(spot,0xffd45a,.4,2.6,.5,.9);rings.fire(spot,0xfff1b0,.3,1.6,.4,.8,.1)
       api.sound?.('collect',Math.sin(tone.angle)*.6)
       api.feedback?.('泛音 +400',.8,false)
     }
     if(started){
       const speed=pace()*(focus ? .47 : 1)
       const before=z
       z+=(forward?-1:1)*dt*speed
       if(twin.on)twin.z+=dt*speed
       if(z<=-20&&forward){
         // Spend the rest of this frame on the way back, so frame rate cannot stretch a rally.
         const spill=-20-z
         z=-20;turn(pace())
         if(!over){z+=spill;if(twin.on)twin.z+=spill}
       }
       if(!forward&&!over){
         if(kind==='feint'&&!flipped&&z>=-13){
           // The feint draws a magenta bar from the old landing to the mirrored one.
           mirrorFrom.copy(rim(base+depth*.084));mirror=1
           flipped=true;base=2*launch-base
           mirrorTo.copy(rim(base+depth*.084))
           rings.fire(mirrorTo,0xff6fd0,1.6,.7,.35,.8)
           api.sound?.('spin',Math.sin(base)*.6,.8)
           fx.burst(rim(base+depth*.084),0xff6fd0,10,4,.1,.5)
         }
         if(z>=depth){
           const offset=abs(diff(angle,aim()+depth*.084))
           if(offset<=[.78,.68,.56][difficulty])grab(offset,before<depth?z-depth:0)
           else if(z>=0)miss()
         }
       }
     }
     if(!over){
       api.stats(echoNames[actKind()]+' '+prog+'/'+quota+'　慢放 '+charges+'　耐久 '+life+'　'+points+' 分')
       api.actionLabel?.(started?'慢放':'發球')
       const error=diff(aim()+depth*.084,angle)
       api.suggest?.(!started||!forward&&!focus&&charges&&abs(error)>.9?'action':'')
       const way=abs(error)<.45?'已對準':(error>0?'右推':'左推')+(charges?' · 可慢放':'')
       api.cue(!started?life<[5,3,3][difficulty]?'漏接，重新發球':'發球'
         :forward?banner>0?bannerText:tone.on?'泛音出現　掃過收下':flash>0?early?'前壓 ×2　補充慢放':combo>=3?'接住了　連段 '+combo:'接住了':''
         :focus?'慢放中':held?'再接殘響　'+way:way)
       if(!life)end(false)
     }
   }
   fx.step(dt);rings.step(dt);chips.step(dt)
   bat.position.set(3.8*sin(angle),-3.8*cos(angle),depth)
   bat.rotation.z=pad.rotation.z=angle;bat.scale.setScalar(.92);pad.position.z=outer.position.z=depth
   if(!started){launch=base=angle;bend=0;launchDepth=z=depth}
   const a=aim()+depth*.084
   target.position.set(3.8*sin(a),-3.8*cos(a),depth)
   target.visible=!forward
   halo.material.color.setHex(echoTints[kind]||0xffe6ac)
   spotFill.color.copy(halo.material.color);spotGlow.material.color.copy(halo.material.color)
   spotBand.color.copy(halo.material.color).multiplyScalar(1.5)
   // The shortest arc stays unambiguous even when the paddle passes twelve o'clock.
   arc.visible=target.visible&&abs(diff(a,angle))>.45
   if(arc.visible)trailMarks.forEach((dot,i)=>{
     const heading=angle+diff(a,angle)*(i+1)/8
     dot.position.set(4.26*sin(heading),-4.26*cos(heading),depth)
     dot.scale.setScalar(.55+i*.22)
   })
   target.scale.setScalar(.74+clamp((depth-z)/20,0,1)*.26);target.rotation.z=a
   const f=clamp((20+z)/(forward?20+launchDepth:20),0,1),b=forward?launch:aim()+z*.084
   const r=forward?3.8*f:3.8*Math.min(1,f*1.3)
   ball.position.set(r*sin(b),-r*cos(b),z-.32)
   twinBall.visible=target2.visible=twin.on
   if(twin.on){
     const f2=clamp((20+twin.z)/20,0,1),b2=twin.goal+twin.z*.084,r2=3.8*Math.min(1,f2*1.3)
     twinBall.visible=twin.z>-20
     twinBall.position.set(r2*sin(b2),-r2*cos(b2),twin.z-.32)
     const a2=twin.goal+depth*.084
     target2.position.set(3.8*sin(a2),-3.8*cos(a2),depth)
     target2.scale.setScalar(.76+clamp((depth-twin.z)/20,0,1)*.24);target2.rotation.z=a2
   }
   heldHalf.visible=held
   heldHalf.position.set(2.95*sin(angle),-2.95*cos(angle),depth)
   overtone.visible=tone.on
   if(tone.on){
     overtone.position.set(3.8*sin(tone.angle),-3.8*cos(tone.angle),depth)
     overtone.rotation.z=tone.angle;charm.position.y=1.02;charm.rotation.y+=dt*2.6
   }
   pips.forEach((pip,i)=>{
     const lit=i<Math.min(combo,10)
     if(pip.material!==(lit?light:dark))pip.material=lit?light:dark
     const t=PI+(i-4.5)*.2
     pip.position.set(4.5*sin(t),-4.5*cos(t),depth)
     pip.scale.setScalar(lit?1.15+pulse*.5:.6)
   })
   const boss=actKind()==='boss',total=plan.at(-1)[1]
   spring(keeperKick,0,dt,150,10);spring(puff,0,dt,190,9)
   const inhale=boss&&forward&&started?ease(clamp((-z-11)/9,0,1)):0
   keeper.position.z=-21.2-.8*keeperKick.x
   keeper.rotation.z+=dt*(boss?rage?.9:.45:.12)
   petals.forEach((petal,i)=>{
     petal.visible=i<total&&(!boss||i>=prog)
     const t=i*tau/total
     // The keeper breathes, draws its petals in as the ball arrives and snaps them open on the return.
     const reach=2.05-.32*inhale+.24*puff.x+(boss?rage?.05*sin(elapsed*31+i*2.1):.04*sin(elapsed*2.2+i*.7):.02*sin(elapsed*1.3+i))
     petal.position.set(reach*sin(t),-reach*cos(t),0);petal.rotation.z=t
     petal.scale.y=.3*(1+.5*Math.max(0,puff.x)+.3*inhale)
     const skin=boss?rage?angry:calm:dormant
     if(petal.material!==skin)petal.material=skin
   })
   eye.material.opacity=boss?.2+.1*sin(elapsed*(rage?9:4)):0
   wave.visible=pulse>0
   // The shock ring opens outside the paddle's keyline and behind it: amber, never the paddle's green or a pale wash.
   wave.position.set(0,0,depth-.6);wave.scale.setScalar(4.75+(1-pulse)*1.4);wave.material.opacity=pulse*.24
   if(cheer>0)cheer=Math.min(1,cheer+dt*.9)
   const open=1-(1-cheer)**3
   lens.rotation.z+=dt*(.15+3*cheer*(1-cheer))
   lens.scale.setScalar(4.8*(1+.22*open-.03*keeperKick.x))
   if(cheer>0)eye.material.opacity=.9*(1-cheer)
   flare.position.copy(ball.position)
   {const out=Math.hypot(ball.position.x,ball.position.y)||1;ballShade.position.set(ball.position.x*(1+.4/out),ball.position.y*(1+.4/out),ball.position.z-.9)}
   if(!started||trail[0].distanceTo(ball.position)>4)for(const p of trail)p.copy(ball.position)
   streak.visible=streakInk.visible=started
   for(let i=trail.length-1;i>=0;i--){
     trail[i].lerp(i?trail[i-1]:ball.position,1-Math.exp(-dt*30))
     // A thin tapering streak: each sample is a capsule stretched to the one ahead, half the ball's width at
     // the head and a thread at the tail.
     const ahead=i?trail[i-1]:ball.position,size=(.17+.04*rush)*(1-i/trail.length)**1.25,span=trail[i].distanceTo(ahead)
     sample.position.copy(trail[i]).lerp(ahead,.5)
     if(span>1e-4)sample.lookAt(ahead)
     const long=Math.max(size,span*.9+size)
     sample.scale.set(size,size,long)
     sample.updateMatrix()
     streak.setMatrixAt(i,sample.matrix)
     sample.scale.set(size+.03,size+.03,long+.03)
     sample.updateMatrix()
     streakInk.setMatrixAt(i,sample.matrix)
     sample.rotation.set(0,0,0)
     sample.position.copy(trail[i]);sample.position.z-=.35
     sample.scale.setScalar(size*4+.12)
     sample.updateMatrix()
     sheath.setMatrixAt(i,sample.matrix)
   }
   sheath.visible=started
   streak.instanceMatrix.needsUpdate=streakInk.instanceMatrix.needsUpdate=sheath.instanceMatrix.needsUpdate=true
   hit=Math.max(0,hit-dt*3.4)
   strike.visible=strikeRing.visible=hit>0
   // The flash opens behind the paddle and stays small enough to leave ball and paddle legible.
   strike.position.copy(strikeAt);strike.position.z-=.7
   strike.scale.setScalar(1.4+1.6*(1-hit));strike.material.opacity=.36*hit
   strikeRing.position.copy(strikeAt);strikeRing.scale.setScalar(1+1.7*(1-hit));strikeRing.material.opacity=.7*hit
   padAura.opacity=.16+.1*hit
   for(const g of padGlows)g.material.opacity=.22+.12*hit
   // Weight: the paddle is knocked back by a catch, thrusts into a serve, banks into its own turn
   // and spins once when the Aperture breaks.
   const swing=clamp(diff(angle,lastAngle)/Math.max(dt,1e-4)/3.9,-1.4,1.4)
   lastAngle=angle
   spring(bank,swing,dt,120,16);spring(recoil,0,dt,210,13);spring(squash,0,dt,260,12);spring(pop,0,dt,300,11)
   hurt=Math.max(0,hurt-dt*2.2)
   const breath=started?0:.5+.5*sin(elapsed*2.6)
   pad.position.z=depth+.9*recoil.x
   pad.rotation.y=.17*bank.x
   pad.rotation.z=angle+tau*open
   pad.scale.set(1+.035*hit+.07*squash.x+.012*breath,1+.035*hit+.03*squash.x+.012*breath,1)
   padShade.position.set(5.4*sin(angle),-5.4*cos(angle),depth-3)
   padShade.material.rotation=angle
   // The ball: a third larger than its old self, squashed by every contact, its core flickering.
   const girth=1.62+.1*rush
   ball.scale.set(girth*(1+.3*pop.x),girth*(1-.22*pop.x),girth)
   core.scale.setScalar(1+.1*sin(elapsed*11)+.25*breath)
   const bz=ball.position.z
   mirror=Math.max(0,mirror-dt*3.2)
   mirrorBar.visible=mirror>0
   if(mirror>0){
     mirrorBar.position.copy(mirrorFrom).lerp(mirrorTo,.5)
     mirrorBar.lookAt(mirrorTo)
     mirrorBar.scale.set(.09+.2*(1-mirror),.09+.2*(1-mirror),mirrorFrom.distanceTo(mirrorTo))
     mirrorBar.material.opacity=mirror
   }
   star=Math.max(0,star-dt*2.4)
   starH.visible=starV.visible=star>0
   if(star>0){
     const arm=5*(1.15-star)
     starH.position.copy(starAt);starV.position.copy(starAt)
     starH.scale.set(arm,.2,1);starV.scale.set(.2,arm,1)
     starH.material.opacity=starV.material.opacity=star
   }
   // Stage: acts cleared plus progress through the current one. Rally: the running combo.
   const reached=clamp((Math.min(act,plan.length-1)+clamp(prog/quota,0,1))/plan.length,0,1),ease1=Math.min(1,dt*2.5)
   stageNow+=(reached-stageNow)*ease1;heat+=((rage?1:0)-heat)*ease1;rush+=(Math.min(combo,12)/12-rush)*Math.min(1,dt*5)
   const level=clamp(stageNow+.12*heat,0,1)
   ramp(stops,hue,level);ramp(washStops,washHue,level)
   stageRings.forEach((r,i)=>{
     // Far ring first: one more lights for each sixth of the programme, all of them once the keeper rages.
     r.on+=((level*6>i+.15||heat>.5?1:0)-r.on)*Math.min(1,dt*6)
     // Each ring also flares as the ball crosses its plane.
     const gap=(bz-r.z)/2.4,pass=started?Math.exp(-gap*gap):0
     r.skin.color.copy(unlit).lerp(hue,Math.max(r.on,.7*pass)).multiplyScalar((1+r.on*(.7+.5*pulse+.25*rush)+1.3*pass)*r.gain)
     r.bloom.material.color.copy(hue)
     r.bloom.material.opacity=r.on*(.025+.015*rush+.03*pulse)
     r.bloom.scale.setScalar(15+3*pulse)
   })
   // Late stages deepen: the wash and the plate darken as they redden, and the glow is capped.
   wash.material.color.copy(washHue).multiplyScalar(1-.5*level)
   wash.material.opacity=.08+.32*level+.08*heat
   skyGain.value=skyBase*(.7-.3*level)
   sleeve.material.opacity=.62+.2*level+.06*heat
   // The wall takes the act's colour and sinks as the run heats up; the paddle and ball never do.
   wall.color.copy(white).lerp(washHue,.5*level).multiplyScalar(.7-.3*level)
   rib.color.copy(ribBase).lerp(washHue,.35*level).multiplyScalar(1-.25*level)
   scene.fog.color.copy(fogBase).lerp(washHue,.7*level).multiplyScalar(1-.35*level)
   light.color.copy(lightBase).lerp(hue,.75*level).multiplyScalar(1+.12*level+.1*rush)
   backLamp.color.copy(hue)
   backLamp.intensity=110+190*level+150*pulse
   dark.color.copy(darkBase).lerp(washHue,.4*level).multiplyScalar(1-.3*level)
   farGlow.material.color.copy(hue)
   farGlow.scale.setScalar(9+7*level+1.5*pulse)
   farGlow.material.opacity=.04+.03*level+.02*heat
   travel+=dt*(5+34*level+12*rush+10*heat)
   flags.visible=camera.aspect>1.2
   speedLines.material.color.copy(hue).lerp(white,.35)
   speedLines.material.opacity=.06+.08*level+.04*rush
   for(let i=0,long=.5+4.6*level+1.6*rush;i<STREAKS;i++){
     const k=i*3,a=lineSpec[k],r=lineSpec[k+1]
     lineAt.position.set(r*sin(a),r*cos(a),(lineSpec[k+2]+travel)%42-32)
     lineAt.scale.set(1+level,1+level,long*(.6+.8*(i%5)/4))
     lineAt.updateMatrix();speedLines.setMatrixAt(i,lineAt.matrix)
   }
   speedLines.instanceMatrix.needsUpdate=true
   // The rally itself brightens the things the player watches: ball, comet trail and paddle.
   streak.material.color.copy(beadTint).multiplyScalar(1+.45*rush)
   ballGlow.scale.setScalar(1.5+.4*rush)
   flare.intensity=(210+50*rush+70*hit)*(1-.35*level)
   padSkin.color.copy(padTint).multiplyScalar(1+.12*rush).lerp(hurtTint,.8*hurt)
   padSkin.emissive.copy(padSkin.color)
   padAura.opacity+=.08*rush
   for(const g of padGlows){g.material.opacity+=.08*rush;g.scale.setScalar(2.5+.5*rush)}
   const wobble=shake*.3
   camera.position.set(wobble*sin(elapsed*71),wobble*cos(elapsed*53),Math.max(11.6,10.1/camera.aspect)+kick)
   camera.lookAt(0,0,-12)
   const tallness=clamp((.8-camera.aspect)/.2,0,1)
   plaques[0].board.visible=plaques[1].board.visible=tallness>.02
   if(tallness>.02){
     const span=12*Math.tan(camera.fov*PI/360)/camera.zoom,size=Math.min(1,span*camera.aspect/2.05)*tallness
     plaqueUp.set(0,1,0).applyQuaternion(camera.quaternion);plaqueAhead.set(0,0,-1).applyQuaternion(camera.quaternion)
     plaques.forEach((p,i)=>{
       p.board.position.copy(camera.position).addScaledVector(plaqueAhead,12).addScaledVector(plaqueUp,(i?-.7:.56)*span)
       p.board.quaternion.copy(camera.quaternion);p.board.scale.setScalar(size)
     })
     const boss=actKind()==='boss',name=echoNames[actKind()]
     plaque(plaques[0],[act,prog,quota].join(),pen=>{
       pen.textAlign='left';pen.font='500 30px '+FONT;pen.fillText('第'+'一二三四五六七八'[Math.min(act,7)]+'幕',40,52)
       pen.font='700 58px '+FONT;pen.fillText(name,40,104)
       pen.textAlign='right';pen.font='700 64px '+FONT;pen.fillText(prog+' / '+quota,472,70)
       pen.fillStyle='rgba(255,217,138,.22)';pen.fillRect(250,116,222,10)
       pen.fillStyle=boss?'#ff7a5a':'#5fe0b0';pen.fillRect(250,116,222*Math.min(1,prog/Math.max(1,quota)),10)
     })
     plaque(plaques[1],[combo,life].join(),pen=>{
       pen.textAlign='left';pen.font='500 30px '+FONT;pen.fillText('連段',40,52)
       pen.font='700 62px '+FONT;pen.fillText('×'+combo,40,104)
       pen.textAlign='right';pen.font='500 30px '+FONT;pen.fillText('耐久',472,52)
       for(let k=0;k<5;k++){
         pen.fillStyle=k<life?'#5fe0b0':'rgba(255,217,138,.2)'
         pen.save();pen.translate(452-k*40,104);pen.rotate(PI/4);pen.fillRect(-11,-11,22,22);pen.restore()
       }
     })
   }
 }
 return {portraits:[photoAnchor(bat,0,1.65)],update,reset,press,get ambience(){return {focus,push:depth< -2}}}
}),{
 medals:{practice:[3200,5300,7300],arcade:[6500,10700,14500],expert:[6500,11200,15000]},
 feats:[
  {id:'no-miss',name:'一球不漏',hint:'街機或挑戰不漏接擊破光圈',test:(facts,run)=>run.won&&run.mode!=='practice'&&facts.damage===0},
  {id:'forward-ten',name:'前壓十連',hint:'單局前壓截球 10 次以上',test:facts=>facts.early>=10},
  {id:'combo-fifteen',name:'十五連段',hint:'連續接住 15 球不漏接',test:facts=>facts.maxCombo>=15},
  {id:'overtones',name:'泛音收藏',hint:'過關並掃下每一幕的金色泛音',test:(facts,run)=>run.won&&facts.overtonesAll===true},
  {id:'pure-speed',name:'原速通關',hint:'挑戰難度不用慢放擊破光圈',test:(facts,run)=>run.won&&run.mode==='expert'&&facts.slow===0}
 ]
})
// Prism Vault: each face lists its lower and upper panel.
// o core, A core behind a two-hit shell, c chain core, g hidden gold, . empty shell.
export const vaultRings=[
 [{name:'外環',cells:['o.','.o','o.','.o','og','.o','o.','.o']},
  {name:'鏡環',cells:['c.','o.','.o','.o','.c','.o','og','o.']},
  {name:'核心',heart:4,dwell:5.03}],
 [{name:'外環',cells:['o.','.o','o.','.o','o.','go','o.','.o']},
  {name:'鏡環',cells:['c.','o.','go','.A','.c','.A','A.','o.']},
  {name:'哨環',cells:['.o','A.','.c','.o','o.','c.','A.','og'],guards:[[1.93,3,1]]},
  {name:'核心',heart:8,dwell:3.43,seal:true,guards:[[1.73,5,1]]}],
 [{name:'外環',cells:['o.','o.','.o','og','.o','.o','o.','.o']},
  {name:'鏡環',cells:['.A','.c','.A','o.','A.','c.','A.','go'],guards:[[2.13,4,1]]},
  {name:'暗環',cells:['o.','.o','.o','o.','A.','.o','og','.A'],dark:true,guards:[[1.73,2,-1]]},
  {name:'核心',heart:10,dwell:2.83,seal:true,guards:[[1.53,5,1],[2.31,1,-1]]}]
]
const vaultClock=[[90,45,35],[60,26,24,22],[32,26,26,24]]
const vaultNotes={'鏡環':'鏡環：白色連鎖核心會震碎兩側外殼','哨環':'哨環：守衛擋住的面先別打','暗環':'暗環：只照得到身邊三面','核心':'塔主核心：追上光斑再發球'}
export const vault=Object.assign(game('prism','短推轉一面，長推連續繞塔。A 擊碎外殼，再射入缺口摧毀背面核心，B 切換高度。金庫有好幾環：外環之後是鏡環，白色連鎖核心會震碎兩側外殼，鉚釘外殼要打兩發；挑戰還有只照得到身邊的暗環與巡邏守衛。最後追著光斑打穿塔主核心。交替上下層取核心可讓下一發一擊貫穿，連續取核心累積連鎖加分，沒有亮點卻泛著微光的外殼後面藏著金芯。清完一環會補時間。','← → 環繞　Space 發球　X 換層',[['action','發球'],['alt','換層']],({scene,camera,api})=>{
 atmosphere(scene,'orbit','prism')
 const skyGain=scene.children.find(o=>o.material?.uniforms?.skyGain)?.material.uniforms.skyGain??{value:0}
 // Light structure. The key light orbits with the lens, so the cage always throws its shadow across
 // the faces in view; the back light swings round behind the vault as a coloured rim.
 const key=scene.children.find(o=>o.isDirectionalLight&&o.castShadow),rimLight=scene.children.find(o=>o.isDirectionalLight&&!o.castShadow)
 {
   const coarse=typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches
   Object.assign(key.shadow.camera,{left:-7.5,right:7.5,top:7.5,bottom:-7.5,near:1,far:28})
   key.shadow.mapSize.set(coarse?512:1024,coarse?512:1024)
   key.shadow.bias=-.0006
 }
 const rimLightBase=rimLight.color.clone()
 // The shot lights the face it is fired at.
 const aimLamp=new T.PointLight(0xfff2b3,2,7)
 scene.add(aimLamp)
 // The vault wears what the painting behind it does not: ink-teal iron, cream trim, cyan and pale gold light.
 const bronze=alloy(0x1f5566,.55,.4),lava=neon(0xffe07a,1.5),cyan=neon(0x60fff5)
 const ivory=alloy(0xfff0cc,.3,.4)
 const enamel=alloy(0x0e1c2a,.5,.3)
 const seat=artifact(scene,'Baton')
 seat.rotation.order='YXZ'
 // The player's skiff is built round the baton: a modelled chartreuse hull with painted shading from keel to
 // spine, a glass canopy, swept wings with cream tips, a tail fin and twin engines that burn cyan toward the lens.
 const skiffPaint=new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.05,emissive:0x2c5a08,emissiveIntensity:.3})
 const skiffLime=skiffPaint
 const skiffCream=new T.MeshStandardMaterial({color:0xfff6dc,emissive:0xffe9b8,emissiveIntensity:.3,roughness:.4,metalness:0})
 const skiffGlass=new T.MeshStandardMaterial({color:0x0d3a4a,emissive:0x0a3040,emissiveIntensity:.5,roughness:.12,metalness:.3})
 const skiffJet=new T.MeshBasicMaterial({color:0x2fd4f0}),skiffInk2=new T.MeshBasicMaterial({color:0x0c1420})
 const skiffInk=new T.MeshBasicMaterial({color:0x0c1420,side:T.BackSide})
 const skiff=new T.Group()
 {
   const tint=new T.Color(),low=new T.Color(),high=new T.Color()
   // Bake a ramp into a part: `t` runs 0..1 along the chosen axis of the untransformed shape.
   const ramp=(geo,axis,stops)=>{
     geo.computeBoundingBox()
     const at=geo.attributes.position,lo=geo.boundingBox.min[axis],span=geo.boundingBox.max[axis]-lo||1,col=new Float32Array(at.count*3)
     for(let k=0;k<at.count;k++){
       const t=clamp(((axis==='x'?at.getX(k):axis==='y'?at.getY(k):at.getZ(k))-lo)/span,0,.9999)*(stops.length-1),n=Math.floor(t)
       tint.copy(low.set(stops[n])).lerp(high.set(stops[n+1]),t-n)
       col.set([tint.r,tint.g,tint.b],k*3)
     }
     geo.setAttribute('color',new T.BufferAttribute(col,3))
     return geo
   }
   const part=(geo,skin,x,y,z,sx,sy,sz,rz=0,grow=.08)=>{
     const m=mesh(skiff,geo,skin,x,y,z)
     m.scale.set(sx,sy,sz);m.rotation.z=rz
     if(grow){const ink=mesh(skiff,geo,skiffInk,x,y,z);ink.scale.set(sx+grow,sy+grow,sz+grow*1.2);ink.rotation.z=rz}
     return m
   }
   const paintRamp=[0x176024,0x44a618,0x86dc1e,0xb4f436,0xdcff7a]
   const hull=ramp(new T.SphereGeometry(.5,20,14),'y',paintRamp)
   const pod=ramp(new T.CylinderGeometry(.5,.42,1,14).rotateX(PI/2),'y',[0xb8a47a,0xe8dcb4,0xfff6dc,0xffffff])
   const barrel=ramp(new T.CylinderGeometry(.5,.5,1,10).rotateX(PI/2),'y',[0xc8b88a,0xfff6dc,0xffffff])
   const collar=ramp(new T.CylinderGeometry(.5,.5,1,10).rotateX(PI/2),'y',[0x3f9a22,0xa8ee2e,0xe4ff8a])
   const bubble=new T.SphereGeometry(.5,16,10)
   // Wings and fin are cut from a bevelled sheet, so they show an edge to the lens above and behind them.
   const sheet=(points,axis,stops)=>{
     const f=new T.Shape();points.forEach(([u,v],k)=>k?f.lineTo(u,v):f.moveTo(u,v));f.closePath()
     const g=new T.ExtrudeGeometry(f,{depth:.1,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:1}).translate(0,0,-.05)
     g.deleteAttribute('uv')
     return ramp(g,axis,stops)
   }
   part(hull,skiffPaint,0,.1,-.1,1.02,.74,2.9)
   part(bubble,skiffGlass,0,.36,-.45,.56,.44,1.1,0,.05)
   mesh(skiff,bubble,skiffCream,-.1,.555,-.6).scale.set(.1,.04,.42)
   for(const side of [-1,1]){
     // Shape drawn in plan: u across the span, v along the hull (positive toward the tail).
     const wing=sheet([[0,-.62],[side*1.22,.42],[side*1.3,.86],[side*.6,.74],[0,.62]],'x',side>0?[0x58b41a,0x86dc1e,0xb4f436,0xb4f436,0xfff6dc,0xfff6dc]:[0xfff6dc,0xfff6dc,0xb4f436,0xb4f436,0x86dc1e,0x58b41a]).rotateX(PI/2)
     const w=mesh(skiff,wing,skiffPaint,side*.3,.04,.2);w.rotation.z=side*.16
     const wi=mesh(skiff,wing,skiffInk,side*.3,.04,.2);wi.rotation.z=side*.16;wi.scale.set(1.07,1.9,1.1)
     part(pod,skiffPaint,side*.56,.1,.98,.6,.6,1.05)
     ring(skiff,skiffInk2,.2,.05,side*.56,.1,1.515)
     mesh(skiff,new T.CircleGeometry(.2,14),skiffJet,side*.56,.1,1.52)
   }
   const fin=sheet([[.2,0],[1.0,.82],[1.22,.82],[1.12,0]],'y',[0x58b41a,0x86dc1e,0xb4f436,0xfff6dc]).rotateY(-PI/2)
   mesh(skiff,fin,skiffPaint,0,.34,0)
   mesh(skiff,fin,skiffInk,0,.32,-.02).scale.set(2,1.08,1.08)
   part(barrel,skiffPaint,0,.06,-1.62,.2,.2,.9,0,.07)
   part(collar,skiffPaint,0,.06,-2.02,.32,.32,.16,0,.07)
   // Every part carries the same attributes, so each material welds into one mesh.
   for(const m of skiff.children){
     const g=m.geometry
     if(g.attributes.uv)g.deleteAttribute('uv')
     if(!g.attributes.color)g.setAttribute('color',new T.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3))
   }
   weld(skiff)
   glow(skiff,0x7fe9ff,.42,-.56,.1,1.6,.5);glow(skiff,0x7fe9ff,.42,.56,.1,1.6,.5)
   // Slung under the aim line, so the hull never covers the face being aimed at.
   skiff.position.y=-.4;skiff.scale.setScalar(.9)
 }
 seat.add(skiff)
 // The frame parts that stand between the lens and the face in play are cut away in the shader:
 // posts, cross-bars and ring arcs facing the camera are not drawn, though they still cast shadows.
 const cageEye={value:new T.Vector2(0,1)}
 const cutaway=skin=>{
   const m=skin.clone()
   m.onBeforeCompile=sh=>{
     sh.uniforms.cageEye=cageEye
     sh.vertexShader='varying vec2 cageAt;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ncageAt=(modelMatrix*vec4(transformed,1.)).xz;')
     sh.fragmentShader='varying vec2 cageAt;uniform vec2 cageEye;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
       {float facing=dot(normalize(cageAt),cageEye),speck=fract(sin(dot(floor(gl_FragCoord.xy*.5),vec2(12.9898,78.233)))*43758.5453);
       if(facing>.76+.05*speck)discard;}`)
   }
   m.customProgramCacheKey=()=>'cage-cutaway'
   return m
 }
 const tower=new T.Group();scene.add(tower)
 const cage=new T.Group();scene.add(cage)
 const cageBronze=cutaway(bronze),cageIvory=cutaway(ivory),cageCyan=cutaway(cyan)
 const panels=[]
 const white=neon(0xfff4d6,2.3),aurum=neon(0xffc93a,2.6)
 // The crown jewel: a faceted amethyst-and-ivory stone held in a bronze collar.
 const spireSkin=gemSkin(0x1c6f86,.22)
 const spire=mesh(tower,gemCut([0x2fb8c8,0xeafff6,0x1c7f98,0x9fe8e0,0xfff1d6,0x13566e,0x6fd6d8],.5),spireSkin,0,4.1,0)
 spire.scale.set(1.6,2,1.6)
 mesh(tower,spire.geometry,gemInk,0,4.1,0).scale.set(1.648,2.06,1.648)
 ring(tower,bronze,1.7,.1,0,4.56,0).rotation.x=PI/2
 ring(tower,ivory,1.74,.035,0,4.74,0).rotation.x=PI/2
 ring(tower,bronze,2.75,.05,0,3.84,0).rotation.x=PI/2
 // Vault frame: ribs up to the collar, posts between the faces, and a cradle floor below.
 for(let i=0;i<8;i++){
   const a=(i+.5)*PI/4,x=sin(a),z=cos(a)
   const rib=box(tower,bronze,2.84*x,3.78,2.84*z,.11,.11,2.78)
   rib.rotation.order='YXZ';rib.rotation.set(.6,a,0)
   mesh(tower,new T.OctahedronGeometry(.16),ivory,1.72*x,4.56,1.72*z)
   box(cage,cageBronze,4*x,0,4*z,.15,6,.15).rotation.y=a
   for(const y of [-3,-1.5,0,1.5,3]){
     const knot=mesh(cage,new T.OctahedronGeometry(y%3?.14:.24),y%3?cageBronze:cageIvory,4.02*x,y,4.02*z)
     knot.scale.y=1.5
   }
   // Floor inlay and the brackets that carry the lower ring.
   const spoke=box(tower,ivory,2.3*x,-3.09,2.3*z,.07,.03,2.9)
   spoke.rotation.y=a
   const b=i*PI/4
   mesh(tower,new T.OctahedronGeometry(.17),ivory,3.3*sin(b),-3.02,3.3*cos(b)).scale.y=.5
 }
 mesh(tower,new T.CylinderGeometry(4.3,3.9,.3,32),enamel,0,-3.25,0)
 for(const [r,t] of [[4.28,.07],[3.3,.04],[2.2,.04]])ring(tower,bronze,r,t,0,-3.09,0).rotation.x=PI/2
 // The skirt ring and the mooring deck are their own bodies: a narrow screen draws them in so
 // neither is cut by the frame edge.
 const skirt=new T.Group();scene.add(skirt)
 ring(skirt,bronze,5.45,.09,0,-3.2,0).rotation.x=PI/2
 ring(skirt,cyan,5.62,.025,0,-3.2,0).rotation.x=PI/2
 for(let i=0;i<8;i++){
   const a=(i+.5)*PI/4
   box(skirt,bronze,4.9*sin(a),-3.2,4.9*cos(a),.12,.12,1.1).rotation.y=a
 }
 weld(skirt)
 // A painted stone deck under the vault catches its shadow, and the skiff's.
 const deckMap=paint(256,256,(pen,w)=>{
   let seed=29
   const rnd=()=>(seed=seed*16807%2147483647)/2147483647
   pen.fillStyle='#3f7684';pen.fillRect(0,0,w,w)
   pen.lineCap='round'
   for(let k=0;k<220;k++){
     const r=44+rnd()*84,a=rnd()*tau,len=.2+rnd()*.5
     pen.strokeStyle='rgba('+(rnd()<.5?'214,244,236':'10,40,54')+','+(.06+.12*rnd())+')';pen.lineWidth=2+rnd()*7
     pen.beginPath();pen.arc(w/2,w/2,r,a,a+len);pen.stroke()
   }
   pen.strokeStyle='rgba(244,230,192,.85)';pen.lineWidth=5
   for(const r of [84,122]){pen.beginPath();pen.arc(w/2,w/2,r,0,tau);pen.stroke()}
   pen.lineWidth=3
   for(let k=0;k<16;k++){
     const a=k*tau/16
     pen.beginPath();pen.moveTo(w/2+86*cos(a),w/2+86*sin(a));pen.lineTo(w/2+120*cos(a),w/2+120*sin(a));pen.stroke()
   }
   const grain=pen.getImageData(0,0,w,w),px=grain.data
   for(let k=0;k<px.length;k+=4){const n=.86+.28*rnd();px[k]*=n;px[k+1]*=n;px[k+2]*=n}
   pen.putImageData(grain,0,0)
 })
 const deck=new T.Group();scene.add(deck)
 {
   const stone=new T.MeshStandardMaterial({color:0xc4d4d4,map:deckMap,roughness:.9,metalness:0,envMapIntensity:.5})
   const top=mesh(deck,new T.RingGeometry(4.2,6.9,56,1),stone,0,-3.42,0)
   top.rotation.x=-PI/2;top.receiveShadow=true
   const lip=mesh(deck,new T.CylinderGeometry(6.9,6.2,.5,56,1,true),alloy(0x12303c,.2,.8),0,-3.67,0)
   lip.receiveShadow=true
   ring(deck,bronze,6.9,.07,0,-3.42,0).rotation.x=PI/2
 }
 // A painted cloud sea lies under the vault. It hides the foreground of the sky plate, which the
 // turning lens would otherwise cut at the frame edge, and gives a tall frame a floor of cloud.
 const mistMap=paint(512,256,(pen,w,h)=>{
   let seed=77
   const rnd=()=>(seed=seed*16807%2147483647)/2147483647
   const wash=pen.createLinearGradient(0,0,0,h)
   wash.addColorStop(0,'rgba(226,170,176,0)');wash.addColorStop(.1,'rgba(226,170,176,0)');wash.addColorStop(.3,'rgba(214,160,180,.88)');wash.addColorStop(.6,'rgba(176,134,184,.96)');wash.addColorStop(1,'rgba(128,104,172,1)')
   pen.fillStyle=wash;pen.fillRect(0,0,w,h)
   // Cumulus heads along the top, each a soft lit puff with a lilac underside; drawn twice so the sheet tiles.
   for(let k=0;k<46;k++){
     const x=rnd()*w,y=h*(.13+.2*rnd()*rnd()),r=18+34*rnd()
     for(const dx of [-w,0,w]){
       const puff=pen.createRadialGradient(x+dx,y-r*.2,r*.1,x+dx,y,r)
       puff.addColorStop(0,'rgba(246,206,190,.95)');puff.addColorStop(.6,'rgba(222,170,184,.7)');puff.addColorStop(1,'rgba(196,150,186,0)')
       pen.fillStyle=puff;pen.beginPath();pen.ellipse(x+dx,y,r*1.5,r*.8,0,0,tau);pen.fill()
     }
   }
   pen.lineCap='round'
   for(let k=0;k<90;k++){
     const x=rnd()*w,y=h*(.3+.7*rnd()),len=20+70*rnd()
     pen.strokeStyle='rgba('+(rnd()<.5?'250,214,196':'110,86,160')+','+(.05+.1*rnd())+')';pen.lineWidth=2+6*rnd()
     pen.beginPath();pen.moveTo(x,y);pen.quadraticCurveTo(x+len/2,y-5+10*rnd(),x+len,y);pen.stroke()
   }
 })
 if(mistMap){mistMap.wrapS=T.RepeatWrapping;mistMap.repeat.x=5}
 const mist=mesh(scene,new T.CylinderGeometry(58,58,64,48,1,true),new T.MeshBasicMaterial({map:mistMap,transparent:true,depthWrite:false,side:T.BackSide,fog:false}),0,-34.2,0)
 mist.renderOrder=-95;mist.visible=!!mistMap
 // The plate repeats mirrored round the horizon, and its seams carry giant foreground crystals. A bank of painted
 // cloud stands over each seam, at the plate's own distance, so the vault is never framed by cut-off shards.
 const hazeMap=paint(1024,128,(pen,w,h)=>{
   const img=pen.getImageData(0,0,w,h),px=img.data,seams=[.341,.659,.0225,.9775]
   for(let r=0;r<h;r++)for(let c=0;c<w;c++){
     const u=c/w,t=1-r/h
     let cover=0
     for(let n=0;n<4;n++){
       let d=abs(u-seams[n]);d=Math.min(d,1-d)
       const half=.082*(1+.16*sin(t*19+n*2.1)+.1*sin(t*47+n))
       const k=clamp((half-d)/(half*.5),0,1)
       cover=Math.max(cover,k*k*(3-2*k))
     }
     // Lilac overhead, peach cream where the cloud tops catch the light, with soft billows across it.
     const puff=.5+.5*sin(u*140+3*sin(t*9))*sin(t*26+2*sin(u*90)),rise=clamp(t*1.2,0,1)
     const k=4*(r*w+c)
     px[k]=Math.round(246-52*rise+9*puff);px[k+1]=Math.round(214-44*rise+9*puff);px[k+2]=Math.round(208+22*rise+6*puff);px[k+3]=Math.round(255*cover)
   }
   pen.putImageData(img,0,0)
 })
 const haze=mesh(scene,new T.CylinderGeometry(57,57,120,48,1,true),new T.MeshBasicMaterial({map:hazeMap,transparent:true,depthWrite:false,side:T.BackSide,fog:false}),0,0,0)
 haze.renderOrder=-96;haze.visible=!!hazeMap;haze.frustumCulled=false
 mesh(tower,new T.CylinderGeometry(1.45,1.9,.34,8),bronze,0,-2.93,0)
 mesh(tower,new T.CylinderGeometry(.95,1.3,.42,8),enamel,0,-2.55,0)
 mesh(tower,new T.CylinderGeometry(.82,.62,.14,8),ivory,0,-2.28,0)
 for(let i=0;i<4;i++){
   const a=i*PI/2+PI/4
   const claw=box(tower,bronze,.92*sin(a),-2.1,.92*cos(a),.1,.1,.72)
   claw.rotation.order='YXZ';claw.rotation.set(-1.05,a,0)
   mesh(tower,new T.OctahedronGeometry(.12),ivory,1.1*sin(a),-1.78,1.1*cos(a))
 }
 // The keel hangs under the floor so the vault reads as one floating body.
 mesh(tower,new T.CylinderGeometry(3.9,.5,2.3,8),enamel,0,-4.55,0)
 for(const [r,y] of [[3.2,-3.85],[2.1,-4.5],[1.05,-5.15]])ring(tower,bronze,r,.06,0,y,0).rotation.x=PI/2
 mesh(tower,new T.OctahedronGeometry(.6),bronze,0,-6,0).scale.y=1.7
 for(let j=0;j<2;j++)for(let i=0;i<8;i++){
   const a=i*PI/4,y=j?1.42:-1.42
   const tile=box(scene,alloy([0xf0e2bc,0x1fb4c8,0x0d5a72,0x9fe0cc][(i+j)%4],.48,.18),3.6*sin(a),y,3.6*cos(a),2.48,2.38,.32)
   tile.rotation.y=a
   tile.castShadow=tile.receiveShadow=true
   tile.material.color.multiplyScalar(.7)
   const bezel=new T.Group()
   tile.add(bezel)
   bezel.scale.set(1/2.48,1/2.38,1/.32)
   for(const side of [-1,1]){
     box(bezel,bronze,side*1.19,0,.172,.089,2.43,.118)
     box(bezel,ivory,0,side*1.12,.178,2.25,.048,.081)
     for(const k of [-1,1]){
       box(bezel,bronze,side*.991,k*.919,.188,.22,.22,.069).rotation.z=PI/4
       box(bezel,ivory,side*.991,k*.919,.231,.086,.086,.069).rotation.z=PI/4
     }
   }
   for(let k=0;k<3;k++){
     const w=.86+k*.18
     const mark=box(bezel,k===1?ivory:enamel,0,0,.229-k*.029,w,w,.032)
     mark.rotation.z=PI/4
   }
   weld(bezel)
   const crystal=mesh(bezel,new T.OctahedronGeometry(.395),j?cyan:lava,0,0,.36)
   crystal.scale.y=1.39
   // Riveted cross-bars mark a shell that needs two shots.
   const armour=new T.Group()
   bezel.add(armour)
   for(const s of [-1,1]){
     box(armour,bronze,0,0,.3,2.5,.16,.09).rotation.z=s*.76
     for(const k of [-1,1])mesh(armour,new T.CylinderGeometry(.1,.1,.08,8),ivory,s*k*.62,k*.59,.36).rotation.x=PI/2
   }
   weld(armour)
   const glint=mesh(bezel,new T.OctahedronGeometry(.1),white,.8,.78,.3)
   const gem=mesh(scene,new T.OctahedronGeometry(.76),j?cyan:lava,-1.84*sin(a),y,-1.84*cos(a))
   glow(gem,j?0x61efff:0xff9631,1.9,0,0,0,.4)
   const marker=box(scene,j?cyan:lava,3.98*sin(a),y+.23,3.98*cos(a),.51,.12,.16)
   marker.rotation.y=a
   tile.name='Shell '+i+' '+j;gem.name='Core '+i+' '+j;marker.name='Mark '+i+' '+j;glint.name='Glint '+i+' '+j;armour.name='Rivets '+i+' '+j
   panels.push({tile,gem,crystal,marker,armour,glint,i,j,kind:'.',core:false,armor:0,born:0,jolt:{x:0,v:0},perk:0})
   const x=3.98*sin(a),z=3.98*cos(a)
   box(cage,cageBronze,x,y,z,2.65,.11,.21).rotation.y=a
 }
 for(const y of [-3,0,3]){
   ring(cage,cageBronze,3.97,.14,0,y,0).rotation.x=PI/2
   ring(cage,cageCyan,4.15,.025,0,y,0).rotation.x=PI/2
 }
 // The pylon ring is its own body: on a tall screen the camera stands further out, and the ring
 // widens with it so no pylon ever stands between the lens and the vault.
 const pylons=new T.Group();scene.add(pylons)
 const pylonCut=gemCut([0x2fb8c8,0xeafff6,0x1c7f98,0x9fe8e0,0xfff1d6,0x13566e,0x6fd6d8],.55)
 for(let i=0;i<7;i++){
   const a=i*tau/7+.3,grow=[1.5,1.05,1.3,.9,1.6,1.15,1.35][i]
   const x=16*sin(a),z=16*cos(a),h=[-.6,-3.2,1.2,-2.2,-1.4,.6,-3.6][i]
   // Each lantern is a teal gem hung under a cream-and-iron cap; tall ones carry a second collar, squat ones a finial.
   const sy=(2.3+(i*3%4)*.5)/2.45*grow,w=.6*grow
   mesh(pylons,pylonCut,spireSkin,x,h-.45-1.05*sy,z).scale.set(w,sy,w)
   mesh(pylons,pylonCut,gemInk,x,h-.45-1.05*sy,z).scale.set(w*1.06,sy*1.05,w*1.06)
   ring(pylons,ivory,.9*grow,.04*grow,x,h-.6,z).rotation.x=PI/2
   if(i%2)ring(pylons,bronze,.62*grow,.05*grow,x,h-.45-1.05*sy,z).rotation.x=PI/2
   for(let k=0;k<3;k++)mesh(pylons,new T.CylinderGeometry((.72-.14*k)*grow,(.68-.14*k)*grow,.16*grow,8),k===1?ivory:bronze,x,h+k*.17*grow,z)
   mesh(pylons,new T.OctahedronGeometry(.3*grow),i%2?ivory:bronze,x,h+.75*grow,z).scale.y=i%2?1.2:2.2
 }
 weld(pylons)
 weld(tower)
 weld(cage)
 for(const part of cage.children)part.onBeforeRender=(r,s,lens)=>cageEye.value.set(lens.position.x,lens.position.z).normalize()
 // Behind the shells: a painted engine-room wall that only shows from inside, so every
 // opening looks into a lit vault instead of through the cage to the sky.
 let lining=new T.MeshBasicMaterial({color:0x241433,side:T.BackSide})
 {
   if(typeof document!=='undefined'){
     const sheet=document.createElement('canvas')
     sheet.width=256;sheet.height=512
     const pen=sheet.getContext('2d')
     const wash=pen.createLinearGradient(0,0,0,512)
     wash.addColorStop(0,'#3a1d55');wash.addColorStop(.5,'#1c1030');wash.addColorStop(1,'#43203f')
     pen.fillStyle=wash;pen.fillRect(0,0,256,512)
     pen.lineCap='round'
     // Riveted ribs at the seams, a pipe run and a cross-brace.
     pen.fillStyle='#12323e';pen.fillRect(0,0,14,512);pen.fillRect(242,0,14,512)
     pen.fillStyle='#2a6a78';pen.fillRect(4,0,4,512);pen.fillRect(246,0,4,512)
     for(const y of [18,250,494]){pen.fillStyle='#18424f';pen.fillRect(0,y-9,256,18);pen.fillStyle='#4f98a0';pen.fillRect(0,y-7,256,3)}
     pen.fillStyle='#7fa8a4'
     for(let k=0;k<9;k++)for(const y of [18,250,494]){pen.beginPath();pen.arc(16+k*28,y+2,2.6,0,tau);pen.fill()}
     pen.strokeStyle='#0e2430';pen.lineWidth=9
     pen.beginPath();pen.moveTo(40,36);pen.lineTo(40,150);pen.lineTo(84,196);pen.lineTo(84,232);pen.stroke()
     pen.beginPath();pen.moveTo(216,268);pen.lineTo(216,372);pen.lineTo(176,412);pen.lineTo(176,476);pen.stroke()
     pen.strokeStyle='#2a5a68';pen.lineWidth=2
     pen.beginPath();pen.moveTo(37,36);pen.lineTo(37,150);pen.stroke()
     pen.beginPath();pen.moveTo(213,268);pen.lineTo(213,372);pen.stroke()
     // One cog and one lit porthole on each floor: amber below, cyan above.
     for(const [cx,cy,glass,halo] of [[128,128,'#2f8a96','#14444f'],[128,378,'#8a7a44','#3c3420']]){
       pen.strokeStyle='#18424f';pen.lineWidth=10
       pen.beginPath();pen.arc(cx,cy,70,0,tau);pen.stroke()
       for(let k=0;k<12;k++){
         const a=k*tau/12
         pen.beginPath();pen.moveTo(cx+70*cos(a),cy+70*sin(a));pen.lineTo(cx+86*cos(a),cy+86*sin(a));pen.stroke()
       }
       pen.strokeStyle='#4f98a0';pen.lineWidth=2.5
       pen.beginPath();pen.arc(cx,cy,64,0,tau);pen.stroke()
       pen.strokeStyle='#12323e';pen.lineWidth=7
       for(let k=0;k<4;k++){
         const a=k*PI/2+.5
         pen.beginPath();pen.moveTo(cx+34*cos(a),cy+34*sin(a));pen.lineTo(cx+62*cos(a),cy+62*sin(a));pen.stroke()
       }
       const lamp=pen.createRadialGradient(cx,cy,2,cx,cy,52)
       lamp.addColorStop(0,glass);lamp.addColorStop(.3,glass);lamp.addColorStop(.62,halo);lamp.addColorStop(1,halo+'00')
       pen.fillStyle=lamp;pen.beginPath();pen.arc(cx,cy,52,0,tau);pen.fill()
       pen.strokeStyle='#5a8a8a';pen.lineWidth=2
       pen.beginPath();pen.arc(cx,cy,33,0,tau);pen.stroke()
     }
     // Dry-brush grain.
     const grain=pen.getImageData(0,0,256,512),px=grain.data
     let seed=311
     for(let k=0;k<px.length;k+=4){
       seed=seed*16807%2147483647
       const n=.82+.36*(seed/2147483647)*(.6+.4*sin((k/4%256)*.7+Math.floor(k/1024)*.31))
       px[k]*=n;px[k+1]*=n;px[k+2]*=n
     }
     pen.putImageData(grain,0,0)
     const map=new T.CanvasTexture(sheet)
     map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.repeat.x=8
     lining=new T.MeshBasicMaterial({map,side:T.BackSide,fog:false})
   }
   const drum=mesh(tower,new T.CylinderGeometry(3.36,3.36,6.1,8,1,true),lining,0,0,0)
   drum.rotation.y=PI/8;drum.name='Vault lining'
 }
 // Every opening keeps a ring of broken glass and a lit rim, hidden until its shell is gone.
 const rims=[neon(0xffe07a,.3),neon(0x60fff5,.28)],rimBase=rims.map(m=>m.color.clone())
 {
   const sockets=new T.Group()
   const glass=[0xf0e2bc,0x1fb4c8,0x0d5a72,0x9fe0cc].map(c=>new T.MeshStandardMaterial({color:c,roughness:.3,metalness:.2,emissive:c,emissiveIntensity:.12}))
   const blade=new T.ConeGeometry(.5,1,3)
   let seed=91
   const rnd=()=>(seed=seed*16807%2147483647)/2147483647
   for(let j=0;j<2;j++)for(let i=0;i<8;i++){
     const a=i*PI/4,yc=j?1.42:-1.42,r=3.38
     const put=(part,u,v,rz)=>{
       part.position.set(r*sin(a)+u*cos(a),yc+v,r*cos(a)-u*sin(a))
       part.rotation.order='YXZ';part.rotation.set(0,a,rz)
       return part
     }
     for(const side of [-1,1]){
       put(box(sockets,rims[j],0,0,0,2.3,.03,.03),0,side*1.1,0)
       put(box(sockets,rims[j],0,0,0,.03,2.2,.03),side*1.15,0,0)
     }
     for(let k=0;k<3;k++){
       const edge=(k+i)%4,t=(rnd()-.5)*2,len=.22+.4*rnd()*rnd(),w=.16+.22*rnd()
       const u=edge<2?t*1.05:(edge===2?-1:1)*(1.17-len/2)
       const v=edge<2?(edge?1:-1)*(1.12-len/2):t*1
       const turn=[0,PI,-PI/2,PI/2][edge]+(rnd()-.5)*.7
       const shard=put(mesh(sockets,blade,glass[(i+j+(k%5?0:1))%4],0,0,0),u,v,turn)
       shard.scale.set(w,len,.07)
     }
   }
   weld(sockets);tower.add(sockets)
 }
 // Engine rings turn inside the drum, and the light in the middle swells as the vault is opened.
 const cogs=[[0,3.05,bronze],[-2.72,2.5,enamel],[2.72,2.7,bronze]].map(([cy,r,skin],n)=>{
   const cog=new T.Group()
   ring(cog,skin,r,.07,0,0,0).rotation.x=PI/2
   ring(cog,enamel,r-.2,.025,0,0,0).rotation.x=PI/2
   for(let k=0;k<20;k++){
     const a=k*tau/20
     box(cog,skin,(r+.13)*sin(a),0,(r+.13)*cos(a),.2,.11,.2).rotation.y=a
    }
   weld(cog)
   cog.position.y=cy;scene.add(cog)
   return cog
 })
 const column=glow(scene,0xffe2a8,1,0,.2,0,0),hearth=glow(scene,0xffb14a,7.5,0,0,0,0)
 column.scale.set(2.8,9,1)
 const pool=mesh(scene,new T.CircleGeometry(3.3,40),new T.MeshBasicMaterial({color:0xffc070,map:hearth.material.map,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}),0,-3.06,0)
 pool.rotation.x=-PI/2
 // Rays are long tapered streaks, not round glows, so they still read where they leave the cage.
 const rayMap=new T.DataTexture(new Uint8Array(64*8*4),64,8)
 for(let i=0;i<512;i++){
   const u=abs((i%64-31.5)/32),v=(Math.floor(i/64)-3.5)/4
   rayMap.image.data.set([255,255,255,Math.round(255*Math.max(0,1-u)**1.4*Math.max(0,1-v*v))],4*i)
 }
 rayMap.magFilter=rayMap.minFilter=T.LinearFilter;rayMap.needsUpdate=true
 const rays=Array.from({length:12},()=>{
   const ray=new T.Sprite(new T.SpriteMaterial({map:rayMap,color:0xffcf7a,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}))
   scene.add(ray)
   return ray
 })
 let exposed=0,swirl=0
 // The climax: once the keeper core drops, the vault burns from inside. A corona and a lamp sit on
 // the core, every empty socket breathes light, and the broken shells orbit it as bright shards.
 const corona=glow(scene,0xff7a28,12,0,0,0,0)
 const heartLamp=new T.PointLight(0xffb060,0,15)
 scene.add(heartLamp)
 const socketGlow=[0xffe2a0,0x6ff6ee].map((tint,j)=>{
   const px=new Uint8Array(64*64*4)
   for(let i=0;i<4096;i++){
     const u=(i%64-31.5)/32,v=(Math.floor(i/64)-31.5)/32,d=Math.max(abs(u),abs(v))
     px.set([255,255,255,Math.round(255*(Math.exp(-(((d-.8)/.08)**2))+.04*Math.max(0,1-d)))],4*i)
   }
   const map=new T.DataTexture(px,64,64);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
   const skin=new T.MeshBasicMaterial({map,color:tint,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false})
   const group=new T.Group()
   for(let i=0;i<8;i++){
     const a=i*PI/4
     mesh(group,new T.PlaneGeometry(2.5,2.4),skin,3.45*sin(a),j?1.42:-1.42,3.45*cos(a)).rotation.y=a
   }
   weld(group);group.children[0].castShadow=group.children[0].receiveShadow=false
   scene.add(group)
   return skin
 })
 const SHARDS=6
 const shardCut=glassShard()
 const shards=new T.InstancedMesh(shardCut,new T.MeshBasicMaterial({color:0xffffff,vertexColors:true}),SHARDS)
 shards.frustumCulled=false;shards.visible=false
 const shardSpec=new Float32Array(SHARDS*6),shardAt=new T.Object3D()
 {
   let seed=57
   const rnd=()=>(seed=seed*16807%2147483647)/2147483647
   const tint=new T.Color(),hues=[0xb07ae0,0xe8c1e6,0x7d4fc0,0xd9a0e8,0xfff1d6]
   for(let i=0;i<SHARDS;i++){
     // Two in three swirl inside the drum around the core; the rest halo the crown and the keel.
     // One in four swirls inside the drum. The rest ride two clear orbits: a tilted ring round the
     // crown and a slower counter-turning one under the floor, both clear of the faces in play.
     const lane=i%2?1:2,step=(i>>1)*tau/(SHARDS/2)+.2*rnd()
     shardSpec.set(lane===0?[1.8+1.1*rnd(),-2.2+4.6*rnd(),rnd()*tau,.9*(.6+.8*rnd()),.16+.2*rnd(),.3+.6*rnd()]
       :lane===1?[5.5+.35*rnd(),3.6,step,.5,.3+.2*rnd(),.3+.6*rnd()]
       :[6.3+.4*rnd(),-3.35,step,-.36,.3+.22*rnd(),.3+.6*rnd()],i*6)
     shards.setColorAt(i,tint.set(hues[i%hues.length]).multiplyScalar(lane?.8+.3*rnd():.55+.3*rnd()))
   }
 }
 scene.add(shards)
 // The finale's contrast: a violet dusk falls behind the vault, the cage frame heats to orange and
 // lightning jumps between neighbouring sockets. None of it stands between the lens and the ray.
 // The dusk is painted, not a flat tint: a rose-to-indigo sky with a glow behind the vault, stars above,
 // and two ranks of floating islands in silhouette that drift past as the lens circles the tower.
 const dusk={value:0},duskTurn={value:0},veilTint={value:new T.Color(1,1,1)}
 const veil=mesh(scene,new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{dusk,turn:duskTurn,tint:veilTint},
   vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 p;uniform float dusk,turn;uniform vec3 tint;
     float h1(float n){return fract(sin(n*91.7+3.1)*4375.5);}
     // x: mask, y: lit top edge, z: how much of the rock face catches the light.
     vec3 island(float x,float y,float P,float n,float seed,float lift){
       float id=floor(x/P),fx=x-(id+.5)*P,hid=h1(mod(id,n)+seed);
       float w=P*(.2+.16*hid),cy=lift+(hid-.5)*.17,u=fx/w,e=.0016;
       float top=cy+w*(.14*(1.-u*u)+.04*sin(u*9.+hid*20.));
       float bot=cy-w*(.55+.8*hid)*pow(max(0.,1.-abs(u+.25*sin(hid*30.))),1.3)*(.82+.18*sin(u*15.+hid*9.));
       float m=smoothstep(1.,1.-e/w,abs(u))*smoothstep(bot-e,bot+e,y)*smoothstep(top+e,top-e,y);
       // A crystal spire or two stands on each island.
       float sx=abs(fx-w*.5*(hid-.5)),sx2=abs(fx+w*.45*(hid-.3));
       float spire=max(smoothstep(e,-e,y-(cy+w*.75-sx*5.5)),smoothstep(e,-e,y-(cy+w*.45-sx2*6.5)))*step(cy,y);
       m=max(m,spire);
       float rim=m*max(smoothstep(top-.0022,top-.0004,y)*step(y,top+e),spire*smoothstep(-.002,.004,fx-w*.5*(hid-.5))*.6);
       // Strata and gullies in the hanging rock, brightest under the turf, lost in haze at the tip.
       float t=clamp((y-bot)/max(.0001,top-bot),0.,1.);
       float rock=smoothstep(-.2,.5,sin(u*17.+hid*40.+sin(t*7.+hid*7.)*1.8))*(.55+.45*sin(t*26.+u*4.+hid*9.));
       float lit=smoothstep(.05,.95,t)*(.25+.75*rock)*(.55+.45*smoothstep(.9,-.9,u*sign(x)));
       return vec3(m,rim,max(lit,spire*.5*smoothstep(-.004,.006,fx-w*.5*(hid-.5))));
     }
     void main(){
       float r=length(p),x=p.x-turn;
       vec3 c=mix(vec3(.2,.05,.13),vec3(.012,.012,.07),smoothstep(-.17,.16,p.y));
       c+=vec3(.1,.03,.12)*exp(-r*r*40.)+vec3(.2,.07,.03)*exp(-p.y*p.y*260.-p.x*p.x*6.);
       float a=mix(.42,.66,smoothstep(.03,.4,r));
       vec2 sp=vec2(x,p.y)*89.986,sid=floor(sp);
       float hs=fract(sin(dot(vec2(mod(sid.x,257.),sid.y),vec2(12.98,78.23)))*4375.5);
       float star=step(.955,hs)*smoothstep(.07+.14*fract(hs*53.),.02,length(fract(sp)-.5+.5*(vec2(fract(hs*7.),fract(hs*13.))-.5)));
       c+=vec3(1.,.86,.92)*star*(.25+.75*fract(hs*31.))*smoothstep(-.1,.06,p.y);
       gl_FragColor=vec4(c*tint,dusk*a);
       #include <colorspace_fragment>
     }`}),0,0,0)
 veil.renderOrder=-90;veil.frustumCulled=false
 const outward=V()
 const ribHeat=cutaway(new T.MeshBasicMaterial({color:0xff6a1e,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}))
 {
   const hot=new T.Group()
   for(let i=0;i<8;i++){
     const a=(i+.5)*PI/4,x=sin(a),z=cos(a)
     box(hot,ribHeat,4*x,0,4*z,.2,6,.2).rotation.y=a
     const rib=box(hot,ribHeat,2.84*x,3.78,2.84*z,.25,.25,2.78)
     rib.rotation.order='YXZ';rib.rotation.set(.6,a,0)
   }
   for(const y of [-3,0,3])ring(hot,ribHeat,3.97,.17,0,y,0).rotation.x=PI/2
   weld(hot);scene.add(hot)
 }
 const arcSkin=new T.MeshBasicMaterial({color:new T.Color(0xc8f8ff).multiplyScalar(1.9),transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false})
 let arcSeed=71
 const arcRnd=()=>(arcSeed=arcSeed*16807%2147483647)/2147483647
 // Three jagged bolts, each spanning the chord between two socket centres and bowing outwards.
 const bolts=[0,1,2].map(()=>{
   const g=new T.Group(),pts=[]
   for(let k=0;k<=7;k++){const t=k/7,free=k%7?1:0;pts.push(V((t-.5)*2.87,free*(arcRnd()-.5)*.7,.8*sin(t*PI)+free*(arcRnd()-.5)*.34))}
   for(let k=0;k<7;k++){
     const part=box(g,arcSkin,0,0,0,.06,.06,pts[k].distanceTo(pts[k+1])+.05)
     part.position.copy(pts[k]).lerp(pts[k+1],.5);part.lookAt(pts[k+1])
   }
   weld(g)
   return g.children[0].geometry
 })
 const arcs=[].map(()=>{const arc=mesh(scene,bolts[0],arcSkin,0,0,0);arc.visible=false;return arc})
 let arcClock=0
 // The shot is the skiff's own colour: a white-hot ball with an ink rim rides a chartreuse tracer to
 // the face, and leaves a small flare where it lands.
 const beam=box(scene,neon(0xd4ff6a,2.2),0,0,0,.1,.1,1)
 beam.name='Prism ray'
 const shot=mesh(scene,new T.SphereGeometry(.3,16,12),new T.MeshBasicMaterial({color:new T.Color(0xfffbe0).multiplyScalar(2.6)}),0,0,0)
 mesh(shot,new T.SphereGeometry(.4,14,10),new T.MeshBasicMaterial({color:0x160a22,side:T.BackSide}),0,0,0)
 glow(shot,0xd4ff6a,2,0,0,0,.7)
 shot.visible=false
 const impact=glow(scene,0xf0ffc0,1,0,0,0,0)
 let landed=0
 // The keeper core, its roaming weak spot and the patrol shields.
 // The prize: a white-gold brilliant in a clawed bronze setting, lit from within.
 const heartSkin=gemSkin(0xffa63a,.25)
 const heart=mesh(scene,gemCut([0xffe9a8,0xffb21e,0xfff6dc,0xf07a2a,0xffd24a,0xff9fb4,0xc46a10],.42),heartSkin,0,4.1,0)
 heart.name='Vault heart';heart.scale.y=1.4
 glow(heart,0xfff0c2,5.5,0,0,0,.5)
 const setting=new T.Group()
 ring(setting,bronze,1.05,.07,0,.23,0).rotation.x=PI/2
 for(let i=0;i<4;i++){
   const a=i*PI/2+PI/8
   const prong=box(setting,bronze,.84*sin(a),-.17,.84*cos(a),.09,.07,1.12)
   prong.rotation.order='YXZ';prong.rotation.set(-1,a,0)
   mesh(setting,new T.OctahedronGeometry(.11),ivory,1.1*sin(a),.36,1.1*cos(a))
 }
 mesh(setting,new T.CylinderGeometry(.5,.08,.36,8),bronze,0,-1.12,0)
 mesh(setting,new T.OctahedronGeometry(.13),ivory,0,-1.38,0)
 weld(setting)
 heart.add(setting)
 mesh(heart,heart.geometry,gemInk,0,0,0).scale.setScalar(1.07)
 // Facing sparkle: a soft bloom and a four-point star that ride the side the player sees.
 const shine=[glow(scene,0xfff6dc,1.5,0,0,0,.8),glow(scene,0xffffff,1,0,0,0,.9),glow(scene,0xffffff,1,0,0,0,.9)]
 // Gold dust hangs in the vault and turns slowly with it.
 const dust=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:0xfff2cc,size:.04,transparent:true,opacity:.05,depthWrite:false}))
 {
   const at=new Float32Array(170*3)
   let seed=23
   const rnd=()=>(seed=seed*16807%2147483647)/2147483647
   for(let i=0;i<170;i++){
     const a=rnd()*tau,r=i%5?.6+2.8*Math.sqrt(rnd()):5.6+4*rnd()
     at.set([r*sin(a),-2.9+rnd()*6.6,r*cos(a)],i*3)
   }
   dust.geometry.setAttribute('position',new T.BufferAttribute(at,3))
 }
 dust.frustumCulled=false
 scene.add(dust)
 const weak=new T.Group()
 weak.name='Weak point'
 scene.add(weak)
 ring(weak,aurum,.5,.07,0,0,0)
 mesh(weak,new T.OctahedronGeometry(.24),aurum,0,0,0)
 glow(weak,0xffc93a,2.6,0,0,0,.7)
 const lance=box(scene,aurum,0,0,0,.07,.07,1)
 const guards=[0,1].map(n=>{
   const group=new T.Group()
   group.name='Sentinel '+n
   scene.add(group)
   mesh(group,new T.CylinderGeometry(1.02,1.02,.14,6),bronze,0,0,0).rotation.x=PI/2
   mesh(group,new T.CylinderGeometry(.6,.6,.2,6),enamel,0,0,.02).rotation.x=PI/2
   ring(group,cyan,1.08,.035,0,0,.05)
   // A threat should look like one: an ink keyline behind the plate and a red eye in its boss.
   mesh(group,new T.CylinderGeometry(1.13,1.13,.1,6),new T.MeshBasicMaterial({color:0x160a22}),0,0,-.06).rotation.x=PI/2
   mesh(group,new T.OctahedronGeometry(.3),neon(0xff4a3a,2.2),0,0,.16).scale.z=.5
   ring(group,ivory,.44,.04,0,0,.13)
   return {group,on:false,period:1,start:0,dir:1,turn:0}
 })
 // A calm backing stands inside the vault on the far side of the face in play: a soft-edged plum screen that
 // sits behind the cores and the keeper but in front of the far wall, its cogs and its sockets, so the
 // player, the shot and the target are read against one quiet tone.
 const calmMap=new T.DataTexture(new Uint8Array(32*32*4),32,32)
 for(let k=0;k<1024;k++){
   const u=abs((k%32-15.5)/16),v=abs((Math.floor(k/32)-15.5)/16),edge=Math.min(1,(1-u)/.3)*Math.min(1,(1-v)/.22)
   calmMap.image.data.set([255,255,255,Math.round(255*edge*edge*(3-2*edge))],4*k)
 }
 calmMap.magFilter=calmMap.minFilter=T.LinearFilter;calmMap.needsUpdate=true
 const calm=mesh(scene,new T.PlaneGeometry(5.4,6.6),new T.MeshBasicMaterial({color:0x0a1622,map:calmMap,transparent:true,opacity:.86,depthWrite:false,fog:false}),0,0,0)
 calm.renderOrder=-1
 const fx=sparkPool(scene)
 const spot=V()
 // Bespoke effects, all pooled: panes of shell glass with weight, shock rings set into the struck face,
 // a pair of bolts for the chain core and a star for hidden gold.
 const rings=ringPool(scene,10,.035)
 const glass=debrisPool(scene,shardCut,80,new T.MeshBasicMaterial({color:0xffffff,vertexColors:true}))
 const tileTints=[0xf0e2bc,0x1fb4c8,0x0d5a72,0x9fe0cc]
 const face=V(),up=V(0,1,0)
 const chainSkin=new T.MeshBasicMaterial({color:new T.Color(0xfff4d6).multiplyScalar(2),transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false})
 const chains=[0,1].map(()=>{const arc=mesh(scene,bolts[0],chainSkin,0,0,0);arc.visible=false;return arc})
 const starH=glow(scene,0xffe08a,1,0,0,0,0),starV=glow(scene,0xffe08a,1,0,0,0,0)
 starH.visible=starV.visible=false
 const starAt=V()
 // Springs: the gun's recoil, the craft's roll and pitch, a sag after a wasted shot, the heart's flinch.
 const gun={x:0,v:0},roll={x:0,v:0},pitch={x:0,v:0},sag={x:0,v:0},thump={x:0,v:0}
 for(const g of guards)g.punch={x:0,v:0}
 // The endgame has three looks, one for each third of the keeper core, and a fourth when it breaks.
 const tints=Object.fromEntries(Object.entries({
   corona:[0xff8a30,0xff3418,0x7fe4ff],ray:[0xffd27a,0xff6a3a,0xcff6ff],rib:[0xff7a22,0xff2a12,0x38c8ff],
   lamp:[0xffb060,0xff5a30,0xbfeaff],rim:[0xb48cff,0xff6a4a,0x6fe6ff],heart:[0xffa63a,0xff4a1a,0x8fdcff],
   shard:[0xffffff,0xffb890,0xa8f0ff]}).map(([k,list])=>[k,list.map(c=>new T.Color(c))]))
 tints.veil=[new T.Color(1,1,1),new T.Color(1.5,.62,.52),new T.Color(.3,.72,1.25)]
 const gold=new T.Color(0xffe2a0),mixA=new T.Color(),mixB=new T.Color(),socketBase=socketGlow.map(m=>m.color.clone())
 let phaseNow=0,finale=0,dimmed=0,ended=0,muzzle=0,chainFlash=0,star=0,lastAngle=0,lastY=-1.42
 const tone=(list,out)=>{const k=clamp(phaseNow,0,2),i=Math.min(1,Math.floor(k));return out.copy(list[i]).lerp(list[i+1],k-i)}
 let previous,pierce,bonus,flash
 let targetFace,repeat,turning,difficulty,queued
 // A cream bracket ring with an ink keyline frames the core the gun is pointed at.
 const beacon=new T.Group();scene.add(beacon)
 {
   const cream=new T.MeshBasicMaterial({color:new T.Color(0xfff6dc).multiplyScalar(1.3)}),inkLine=new T.MeshBasicMaterial({color:0x08111a})
   ring(beacon,cream,1.22,.05,0,0,0);ring(beacon,inkLine,1.22,.1,0,0,-.04)
   for(let k=0;k<4;k++){
     const a=k*PI/2+PI/4
     box(beacon,cream,1.22*cos(a),1.22*sin(a),0,.34,.12,.06).rotation.z=a
     box(beacon,inkLine,1.22*cos(a),1.22*sin(a),-.04,.44,.2,.04).rotation.z=a
   }
   weld(beacon)
   for(const part of beacon.children)part.castShadow=part.receiveShadow=false
   beacon.visible=false
 }
 const sight=ring(scene,new T.MeshBasicMaterial({color:0xfff2b3}),.88,.035,0,0,0)
 sight.name='Focus ring'
 ring(sight,sight.material,.88,.07,0,0,0)
 ring(sight,new T.MeshBasicMaterial({color:0x160a22}),.88,.11,0,0,-.05)
 let angle,y,layer,cool,time,hits,tiles
 let plan,act,ring0,got,need,chain,maxChain,since,wasted,secrets,secretTotal,pierces,shots,cores
 let heartLeft,weakFace,weakLayer,weakAge,banner,bannerText,elapsed,shake,kick,over,stage,drop
 let endpoint=null
 const level=j=>j?1.42:-1.42
 function build(){
   ring0=plan[act]
   got=0;stage=0
   need=ring0.heart||ring0.cells.join('').replace(/[.g]/g,'').length
   panels.forEach(p=>{
     const kind=ring0.heart?'.':ring0.cells[p.i][p.j]
     p.kind=kind;p.core='oAc'.includes(kind);p.armor=kind==='A'?2:1;p.born=act?.6:0;p.jolt.x=p.jolt.v=0
     p.tile.visible=!ring0.heart
     p.gem.material=p.crystal.material=p.marker.material=kind==='c'?white:p.j?cyan:lava
   })
   guards.forEach((g,n)=>{
     const spec=ring0.guards?.[n]
     g.on=!!spec
     if(spec)[g.period,g.start,g.dir]=spec
     g.turn=g.start*PI/4
   })
   if(ring0.heart){
     heartLeft=ring0.heart
     weakFace=((Math.round(angle*4/PI)+2)%8+8)%8;weakLayer=1-layer;weakAge=0
   }
 }
 // The weak spot jumps three faces and changes floor. Late in the fight it grows a fresh shell.
 function roam(){
   panels[weakFace+weakLayer*8].tile.visible=false
   weakFace=(weakFace+3)%8;weakLayer=1-weakLayer;weakAge=0
   if(ring0.seal&&heartLeft*2<=ring0.heart){
     const p=panels[weakFace+weakLayer*8]
     p.tile.visible=true;p.born=.3
   }
 }
 function reset(){
   beam.visible=shot.visible=false;endpoint=null;landed=0
   previous=-1;pierce=false;bonus=flash=0
   difficulty=modeIndex(api.mode);queued=0
   targetFace=repeat=turning=angle=layer=hits=tiles=cool=0;y=-1.42;time=vaultClock[difficulty][0]
   plan=vaultRings[difficulty];act=0
   chain=maxChain=wasted=secrets=pierces=shots=cores=banner=elapsed=shake=kick=drop=0;since=99
   bannerText='';over=false
   secretTotal=plan.reduce((n,r)=>n+(r.cells?r.cells.join('').split('g').length-1:0),0)
   heartLeft=weakFace=weakLayer=weakAge=0
   fx.clear();rings.clear();glass.clear()
   for(const s of [gun,roll,pitch,sag,thump,...guards.map(g=>g.punch)])s.x=s.v=0
   phaseNow=finale=dimmed=ended=muzzle=chainFlash=star=lastAngle=0;lastY=-1.42
   build()
 }
 const index=()=>((Math.round(angle*4/PI)%8+8)%8)+layer*8
 // Patrols step once per period and change floor every half lap.
 function post(g){
   const step=Math.floor(stage/g.period)
   return {face:((g.start+g.dir*step)%8+8)%8,layer:(step>>2)&1}
 }
 const guarded=p=>guards.some(g=>{
   if(!g.on)return false
   const at=post(g)
   return at.face===p.i&&at.layer===p.j
 })
 function press(a){
   if(over)return
   if(a==='left'||a==='right'){
     turning=a==='right'?1:-1
     targetFace+=turning;repeat=.33;queued=0
   }
   if(a==='alt'){queued=0;layer=1-layer;api.sound?.('layer',0,layer?1.15:.8)}
   if(a!=='action')return
   if(cool>.17){blocked(api,'launch',{cool:true});return}
   if(!aligned()||cool>0){
     queued=.32
     api.feedback?.(cool>0?'冷卻後發球':abs(y-level(layer))>.38?'換層後發球':'對準後發球',.16,false)
     return
   }
   fire()
 }
 function aligned(){
   return abs(angle-targetFace*PI/4)<.13&&abs(y-level(layer))<=.38
 }
 function waste(text,sound,cost){
   wasted++;chain=0;shake=.3
   if(cost)time-=cost
   api.feedback?.(text+(cost?' −'+cost+' 秒':''),.62,false)
   // A wasted shot fizzles into grey flakes and the craft sags.
   sag.v=6
   if(endpoint)glass.burst(endpoint,0x8c9dae,3,up,1.5,1.6,.1,.14,.03,.5,4,.9)
   api.sound?.(sound)
 }
 function shatter(p,delay=0){
   p.tile.visible=false;tiles++
   if(tiles>=3)api.learn()
   fx.burst(p.tile.position,0xffd9a0,12,6,.16,.6)
   // The shell bursts outwards as panes in its own enamel colour, and a ring opens in its socket.
   const a=p.i*PI/4
   face.set(sin(a),.15,cos(a))
   glass.burst(p.tile.position,tileTints[(p.i+p.j)%4],6,face,6,3.2,.34,.6,.05,1,10,1.7)
   rings.fire(p.tile.position,0xffe9c0,.9,2.1,.34,.7).m.rotation.y=a
   api.sound?.('shell',0,p.j?1.15:1,delay)
   if(p.kind==='g'){
     p.kind='.';secrets++;bonus+=600
     // Hidden gold: a fountain of coins and a four-point star.
     glass.burst(p.tile.position,0xffc93a,7,up,7,2.6,.16,.16,.05,1.1,13,2.4)
     star=1;starAt.copy(p.tile.position).addScaledVector(face,.6)
     fx.burst(p.tile.position,0xffc93a,22,8,.15,.9)
     api.sound?.('gold',0,1,delay+.08)
     api.feedback?.('金芯 +600',.8,false)
   }
 }
 function claim(amount){
   chain=since<=[4.5,3.2,2.8][difficulty]?chain+1:1
   since=0;maxChain=Math.max(maxChain,chain)
   bonus+=amount+25*Math.min(chain-1,8)
   got++
 }
 function advance(){
   act++
   bonus+=200*act
   time+=vaultClock[difficulty][act]
   build()
   // A new ring: two cyan hoops climb the tower as its shells grow back.
   for(let k=0;k<2;k++){
     const hoop=rings.fire(spot.set(0,-3,0),0x60fff5,4.5,4.9,.85,.24,k*.16)
     hoop.m.rotation.x=PI/2;hoop.drift.set(0,8,0)
   }
   cool=.6;queued=0;flash=0
   banner=1.7;bannerText='第 '+'一二三四'[act]+' 環　'+vaultNotes[ring0.name]+'　+'+vaultClock[difficulty][act]+' 秒'
   api.sound?.(ring0.heart?'wave':'section')
   fx.burst(spot.set(0,y,0),0x60fff5,26,9,.16,.9)
 }
 function finish(won){
   over=true;ended=won?1:-1
   const left=Math.max(0,Math.floor(time))
   api.finish(won?'金庫開啟':'冷卻逾時',cores+' 顆核心 · '+(won?'擊破塔主核心':'止於'+ring0.name),bonus+tiles*50+left*6,won,{
     acts:won?plan.length:act,cores,pierces,maxChain,wasted,secrets,secretsAll:secrets===secretTotal,shots,
     heart:won,perfect:wasted===0,left,time:Math.round(elapsed*10)/10
   })
 }
 function fire(){
   queued=0;shots++
   const p=panels[index()]
   cool=.23;kick=.3
   gun.v=9;muzzle=1
   face.set(sin(p.i*PI/4),.15,cos(p.i*PI/4))
   if(guarded(p)){
     endpoint=spot.set(4.55*sin(p.i*PI/4),level(p.j),4.55*cos(p.i*PI/4)).clone()
     // The sentinel takes the shot on its plate: it is punched outwards and its shield rings.
     for(const g of guards)if(g.on){const at=post(g);if(at.face===p.i&&at.layer===p.j)g.punch.v=8}
     for(let k=0;k<2;k++)rings.fire(endpoint,0x60fff5,.7,1.9+.5*k,.36,.8,k*.07).m.rotation.y=p.i*PI/4
     fx.burst(endpoint,0x60fff5,10,5,.12,.5)
     waste('守衛擋下','chip',difficulty)
     return
   }
   if(ring0.heart){
     if(p.i===weakFace&&p.j===weakLayer){
       const through=pierce&&p.tile.visible
       if(p.tile.visible){
         endpoint=p.tile.position
         shatter(p)
         if(!through)return
         bonus+=150;pierces++
       }
       endpoint=heart.position
       heartLeft--;cores++;hits++
       pierce=previous>=0&&previous!==layer
       previous=layer
       claim(500)
       flash=.3
       // The keeper core flinches: a gold ring round its girdle, another in the breach, and splinters.
       thump.v=9
       rings.fire(heart.position,0xffc93a,1.2,2.9,.4,.5).m.rotation.x=PI/2
       rings.fire(weak.position,0xfff0c2,.5,2.4,.35,.9).m.rotation.y=p.i*PI/4
       glass.burst(weak.position,0xffd98a,4,face,7,3,.2,.3,.05,.8,8,2)
       fx.burst(weak.position,0xffc93a,18,8,.16,.7)
       api.sound?.(through?'pierce':'core',0,1.2)
       if(heartLeft<=0){
         // The core breaks: its facets fly, and four rings roll out across the sky.
         glass.burst(heart.position,0xfff0c2,22,up,8,10,.3,.6,.06,1.8,6,2.4)
         for(let k=0;k<4;k++)rings.fire(heart.position,k%2?0xffc93a:0xfff6dc,1.5,13,1.1,.22,k*.14).m.rotation.x=PI/2
         fx.burst(heart.position,0xfff0c2,40,11,.22,1.1)
         api.sound?.('burst')
         finish(true)
       }else roam()
     }else{
       endpoint=spot.set(1.2*sin(p.i*PI/4),level(p.j),1.2*cos(p.i*PI/4)).clone()
       waste('空擊','empty',difficulty?1:0)
     }
     return
   }
   const through=pierce&&p.tile.visible&&p.core
   endpoint=p.tile.visible&&!through?p.tile.position:p.gem.position
   if(p.tile.visible){
     if(!through&&p.armor>1){
       p.armor--
       // Rivets shear off and the plate is driven in before it springs back.
       p.jolt.v=-8
       glass.burst(p.tile.position,0xffdda9,3,face,5,2.4,.1,.1,.1,.7,12,1.6)
       fx.burst(p.tile.position,0xc98a4a,8,5,.13,.5)
       api.sound?.('chip',0,p.j?1.15:1)
       return
     }
     shatter(p)
     if(!through)return
   }
   if(p.core){
     p.core=false;hits++;cores++
     claim(300)
     api.sound?.(through?'pierce':'core')
     fx.burst(p.gem.position,p.kind==='c'?0xfff4d6:p.j?0x61efff:0xff9631,through?20:13,7,.15,.7)
     {
       // The core's light escapes through the opening as a ring and a few slivers of its own colour.
       const tint=p.kind==='c'?0xfff4d6:p.j?0x61efff:0xff9631
       rings.fire(p.gem.position,tint,.5,through?3:2.3,.4,.85).m.rotation.y=p.i*PI/4
       glass.burst(p.gem.position,tint,through?5:3,face,6,2,.18,.3,.05,.7,6,2)
       if(p.kind==='c'){
         // A chain core throws a bolt to each neighbour.
         chainFlash=.26
         chains.forEach((arc,n)=>{
           const b=(p.i+(n?.5:-.5))*PI/4
           arc.position.set(3.46*sin(b),level(p.j),3.46*cos(b));arc.rotation.y=b
         })
       }
     }
     if(through){bonus+=150;pierces++}
     pierce=previous>=0&&previous!==layer
     previous=layer;flash=.54
     if(p.kind==='c')for(const side of [-1,1]){
       const q=panels[(p.i+side+8)%8+p.j*8]
       if(q.tile.visible)shatter(q,.09)
     }
     if(got>=need)advance()
   }
   else waste(difficulty?'空擊':'此面已清空','empty',difficulty?1:0)
 }
 reset()
 function update(dt,active,h){
   if(active&&!over){
     const turn=axis(h)
     if(!turn)turning=0
     else if(turn!==turning||(repeat-=dt*(this.throttle||1))<=0){
       targetFace+=turn;turning=turn;repeat=.33;queued=0
     }
     const face=index(),gap=abs(y-level(layer))
     angle+=(targetFace*PI/4-angle)*(1-Math.exp(-dt*15))
     y+=(level(layer)-y)*Math.min(1,dt*10)
     if(face!==index())api.sound?.('facet',Math.sign(targetFace*PI/4-angle)*.55)
     if(gap>.38&&abs(y-level(layer))<=.38)api.sound?.('dock')
     time-=dt;cool-=dt;flash-=dt;banner-=dt;since+=dt;elapsed+=dt;stage+=dt
     shake=Math.max(0,shake-dt);kick*=Math.exp(-dt*12)
     if(ring0.heart&&(weakAge+=dt)>=ring0.dwell){
       roam()
       api.sound?.('swap')
     }
     if(queued>0&&(queued-=dt)>0&&aligned()&&cool<=0)fire()
   }
   if(active&&!over){
     const p=panels[index()]
     const other=panels[(index()+8)%16]
     const here=guarded(p),spotOn=ring0.heart&&p.i===weakFace
     if(ring0.heart)api.suggest?.(aligned()&&cool<=0&&spotOn&&!here?(p.j===weakLayer?'action':'alt'):'')
     else api.suggest?.(aligned()&&cool<=0?(p.core?'action':other.core?'alt':''):'')
     api.stats((layer?'上層':'下層')+' '+(index()%8+1)+'　'+ring0.name+' '+got+'/'+need+'　連鎖 '+chain+'　'+Math.max(0,Math.ceil(time))+'s')
     api.cue(flash>0?ring0.heart?'命中核心':(pierce?'換層連擊　貫穿就緒':'換層連擊可貫穿')
       :banner>0?bannerText
       :here?'守衛擋住　等它走開'
       :ring0.heart?spotOn&&p.j===weakLayer?p.tile.visible?pierce?'貫穿破綻':'擊破封殼':'破綻就位　發球':spotOn?'光斑在另一層':'追上光斑'
       :p.tile.visible?p.core?(pierce?'貫穿核心':p.armor>1?'鉚釘外殼　要兩發':'擊破外殼'):p.kind==='g'?'微光閃爍':'尋找亮點'
       :p.core?'再次發球':'已清空')
     if(time<=0)finish(false)
   }
   fx.step(dt)
   rings.step(dt);glass.step(dt)
   // The craft has weight: it rolls into a turn, pitches as it changes floor, kicks back from each shot,
   // sags after a wasted one and rides a slow swell while it waits.
   const swing=clamp((angle-lastAngle)/Math.max(dt,1e-4)/6,-1.3,1.3),climb=clamp((y-lastY)/Math.max(dt,1e-4)/8,-1.3,1.3)
   lastAngle=angle;lastY=y
   spring(roll,swing,dt,110,15);spring(pitch,climb,dt,110,15);spring(gun,0,dt,240,12);spring(sag,0,dt,160,9);spring(thump,0,dt,200,9)
   muzzle=Math.max(0,muzzle-dt*5)
   const stance=7+.55*gun.x
   seat.position.set(stance*sin(angle),y-.48+.07*sin(elapsed*2.2)-.16*sag.x,stance*cos(angle))
   seat.rotation.set(-.3*pitch.x+.12*gun.x,angle,-.42*roll.x)
   // The skiff is the player; the stock baton model is not shown beside it.
   for(let k=0;k<seat.children.length;k++)if(seat.children[k]!==skiff)seat.children[k].visible=false
   sight.position.set(4.29*sin(angle),y,4.29*cos(angle))
   calm.position.set(-2.35*sin(angle),0,-2.35*cos(angle));calm.rotation.y=angle
   sight.rotation.y=angle
   sight.scale.setScalar(1+.05*sin(elapsed*6)+.45*muzzle)
   sight.visible=aligned()&&cool<=0
   aimLamp.position.set(5*sin(angle),y,5*cos(angle))
   aimLamp.intensity=(sight.visible?5:2)+70*muzzle
   chainFlash=Math.max(0,chainFlash-dt)
   chains.forEach((arc,n)=>{
     arc.visible=chainFlash>0
     if(arc.visible)arc.geometry=bolts[(Math.floor(chainFlash*50)+n)%3]
   })
   chainSkin.opacity=Math.min(1,chainFlash*7)
   star=Math.max(0,star-dt*2.2)
   starH.visible=starV.visible=star>0
   if(star>0){
     const arm=6*(1.15-star)
     starH.position.copy(starAt);starV.position.copy(starAt)
     starH.scale.set(arm,.24,1);starV.scale.set(.24,arm,1)
     starH.material.opacity=starV.material.opacity=star
   }
   key.position.set(11*sin(angle-.75),9.5+y,11*cos(angle-.75))
   rimLight.position.set(9*sin(angle+2.45),3.5,9*cos(angle+2.45))
   const now=panels[index()]
   sight.material.color.setHex((ring0.heart?now.i===weakFace&&now.j===weakLayer:now.core)?0xffed94:0x8c9dae)
   beacon.visible=now.gem.visible&&!over
   if(beacon.visible){beacon.position.copy(now.gem.position);beacon.quaternion.copy(camera.quaternion);beacon.rotation.z+=0;beacon.scale.setScalar(1+.05*sin(elapsed*5))}
   const flying=!!endpoint&&cool>.095
   if(beam.visible&&!flying&&endpoint){landed=1;impact.position.copy(endpoint).lerp(seat.position,.06)}
   beam.visible=shot.visible=flying
   if(flying){
     // The ball crosses in the first part of the flash; the tracer trails from the muzzle behind it.
     const reach=clamp((.23-cool)/.09,0,1)
     shot.position.copy(seat.position).lerp(endpoint,reach)
     beam.position.copy(seat.position).lerp(shot.position,.5)
     beam.scale.set(.2,.2,Math.max(.01,seat.position.distanceTo(shot.position)))
     beam.lookAt(endpoint)
   }
   landed=Math.max(0,landed-dt*5)
   impact.visible=landed>0
   impact.scale.setScalar(1+1.1*(1-landed));impact.material.opacity=.85*landed
   const near=index()%8
   panels.forEach(p=>{
     p.gem.rotation.y+=dt
     // A regrown shell overshoots as it seats; a core swells when the gun comes round to it.
     if(p.born>0&&p.born<=dt)p.jolt.v=6
     p.born=Math.max(0,p.born-dt)
     spring(p.jolt,0,dt,230,11)
     p.tile.scale.set(2.48,2.38,.32).multiplyScalar((1-ease(Math.min(1,p.born/.6))*.85)*(1+.07*p.jolt.x))
     p.perk+=((p.i===near&&p.j===layer?1:0)-p.perk)*Math.min(1,dt*10)
     p.gem.scale.setScalar(.7+.04*sin(elapsed*3+p.i*1.3)+.62*p.perk)
     const lit=!ring0.dark||Math.min((p.i-near+8)%8,(near-p.i+8)%8)<=1
     p.gem.visible=p.marker.visible=p.core&&lit
     p.crystal.visible=p.core&&lit
     p.armour.visible=p.kind==='A'&&p.armor>1
     p.glint.visible=p.kind==='g'&&lit
     if(p.glint.visible)p.glint.scale.setScalar(.6+1.5*Math.max(0,sin(elapsed*2.6+p.i))**6)
   })
   guards.forEach(g=>{
     g.group.visible=g.on
     if(!g.on)return
     const at=post(g)
     g.turn+=diff(at.face*PI/4,g.turn)*(1-Math.exp(-dt*9))
     // Sentinels wind up before each step, lean through it, bob on their post and take a punch from a blocked shot.
     const beat=(stage/g.period)%1,wind=ease(clamp((beat-.75)/.25,0,1)),out=4.32-.45*clamp((1-camera.aspect)/.5,0,1)+.5*spring(g.punch,0,dt,220,10)
     g.group.position.set(out*sin(g.turn),g.group.position.y+(level(at.layer)-g.group.position.y)*Math.min(1,dt*9),out*cos(g.turn))
     g.group.rotation.set(0,g.turn,-g.dir*(.35*wind-.3*Math.exp(-beat*g.period*7)))
     g.group.scale.set(1-.12*wind,1+.1*wind,1)
     for(const part of g.group.children)part.position.y=.07*sin(elapsed*2.6+g.start)
     g.group.children[1].rotation.y+=dt*(1.5+5*wind)
   })
   drop+=((ring0.heart?1:0)-drop)*Math.min(1,dt*3)
   heart.visible=drop>.02
   heart.position.set(0,4.1*(1-ease(clamp(drop,0,1))),0)
   heart.rotation.y+=dt*1.3
   // How much of the vault lies open, and how close the keeper core is to breaking.
   let open=0
   for(const p of panels)if(!p.tile.visible)open++
   exposed+=(open/16-exposed)*Math.min(1,dt*3)
   const fury=ring0.heart?1-heartLeft/ring0.heart:0,pulse=.5+.5*sin(elapsed*3.1)
   // `climax` is 0 until the keeper core has dropped, then follows it in.
   const climax=ease(clamp(drop,0,1))
   // The core's three thirds: amber dusk, a crimson furnace, then a cold white heat. Winning breaks into dawn.
   phaseNow+=((ring0.heart?Math.min(2,Math.floor(fury*3+1e-6)):0)-phaseNow)*Math.min(1,dt*2.2)
   const p1=clamp(phaseNow,0,1),p2=clamp(phaseNow-1,0,1)
   if(ended>0)finale=Math.min(1,finale+dt/1.7)
   if(ended<0)dimmed=Math.min(1,dimmed+dt/1.2)
   const dawn=ease(finale),burn=climax*(1-dawn),crack=finale<1?sin(PI*finale):0
   heartSkin.emissive.copy(tone(tints.heart,mixA))
   heartSkin.emissiveIntensity=.25+.13*sin(elapsed*3.1)+.2*climax+.3*fury
   heart.children[0].material.opacity=.5-.24*climax
   if(p2>0){heart.position.x=.05*p2*sin(elapsed*43);heart.position.z=.05*p2*cos(elapsed*37)}
   key.intensity=3.8*(1-.5*burn)*(1-.25*p2*burn)*(1-.6*dimmed)
   rimLight.color.copy(rimLightBase).lerp(tone(tints.rim,mixA),climax)
   rimLight.intensity=4*(1+.6*burn)*(1-.7*dimmed)
   if(scene.environment)scene.environmentIntensity=1.55*(1-.5*burn)*(1-.5*dimmed)
   veilTint.value.copy(tone(tints.veil,mixA))
   spireSkin.emissiveIntensity=.22+climax*(.18+.5*fury)*pulse
   cogs.forEach((cog,n)=>cog.rotation.y+=dt*(n%2?-.5:.35)*(1+1.6*exposed+2*fury))
   column.material.opacity=(.02+.08*exposed+.05*fury*pulse)*(1-.85*climax)
   hearth.material.opacity=(.03+.09*exposed)*(1-.8*climax)+.02*fury*pulse
   pool.material.opacity=(.12+.26*exposed+.1*pulse*exposed)*(1-.6*climax)
   rays.forEach((ray,n)=>{
     ray.visible=heart.visible
     ray.position.set(0,heart.position.y,0)
     ray.material.rotation=n*PI/12+elapsed*(n%2?-.2:.26)
     // Capped well below white, so the cage and the sockets keep their drawing under the rays.
     ray.material.color.copy(tone(tints.ray,mixA)).lerp(gold,dawn)
     ray.material.opacity=burn*(n%2?0:.08+.03*fury)*(.65+.35*sin(elapsed*4+n*1.7))+.5*crack
     ray.scale.set(((n%2?11:16)+(n%2?3:6)*fury+1.2*sin(elapsed*2.3+n))*(1+.5*p2+dawn),(.55+.3*fury+.18*sin(elapsed*5.1+n*2.3))*(1-.45*p2),1)
   })
   // The keeper core swells as it drops in: it is the largest, brightest thing inside the cage.
   const girth=(1+.42*climax)*(1+.6*clamp(finale/.12,0,1))*(1-ease(clamp((finale-.12)/.3,0,1)))
   heart.scale.set(girth*(1+.22*thump.x),1.4*girth*(1-.18*thump.x),girth*(1+.22*thump.x))
   corona.visible=heart.visible
   corona.position.set(0,heart.position.y,0)
   corona.material.color.copy(tone(tints.corona,mixA)).lerp(gold,dawn)
   corona.scale.setScalar(8+3*fury+.8*pulse+22*dawn)
   corona.material.opacity=burn*(.02+.015*fury)*(.8+.2*pulse)+.4*crack
   // The plate dims and the drum wall falls into shadow, so the burning core carries the frame.
   skyGain.value=(.91-burn*(.45+.2*fury)+.3*dawn)*(1-.45*dimmed)
   dusk.value=burn*(.86+.1*fury)
   // The frame is drawn by a thin hot edge and by shadow, not by a wash of orange over the whole cage.
   ribHeat.color.copy(tone(tints.rib,mixA))
   ribHeat.opacity=burn*(.035+.085*p1-.04*p2)*(.65+.35*pulse)
   arcSkin.opacity=burn*p1*(.5+.2*sin(elapsed*37))
   if(climax>.05&&phaseNow>.5&&!finale){
     if((arcClock-=dt)<=0){
       arcClock=.06+.07*arcRnd()
       const here=index()%8
       for(const arc of arcs){
         const i=Math.floor(arcRnd()*8),j=arcRnd()<.5?0:1,next=(i+1)%8,a=(i+.5)*PI/4
         // Never across the face being aimed at, nor across the weak spot.
         arc.visible=arcRnd()<.6+.35*fury&&i!==here&&next!==here&&!(j===weakLayer&&(i===weakFace||next===weakFace))
         if(!arc.visible)continue
         arc.geometry=bolts[Math.floor(arcRnd()*3)]
         arc.position.set(3.46*sin(a),level(j)+(arcRnd()-.5)*1.2,3.46*cos(a))
         arc.rotation.y=a;arc.scale.y=arcRnd()<.5?-1:1
       }
     }
   }else for(const arc of arcs)arc.visible=false
   heartLamp.position.set(0,heart.position.y,0)
   heartLamp.color.copy(tone(tints.lamp,mixA))
   heartLamp.intensity=burn*(26+30*fury)*(.8+.2*pulse)+150*crack
   lining.color.setScalar((1-burn*(.66-.12*fury*pulse))*(1-.5*dimmed))
   socketGlow.forEach((skin,j)=>{
     const beat=.5+.5*sin(elapsed*(3.1+2.4*fury)+j*PI)
     skin.color.copy(socketBase[j]).lerp(tone(tints.rib,mixB),.75*p1)
     skin.opacity=(.06*exposed*(1-climax)+burn*(.03+(.04+.04*fury)*beat))*(1-dimmed)
     rims[j].color.copy(rimBase[j]).multiplyScalar(1+burn*.3*beat)
   })
   shards.visible=climax>.02
   if(shards.visible){
     shards.material.color.copy(tone(tints.shard,mixA))
     swirl+=dt*(.55+1.5*fury+3*dawn)
     for(let i=0;i<SHARDS;i++){
       const k=i*6,a=shardSpec[k+2]+swirl*shardSpec[k+3],r=shardSpec[k]*(1+2.2*dawn)
       shardAt.position.set(r*sin(a),shardSpec[k+1]+(r>4?.5*sin(a+.6)*Math.sign(shardSpec[k+3]):.18*sin(elapsed*1.3+i)),r*cos(a))
       shardAt.rotation.set(elapsed*shardSpec[k+5]+i,a,i*1.7)
       shardAt.scale.set(shardSpec[k+4]*1.3*burn,(shardSpec[k+4]*2.4+.1)*burn,.11*burn)
       shardAt.updateMatrix();shards.setMatrixAt(i,shardAt.matrix)
     }
     shards.instanceMatrix.needsUpdate=true
   }
   const twinkle=.7+.3*sin(elapsed*5.3)
   shine.forEach((s,i)=>{
     s.visible=heart.visible
     s.position.set(1.3*girth*sin(angle),heart.position.y+.3,1.3*girth*cos(angle))
     if(i)s.scale.set(i>1?.13:2.8*twinkle,i>1?2.8*twinkle:.13,1)
     else s.material.opacity=.25*twinkle
   })
   dust.rotation.y+=dt*.05;dust.position.y=.2*sin(elapsed*.5)
   weak.visible=lance.visible=!!ring0.heart&&!over
   if(weak.visible){
     const t=weakFace*PI/4,wy=level(weakLayer)
     weak.position.set(3.75*sin(t),wy,3.75*cos(t));weak.rotation.y=t
     // The weak spot pops into each new place with a ringing overshoot.
     weak.scale.setScalar(1+.18*sin(elapsed*8)+1.1*Math.exp(-weakAge*8)*cos(weakAge*21))
     lance.position.set(1.9*sin(t),wy*.5,1.9*cos(t))
     lance.scale.z=Math.hypot(3.75,wy)
     lance.lookAt(weak.position)
   }
   const stand=Math.max(14.9,9.2/camera.aspect),d=stand+kick
   pylons.scale.setScalar((stand+7)/16)
   // What fits across the frame at the tower's near side decides how wide the skirt and deck may be.
   const room=(stand-5)*Math.tan(camera.fov*PI/360)*camera.aspect
   skirt.scale.x=skirt.scale.z=clamp(room/5.9,.76,1)
   deck.scale.x=deck.scale.z=clamp(room/7.3,.58,1)
   mist.material.color.setScalar(.86*Math.min(1,skyGain.value/.91));mist.rotation.y=elapsed*.004
   haze.material.color.copy(mist.material.color)
   // A tall frame has spare height: the vault is centred in what the readout leaves free.
   const tall=clamp((1-camera.aspect)/.5,0,1),follow=1-.3*tall,aimY=y*follow+.2+.6*tall
   camera.position.set(d*sin(angle),y*follow+4+1.6*tall+shake*.35*sin(elapsed*67),d*cos(angle))
   haze.position.copy(camera.position)
   camera.lookAt(0,aimY,0)
   outward.set(0,aimY,0).sub(camera.position).normalize()
   veil.position.copy(camera.position).addScaledVector(outward,d+34)
   veil.quaternion.copy(camera.quaternion)
   veil.scale.setScalar((d+34)*4.4)
   veil.visible=dusk.value>.01
   duskTurn.value=(angle/2.2)%2.8559933
 }
 return {portraits:[photoAnchor(seat,0,1.48),photoAnchor(spire,0,2.6,'塔主')],reset,press,update,cancelInput(){queued=0;turning=0}}
}),{
 medals:{practice:[8000,10800,12600],arcade:[13000,17000,20500],expert:[14000,17500,20000]},
 feats:[
  {id:'clean-break',name:'彈無虛發',hint:'街機或挑戰沒有空擊也沒被守衛擋下就開啟金庫',test:(facts,run)=>run.won&&run.mode!=='practice'&&facts.wasted===0},
  {id:'chain-eight',name:'八連鎖',hint:'連續取得 8 顆核心不中斷',test:facts=>facts.maxChain>=8},
  {id:'gold-vein',name:'金芯獵人',hint:'過關並找出每一環藏著的金芯',test:(facts,run)=>run.won&&facts.secretsAll===true},
  {id:'piercer',name:'貫穿大師',hint:'單局一擊貫穿 8 次以上',test:facts=>facts.pierces>=8},
  {id:'dark-ring',name:'暗環餘裕',hint:'挑戰難度剩 15 秒以上開啟金庫',test:(facts,run)=>run.won&&run.mode==='expert'&&facts.left>=15}
 ]
})
