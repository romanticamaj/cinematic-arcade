import {anchor as photoAnchor} from '../arcade/portrait.js'
import {modeIndex} from '../arcade/pace.js'
import {blocked} from '../arcade/locks.js'
import {android} from './android.js'
import {atmosphere,wetFloor,neon,alloy,glow,weld} from './cinema.js'
import {T, box, ring, mesh} from './stage.js'
const radius=3.15
const stance=2.2
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
const position=(angle,r=radius)=>new T.Vector3(Math.sin(angle)*r,0,Math.cos(angle)*r)

// Strike codes: L 直拳 → 格擋，H 重擊 → 閃身，G 擒抱 → 刺拳打斷。
// Two letters are a feint: the first is shown, the second is thrown.
const roster={
 wisp:{name:'疾針 WISP',tag:'速攻',color:0x7dffb0,wash:0x08704f,lift:.07,mix:.95,metal:.22,rim:0xd9fff0,glint:1.05,back:.2,limb:[.9,.94],lean:-.05,sway:.05,rate:5.2,hop:.035,high:.3,scale:1,tough:.4,tempo:-.06,gap:0,chase:1.9,stun:.33,tones:[0x0a4f52,0x13a87c,0xf4efd6,0x1c1426,0xa9c9c2,0xf4efd6,0x7dffb0],hurt:{L:19,H:24,G:20}},
 anvil:{name:'鐵砧 ANVIL',tag:'重裝',color:0xffb33c,wash:0x34508f,lift:.3,mix:.94,metal:.3,rim:0xfff0c8,glint:1.05,back:.2,limb:[1.3,1.14],lean:.11,sway:.022,rate:1.7,hop:0,high:0,scale:1.1,tough:.3,tempo:.1,gap:.08,chase:1.25,stun:0,armor:true,tones:[0x3a302a,0xd9960f,0xf3e6c2,0x17130f,0x8a7f72,0xf3e6c2,0xffb33c],hurt:{L:20,H:34,G:28}},
 kiln:{name:'赤角 KILN',tag:'頭目',color:0xff2408,bar:0xff6a34,wash:0x0a5a7c,lift:.24,mix:.92,metal:.16,rim:0xbff6ff,glint:1.1,back:.24,limb:[1.16,1.1],lean:-.035,sway:.05,rate:2.3,hop:0,high:.12,scale:1.05,tough:.32,tempo:0,gap:.03,chase:1.6,stun:0,rage:50,tones:[0x7a1016,0x363c54,0xd62c1c,0x101018,0xe9dcc0,0xf6e8c8,0xff3a12],hurt:{L:22,H:32,G:26}},
 core:{name:'熔核 KILN',tag:'真頭目',color:0xffe0a0,wash:0x1c3f7a,lift:.36,mix:.92,metal:.2,rim:0xffd9a0,glint:.9,back:.14,limb:[.96,1.22],lean:.07,sway:.018,rate:17,hop:0,high:.2,scale:1.05,tough:.34,tempo:-.05,gap:0,chase:2,stun:0,hp:70,tones:[0x8a2408,0x1c1a22,0xc8600f,0x0c0c12,0xd8b88a,0xe8d8b0,0xffa040],hurt:{L:24,H:34,G:28}}
}
export const ladders=[['wisp','anvil'],['wisp','anvil','kiln'],['wisp','anvil','kiln','core']]
export const moves=[
 {wisp:[['L'],['L','L'],['H'],['L','L']],
  anvil:[['H'],['G'],['L','H'],['G'],['H','L']]},
 {wisp:[['L'],['H'],['L','L'],['L','H'],['L','L','L']],
  anvil:[['H'],['G'],['L','H'],['H','G'],['G','L']],
  kiln:[['L','H'],['G'],['H','L','L'],['LH']],
  rage:[['L','L','H'],['G','H'],['HL','G'],['L','H','G']]},
 {wisp:[['H'],['L','L'],['LH'],['L','L','L'],['H','L']],
  anvil:[['G'],['H','G'],['L','H','H'],['HG'],['G','L']],
  kiln:[['L','H'],['GL'],['H','L','L'],['LH','G']],
  rage:[['L','L','H'],['G','H'],['HL','G'],['L','H','G']],
  core:[['L','H','G'],['HL','G','L'],['G','LH','H'],['L','L','H','G']]}
]
const kinds={
 L:{wait:'紅色直拳 · 等待',now:'現在格擋',key:'parry',fail:'直拳要格擋',first:.86},
 H:{wait:'琥珀重擊 · 等待',now:'現在閃身',key:'dodge',fail:'重擊要閃身',first:1.12},
 G:{wait:'紫色擒抱 · 等待',now:'現在出拳打斷',key:'hit',fail:'擒抱要用刺拳打斷',first:1}
}

export const orbit = {
 title:'Redline Orbit',era:'1990 · 格鬥對戰',theme:'#ff9f9c',art:'orbit',
 description:'操控藍隼 TIDE 打上赤環天梯：速攻的疾針 WISP、重裝的鐵砧 ANVIL，最後是頭目赤角 KILN。看清前搖，守下整套連續技，再把破綻打成連段。',
 guide:'腳下光圈縮到白線時出手防守：紅色直拳按格擋，琥珀重擊按閃身，紫色擒抱用刺拳打斷，太早出拳會被看穿。對手的連續技要全部守下才會露出破綻，接著按住出拳打連段。最後 0.11 秒才防守是完美反制，破綻更長並累積連鎖倍率，被打中就歸零。每守下一套得一格能量：破綻中按格擋修復 18 體力，集滿兩格按空白鍵超載，可打破鐵砧的裝甲，連段越長超載越痛。按住出拳貼身可打弱點，按住格擋退到外圈。練習兩戰，街機三戰，挑戰的頭目倒下後還有熔核形態。',
 keys:'A / D 繞場　J 出拳　K 格擋　L 閃身　Space 超載',
 buttons:[['left','←','向左繞場'],['right','→','向右繞場'],['hit','出拳'],['parry','格擋'],['dodge','閃身'],['burst','超載']],
 medals:{practice:[6000,10000,22000],arcade:[9000,17000,40000],expert:[14000,23000,60000]},
 feats:[
  {id:'no-damage',name:'毫髮無傷',hint:'街機或挑戰全程不受傷打完天梯',test:(facts,run)=>run.won&&run.mode!=='practice'&&facts.damage===0},
  {id:'perfect-chain',name:'完美連鎖',hint:'連續完美反制，把連鎖倍率疊到 5',test:facts=>facts.maxChain>=5},
  {id:'overload-finish',name:'超載終結',hint:'用超載擊倒任何一位對手',test:facts=>facts.finishers>=1},
  {id:'iron-breaker',name:'拆甲師',hint:'用超載打破鐵砧的裝甲並贏下天梯',test:(facts,run)=>run.won&&facts.armorBreaks>=1},
  {id:'molten-core',name:'熔核熄火',hint:'在挑戰難度擊倒熔核形態的 KILN',test:(facts,run)=>run.won&&run.mode==='expert'&&facts.acts>=4}
 ],
 create({scene,camera,api}){
   atmosphere(scene,'orbit','redline-orbit')
   scene.fog=new T.FogExp2(0x4a2836,.025)
   // Light structure. The painted sky is cooled and darkened where the lens looks, so the pair reads against it;
   // the key light throws a tight real-time shadow from the two fighters only, a cyan rim rides behind them from
   // the lens, and two small lamps (the rival's tell and the point of impact) light the bodies they belong to.
   const coarse=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches||(typeof innerWidth==='number'&&innerWidth<800)
   const sky=scene.children.find(o=>o.isMesh&&o.material.isShaderMaterial)
   const look={value:new T.Vector3(0,0,-1)}
   sky.material.uniforms.look=look
   sky.material.fragmentShader=sky.material.fragmentShader
     .replace('uniform float row,offset,skyGain;','uniform float row,offset,skyGain;uniform vec3 look;')
     .replace('gl_FragColor=vec4(col*skyGain,1.);',`float lum=dot(col,vec3(.3,.59,.11));
        col=mix(vec3(lum),col,.6)*vec3(.62,.55,.7);
        float behind=smoothstep(.42,.97,dot(d,look));
        col=mix(col,col*vec3(.3,.36,.62)+vec3(.01,.018,.045),.78*behind);
        gl_FragColor=vec4(col*skyGain,1.);`)
   const key=scene.children.find(o=>o.isDirectionalLight&&o.castShadow)
   key.shadow.mapSize.setScalar(coarse?512:1024)
   Object.assign(key.shadow.camera,{left:-3.3,right:3.3,top:3.3,bottom:-3.3,near:1,far:22})
   key.shadow.camera.updateProjectionMatrix()
   key.shadow.bias=-.0008
   key.intensity=4.4
   scene.add(key.target)
   for(const lamp of scene.children)if(lamp.isHemisphereLight){lamp.color.setHex(0x9fc4ff);lamp.groundColor.setHex(0xb8462e);lamp.intensity=.95}
   const rimLight=new T.DirectionalLight(0x5fdcff,3.4)
   scene.add(rimLight,rimLight.target)
   const strobe=new T.PointLight(0xffffff,0,5,1.5),tellLight=new T.PointLight(0xff2206,0,3.6,1.6)
   scene.add(strobe,tellLight)
   const catcher=mesh(scene,new T.CircleGeometry(5.2,48).rotateX(-Math.PI/2),new T.ShadowMaterial({color:0x0c0308,opacity:.8}),0,.012,0)
   catcher.receiveShadow=true;catcher.name='ShadowCatcher';catcher.layers.set(1);catcher.renderOrder=2
   const hot=neon(0xff2206,5),cold=neon(0x52ffed,4),metal=alloy(0x26232d)
   wetFloor(scene,new T.CircleGeometry(5.2,100),0x311720,0)
   // The mirror alone breaks reflections into sharp shards along the bottom of the frame. A painted ring floor lies
   // over it: lacquer washed from a warm centre to a dark rim, dry-brushed bands, a compass rose and pools of crowd
   // light. What shows through is a soft sheen, not a second pair of fighters.
   if(typeof document!=='undefined'){
     const sheet=document.createElement('canvas')
     sheet.width=sheet.height=1024
     const pen=sheet.getContext('2d'),c=512,m=512/5.2
     const wash=pen.createRadialGradient(c,c,0,c,c,512)
     wash.addColorStop(0,'#74383a');wash.addColorStop(.38,'#5a2730');wash.addColorStop(.62,'#45202c');wash.addColorStop(.86,'#2d1420');wash.addColorStop(1,'#1c0c14')
     pen.fillStyle=wash;pen.beginPath();pen.arc(c,c,512,0,7);pen.fill()
     let seed=4211
     const rnd=()=>(seed=seed*16807%2147483647)/2147483647
     // Dry-brush arcs follow the ring.
     pen.lineCap='round'
     for(let i=0;i<520;i++){
       const r=(.25+4.9*rnd())*m,a=rnd()*6.283,len=(.08+.5*rnd())/(.4+r/m)
       pen.strokeStyle=rnd()<.5?'rgba(255,196,150,'+(.03+.05*rnd())+')':'rgba(20,6,14,'+(.05+.09*rnd())+')'
       pen.lineWidth=2+9*rnd()
       pen.beginPath();pen.arc(c,c,r,a,a+len);pen.stroke()
     }
     // Painted bands and a compass rose.
     for(const [r,w,ink] of [[1.3,10,'rgba(226,156,66,.28)'],[2.55,26,'rgba(24,8,16,.34)'],[3.72,16,'rgba(226,156,66,.2)'],[3.98,5,'rgba(255,220,170,.3)']]){
       pen.strokeStyle=ink;pen.lineWidth=w;pen.beginPath();pen.arc(c,c,r*m,0,7);pen.stroke()
     }
     for(let i=0;i<16;i++){
       const a=i*Math.PI/8,long=i%2===0
       pen.fillStyle=long?'rgba(238,172,84,.3)':'rgba(30,10,18,.36)'
       pen.beginPath()
       pen.moveTo(c+Math.cos(a)*(long?1.22:1.0)*m,c+Math.sin(a)*(long?1.22:1.0)*m)
       pen.lineTo(c+Math.cos(a+.2)*.34*m,c+Math.sin(a+.2)*.34*m);pen.lineTo(c+Math.cos(a-.2)*.34*m,c+Math.sin(a-.2)*.34*m)
       pen.closePath();pen.fill()
     }
     for(let i=0;i<48;i++){
       const a=i*Math.PI/24
       pen.strokeStyle=i%4?'rgba(255,214,160,.16)':'rgba(255,214,160,.34)';pen.lineWidth=i%4?3:6
       pen.beginPath();pen.moveTo(c+Math.cos(a)*3.5*m,c+Math.sin(a)*3.5*m);pen.lineTo(c+Math.cos(a)*(i%4?3.66:3.86)*m,c+Math.sin(a)*(i%4?3.66:3.86)*m);pen.stroke()
     }
     // Crowd light spills in from the stands.
     for(let i=0;i<9;i++){
       const a=i*.698+.3,x=c+Math.cos(a)*4.3*m,y=c+Math.sin(a)*4.3*m,pool=pen.createRadialGradient(x,y,0,x,y,1.5*m)
       pool.addColorStop(0,i%3?'rgba(255,150,96,.2)':'rgba(120,220,255,.16)');pool.addColorStop(1,'rgba(0,0,0,0)')
       pen.fillStyle=pool;pen.beginPath();pen.arc(x,y,1.5*m,0,7);pen.fill()
     }
     const floorMap=new T.CanvasTexture(sheet)
     floorMap.colorSpace=T.SRGBColorSpace;floorMap.anisotropy=4
     const painted=mesh(scene,new T.CircleGeometry(5.2,64).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:floorMap,transparent:true,opacity:.8,depthWrite:false}),0,.006,0)
     painted.name='PaintedFloor';painted.layers.set(1);painted.renderOrder=0
   }
   const architecture=new T.Group()
   scene.add(architecture)
   for(const r of [4.94,4.86,3.15,1.96]){
     ring(architecture,r>4?hot:metal,r,r>4?.022:.01,0,.014,0).rotation.x=Math.PI/2
   }
   // Pylon glows ring the arena at the distance a phone camera backs off to. Each fades out as the lens
   // nears it, so none can hang in front of the glass and wash the whole fight red.
   const pylons=[]
   for(let i=0;i<96;i++){
     const a=i*Math.PI/48,p=position(a,4.55)
     box(architecture,i%4?metal:hot,p.x,.01,p.z,.018,.02,i%4?.06:.21).rotation.y=a
     const c=position(a,11)
     box(architecture,metal,c.x,-1.35,c.z,.6,2,.6)
     if(i%4===0){
       box(architecture,hot,c.x,.76,c.z,.04,2.22,.04)
       pylons.push(glow(scene,0xff2208,2,c.x,1.7,c.z))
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
   // Only the fighters cast: the arena never enters the shadow pass.
   architecture.traverse(part=>{part.castShadow=false})
   const player=android(scene,false),rival=android(scene,true)
   for(const rig of [player,rival])rig.traverse(part=>{if(part.isMesh)part.castShadow=true})
   // Mirror Tide's stance so the striking arm faces the ringside camera.
   player.scale.x=-1
   const pivot=new T.Vector3()
   const marker=ring(scene,hot,.52,.045,0,.05,0)
   marker.rotation.x=-Math.PI/2
   const targetRing=ring(scene,new T.MeshBasicMaterial({color:0xfff3c9}),.53,.02,0,0,0)
   targetRing.name='Counter timing'
   targetRing.rotation.x=-Math.PI/2
   const amber=neon(0xffa018,4),violet=neon(0xb05cff,4)
   const tells={L:hot,H:amber,G:violet}
   // Each rival wears its own silhouette over the shared rig.
   const chest=rival.getObjectByName('Chest')
   const gilt2=alloy(0xb98232,.7,.3),slab=alloy(0x4a433c,.74,.34),mint=neon(0x7dffb0,3),ember=neon(0xff9a3a,1.5)
   const outfits={wisp:new T.Group(),anvil:new T.Group(),plate:new T.Group(),kiln:new T.Group(),core:new T.Group()}
   // Contrasting trim: bone for the boss, hazard amber for the tank, pale blades for the sprinter.
   const bone=new T.MeshStandardMaterial({color:0xc9bd9c,roughness:.7,metalness:.05,emissive:0x6b5a3c,emissiveIntensity:.22})
   const hazard=neon(0xffb21e,2.2),cloth=alloy(0x7a0f16,.1,.8),pale=neon(0x9fd8c0,.8)
   const leaf=new T.MeshStandardMaterial({color:0x0f8f74,roughness:.5,metalness:.1,emissive:0x1fd49e,emissiveIntensity:.35})
   const spike=new T.ConeGeometry(1,1,10),stack=new T.CylinderGeometry(1,1,1,12)
   const cone=(group,surface,x,y,z,r,h,rx,rz)=>{
     const part=mesh(group,spike,surface,x,y,z)
     part.scale.set(r,h,r);part.rotation.set(rx,0,rz)
     return part
   }
   for(const side of [-1,1]){
     // WISP: swept antennae, back blades and a trailing sash. Nothing on the shoulders.
     // Antennae and back blades are tapered quills with a lit spine, not planks.
     const fin=cone(outfits.wisp,leaf,side*.11,.98,-.12,.05,.46,-.74,-side*.2)
     fin.scale.x=.016
     cone(outfits.wisp,mint,side*.112,.99,-.128,.012,.4,-.74,-side*.2).scale.x=.02
     box(outfits.wisp,mint,side*.21,.2,0,.014,.05,.3)
     const blade=cone(outfits.wisp,leaf,side*.17,.44,-.26,.055,.5,-.95,0)
     blade.rotation.y=side*.3;blade.scale.x=.014
     const spine=cone(outfits.wisp,mint,side*.172,.445,-.265,.012,.42,-.95,0)
     spine.rotation.y=side*.3;spine.scale.x=.018
     box(outfits.wisp,leaf,side*.05,.02,-.34,.05,.012,.5).rotation.x=.5
     // ANVIL: slab pauldrons that break away, exhaust stacks and a flat anvil crest that stay.
     box(outfits.plate,slab,side*.43,.62,0,.38,.21,.42).rotation.z=-side*.2
     box(outfits.plate,gilt2,side*.43,.74,0,.3,.035,.34).rotation.z=-side*.2
     box(outfits.plate,hazard,side*.5,.6,.215,.2,.04,.012).rotation.z=-side*.2
     box(outfits.anvil,gilt2,side*.13,.9,.02,.05,.11,.22)
     const pipe=mesh(outfits.anvil,stack,slab,side*.2,.84,-.27)
     pipe.scale.set(.065,.56,.065);pipe.rotation.x=-.2
     const cap=mesh(outfits.anvil,stack,hazard,side*.2,1.1,-.325)
     cap.scale.set(.07,.05,.07);cap.rotation.x=-.2
     box(outfits.anvil,slab,side*.25,.985,.0,.14,.05,.26).rotation.z=side*.5
     // KILN: long bone horns with burning tips, shoulder tusks and torn banners.
     cone(outfits.kiln,bone,side*.19,1.03,.05,.07,.36,.3,-side*.95)
     cone(outfits.kiln,bone,side*.4,1.2,.09,.05,.3,.25,-side*.28)
     cone(outfits.kiln,hot,side*.46,1.4,.115,.03,.17,.2,-side*.1)
     cone(outfits.kiln,bone,side*.48,.72,0,.06,.3,0,-side*.9)
     cone(outfits.kiln,bone,side*.11,.6,.2,.026,.13,Math.PI,side*.16)
     const banner=box(outfits.kiln,cloth,side*.17,.24,-.27,.17,.62,.014)
     banner.rotation.set(.3,0,side*.1)
     box(outfits.kiln,gilt2,side*.2,-.07,-.365,.17,.03,.018).rotation.set(.3,0,side*.1)
     // Molten core: a sunburst of flares behind the head.
     for(const [i,turn] of [.35,.85,1.3].entries())
       cone(outfits.core,ember,side*(.16+.2*i),1.0-.16*i,-.14,.028,.56-.1*i,-.3,-side*turn)
     box(outfits.core,ember,side*.12,.42,.205,.016,.3,.012).rotation.z=side*.55
   }
   box(outfits.plate,slab,0,.4,.2,.5,.32,.08)
   box(outfits.plate,gilt2,0,.4,.245,.1,.26,.02)
   for(const x of [-.17,.17])box(outfits.plate,hazard,x,.4,.245,.05,.2,.012).rotation.z=.6
   box(outfits.anvil,slab,0,.79,.15,.3,.06,.08)
   box(outfits.anvil,slab,0,1.0,0,.36,.07,.3)
   box(outfits.anvil,hazard,0,.985,.155,.3,.028,.012)
   box(outfits.anvil,slab,0,.52,-.3,.5,.46,.2)
   box(outfits.anvil,hazard,0,.52,-.405,.3,.05,.012)
   box(outfits.wisp,pale,0,.745,.205,.19,.018,.016)
   const sigil=cone(outfits.kiln,hot,0,.43,.2,.075,.15,Math.PI,0)
   sigil.scale.z=.02
   cone(outfits.kiln,bone,0,.99,.1,.035,.16,.5,0)
   mesh(outfits.core,new T.SphereGeometry(.09,16,12),ember,0,.4,.22)
   ring(outfits.core,ember,.47,.012,0,.82,-.2)
   for(const [name,group] of Object.entries(outfits)){weld(group);group.name='Outfit '+name;chest.add(group)}
   // Proportions change with the outfit: the same joints, restyled around their rest scale.
   const joints=['Shoulder','Glove'].map(kind=>['Lead','Rear'].map(sign=>{
     const part=rival.getObjectByName(sign+kind)
     part.userData.rest=part.scale.clone()
     return part
   }))
   // Emissive accents in the rival's glow colour: a lamp on each elbow and knee, a bar across each set of knuckles.
   const lampInk=new T.MeshBasicMaterial({color:0xffffff}),barInk=new T.MeshBasicMaterial({color:0xffffff}),lampShape=new T.SphereGeometry(1,10,8),lamps=[]
   for(const sign of ['Lead','Rear'])for(const [joint,size] of [['Elbow',.36],['Knee',.3]]){
     const host=rival.getObjectByName(sign+joint)
     for(const side of [-1,1]){
       const lamp=mesh(host,lampShape,lampInk,side*.92,0,0)
       lamp.scale.set(.2,size,size);lamp.userData.keep=true;lamp.name='JointLamp';lamps.push(lamp)
     }
     const bar=new T.Group()
     bar.name='KnuckleBar';rival.getObjectByName(sign+'Glove').add(bar)
     if(joint==='Elbow')box(bar,barInk,0,.118,.085,.17,.014,.05).userData.keep=true
   }
   const headGlow=chest.children.find(part=>part.isSprite)
   // A view-dependent rim is added to the rival's own armour, so every form
   // keeps a bright edge against the red arena without another draw call.
   const rimTint={value:new T.Color(0xffffff)},rimGain={value:1}
   // Tide carries a faint cool rim of his own. It flares when a blow lands on his guard.
   const tideTint={value:new T.Color(0xbff6ff)},tideGain={value:.42}
   const rimmed=(tint,gain)=>shader=>{
     shader.uniforms.rimTint=tint;shader.uniforms.rimGain=gain
     shader.fragmentShader=shader.fragmentShader
       .replace('void main() {','uniform vec3 rimTint;uniform float rimGain;\nvoid main() {')
       .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float rimEdge=1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);
        totalEmissiveRadiance+=rimTint*rimGain*(1.1*smoothstep(.58,.9,rimEdge)+.1*rimEdge*rimEdge);`)
   }
   const edge=rimmed(rimTint,rimGain),edgeTide=rimmed(tideTint,tideGain)
   const backlight=glow(scene,0xffffff,3.5,0,0,0,0)
   backlight.name='RivalBacklight'
   const away=new T.Vector3()
   // Health plates float beside each fighter: an inked board, a pale segment that
   // lags behind fresh damage, and a painted fill that pulses when it runs low.
   const paper=(w,h,draw)=>{
     if(typeof document==='undefined')return null
     const sheet=document.createElement('canvas')
     sheet.width=w;sheet.height=h
     const pen=sheet.getContext('2d')
     draw(pen)
     // Dry-brush grain keeps the plates in the same gouache as the backdrop.
     const grain=pen.getImageData(0,0,w,h),px=grain.data
     let seed=977
     for(let i=0;i<px.length;i+=4){
       seed=seed*16807%2147483647
       const n=.84+.3*(seed/2147483647)*(.6+.4*Math.sin((i/4%w)*.9+Math.floor(i/4/w)*.35))
       px[i]*=n;px[i+1]*=n;px[i+2]*=n
     }
     pen.putImageData(grain,0,0)
     const map=new T.CanvasTexture(sheet)
     map.colorSpace=T.SRGBColorSpace
     return map
   }
   const boardMap=paper(256,64,pen=>{
     pen.fillStyle='#fff';pen.lineJoin='round'
     // A hand-cut board: slightly uneven edges, a darker keyline and a warm inner rule.
     pen.beginPath()
     pen.moveTo(9,7);pen.lineTo(120,4);pen.lineTo(247,8);pen.lineTo(252,31);pen.lineTo(246,57)
     pen.lineTo(130,60);pen.lineTo(10,56);pen.lineTo(4,30);pen.closePath()
     pen.fillStyle='#1b1018';pen.fill()
     pen.lineWidth=5;pen.strokeStyle='#0b0609';pen.stroke()
     pen.lineWidth=1.6;pen.strokeStyle='#e6a24c'
     pen.beginPath();pen.moveTo(15,13);pen.lineTo(241,13);pen.lineTo(244,31);pen.lineTo(240,51);pen.lineTo(15,50);pen.lineTo(11,31);pen.closePath();pen.stroke()
     pen.fillStyle='#3b1820';pen.fillRect(22,20,212,24)
   })
   const strokeMap=paper(128,32,pen=>{
     const wash=pen.createLinearGradient(0,0,0,32)
     wash.addColorStop(0,'#ffffff');wash.addColorStop(.32,'#f2f2f2');wash.addColorStop(.7,'#c9c9c9');wash.addColorStop(1,'#8f8f8f')
     pen.fillStyle=wash;pen.fillRect(0,0,128,32)
     pen.fillStyle='#ffffff66'
     for(let i=0;i<9;i++)pen.fillRect(i*15+3,5+(i*7)%5,9,2)
   })
   // Name plates: brushed lettering on a torn paper strip under each bar.
   const nameMap=text=>paper(256,56,pen=>{
     pen.lineJoin='round'
     pen.beginPath()
     pen.moveTo(8,9);pen.lineTo(128,5);pen.lineTo(249,10);pen.lineTo(252,29);pen.lineTo(246,49);pen.lineTo(120,52);pen.lineTo(9,47);pen.lineTo(4,27);pen.closePath()
     pen.fillStyle='#f3e2bf';pen.fill()
     pen.lineWidth=4;pen.strokeStyle='#0b0609';pen.stroke()
     pen.font='900 36px "Microsoft JhengHei","PingFang TC","Noto Sans TC","Heiti TC",system-ui,sans-serif'
     pen.textAlign='center';pen.textBaseline='middle'
     pen.fillStyle='#1b1018';pen.fillText(text,128,31,232)
   })
   const names={tide:nameMap('藍隼 TIDE')}
   for(const [key,who] of Object.entries(roster))names[key]=nameMap(who.name)
   const sheetGeo=new T.PlaneGeometry(1,1),barGeo=new T.PlaneGeometry(1,1).translate(.5,0,0)
   const overlay=(color,map,order)=>{
     const ink=new T.MeshBasicMaterial({color,map,transparent:true,depthTest:false,depthWrite:false})
     ink.userData.order=order
     return ink
   }
   const tickInk=overlay(0x140a10,null,24),gildInk=overlay(0xffc45e,null,25)
   function gauge(name,color,flip){
     const plate=new T.Group()
     plate.name=name
     scene.add(plate)
     const layer=(geo,ink,x,y,w,h)=>{
       const part=mesh(plate,geo,ink,x,y,0)
       part.scale.set(w,h,1);part.renderOrder=ink.userData.order
       // Layer 1 keeps the plates out of the floor mirror, which has no depth to sort them.
       part.layers.set(1)
       return part
     }
     layer(sheetGeo,overlay(boardMap?0xffffff:0x1b1018,boardMap,20),0,0,1.16,.29)
     const lagInk=overlay(0xfff1c4,strokeMap,21),fillInk=overlay(color,strokeMap,22)
     const lag=layer(barGeo,lagInk,-.48*flip,-.004,.96,.108),fill=layer(barGeo,fillInk,-.48*flip,-.004,.96,.108)
     for(const t of [.25,.5,.75])layer(sheetGeo,tickInk,(t-.5)*.96,-.004,.012,.108)
     // A crest at the outer end carries the fighter's colour.
     const crest=layer(sheetGeo,overlay(color,null,26),.56*flip,0,.12,.12)
     crest.rotation.z=Math.PI/4
     const stud=layer(sheetGeo,gildInk,.56*flip,0,.05,.05)
     stud.rotation.z=Math.PI/4
     const tagInk=overlay(0xffffff,names.tide,27)
     tagInk.visible=!!names.tide
     const tag=layer(sheetGeo,tagInk,.16*flip,-.235,.84,.184)
     return {plate,lag,fill,lagInk,fillInk,crest,stud,tag,tagInk,shown:1,trail:1,wait:0,jolt:0,tint:new T.Color(color)}
   }
   camera.layers.enable(1)
   const meters=[gauge('TideHealth',0x3fe6ff,-1),gauge('RivalHealth',0xff5a3c,1)]
   const white=new T.Color(0xffffff),alarm=new T.Color(0xff3b2e)
   function meter(m,value,dt,fighter,side,across,lift,flip){
     if(value>m.trail||dt<0){m.trail=m.shown=value;m.wait=0}
     if(value<m.shown-1e-4){m.jolt=.22;m.wait=.42}
     m.shown=value
     m.wait-=dt;m.jolt-=dt
     if(m.wait<=0)m.trail=Math.max(value,m.trail-dt*.55)
     const low=value>0&&value<=.3?.5+.5*Math.sin(life*11):0
     // The bar is anchored between the fighters and drains outward, whichever side they stand on.
     m.fill.position.x=m.lag.position.x=-.48*flip
     m.crest.position.x=m.stud.position.x=.56*flip
     m.tag.position.x=.16*flip
     m.fill.scale.x=Math.max(.0001,.96*value)*flip
     m.lag.scale.x=Math.max(.0001,.96*m.trail)*flip
     m.fillInk.color.copy(m.tint).lerp(alarm,value<=.3?.35+.5*low:0).lerp(white,Math.min(1,Math.max(0,m.jolt)*3.5))
     m.lagInk.opacity=m.trail>value+.002?1:0
     m.plate.position.copy(fighter.position).addScaledVector(shoulder,side*across)
     m.plate.position.y=lift+Math.max(0,m.jolt)*.35*Math.sin(life*90)
     m.plate.quaternion.copy(camera.quaternion)
     m.size=1.14*(1+.07*low+Math.max(0,m.jolt)*.5)
   }
   const coreGlow=glow(outfits.core,0xff9a40,.8,0,.42,.26,.3)
   const aura=glow(scene,0xff2408,2.6,0,.1,0,.3)
   let sightBias=0,framing=0,difficulty,window,stale,blockedUntil
   let angle,enemy,cam,health,hp,wins,phase,timer,guard,evade,cooldown,attack,impact,roundTime
   const flash=glow(scene,0xffbc64,.62,0,0,0)
   const shock=ring(scene,cold,1,.022,0,.14,0)
   shock.rotation.x=-Math.PI/2
   let radiusShift=0,idle=0,reel=0,brace=0,braced=0,wary=0,eager=0,tallNow=0
   const knuckles=player.getObjectByName('LeadContact')
   const contact=new T.Vector3()
   // Contact separation: a fist stops on the front of the chest it hits. `sunk` measures how far a glove
   // has passed that surface, and the two bodies are slid apart by that much.
   const rivalTip=rival.getObjectByName('LeadContact'),tideChest=player.getObjectByName('Chest')
   const probe=new T.Vector3(),inside=new T.Vector3(),tideGlove=player.getObjectByName('LeadGlove')
   const guardAt=new T.Vector3(),tideRear=player.getObjectByName('RearGlove')
   function sunk(tip,body,front,scale){
     body.updateWorldMatrix(true,false)
     body.worldToLocal(inside.copy(tip.getWorldPosition(probe)))
     if(Math.abs(inside.x)>.36||inside.y<0||inside.y>.95||inside.z<-.3)return 0
     return Math.max(0,front-inside.z)*scale
   }
   // A comic impact star bursts behind the struck body from the lens: its points fan out around the silhouette
   // and the body itself stays in plain view.
   const star=(points,inner)=>{
     const shape=new T.BufferGeometry(),at=[]
     for(let i=0;i<points*2;i++){
       const a0=i*Math.PI/points,a1=(i+1)*Math.PI/points,r0=i%2?inner:1,r1=i%2?1:inner
       at.push(0,0,0,Math.cos(a0)*r0,Math.sin(a0)*r0,0,Math.cos(a1)*r1,Math.sin(a1)*r1,0)
     }
     shape.setAttribute('position',new T.Float32BufferAttribute(at,3))
     return shape
   }
   const pow=new T.Group()
   pow.name='ImpactBurst';pow.visible=false
   scene.add(pow)
   const powInk=[0x3a1620,0xfff3c9,0xffffff].map((color,i)=>{
     const ink=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide})
     const part=mesh(pow,star(i===2?7:9,i===2?.5:.56),ink,0,0,0)
     part.scale.setScalar([1.2,1,.52][i]);part.rotation.z=i*.4;part.renderOrder=30+i
     part.layers.set(1)
     return ink
   })
   let powTime=0,powSize=1,powTurn=0
   function smack(at,color,size){
     // It also leans to the far side of whoever was struck, so the gap between the fighters, where the fists are, stays open.
     const far=at.distanceToSquared(rival.position)<at.distanceToSquared(player.position)?.3:-.3
     pow.position.copy(at).addScaledVector(towardLens.subVectors(camera.position,at).normalize(),-.6).addScaledVector(face,far);powInk[2].color.setHex(color)
     powTime=.12;powSize=size*1.35;powTurn+=2.4
   }
   // Soft contact shadows tie both fighters to the mirror floor: one under the body and one under each boot.
   const soft=flash.material.map
   // The blot has a solid core, unlike the glow sprite, so a boot leaves a dark footprint and not a faint haze.
   const blotPixels=new Uint8Array(64*64*4)
   for(let i=0;i<4096;i++){
     const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
     blotPixels.set([255,255,255,Math.round(255*T.MathUtils.smoothstep(1-r,0,.62))],4*i)
   }
   const blotMap=new T.DataTexture(blotPixels,64,64)
   blotMap.magFilter=blotMap.minFilter=T.LinearFilter;blotMap.needsUpdate=true
   const shade=new T.MeshBasicMaterial({color:0x0a0308,map:blotMap,transparent:true,opacity:.78,depthWrite:false})
   const blot=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
   const shadows=[player,rival].map(fighter=>({
     fighter,feet:['LeadFoot','RearFoot'].map(name=>fighter.getObjectByName(name)),
     pads:[1.9,.78,.78].map(size=>{
       const pad=mesh(scene,blot,shade,0,.018,0)
       pad.scale.set(size,1,size);pad.name='ContactShadow';pad.layers.set(1);pad.renderOrder=3
       return pad
     })
   }))
   // Sparks and floor dust for heavy contact, from one small pool.
   const moteCount=140,moteAt=new Float32Array(moteCount*3).fill(-99),moteTint=new Float32Array(moteCount*3)
   const moteSpeed=new Float32Array(moteCount*3),moteLife=new Float32Array(moteCount),moteInk=new T.Color()
   const moteShape=new T.BufferGeometry()
   moteShape.setAttribute('position',new T.BufferAttribute(moteAt,3))
   moteShape.setAttribute('color',new T.BufferAttribute(moteTint,3))
   const motes=new T.Points(moteShape,new T.PointsMaterial({size:.13,map:soft,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
   motes.frustumCulled=false;motes.name='ImpactMotes'
   scene.add(motes)
   let moteNext=0
   function spray(at,color,count,speed,rise,low=false){
     moteInk.setHex(color)
     for(let n=0;n<count;n++){
       const i=3*(moteNext++%moteCount),a=moteNext*2.399,u=.35+.65*((moteNext*.618)%1)
       moteAt[i]=at.x;moteAt[i+1]=low?.06:at.y;moteAt[i+2]=at.z
       moteSpeed[i]=Math.cos(a)*speed*u;moteSpeed[i+1]=rise*(.3+((moteNext*.37)%1));moteSpeed[i+2]=Math.sin(a)*speed*u
       moteTint[i]=moteInk.r;moteTint[i+1]=moteInk.g;moteTint[i+2]=moteInk.b
       moteLife[i/3]=.3+.4*((moteNext*.83)%1)
     }
   }
   // Bespoke effects, all pooled and built once: glove trails, impact rings, a hex guard plate, dodge smears
   // and a pool of the tell colour on the floor.
   const additive=color=>new T.MeshBasicMaterial({color,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})
   const trailN=12
   function ribbon(color){
     const at=new Float32Array(trailN*6),tone=new Float32Array(trailN*6),order=[]
     for(let i=0;i<trailN;i++){
       tone.fill((1-i/(trailN-1))**1.6,i*6,i*6+6)
       if(i<trailN-1)order.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2)
     }
     const shape=new T.BufferGeometry()
     shape.setAttribute('position',new T.BufferAttribute(at,3))
     shape.setAttribute('color',new T.BufferAttribute(tone,3))
     shape.setIndex(order)
     const ink=additive(color)
     ink.vertexColors=true
     const strip=new T.Mesh(shape,ink)
     strip.frustumCulled=false;strip.visible=false;strip.name='GloveTrail';strip.layers.set(1)
     scene.add(strip)
     return {at,shape,ink,strip,past:new Float32Array(trailN*3),live:0}
   }
   const trails=[ribbon(0x52ffed),ribbon(0xff2206)]
   function sweep(trail,at,on,width,dt){
     const {past,at:out}=trail
     past.copyWithin(3,0,(trailN-1)*3)
     past[0]=at.x;past[1]=at.y;past[2]=at.z
     trail.live=on?1:trail.live-dt*5
     trail.strip.visible=trail.live>0
     if(!trail.strip.visible)return
     for(let i=0;i<trailN;i++){
       const k=3*i,j=6*i,half=width*(1-i/trailN)
       out[j]=out[j+3]=past[k];out[j+2]=out[j+5]=past[k+2]
       out[j+1]=past[k+1]+half;out[j+4]=past[k+1]-half
     }
     trail.shape.attributes.position.needsUpdate=true
     trail.ink.opacity=.85*trail.live
   }
   const hoop=new T.RingGeometry(.9,1,48),floorHoop=new T.RingGeometry(.955,1,64)
   const pulses=Array.from({length:6},()=>{
     const ink=additive(0xffffff),part=mesh(scene,hoop,ink,0,0,0)
     part.visible=false;part.name='ImpactRing';part.layers.set(1);part.renderOrder=28
     return {part,ink,age:1,size:1,rate:5,flat:false}
   })
   let pulseNext=0
   function pulse(at,color,size,rate=5,flat=false){
     const ring=pulses[pulseNext++%pulses.length]
     ring.part.position.copy(at);ring.ink.color.setHex(color)
     // Upright rings open behind the bodies, like the star.
     if(!flat)ring.part.position.addScaledVector(towardLens.subVectors(camera.position,at).normalize(),-.62)
     if(flat){ring.part.position.y=.04;ring.part.rotation.set(-Math.PI/2,0,0)}
     ring.part.geometry=flat?floorHoop:hoop
     ring.age=0;ring.size=size;ring.rate=rate;ring.flat=flat
   }
   // The blow itself: a fan of tapered sparks thrown back from the point of contact into the gap between the
   // fighters, toward whoever struck. It lasts a seventh of a second and never lies over the struck body.
   const fanShape=new T.BufferGeometry()
   {
     const at=[]
     for(let i=0;i<7;i++){
       const a=(i-3)*.34,len=i%2?.58:1,w=.075
       at.push(Math.cos(a-w)*.16,Math.sin(a-w)*.16,0,Math.cos(a)*len,Math.sin(a)*len,0,Math.cos(a+w)*.16,Math.sin(a+w)*.16,0)
     }
     fanShape.setAttribute('position',new T.Float32BufferAttribute(at,3))
   }
   const fanInk=additive(0xffffff),fan=mesh(scene,fanShape,fanInk,0,0,0)
   fan.visible=false;fan.name='ImpactFan';fan.layers.set(1);fan.frustumCulled=false
   const fanDir=new T.Vector3(),lensRight=new T.Vector3(),lensUp=new T.Vector3()
   let fanTime=0,fanSize=1
   function fanOut(at,color,size,sign){
     fan.position.copy(at).addScaledVector(face,sign*.1);fanDir.copy(face).multiplyScalar(sign)
     fanInk.color.setHex(color);fanTime=.14;fanSize=size
   }
   function flashLight(at,color,power){strobe.position.copy(at);strobe.color.setHex(color);strobe.intensity=power}
   // A block raises a hex plate on Tide's guard, facing the blow.
   const plateGuard=new T.Group()
   plateGuard.name='GuardPlate';plateGuard.visible=false
   scene.add(plateGuard)
   const plateInk=[additive(0x9ff4ff),additive(0x2fd6ff)]
   mesh(plateGuard,new T.RingGeometry(.5,.58,6),plateInk[0],0,0,0).layers.set(1)
   mesh(plateGuard,new T.CircleGeometry(.5,6),plateInk[1],0,0,0).layers.set(1)
   mesh(plateGuard,new T.RingGeometry(.24,.27,6),plateInk[0],0,0,.01).layers.set(1)
   // A dodge leaves three smears from where Tide stood to where he is.
   const smearInk=additive(0x7fefff)
   const smears=[-.2,0,.2].map(offset=>{
     const part=box(scene,smearInk,0,.03,0,1,1,1)
     part.userData.offset=offset
     part.visible=false;part.name='DodgeSmear';part.layers.set(1)
     return part
   })
   const smearFrom=new T.Vector3()
   let smearTime=0,dodging=false
   const poolInk=new T.MeshBasicMaterial({color:0xff2206,map:soft,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false})
   const pool=mesh(scene,blot,poolInk,0,.009,0)
   pool.scale.set(3.4,1,3.4);pool.name='TellPool';pool.layers.set(1);pool.renderOrder=1
   // The key light's own pool on the black mirror: without it a cast shadow has nothing to darken.
   const keyPool=mesh(scene,blot,new T.MeshBasicMaterial({color:0xff9c6e,map:soft,transparent:true,opacity:.42,blending:T.AdditiveBlending,depthWrite:false}),0,.008,0)
   keyPool.scale.set(11,1,11);keyPool.name='KeyPool';keyPool.layers.set(1);keyPool.renderOrder=1
   const tellTint={L:0xff2206,H:0xffa018,G:0xb05cff}
   // Animation layer over the shared rig: damped springs for hit reactions, squash and stretch about the feet,
   // and arms that can be re-seated after the pose so a glove can lag, pump or stop on a surface.
   const spring=()=>({x:0,v:0})
   const swayA=spring(),swayB=spring(),squashA=spring(),squashB=spring(),rattle=spring(),pullA=spring()
   function settleSpring(s,dt,stiff=150,damp=13){
     for(let left=dt;left>1e-6;left-=1/90){
       const h=Math.min(left,1/90)
       s.v+=(-stiff*s.x-damp*s.v)*h;s.x+=s.v*h
     }
   }
   const UP=new T.Vector3(0,1,0)
   const armOf=(rig,sign,side)=>({rig,side,shoulder:rig.getObjectByName(sign+'Shoulder'),elbow:rig.getObjectByName(sign+'Elbow'),
     fist:rig.getObjectByName(sign+'Glove'),upper:rig.getObjectByName(sign+'Arm'),lower:rig.getObjectByName(sign+'Forearm'),tip:rig.getObjectByName(sign+'Contact')})
   const arms={tide:[armOf(player,'Lead',1),armOf(player,'Rear',-1)],rival:[armOf(rival,'Lead',1),armOf(rival,'Rear',-1)]}
   const was=new T.Vector3(),now=new T.Vector3(),span=new T.Vector3(),pole=new T.Vector3(),turn=new T.Quaternion()
   const link=(part,a,b)=>{
     span.subVectors(b,a)
     part.position.copy(a);part.scale.y=span.length()
     part.quaternion.setFromUnitVectors(UP,span.normalize())
   }
   // Move a fist in rig space and re-solve the elbow, both links and the wrist exactly as the rig does.
   function reseat(arm,x,y,z){
     const {shoulder,elbow,fist,upper,lower,side}=arm
     was.subVectors(fist.position,elbow.position).normalize()
     fist.position.set(x,y,z)
     now.subVectors(fist.position,shoulder.position)
     const reach=Math.min(now.length(),.777)
     now.normalize()
     fist.position.copy(shoulder.position).addScaledVector(now,reach)
     pole.set(side*.51,-1,-.5)
     pole.addScaledVector(now,-pole.dot(now)).normalize()
     elbow.position.copy(shoulder.position).lerp(fist.position,.5).addScaledVector(pole,Math.sqrt(Math.max(0,.389*.389-reach*reach*.25)))
     link(upper,shoulder.position,elbow.position);link(lower,elbow.position,fist.position)
     now.subVectors(fist.position,elbow.position).normalize()
     fist.quaternion.premultiply(turn.setFromUnitVectors(was,now))
   }
   // The same for a boot: slide it along the rig's own facing and re-solve the knee and both leg links.
   const legOf=(rig,sign,side)=>({side,chest:rig.getObjectByName('Chest'),foot:rig.getObjectByName(sign+'Foot'),knee:rig.getObjectByName(sign+'Knee'),
     thigh:rig.getObjectByName(sign+'Thigh'),shin:rig.getObjectByName(sign+'Shin')})
   const legs=[legOf(player,'Lead',1),legOf(player,'Rear',-1),legOf(rival,'Lead',1),legOf(rival,'Rear',-1)]
   const hipAt=new T.Vector3(),ankleAt=new T.Vector3()
   function restep(leg,dz){
     const {side,chest,foot,knee,thigh,shin}=leg
     foot.position.z+=dz
     hipAt.set(side*.135,0,0).applyMatrix4(chest.matrix)
     ankleAt.set(0,.081,-.055).applyQuaternion(foot.quaternion).add(foot.position)
     now.subVectors(ankleAt,hipAt)
     const reach=Math.min(now.length(),.959)
     now.normalize()
     ankleAt.copy(hipAt).addScaledVector(now,reach)
     pole.set(side*.28,0,1)
     pole.addScaledVector(now,-pole.dot(now)).normalize()
     knee.position.copy(hipAt).lerp(ankleAt,.5).addScaledVector(pole,Math.sqrt(Math.max(0,.2304-reach*reach*.25)))
     link(thigh,hipAt,knee.position);link(shin,knee.position,ankleAt)
   }
   // Geometric contact: the torso is a box in the chest's own space. If a glove tip is inside it after both rigs are
   // posed, the arm is drawn back along the shoulder-to-tip line until the tip rests just outside the surface.
   const torso={x:.36,low:0,high:.95,back:-.3}
   // Read-only count of corrections, for the contact audit.
   const tally=scene.userData.contact={pulls:0,yields:0}
   const tipAt=new T.Vector3(),baseAt=new T.Vector3(),tipIn=new T.Vector3(),baseIn=new T.Vector3()
   function rest(arm,body,front){
     for(let pass=0;pass<6;pass++){
       arm.tip.getWorldPosition(tipAt)
       body.worldToLocal(tipIn.copy(tipAt))
       if(Math.abs(tipIn.x)>=torso.x||tipIn.y<=torso.low||tipIn.y>=torso.high||tipIn.z<=torso.back||tipIn.z>=front)return
       body.worldToLocal(baseIn.copy(arm.shoulder.getWorldPosition(baseAt)))
       let enter=0
       if(baseIn.x<-torso.x)enter=Math.max(enter,(-torso.x-baseIn.x)/(tipIn.x-baseIn.x))
       else if(baseIn.x>torso.x)enter=Math.max(enter,(torso.x-baseIn.x)/(tipIn.x-baseIn.x))
       if(baseIn.y<torso.low)enter=Math.max(enter,(torso.low-baseIn.y)/(tipIn.y-baseIn.y))
       else if(baseIn.y>torso.high)enter=Math.max(enter,(torso.high-baseIn.y)/(tipIn.y-baseIn.y))
       if(baseIn.z<torso.back)enter=Math.max(enter,(torso.back-baseIn.z)/(tipIn.z-baseIn.z))
       else if(baseIn.z>front)enter=Math.max(enter,(front-baseIn.z)/(tipIn.z-baseIn.z))
       if(enter<=0)return
       tally.pulls++
       baseAt.lerp(tipAt,Math.max(0,enter-.03-.02*pass))
       arm.rig.worldToLocal(baseAt);arm.rig.worldToLocal(tipAt)
       const at=arm.fist.position
       reseat(arm,at.x+baseAt.x-tipAt.x,at.y+baseAt.y-tipAt.y,at.z+baseAt.z-tipAt.z)
     }
   }
   // Gloves are spheres about the wrist joint, forearms a smaller sphere halfway to the elbow. The yielding arm
   // backs off along its own line until its glove only touches the other fighter's glove or forearm.
   const gloveSize=.15,otherAt=new T.Vector3()
   function retreat(c,u,o,reach){
     const dx=c.x-o.x,dy=c.y-o.y,dz=c.z-o.z,gap=dx*dx+dy*dy+dz*dz
     if(gap>=reach*reach)return 0
     const along=dx*u.x+dy*u.y+dz*u.z
     return -along+Math.sqrt(Math.max(0,along*along-(gap-reach*reach)))
   }
   // A glove is longer than it is round: the wrist ball and a second ball at the knuckles are both kept clear.
   const knuckleAt=new T.Vector3(),theirKnuckle=new T.Vector3()
   function giveWay(arm,size,other,otherSize){
     for(let pass=0;pass<4;pass++){
       arm.fist.getWorldPosition(tipAt);arm.shoulder.getWorldPosition(baseAt)
       arm.tip.getWorldPosition(knuckleAt).lerp(tipAt,.45)
       baseAt.sub(tipAt)
       const room=baseAt.length()
       baseAt.normalize()
       let need=0
       for(const their of other){
         their.fist.getWorldPosition(otherAt)
         their.tip.getWorldPosition(theirKnuckle).lerp(otherAt,.45)
         their.elbow.getWorldPosition(tipIn).lerp(otherAt,.5)
         need=Math.max(need,retreat(tipAt,baseAt,otherAt,size+otherSize),retreat(tipAt,baseAt,tipIn,size+otherSize*.68),
           retreat(tipAt,baseAt,theirKnuckle,size+otherSize*.87),retreat(knuckleAt,baseAt,otherAt,size*.87+otherSize),
           retreat(knuckleAt,baseAt,theirKnuckle,(size+otherSize)*.87),retreat(knuckleAt,baseAt,tipIn,size*.87+otherSize*.68))
       }
       if(need<=0)return
       tally.yields++
       tipAt.addScaledVector(baseAt,Math.min(need+.006,Math.max(0,room-.22)))
       arm.rig.worldToLocal(tipAt)
       reseat(arm,tipAt.x,tipAt.y,tipAt.z)
     }
   }
   let lastPhase='',lastRage=false,lastPerfects=0,lastHeals=0,cheer=0,coil=0,lastReach=0
   const kit=Object.values(outfits),plateAt=new T.Vector3(),face=new T.Vector3()
   let stopTime=0,shove=0,stagger=0,blockFlash=0,deflect=0,event=''
   flash.name='KnuckleFlash'
   const towardLens=new T.Vector3()
   let dodgeDirection,recoil,connected
   let pending,stepA,stepB,motionA,motionB
   let repaired
   let cycle,energy,combo,flare,shockTime,score
   // Ladder state.
   let ladder,act,foe,book,string,si,type,shown,feint,spoiled,interrupt,jabbed,raging,broken,tough,limit
   let grit,chain,allPerfect,openPerfect,life,kick,haloTime,debrisTime,notice,noticeUntil,struck,lastFail
   let counters,perfects,maxChain,maxCombo,damage,hits,bursts,finishers,heals,armorBreaks,flawless
   const sparks=new T.Group()
   scene.add(sparks)
   for(let i=0;i<18;i++){
     const a=2*Math.PI*i/18
     const streak=box(sparks,i%2?amber:cold,Math.cos(a),Math.sin(a),Math.sin(4*a)*.31,.34,.018,.018)
     streak.rotation.z=a
   }
   weld(sparks)
   // A perfect counter rings the point of contact. Chain pips circle Tide's feet.
   const haloInk=new T.MeshBasicMaterial({color:0xfff3c9,transparent:true,depthWrite:false})
   const halo=ring(scene,haloInk,.3,.018,0,0,0)
   halo.name='PerfectHalo'
   const pip=new T.SphereGeometry(.04,10,8)
   const pips=Array.from({length:8},()=>mesh(scene,pip,cold,0,0,0))
   const cells=[0,1].map(()=>mesh(scene,pip,amber,0,0,0))
   pips.forEach(p=>p.name='ChainPip');cells.forEach(c=>c.name='EnergyCell')
   const origin=new T.Vector3(),shoulder=new T.Vector3()
   const debris=Array.from({length:16},(_,i)=>{
     const shard=box(scene,i%3?slab:gilt2,0,0,0,.09,.05,.12)
     shard.name='Debris';shard.visible=false
     return shard
   })
   function scatter(source,power=1){
     source.getWorldPosition(origin);origin.y+=1.2
     debrisTime=.95
     debris.forEach((shard,i)=>{
       const a=i*2.399
       shard.userData.v=[Math.cos(a)*(1.3+i%4*.55)*power,2.2+i%3*.9,Math.sin(a)*(1.3+i%4*.55)*power]
       shard.position.copy(origin)
     })
   }
   const say=(text,seconds=1.2)=>{notice=text;noticeUntil=life+seconds}
   const gain=points=>{score+=Math.round(points*(1+.25*chain))}
   // The rivals share one rig. Wash its own copies of the armour so Tide keeps his colours,
   // and repeat after the sculpted kit replaces the placeholder shells.
   // Each rival is painted in its own scheme: armour, plate, trim, under-suit, steel, pale and glow. The sculpted kit
   // names its materials; the procedural limbs are matched by their stock colours. Far-side limbs are painted a
   // step darker, as a cel painter would, so an arm in front of the body or a leg behind a leg stays readable.
   const roles={Oxblood:0,Brass:1,Honey:2,Carbon:3,Titanium:4,Ceramic:5,Warning:6}
   const warmth=new T.Color(0xffd9a0),plateTone=new T.Color()
   const stock={[0xcf1926]:1,[0xd48726]:2,[0x171921]:3,[0x8596aa]:4}
   let washedAt=0
   function paint(){
     washedAt=life
     rival.traverse(part=>{
       if(!part.isMesh||!part.material.color||part.userData.keep||part.parent.name.startsWith('Outfit'))return
       if(!part.userData.base){
         const source=part.material
         part.userData.role=source.isMeshBasicMaterial?6:roles[source.name]??stock[source.color.getHex()]??4
         part.material=source.clone()
         part.userData.base=part.material.color.clone()
         part.userData.sheen=[part.material.metalness,part.material.roughness]
         let depth=1,lead=false
         for(let node=part;node&&node!==rival;node=node.parent){
           if(node.name.startsWith('Rear'))depth=.56
           if(node.name.endsWith('Glove'))lead=true
         }
         part.userData.depth=depth;part.userData.lead=lead
         if(part.material.isMeshStandardMaterial){
           part.material.onBeforeCompile=edge
           part.material.customProgramCacheKey=()=>'rival-rim'
         }
       }
       const role=part.userData.role,ink=part.material
       ink.color.setHex(foe.tones[role])
       if(ink.isMeshBasicMaterial){ink.color.multiplyScalar(3.2);return}
       // The eye is led by value: gloves keep the full trim and a warm lift, while trim, steel and pale parts
       // elsewhere are pulled toward the plate colour so spikes and panels stop competing with head and fists.
       if(part.userData.lead)ink.color.lerp(warmth,.12).multiplyScalar(1.12)
       else if(role===2||role===4||role===5)ink.color.lerp(plateTone.setHex(foe.tones[1]),.42)
       ink.color.multiplyScalar(part.userData.depth)
       if(ink.transparent){ink.transparent=false;ink.opacity=1;ink.depthWrite=true;ink.needsUpdate=true}
       // The arena lights are all warm, so each plate carries a little of its own colour; lamps burn in the glow tone.
       if(role===6){ink.emissive.setHex(foe.tones[6]);ink.emissiveIntensity=foe===roster.core?2.2:4}
       else{ink.emissive.copy(ink.color);ink.emissiveIntensity=(role===2?.45:role===3?.12:.28)*(.6+Math.min(.3,foe.lift))}
       // Polished armour mirrors the red sky. Duller plate keeps each rival's own colour.
       if(part.userData.sheen[0]>=0){
         ink.metalness=part.userData.sheen[0]*foe.metal
         ink.roughness=T.MathUtils.lerp(.72,part.userData.sheen[1],foe.metal)
       }
     })
   }
   // Tide's sculpted kit also arrives late. Give each of his own armour pieces the rim once.
   function trim(){
     player.traverse(part=>{
       if(!part.isMesh||part.userData.rimmed||!part.material.isMeshStandardMaterial)return
       part.userData.rimmed=true
       let lead=false
       for(let node=part;node&&node!==player;node=node.parent)if(node.name.endsWith('Glove'))lead=true
       const kind=part.material.name
       part.material=part.material.clone()
       // Tide's feathers and panels step back a little; his gloves and visor keep the brightest values.
       if(lead)part.material.color.lerp(warmth,.1)
       else if(kind==='Ceramic')part.material.color.multiplyScalar(.74)
       else if(kind==='Honey'||kind==='Brass')part.material.color.multiplyScalar(.6)
       else if(kind==='Ultramarine')part.material.color.multiplyScalar(.86)
       part.material.onBeforeCompile=edgeTide
       part.material.customProgramCacheKey=()=>'rival-rim'
     })
   }
   function dress(){
     outfits.wisp.visible=foe===roster.wisp
     outfits.anvil.visible=foe===roster.anvil
     outfits.plate.visible=foe===roster.anvil&&!broken
     outfits.kiln.visible=foe===roster.kiln||foe===roster.core
     outfits.core.visible=foe===roster.core
     rival.scale.setScalar(foe.scale)
     joints.forEach((pair,kind)=>{for(const part of pair)part.scale.copy(part.userData.rest).multiplyScalar(foe.limb[kind])})
     lampInk.color.setHex(foe.tones[6]).multiplyScalar(1.1);barInk.color.setHex(foe.tones[6]).multiplyScalar(2.8)
     if(headGlow)headGlow.material.color.setHex(foe.tones[6])
     rimTint.value.setHex(foe.rim);rimGain.value=foe.glint
     backlight.material.color.setHex(foe.rim)
     aura.material.color.setHex(foe.color)
     meters[1].tagInk.map=names[ladder[act]]
     paint()
   }
   function actReset(){
     foe=roster[ladder[act]]
     book=moves[difficulty][ladder[act]]
     const keep=ladder[act]==='core'
     framing=stale=blockedUntil=0
     dodgeDirection=recoil=0;pending=connected=false
     repaired=0;cycle=combo=flare=shockTime=0
     stopTime=shove=stagger=blockFlash=deflect=powTime=0;event=''
     if(!keep){
       stepA=stepB=motionA=motionB=0;radiusShift=0
       angle=cam=sightBias=0;enemy=.59;guard=-.22;evade=cooldown=attack=impact=0
     }
     hp=foe.hp||100;tough=foe.tough*grit;raging=broken=false
     phase='approach';timer=keep?.9:.55;roundTime=0;struck=false
     string=['L'];si=0;type=shown='L';feint=spoiled=jabbed=false;interrupt=-1;lastFail=''
     dress()
   }
   function reset(){
     difficulty=modeIndex(api.mode)
     window=[.55,.40,.29][difficulty]
     ladder=ladders[difficulty]
     limit=[75,60,60][difficulty]
     grit=[.5,.55,.7][difficulty]
     score=wins=act=energy=chain=life=kick=haloTime=debrisTime=noticeUntil=0;notice=''
     reel=brace=braced=wary=eager=0
     counters=perfects=maxChain=maxCombo=damage=hits=bursts=finishers=heals=armorBreaks=flawless=0
     health=100
     for(const shard of debris)shard.visible=false
     moteAt.fill(-99);moteLife.fill(0);moteShape.attributes.position.needsUpdate=true
     pow.visible=fan.visible=false;fanTime=0
     for(const s of [swayA,swayB,squashA,squashB,rattle,pullA])s.x=s.v=0
     for(const ring of pulses){ring.age=1;ring.part.visible=false}
     for(const trail of trails){trail.live=0;trail.strip.visible=false}
     for(const part of smears)part.visible=false
     plateGuard.visible=false;strobe.intensity=tellLight.intensity=0;poolInk.opacity=0
     smearTime=cheer=coil=0;dodging=false;lastPhase='';lastRage=false;lastPerfects=lastHeals=0;lastReach=0
     actReset()
     say('第 1 戰 · '+foe.tag+' '+foe.name,1.1)
   }
   reset()

   const range = () => Math.hypot(wrap(enemy-angle),radiusShift/radius)
   function beginStrike(carry,first){
     const code=string[si]
     shown=code[0];type=code.at(-1);feint=code.length>1
     phase='windup';spoiled=false;interrupt=-1
     const base=first?kinds[shown].first+foe.tempo-(cycle%3)*.035+[.26,0,-.07][difficulty]-(raging?.08:0)
       :window+[.2,.17,.15][difficulty]+foe.gap
     timer=base+(feint?.24:0)+carry
     api.sound?.(shown==='H'?'heavy':shown==='G'?'strain':'light')
   }
   function strikeBack(amount){
     hp=Math.max(0,hp-amount);flare=.16;kick=Math.max(kick,amount/40)
   }
   function press(action){
     if(phase==='round')return
     if(action==='parry'&&phase==='open'&&energy&&health<100){
       repaired=Math.min(18,100-health)
       health+=repaired;energy--;heals++;phase='recover';timer=.62;shockTime=.52
       api.sound?.('heal')
       return
     }
     if(action==='burst'&&blocked(api,'burst',{low:energy<2}))return
     if(action==='parry'&&blocked(api,'parry',{recover:guard>-.22,evading:evade>0}))return
     if(action==='dodge'&&blocked(api,'dodge',{cool:cooldown>0,guarding:guard>0}))return
     if(action==='hit'&&blocked(api,'hit',{cool:cooldown>0}))return
     if(action==='burst'){
       const chained=phase==='open'?combo:0
       energy=0;shockTime=.52;pending=false;connected=true;attack=.26;cooldown=.36;bursts++
       if(foe.armor&&!broken){
         broken=true;tough=.42*grit;armorBreaks++;scatter(rival);dress()
         say('破甲 · 弱點全開',1.8);api.sound?.('shell')
       }
       strikeBack(Math.round(80*foe.tough)+chained*3);kick=1
       if(hp<=0)finishers++
       phase='open';timer=.947;combo=0;gain(1200+300*chained+(hp<=0?1000:0))
       event='burst'
       api.sound?.('burst')
     }
     if(action==='hit'){
       // One third of a second rounds to the same cadence at 30, 60 and 120 Hz.
       cooldown=.33;attack=.30;connected=false;api.sound?.('swing',-.4)
       pending=true;jabbed=false
       if(phase==='windup'&&shown==='G'&&type==='G'){
         // A jab inside the closing ring stuffs the grab. Any earlier and it is read.
         if(timer<=window&&range()<.6&&!spoiled){interrupt=timer;jabbed=true}
         else if(timer>window){spoiled=true;api.feedback?.('太早出拳 · 被看穿',.5,false)}
       }
     }
     if(action==='parry'){guard=window;api.sound?.('guard')}
     if(action==='dodge'){
       evade=window;cooldown=Math.max(.44,window+.06)
       dodgeDirection=-Math.sign(wrap(enemy-angle)||1)
       api.sound?.('dash',-dodgeDirection*.7)
     }
   }
   function settle(){
     const won=hp<health
     if(!won){
       api.finish('挑戰結束','止步第 '+(act+1)+' 戰 · '+foe.name+' 剩 '+hp+'% · '+score+' 分',score,false,facts(false))
       return
     }
     wins++
     score+=health*5+Math.max(0,Math.ceil(limit-roundTime))*10
     if(!struck){flawless++;score+=500}
     if(hp<=0){scatter(rival,1.4);api.sound?.('kill')}
     if(act===ladder.length-1){
       api.finish('擂台之王',wins+' 戰全勝 · 完美反制 '+perfects+' · 最高連段 '+maxCombo+' · '+score+' 分',score,true,facts(true))
     }else{
       phase='round';timer=2.4;pending=false;api.sound?.('round')
       const next=roster[ladder[act+1]]
       say(ladder[act+1]==='core'?'KILN 熔核再啟動':'擊倒 '+foe.name.split(' ')[1]+' · 下一戰 '+next.tag+' '+next.name.split(' ')[1],2.4)
     }
   }
   const facts=won=>({acts:wins,fights:ladder.length,counters,perfects,maxChain,maxCombo,damage,hits,bursts,finishers,heals,
     armorBreaks,flawless,health:Math.max(0,health),perfect:won&&damage===0,time:Math.round(life*10)/10})
   function update(dt,active,held){
     const lastA=angle,lastB=enemy,lastShift=radiusShift
     let landed=false
     if(active){
       life+=dt;kick*=Math.exp(-dt*7);haloTime-=dt;debrisTime-=dt
       if(life-washedAt>.5){paint();trim()}
       if(phase==='round'){
         if((timer-=dt)<=0){
           act++
           const keep=ladder[act]==='core'
           if(!keep)health=Math.min(100,health+[100,50,30][difficulty])
           actReset()
           if(keep){raging=true;api.sound?.('boost')}
           say('第 '+(act+1)+' 戰 · '+foe.tag+' '+foe.name,1.1)
         }
       }else{
         roundTime+=dt;flare-=dt;shockTime-=dt
         // Integrate the same angular distance at every frame rate.
         const slide=t=>T.MathUtils.smoothstep(window-t,0,.15)
         angle+=dodgeDirection*.32*(slide(evade-dt)-slide(evade))
         cooldown-=dt;evade-=dt;recoil-=dt;guard-=dt;attack-=dt;impact-=dt;timer-=dt
         // Carry the overshoot into the next timer so long fights do not drift with frame rate.
         const carry=timer> -dt-1e-9?Math.min(0,timer):0
         if(phase==='recover'&&timer<=0){phase='approach';timer=.38+carry}
         if(phase==='open'&&held.has('hit')&&cooldown<=0)press('hit')
         const depth=held.has('parry') ? .94:held.has('hit')?-.72:0
         radiusShift+=(depth-radiusShift)*(1-Math.exp(-dt*10))
         if(pending&&attack<=.20+1e-7){
           pending=false
           const vulnerable=phase==='open'
           if(jabbed){
             jabbed=false;flare=.16;landed=connected=true;event='jab'
             api.sound?.('punch')
           }else if(!vulnerable&&range()<.54&&(stale>=2||foe.armor&&!broken)){
             // The rival learns a repeated jab. A successful defence breaks the guard.
             blockedUntil=roundTime+.46;event='deflect'
             api.sound?.('guard')
           }else if(range()<.54){
             if(!vulnerable)stale++
             combo=vulnerable?combo+1:0
             maxCombo=Math.max(maxCombo,combo)
             const inside=radiusShift<-.4
             const raw=(vulnerable?9+combo*2:4)+(vulnerable&&inside?3:0)
             const dealt=vulnerable?Math.max(1,Math.round(raw*tough*(foe.armor&&!broken&&inside?1.5:1))):raw
             strikeBack(dealt);gain(raw*5)
             landed=connected=true;event=vulnerable?'critical':'jab'
             api.sound?.(vulnerable?'critical':'punch')
           }else api.sound?.('miss')
         }
         angle+=(Number(held.has('right'))-Number(held.has('left')))*dt*1.35*(this.throttle||1)
         const delta=wrap(angle-enemy)
         if(phase==='approach'&&Math.abs(delta)>.31)enemy+=Math.sign(delta)*dt*foe.chase
         if(foe.rage&&!raging&&hp<=foe.rage&&hp>0){
           raging=true;cycle=0;book=moves[difficulty].rage
           say('KILN 暴走 · 連續技',2.4);api.sound?.('boost')
         }
         if(phase==='approach'&&timer<=0&&range()<.42){
           string=book[cycle++%book.length];si=0;allPerfect=true
           beginStrike(carry,true)
         }
         else if(phase==='windup'&&timer<=0){
           recoil=.21
           const reach=range()
           const counter=type==='H'?evade>0&&reach<.88:type==='L'?guard>0&&reach<=.56:interrupt>=0
           if(counter){
             if(type==='L')api.learn?.()
             event=type==='L'?'block':type==='H'?'slip':event
             stale=0;counters++
             const perfect=type==='G'?interrupt<=.11:(type==='H'?evade:guard)>=window-.11
             if(perfect){
               perfects++;chain=Math.min(8,chain+1);maxChain=Math.max(maxChain,chain);haloTime=.32
             }else allPerfect=false
             gain(perfect?370:150)
             if(type==='H'){dodgeDirection=0;enemy=angle+Math.sign(wrap(enemy-angle)||1)*.32}
             // A clean defence frees the guard at once so the next strike can be answered.
             guard=Math.min(guard,-.23);evade=Math.min(evade,0);cooldown=0
             if(si<string.length-1){
               si++;beginStrike(carry,false)
               api.sound?.(perfect?'perfect':'counter')
             }else{
               phase='open';combo=0;energy=Math.min(2,energy+1);openPerfect=perfect
               timer=[1.613,1.28,.947][difficulty]+(perfect?.333+foe.stun:0)+carry
               if(allPerfect&&string.length>1)gain(300)
               api.sound?.(perfect?'perfect':'parry')
             }
           }
           else{
             if(reach<=({L:.53,H:.81,G:.6})[type]&&evade<=0){
               const pain=Math.min(health,Math.round(foe.hurt[type]*[.5,.65,.9][difficulty]))
               health-=pain;damage+=pain;hits++;struck=true;chain=0
               impact=.3;kick=1;lastFail=kinds[type].fail;event='hurt';api.sound?.('damage')
             }
             phase='approach';timer=.82+carry
           }
         }else if(phase==='open'&&timer<=0){phase='approach';timer=.54+carry}
         if(feint&&shown!==type&&phase==='windup'&&timer<=window+.16){
           shown=type;api.sound?.(shown==='H'?'heavy':shown==='G'?'strain':'light')
         }
         if(hp<=0||health<=0||roundTime>=limit)settle()
       }
       const windup=phase==='windup'
       const ready=windup&&shown===type&&timer<=window-.04
       const count=string.length>1?(si+1)+'/'+string.length+' ':''
       const tell=life<noticeUntil&&!windup&&phase!=='open'?notice
         :phase==='recover'?'修復 +'+repaired
         :windup?(ready?kinds[type].now:count+kinds[shown].wait)
         :phase==='open'?(energy===2?'出拳 或 超載':combo?combo+' HIT · 出拳':health<100&&energy?'出拳 或 格擋修復':openPerfect?'完美反制 · 按住出拳':'破綻 · 按住出拳')
         :phase==='round'?'下一戰':impact>0?lastFail:blockedUntil>roundTime?(foe.armor&&!broken?'裝甲彈開，等破綻':'對手封拳，等反擊'):''
       const defended=type==='H'?evade>0:type==='L'?guard>0:interrupt>=0
       const prompt=ready&&!defended?kinds[type].key:phase==='open'?(energy===2?'burst':'hit'):''
       api.suggest?.(prompt)
       api.cue(tell,windup||phase==='open')
       api.stats('你 '+health+'%　對手 '+hp+'%　'+(act+1)+'/'+ladder.length+' 戰 '+Math.max(0,Math.ceil(limit-roundTime))+'s　'+(energy===2?'超載就緒':'能量 '+energy+'/2')+(chain?' 鏈×'+chain:''))
     }
     cam+=wrap(angle+wrap(enemy-angle)*.5-cam)*Math.min(1,dt*9)
     player.position.copy(position(angle,radius+radiusShift))
     rival.position.copy(position(enemy))
     const windup=phase==='windup',heavy=shown==='H',grab=shown==='G'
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
     // Squash and stretch about the feet: breathing, a crouch through the wind-up, a stretch on release.
     if(active){
       settleSpring(swayA,dt);settleSpring(swayB,dt);settleSpring(squashA,dt);settleSpring(squashB,dt)
       settleSpring(rattle,dt,220,11);settleSpring(pullA,dt,170,14)
       coil+=((windup?1:0)-coil)*Math.min(1,dt*7)
       cheer+=((phase==='round'&&hp<health?1:0)-cheer)*Math.min(1,dt*5)
     }
     // Tide's stance changes with what he is doing, so each beat has its own silhouette: tall and loose between
     // exchanges, sunk behind a high guard, weight back while reading a wind-up, weight forward over a lunging
     // lead foot when he strikes or has the rival open.
     if(active){
       const ease=Math.min(1,dt*11)
       braced+=((guard>0?1:0)-braced)*ease
       wary+=((windup&&guard<=0&&evade<=0?1:0)-wary)*ease
       eager+=((phase==='open'?1:0)-eager)*ease
     }
     const loose=Math.max(0,1-braced-wary-eager-punch)*(1-cheer)
     const breathA=Math.sin(life*2.1),breathB=Math.sin(life*1.7+1.3)
     const pressA=T.MathUtils.clamp(squashA.x-.007*breathA+.075*braced+.07*wary-.05*loose*(.6+.4*Math.sin(life*5.2))-.02*punch,-.12,.16)
     const pressB=T.MathUtils.clamp(squashB.x-.007*breathB+coil*(.04-.075*strike),-.12,.16)
     player.scale.set(-(1+pressA*.55),1-pressA,1+pressA*.55)
     rival.scale.set(foe.scale*(1+pressB*.55),foe.scale*(1-pressB),foe.scale*(1+pressB*.55))
     player.lookAt(rival.position);rival.lookAt(player.position)
     // Reserve space for both gloves. Close only the gap beyond full reach,
     // so a long-range miss stays visibly short of the opponent.
     // The resting stance is drawn wider than the rules measure it, and each lunge
     // closes that extra room again, so a landed blow still meets the body it hits.
     const gap=player.position.distanceTo(rival.position)
     const separation=Math.max(0,1.31-gap)*.5
     // Hit-stop: the contact pose is held a beat longer and the struck body is shoved back.
     if(active){stopTime-=dt;blockFlash-=dt;deflect-=dt;shove*=Math.exp(-dt*9);stagger*=Math.exp(-dt*9)}
     if(landed){stopTime=.07;shove=event==='critical'?.2:.11}
     const extension=landed||stopTime>0?1:punch
     const near=Math.max(gap,1.31),lunge=Math.max(0,near-1.32)
     // Tide holds his measured ground. The rival gives up the extra room.
     // A tall screen cannot afford the extra width, so the rest distance is drawn a little closer there.
     const room=Math.max(gap,stance-.22*tallNow)-near
     const bulk=(foe.scale-1)*1.2
     player.translateZ(-separation+extension*(Math.min(connected?.49:.13,lunge)+(connected?Math.max(0,room-bulk*.8):room*.3)))
     // A guarded blow stops on Tide's gloves instead of sliding through them,
     // and a rival caught open drops its hands so Tide's punches land on a clear chest.
     brace+=((guard>0&&!heavy?1:0)-brace)*Math.min(1,dt*12)
     reel+=((phase==='open'||phase==='round'?1:0)-reel)*Math.min(1,dt*20)
     rival.translateZ(-separation-room+strike*(1-extension)*(Math.min(heavy?1.24:.49,lunge)+Math.max(0,room-bulk)-.24*brace))
     // A beaten rival sags until the bell. The molten core rises again.
     const fallen=phase==='round'?smooth(2.4-timer,0,.7)*(ladder[act+1]==='core'?smooth(timer,.1,.9):1):0
     // Hips rise over straight legs when loose, sink behind a guard, and drive up and forward off the rear leg in a strike.
     const riseA=.15*loose-.1*braced-.05*wary+.05*extension+.07*eager*(1-extension)
     player.userData.pose(stepA,extension,guard>0?1:0,motionA,-Math.max(0,impact)*.62,evade>0?-.36:0,life,riseA)
     // Each rival carries itself differently between strikes.
     const manner=phase==='approach'||phase==='recover'?1-fallen:0
     idle+=(manner-idle)*Math.min(1,dt*8)
     const wild=raging?1.6:1
     // A rival caught open pulls its spent arm back as Tide's jab goes out, so the two gloves never share a line.
     const thrown=(grab&&windup?.3*strike:strike)*(phase==='open'?(1-extension)*(1-reel)*(1-reel):1)
     rival.userData.pose(stepB,thrown,(windup?(grab?1:.65):foe.high*idle)-1.7*reel,motionB,
       (windup?-.08:0)-.2*reel-Math.max(0,flare)*1.05-fallen*.62+foe.lean*idle,
       (windup&&heavy?.32*Math.min(1,timer*5):fallen*.3)+foe.sway*wild*idle*Math.sin(life*foe.rate*wild),life,
       (foe.high>.2?.13:foe.armor?.03:.09)*idle-.1*coil*(1-thrown)+.05*thrown-.05*reel)
     rival.position.y=-fallen*.2+foe.hop*idle*Math.abs(Math.sin(life*foe.rate))
     rival.translateZ(-shove);player.translateZ(-stagger)
     // Lean: a struck body rocks back on its heels and springs upright, a wind-up coils back and the blow
     // rocks forward, a beaten rival tips over. From here the bodies slide on the floor line, not their own axis.
     face.subVectors(rival.position,player.position).setY(0).normalize()
     player.rotateX(swayA.x-.05*cheer+.1*extension+.08*eager*(1-extension)-.09*braced-.13*wary-.03*loose)
     // Loose on his toes he shifts his weight from foot to foot; reading a wind-up he turns side-on behind the lead hand.
     player.rotateZ(.05*loose*Math.sin(life*2.6));player.rotateY(.22*wary*(1-extension))
     rival.rotateX(swayB.x+coil*(.14*strike-.12))
     rival.rotateZ(.22*fallen)
     for(const group of kit){group.rotation.z=rattle.x*.4;group.rotation.x=-swayB.x*.5}
     const frontB=foe.armor&&!broken?.3:.245
     let over=sunk(knuckles,chest,frontB,1.11*foe.scale)
     if(over>0){player.position.addScaledVector(face,-over*.6);rival.position.addScaledVector(face,over*.4)}
     over=sunk(rivalTip,tideChest,.23,1)
     if(over>0){rival.position.addScaledVector(face,over*.7);player.position.addScaledVector(face,-over*.3)}
     // A thrown glove stops on the front of Tide's raised guard. The rear glove never punches, so it marks
     // that surface in every pose. The rival gives the ground, and Tide's measured footing is left alone.
     if(thrown>0){
       player.worldToLocal(inside.copy(rivalTip.getWorldPosition(probe)))
       player.worldToLocal(guardAt.copy(tideRear.getWorldPosition(probe)))
       if(Math.abs(inside.x)<.45&&Math.abs(inside.y-guardAt.y)<.42){
         over=(guardAt.z+.2-inside.z)*smooth(thrown,0,.3)
         if(over>0)rival.position.addScaledVector(face,over)
       }
     }
     // Secondary arm motion, laid over the pose and faded out while a blow is in flight: breathing hands,
     // a recoil past the guard after each jab, the rival's coil, and Tide's raised fist over a beaten rival.
     if(lastReach>=.5&&extension<.5)pullA.v-=3
     lastReach=extension
     const calmA=1-extension,calmB=1-thrown
     let at=arms.tide[0].fist.position
     reseat(arms.tide[0],at.x-.12*cheer,at.y+.8*riseA+calmA*(.012*breathA+.5*cheer-.2*loose-.06*eager+.07*wary+.03*loose*Math.sin(life*5.2)),at.z+calmA*(.5*pullA.x-.2*cheer-.1*loose+.07*eager+.16*wary))
     at=arms.tide[1].fist.position
     // The rear hand chambers at the ribs behind a jab, hangs low when loose and cocks forward over an opening.
     reseat(arms.tide[1],at.x,at.y+.8*riseA+.012*Math.sin(life*2.1+1.1)+.08*cheer-.24*loose-.2*extension*(1-braced)+.03*eager-.1*wary,at.z-.2*extension*(1-braced)-.05*loose+.08*eager*(1-extension)-.12*wary)
     restep(legs[0],.17*extension+.12*eager*(1-extension)-.13*loose+.05*wary)
     restep(legs[1],-.12*braced-.17*wary+.09*loose-.16*extension)
     // The rival plants its rear foot to load a blow and steps through as it lands.
     restep(legs[2],.18*thrown-.08*coil*(1-thrown)+.04*reel)
     restep(legs[3],-.15*coil*(1-thrown)-.1*reel)
     at=arms.rival[0].fist.position
     // Caught open, both hands fall wide of the chest, so the blow that follows is seen to land on a clear target.
     // Each tell has its own shape: a jab is chambered at the jaw, a heavy blow is hoisted overhead, a grab opens both arms.
     const load=calmB*coil,jabW=shown==='L'?load:0,heavyW=heavy?load:0,grabW=grab?load:0
     reseat(arms.rival[0],at.x+.1*reel+.2*grabW,at.y+calmB*(.014*breathB+.05*coil)-.3*reel+.34*heavyW+.04*jabW-.12*grabW,at.z-calmB*.09*coil-.1*reel-.22*jabW-.3*heavyW+.1*grabW)
     at=arms.rival[1].fist.position
     reseat(arms.rival[1],at.x-.1*reel-.2*grabW,at.y+.014*Math.sin(life*1.7+2.4)-.3*reel-.14*heavyW+.06*jabW-.12*grabW,at.z-.1*reel+.1*jabW+.1*grabW)
     // Last word on contact: no glove tip ends the frame inside the other fighter's torso.
     // The glove in flight keeps its line; the other fighter's hands give way to it. A guard never gives way.
     chest.updateWorldMatrix(true,false);tideChest.updateWorldMatrix(true,false)
     const sizeB=gloveSize*1.17*foe.limb[1]*foe.scale,frontA=.33,frontR=foe.armor&&!broken?.41:.35
     rest(arms.tide[0],chest,frontR);rest(arms.tide[1],chest,frontR)
     rest(arms.rival[0],tideChest,frontA);rest(arms.rival[1],tideChest,frontA)
     if(thrown>.3&&extension<.3&&guard<=0){
       giveWay(arms.tide[0],gloveSize,arms.rival,sizeB);giveWay(arms.tide[1],gloveSize,arms.rival,sizeB)
     }else{
       giveWay(arms.rival[0],sizeB,arms.tide,gloveSize);giveWay(arms.rival[1],sizeB,arms.tide,gloveSize)
     }
     rest(arms.tide[0],chest,frontR);rest(arms.rival[0],tideChest,frontA)
     if(landed)knuckles.getWorldPosition(contact)
     if(event){
       if(event==='jab'){
         smack(contact,0x52ffed,.17);pulse(contact,0x52ffed,.42,7);flashLight(contact,0x52ffed,6);fanOut(contact,0x9ffff2,.46,-1)
         swayB.v-=1.6;squashB.v+=.9;rattle.v+=5
       }else if(event==='critical'){
         smack(contact,0x52ffed,.24);spray(contact,0xfff0c0,9,2.6,1.6);fanOut(contact,0xfff0c0,.62,-1)
         pulse(contact,0xfff0c0,.72,6);pulse(contact,0x52ffed,.46,9);flashLight(contact,0xbff6ff,10)
         swayB.v-=2.8;squashB.v+=1.6;rattle.v+=9
       }else if(event==='burst'){
         knuckles.getWorldPosition(contact);shove=.34;stopTime=.12
         smack(contact,0xffa018,.42);spray(contact,0xffd27a,22,3.6,2.4);fanOut(contact,0xffc060,.85,-1);spray(rival.position,0xc98a5a,16,2.2,.7,true)
         pulse(contact,0xffa018,1.5,3.2);pulse(contact,0xfff3c9,.9,5);pulse(rival.position,0xffa018,4.2,2.2,true);flashLight(contact,0xffa018,18)
         swayB.v-=4.4;squashB.v+=2.4;rattle.v+=14;squashA.v-=1.1
       }else if(event==='deflect'){
         knuckles.getWorldPosition(probe);deflect=.22
         smack(probe,0xffffff,.17);spray(probe,0xfff3c9,6,2.2,1.2)
         pulse(probe,0xffffff,.36,8);swayA.v-=.9;rattle.v+=4
       }else if(event==='block'){
         // The rival's glove has already recoiled, so the star is struck on Tide's guard.
         tideGlove.getWorldPosition(probe);blockFlash=.24
         smack(probe,0xbff6ff,.21);spray(probe,0x9ff4ff,8,2.4,1.4);fanOut(probe,0xbff6ff,.45,1)
         plateAt.copy(probe);flashLight(probe,0x9ff4ff,8);swayA.v-=1.5;squashA.v+=1.1
       }else if(event==='slip'){
         spray(player.position,0xc98a5a,10,1.7,.5,true)
         pulse(player.position,0xc9f6ff,1.8,3.2,true);squashA.v+=1.3
       }else if(event==='hurt'){
         tideChest.localToWorld(probe.set(0,.42,.2));stagger=.2
         smack(probe,0xff5a3c,.3);spray(probe,0xffb070,14,3,2);fanOut(probe,0xff8a5c,.7,1);spray(player.position,0xc98a5a,10,1.9,.6,true)
         pulse(probe,0xff5a3c,.95,4.5);pulse(player.position,0xff5a3c,2.6,2.6,true);flashLight(probe,0xff5a3c,13)
         swayA.v-=3.4;squashA.v+=2
       }
       event=''
     }
     // Beats that are not blows: a knockout, a repair, a perfect read, the boss losing its temper.
     if(phase!==lastPhase){
       if(phase==='round'){
         chest.getWorldPosition(probe);probe.y+=.45
         if(hp<=0){
           pulse(rival.position,foe.color,5.6,1.5,true);pulse(probe,0xffffff,1.5,3.2)
           spray(probe,0xffd27a,30,3.4,3.2);flashLight(probe,foe.color,16);squashB.v+=2.4;swayB.v-=3
         }else pulse(rival.position,foe.color,3.2,2,true)
       }
       lastPhase=phase
     }
     if(heals!==lastHeals){
       lastHeals=heals
       spray(player.position,0x7dffb0,22,1.1,3.4,true);pulse(player.position,0x7dffb0,2.2,2.4,true);squashA.v-=1
     }
     if(perfects!==lastPerfects){
       lastPerfects=perfects
       probe.copy(pivot).setY(1.3)
       spray(probe,0xfff3c9,12,2.6,1.4);pulse(probe,0xfff3c9,1,4.2)
     }
     if(raging!==lastRage){
       lastRage=raging
       if(raging){
         chest.getWorldPosition(probe);probe.y+=.4
         pulse(rival.position,0xff2408,4.6,1.7,true);spray(rival.position,0xff5a2a,26,2.4,3,true)
         flashLight(probe,0xff2408,13);squashB.v-=1.7
       }
     }
     if(active&&cheer>.3&&phase==='round'&&Math.floor(life*14)!==Math.floor((life-dt)*14))
       spray(probe.set(player.position.x,2.5,player.position.z),0xffd361,3,1.3,.4)
     pivot.copy(player.position).lerp(rival.position,.5)
     // A tall screen has no room for a broadside pair, so the lens swings round behind Tide's shoulder and rises:
     // the rival stands up-screen of him, both are drawn larger, and the ring floor fills the frame below them.
     const tall=tallNow=1-T.MathUtils.smoothstep(camera.aspect,.62,.95)
     pivot.y=1.02+.34*tall
     const span=player.position.distanceTo(rival.position)
     const swing=.138+.3*tall
     const needed=Math.max(3.85,(span*Math.cos(swing)/.99+1.19-.24*tall)*1.16/camera.aspect)
     // Back away immediately to fit both fighters, ease in after a dodge.
     framing=Math.max(needed,framing+(needed-framing)*(1-Math.exp(-dt*4)))
     const distance=framing
     shoulder.subVectors(player.position,rival.position).normalize()
     // Keep the silhouettes apart when a guard moves onto the outer lane.
     // Use the nearer broadside, with a bounded correction when fighters pass.
     const broadside=Math.atan2(shoulder.z,-shoulder.x)
     const error=wrap(broadside-cam)
     const bias=wrap(error+(Math.abs(error)>Math.PI/2?Math.PI:0))
     // Stepping inside to combo turns the pair end-on too, so swing round to the broadside there as well.
     const guardView=radiusShift>0?T.MathUtils.clamp(bias,-.48,.48):T.MathUtils.clamp(bias,-.48,.48)*Math.min(1,-radiusShift/.5)
     sightBias+=T.MathUtils.clamp((guardView-sightBias)*(1-Math.exp(-dt*8)),-dt*2,dt*2)
     camera.position.copy(position(cam+sightBias,distance*1.0904*Math.cos(swing))).add(pivot).addScaledVector(shoulder,distance*1.0904*Math.sin(swing))
     camera.position.y=1.78+2.1*tall+Math.max(0,impact)*.23+kick*.07*Math.sin(life*70)
     camera.lookAt(pivot)
     for(const lamp of pylons){
       const near=lamp.position.distanceTo(camera.position)
       lamp.visible=near>5.5
       lamp.material.opacity=.65*smooth(near,5.5,9)
     }
     // Wide screens hang the plates outboard of the heads, clear of the HUD pill.
     // A narrow phone has headroom instead, so they sit above each fighter.
     const wide=smooth(camera.aspect,.85,1.35)
     const across=.84*wide,lift=2.46-.16*wide
     const fresh=life<.05?-1:active?dt:0
     const outer=away.set(1,0,0).applyQuaternion(camera.quaternion).dot(shoulder)<0?-1:1
     // On a tall screen each plate rides over its own fighter's head; the swing of the lens keeps the two apart.
     meter(meters[0],Math.max(0,health)/100,fresh,player,1,across-.16*tall,lift-.2*tall,outer)
     meters[1].tint.setHex(foe.bar||foe.color)
     meters[1].crest.material.color.setHex(foe.bar||foe.color)
     meter(meters[1],Math.max(0,hp)/(foe.hp||100),fresh,rival,-1,across-.12*tall,lift*(.94+.06*foe.scale)+.2*tall,-outer)
     // Even out perspective so both plates read at one size.
     const reachA=meters[0].plate.position.distanceTo(camera.position),reachB=meters[1].plate.position.distanceTo(camera.position)
     meters[0].plate.scale.setScalar((1-.22*tall)*meters[0].size*2*reachA/(reachA+reachB))
     meters[1].plate.scale.setScalar((1-.22*tall)*meters[1].size*2*reachB/(reachA+reachB))
     away.subVectors(rival.position,camera.position).normalize()
     backlight.position.copy(rival.position).addScaledVector(away,.8)
     backlight.position.y=1.2*foe.scale
     backlight.material.opacity=foe.back*(1-.8*fallen)*(raging?.85+.15*Math.sin(life*11):.85)
     // Lights follow the pair: the key keeps its shadow frustum tight around them, the rim stays behind them from
     // the lens, the tell lamp colours the floor and both bodies from below, and the impact lamp decays.
     key.target.position.set(Math.round(pivot.x*16)/16,0,Math.round(pivot.z*16)/16)
     key.position.copy(key.target.position).add(probe.set(-5,8,4))
     rimLight.target.position.copy(pivot)
     rimLight.position.copy(pivot).addScaledVector(away,5);rimLight.position.y=3.6
     look.value.subVectors(pivot,camera.position).normalize()
     if(scene.environmentIntensity>1.1)scene.environmentIntensity=1.1
     if(active)strobe.intensity*=Math.exp(-dt*10)
     const telling=phase==='windup',opening=phase==='open'
     tellLight.color.setHex(opening?0x52ffed:tellTint[shown]);poolInk.color.copy(tellLight.color)
     tellLight.position.copy(rival.position).lerp(player.position,.3);tellLight.position.y=.4
     tellLight.intensity=telling?3+4*strike:opening?2.6:0
     poolInk.opacity=telling?.4+.35*strike:opening?.34:raging?.2:0
     pool.position.set(rival.position.x,.009,rival.position.z)
     keyPool.position.set(pivot.x,.008,pivot.z)
     if(active){
       knuckles.getWorldPosition(probe)
       sweep(trails[0],probe,extension>.15&&phase!=='round',.085,dt)
       rivalTip.getWorldPosition(probe)
       trails[1].ink.color.setHex(tellTint[shown])
       // The rival's ribbon belongs to the blow: once the tell is over it is gone in a frame or two.
       sweep(trails[1],probe,thrown>.15&&telling,.1,telling?dt:dt*5)
       for(const ring of pulses){
         if(ring.age>=1){ring.part.visible=false;continue}
         ring.age=Math.min(1,ring.age+dt*ring.rate)
         ring.part.visible=ring.age<1
         const ease=1-(1-ring.age)**3
         ring.part.scale.setScalar(ring.size*(.2+.8*ease))
         ring.ink.opacity=(ring.flat?.7:.9)*(1-ring.age)**1.5
         if(!ring.flat)ring.part.quaternion.copy(camera.quaternion)
       }
       const now=evade>0
       if(now&&!dodging){smearFrom.copy(player.position);smearTime=.3}
       dodging=now;smearTime-=dt
     }
     for(const part of smears){
       part.visible=smearTime>0
       if(!part.visible)continue
       const length=Math.hypot(player.position.x-smearFrom.x,player.position.z-smearFrom.z)
       // Skid marks on the floor, fanned toward the ring's edge: nothing is drawn at body height.
       const out=part.userData.offset/Math.hypot(player.position.x,player.position.z)
       part.position.set((player.position.x+smearFrom.x)/2+player.position.x*out,.03,(player.position.z+smearFrom.z)/2+player.position.z*out)
       part.lookAt(part.position.x+player.position.x-smearFrom.x,.03,part.position.z+player.position.z-smearFrom.z)
       part.scale.set(.07,.004,Math.max(.01,length*(1-Math.abs(part.userData.offset))))
     }
     smearInk.opacity=Math.max(0,smearTime/.3)*.45
     plateGuard.visible=blockFlash>0
     if(plateGuard.visible){
       const age=1-blockFlash/.24
       plateGuard.position.copy(plateAt).addScaledVector(face,.12)
       plateGuard.lookAt(rival.position.x,plateAt.y,rival.position.z)
       plateGuard.scale.setScalar(.75+.5*smooth(age,0,.5))
       plateInk[0].opacity=1-smooth(age,.5,1);plateInk[1].opacity=.28*(1-age)
     }
     marker.position.copy(rival.position);marker.position.y=.035
     marker.visible=phase==='windup'||phase==='open'
     marker.material=phase==='open'?cold:tells[shown]
     flash.visible=flare>0
     // Lift the flare clear of the gauntlets, leaving it anchored to the impact.
     towardLens.subVectors(camera.position,contact).normalize()
     flash.position.copy(contact).addScaledVector(towardLens,.46)
     flash.material.opacity=Math.max(0,flare*4.3)
     sparks.position.copy(flash.position)
     sparks.visible=flare>0
     sparks.rotation.y=cam+sightBias
     sparks.scale.setScalar(.14+(.16-Math.max(0,flare))*1.5)
     shock.visible=shockTime>0
     shock.position.copy(player.position);shock.position.y=.12
     shock.scale.setScalar(.2+(.52-shockTime)*8)
     marker.scale.setScalar(phase==='windup'?1+timer:.9)
     targetRing.visible=windup
     targetRing.position.copy(marker.position);targetRing.position.y+=.012
     targetRing.scale.setScalar(1+window-.04)
     rimGain.value=foe.glint*(1+3*Math.max(0,deflect)/.22)
     tideGain.value=.42+3.2*Math.max(0,blockFlash)/.24
     if(active)fanTime-=dt
     fan.visible=fanTime>0
     if(fan.visible){
       const age=1-fanTime/.14
       lensRight.set(1,0,0).applyQuaternion(camera.quaternion);lensUp.set(0,1,0).applyQuaternion(camera.quaternion)
       fan.quaternion.copy(camera.quaternion)
       fan.rotateZ(Math.atan2(fanDir.dot(lensUp)+.45,fanDir.dot(lensRight)))
       fan.scale.setScalar(fanSize*(.3+.7*smooth(age,0,.5)))
       fanInk.opacity=.9*(1-age)**1.3
     }
     if(active)powTime-=dt
     pow.visible=powTime>0
     if(pow.visible){
       const age=1-powTime/.12
       pow.quaternion.copy(camera.quaternion);pow.rotateZ(powTurn)
       pow.scale.setScalar(powSize*(.45+.75*smooth(age,0,.45)))
       powInk[1].opacity=powInk[2].opacity=1-smooth(age,.6,1);powInk[0].opacity=.55*powInk[1].opacity
     }
     for(const {fighter,feet,pads} of shadows){
       pads[0].position.set(fighter.position.x,.018,fighter.position.z)
       pads[0].rotation.y=fighter.rotation.y
       for(let i=0;i<2;i++){
         feet[i].getWorldPosition(probe)
         pads[i+1].position.set(probe.x,.02,probe.z)
         // A lifted boot casts a smaller, fainter shadow.
         pads[i+1].scale.setScalar(Math.max(.34,.78-probe.y*1.8))
       }
     }
     if(active){
       for(let i=0;i<moteCount;i++){
         if(moteLife[i]<=0)continue
         const k=3*i
         moteLife[i]-=dt
         if(moteLife[i]<=0){moteAt[k+1]=-99;continue}
         moteSpeed[k+1]-=5*dt
         moteAt[k]+=moteSpeed[k]*dt;moteAt[k+1]=Math.max(.03,moteAt[k+1]+moteSpeed[k+1]*dt);moteAt[k+2]+=moteSpeed[k+2]*dt
         const fade=Math.exp(-dt*3)
         moteTint[k]*=fade;moteTint[k+1]*=fade;moteTint[k+2]*=fade
       }
       moteShape.attributes.position.needsUpdate=moteShape.attributes.color.needsUpdate=true
     }
     halo.visible=haloTime>0
     if(halo.visible){
       halo.position.copy(pivot);halo.position.y=1.3
       halo.lookAt(camera.position)
       halo.scale.setScalar(.6+(.32-haloTime)*5)
       haloInk.opacity=Math.min(1,haloTime*5)
     }
     pips.forEach((p,i)=>{
       p.visible=i<chain
       const a=life*2.2+i*Math.PI/4
       p.position.set(player.position.x+Math.cos(a)*.62,.14+.03*Math.sin(life*5+i),player.position.z+Math.sin(a)*.62)
     })
     cells.forEach((c,i)=>{
       c.visible=i<energy
       const a=life*1.6+i*Math.PI
       c.position.set(player.position.x+Math.cos(a)*.16,2.05,player.position.z+Math.sin(a)*.16)
       c.scale.setScalar(energy===2?1.35+.3*Math.sin(life*9):1)
     })
     // The ground glow sits behind the rival from the lens, so it never veils the body it belongs to.
     aura.position.set(rival.position.x+away.x*.7,.12,rival.position.z+away.z*.7)
     aura.material.opacity=raging?.5+.22*Math.sin(life*11):.16
     aura.scale.setScalar(raging?3.3:2.6)
     coreGlow.material.opacity=.22+.1*Math.sin(life*8)
     for(const shard of debris){
       shard.visible=debrisTime>0
       if(!shard.visible)continue
       const [vx,vy,vz]=shard.userData.v,t=.95-debrisTime
       shard.position.set(origin.x+vx*t,Math.max(.03,origin.y+vy*t-4.9*t*t),origin.z+vz*t)
       shard.rotation.set(t*7,t*5+vx,t*3)
       shard.scale.set(.09,.05,.12).multiplyScalar(Math.min(1,debrisTime*4))
     }
   }
   return {portraits:[photoAnchor(player.getObjectByName('Chest'),.745,.64),photoAnchor(rival.getObjectByName('Chest'),.745,.7,'魔王')],reset,press,update,pivot}
 }
}
