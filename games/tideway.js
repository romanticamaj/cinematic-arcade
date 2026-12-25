import {anchor as photoAnchor} from '../arcade/portrait.js'
import {blocked} from '../arcade/locks.js'
import {modeIndex} from '../arcade/pace.js'
import {fit} from './models.js'
import {sparks} from './sparks.js'
import {T,weld,mesh,glow,box,ring,neon,alloy,mod,artifact,game,stage} from './terminal.js'
import {carKit,shell} from './models/car.js'

// Rows 1 to 10 between the banks, near side first.
// c road, r bobbing raft, s rotten log that sinks under a passenger, t sandbar bared by the ebb, _ safe ground.
// A pearl is [row, column]. On a raft or log row the second number is the piece that carries it.
export const layouts={
 harbour:{name:'港區晨渡',hint:'青圈亮燈可跳，紅燈先等',rows:'cccc_rrrrr',pearls:[[3,-3],[5,-4],[8,1]]},
 pier:{name:'港區夜渡',hint:'朽木會沉，踩了就走',rows:'cccc_rsrsr',pearls:[[3,-3],[5,-4],[7,1]]},
 rotten:{name:'朽木水道',hint:'朽木會沉，踩了就走',rows:'cc_rsrs_cc',pearls:[[1,3],[5,0],[9,-3]]},
 shoal:{name:'潮間帶',hint:'退潮才露出沙洲',rows:'rtr_cc_trt',pearls:[[2,-1.5],[6,2],[8,4.5]]},
 night:{name:'夜潮',hint:'朽木、沙洲與四線車道',rows:'srt_cccc_r',pearls:[[1,1],[6,3],[10,2]]},
 storm:{name:'暴風返航',hint:'陣風會把你推一格',rows:'rsr_ccc_sr',storm:true,pearls:[[2,2],[6,-4],[9,0]]}
}
// Each difficulty sails a different voyage. The last lantern always goes to the centre door of the lighthouse.
export const voyages=[
 {trips:['harbour','rotten','shoal'],gates:[0,1,2],lives:5,start:70,extend:36,sink:1.6,gust:0},
 {trips:['harbour','rotten','shoal','storm'],gates:[0,1,3,2],lives:4,start:45,extend:22,sink:1,gust:3.6},
 {trips:['pier','rotten','night','shoal','storm'],gates:[0,1,3,4,2],lives:3,start:40,extend:20,sink:.8,gust:2.8}
]
export const gateColumns=[-3,3,0,4,-4]
// Half widths of everything that can be stood on or hit, in cells.
export const reach={c:1.073,r:1.72,s:1.45,t:1}
export const barColumns=n=>n%2?[-3,0,3]:[-4.5,-1.5,1.5,4.5]
// The ebb bares the sandbars while this is below the threshold.
export const tideAt=clock=>Math.sin(clock*.9-1.1)
export const ebb=.3
const gloomOf={harbour:0,pier:.3,rotten:.12,shoal:.22,night:.62,storm:.78}
// Bronze is the lanterns and the hops themselves: any lit lighthouse earns it.
// Gold needs pearls or unbroken runs of hops on top of spare time and lives.
const medals={practice:[2200,4800,6600],arcade:[3400,5200,7200],expert:[4200,6400,8600]}
const feats=[
 {id:'dry-feet',name:'滴水不沾',hint:'街機或挑戰一命未失點亮燈塔',test:(f,run)=>run.won&&run.mode!=='practice'&&f.deaths===0},
 {id:'pearl-diver',name:'滿載而歸',hint:'一局撿到 9 顆珍珠',test:f=>f.pearls>=9},
 {id:'chain-seven',name:'七連跳',hint:'不停步連續踏上 7 排新落點',test:f=>f.maxChain>=7},
 {id:'bare-hands',name:'順流而行',hint:'街機或挑戰全程不用凝時過關',test:(f,run)=>run.won&&run.mode!=='practice'&&f.freezes===0},
 {id:'storm-pilot',name:'暴風領航',hint:'挑戰難度在暴風那一趟不失誤並點亮燈塔',test:(f,run)=>run.won&&run.mode==='expert'&&f.stormDeaths===0}
]

export const tideway=Object.assign(game('tideway','方向鍵或觸控方向盤逐格跳，把每一盞燈送到金環。每一趟河道都不同：避開貨車，踏上木筏，等浮台降低再跳；朽木踩久會沉，沙洲退潮才露出，最後一趟的陣風會把你推一格。前方的紙燈亮起青圈表示下一跳可以落腳，暗紅燈表示還要等。不停步往前跳會累積連跳倍率，順路撿珍珠加分，一趟撿滿三顆補一命，粉燈可立即恢復凝時。空白鍵可暫停車流、水流與潮汐。','方向鍵 跳躍　Space 凝時',[['up','↑'],['left','←'],['down','↓'],['right','→'],['action','凝時']],({scene,camera,api})=>{
 const field=stage(scene,'tideway',12,14),pivot=new T.Vector3()
 const pip=new T.Group()
 pip.name='Pip'
 pip.position.z=6
 pip.scale.setScalar(.94)
 scene.add(pip)
 fit(pip,'River')
 const handle=new T.Group()
 handle.position.set(.392,.564,.386)
 pip.add(handle)
 fit(handle,'Beacon')
 glow(handle,0xffba41,.74,0,-.27,0,.49)
 const lampLight=new T.PointLight(0xff9d3a,.56,1.6)
 handle.add(lampLight);lampLight.position.set(.055,-.27,.065)
 const sky=scene.children.find(o=>o.isMesh&&o.material.isShaderMaterial)
 sky.visible=true
 // Night and storm regrade the painted far shore to moonlit blue instead of dimming it toward black,
 // and a pale band of mist keeps the far bank's skyline legible.
 sky.material.uniforms.gloom={value:0}
 sky.material.fragmentShader=sky.material.fragmentShader
   .replace('uniform float row,offset,skyGain;','uniform float row,offset,skyGain,gloom;')
   .replace('gl_FragColor=vec4(col*skyGain,1.);',`float lum=dot(col,vec3(.3,.59,.11));
        vec3 moonlit=mix(vec3(.035,.1,.17),vec3(.4,.62,.8),smoothstep(.04,.78,lum))+col*vec3(.1,.08,.05);
        moonlit+=vec3(.05,.09,.12)*exp(-h*h*22.);
        gl_FragColor=vec4(mix(col,moonlit,min(1.,gloom*1.2))*skyGain,1.);`)
 const water=scene.children.find(o=>o.isMesh&&o.material.uniforms?.deep)
 // The troughs of the swell bottom out at deep teal, never below it, so no band of the river reads as a black gap.
 if(water){
   water.material.uniforms.deep.value.setHex(0x0a3d4a)
   water.material.fragmentShader=water.material.fragmentShader.replace('.22+.19*sin(q.y*.37+q.x*.39)+.25*(a+b)','max(.05,.24+.19*sin(q.y*.37+q.x*.39)+.25*(a+b))')
 }
 // Light structure: the sun or moon is the key and throws real shadows inside a frustum that follows the otter,
 // a cool light stays behind it from the lens for a rim, and the sky and the planks tint the fill from above and below.
 const coarse=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches||(typeof innerWidth==='number'&&innerWidth<800)
 const key=scene.children.find(o=>o.isDirectionalLight&&o.castShadow),rim=scene.children.find(o=>o.isDirectionalLight&&!o.castShadow)
 const fill=scene.children.find(o=>o.isHemisphereLight)
 // The sun sits low to one side so every shadow falls across the planks beside its owner, not behind it.
 const sunFrom=new T.Vector3(-6.6,7.4,1.4)
 key.shadow.mapSize.setScalar(coarse?512:1024)
 Object.assign(key.shadow.camera,{left:-7.4,right:7.4,top:7.4,bottom:-7.4,near:1,far:26})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.bias=-.0006
 key.intensity=5.6;rim.intensity=3.6;fill.intensity=.9
 scene.add(key.target,rim.target)
 const skyDay=new T.Color(0xcfe9ff),skyNight=new T.Color(0x6f8fe0),floorDay=new T.Color(0xb47a4a),floorNight=new T.Color(0x0f5560)
 const rimDay=new T.Color(0x8ff2ff),rimNight=new T.Color(0xa9b8ff)
 const bounce={x:0,v:0},swing={x:0,v:0},lean={x:0,v:0},aim=new T.Vector3()
 let face=0,turn=0,idle=0,beat=0,arrive=1,dizzy=0,wasFlying=false,nearCool=0,tailLive=0,cheer=0,spark=0
 const lights=scene.children.filter(o=>o.isLight).map(light=>({light,base:light.intensity}))
 const soft=glow(scene,0xffffff,.01,0,-9,0,0).material.map,flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 // Light that lanterns, pearls and gates spill on the planks under them, and the dark blot that grounds the otter.
 function pool(color,size,opacity=.6,additive=true){
   const ink=new T.MeshBasicMaterial({color,map:soft,transparent:true,opacity,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending})
   const object=mesh(scene,flat,ink,0,.142,0)
   object.scale.setScalar(size);object.renderOrder=2;object.name='Light pool'
   return object
 }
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
 const blot=pool(0x04101a,2.1,.66,false),lampPool=pool(0xffa23c,1.8,.4)
 blot.material.map=umbra
 blot.name='Contact shadow'
 const calm=new T.Color(0x0c5062),dark=new T.Color(0x03121b),bolt=new T.Color(0xa9c4d6)
 const pier=new T.Group();scene.add(pier)
 box(pier,alloy(0x51351e),0,.02,7.5,12,.1,2)
 const oak=alloy(0x6d331d,.13,.48),edge=alloy(0xa47343,.61,.24)
 function planks(parent,z){
   for(let i=0;i<7;i++){
     const x=(i-3)*1.7
     for(let k=-2;k<3;k++)box(parent,(i+k)%3?oak:edge,x,.083,z+k*.193,1.68,.036,.184)
     for(const sign of [-1,1])box(parent,edge,x+sign*.72,.103,z,.063,.019,.97)
   }
 }
 for(const z of [8,7,6,-5,-6])planks(pier,z)
 for(const s of [-1,1])for(let i=0;i<7;i++){
   const z=6-i*2
   box(pier,oak,s*5.95,.48,z,.182,1.35,.182)
   box(pier,edge,s*5.95,1.16,z,.24,.14,.24)
   if(i<6)for(let k=0;k<2;k++)box(pier,oak,s*5.95,.5+k*.48,z-1,.1,.11,2)
 }
 // Cherry rows lean away from the lanes. Each row is one vertex-painted mesh that
 // thins to nothing as the camera draws level, so no canopy hangs in front of play.
 const petal=[0xbe4665,0xfa929a,0xffd7c5,0xf7b3b0],ink=new T.Color()
 const dye=(geometry,hex,shade=0)=>{
   const flat=geometry.index?geometry.toNonIndexed():geometry
   flat.computeVertexNormals()
   const normal=flat.getAttribute('normal'),tones=new Float32Array(normal.count*3)
   for(let k=0;k<normal.count;k++){
     ink.setHex(hex).multiplyScalar(1-shade*(.5-.5*normal.getY(k)))
     tones.set([ink.r,ink.g,ink.b],3*k)
   }
   flat.setAttribute('color',new T.BufferAttribute(tones,3))
   return flat
 }
 const groves=[]
 for(let i=0;i<4;i++){
   const grove=new T.Group(),z=-8+i*3.4
   const paintwork=new T.MeshStandardMaterial({vertexColors:true,metalness:.04,roughness:.78,alphaHash:true})
   for(const side of [-1,1]){
     const x=side*(9.6+.6*(i%2))
     for(let j=-1;j<=1;j++){
       const tip=new T.Vector3(x+side*(.5+(j+1)*1.2),3.5-.5*j*j+.24*i,z+j*.9)
       const branch=new T.CatmullRomCurve3([new T.Vector3(x,-.5,z),new T.Vector3(x+side*.3,1.3,z+.3),tip])
       mesh(grove,dye(new T.TubeGeometry(branch,6,.13,6),0x8a4a52,.3),paintwork,0,0,0)
       for(let k=0;k<10;k++){
         const a=k*2.4+i
         const bud=mesh(grove,dye(new T.IcosahedronGeometry(.6,0),petal[(k+j+i+4)%4],.42),paintwork,tip.x+.7*Math.cos(a)+side*.25,tip.y+.2*(k%3),tip.z+.75*Math.sin(a))
         bud.scale.set(1.25,.66,1)
         bud.rotation.y=a
       }
     }
   }
   weld(grove);scene.add(grove)
   groves.push({leaf:grove.children[0],z})
 }
 // The loading dock behind the start: mooring posts with rope, crates of lamp oil.
 {
   const crate=alloy(0x8a5a2e,.1,.7),lid=alloy(0xa9743c,.1,.7),rope=alloy(0xd9c08a,.02,.9),iron=alloy(0x2b2531,.35,.55)
   for(const s of [-1,1]){
     for(const [cx,cz,w,h] of [[3.1,7.55,.62,.4],[3.72,7.42,.5,.3],[4.9,7.7,.7,.46],[1.45,8.2,.56,.34]]){
       box(pier,crate,s*cx,.1+h/2,cz,w,h,w*.8).rotation.y=s*.2*cx
       box(pier,lid,s*cx,.1+h+.02,cz,w+.05,.04,w*.8+.05).rotation.y=s*.2*cx
       box(pier,iron,s*cx,.1+h/2,cz,w+.02,.05,w*.8+.02).rotation.y=s*.2*cx
     }
     mesh(pier,new T.CylinderGeometry(.11,.14,.5,10),iron,s*2.2,.35,7.05)
     mesh(pier,new T.CylinderGeometry(.17,.17,.07,10),iron,s*2.2,.6,7.05)
     mesh(pier,new T.TorusGeometry(.26,.055,6,18),rope,s*2.2,.14,7.05).rotation.x=Math.PI/2
     mesh(pier,new T.TorusGeometry(.2,.05,6,18),rope,s*2.2,.22,7.05).rotation.x=Math.PI/2
   }
 }
 weld(pier)
 // The lighthouse behind the far bank gains one lit window per lantern, then its beam.
 // A white sheet whose alpha is painted: foam lines and mist.
 const veil=(w,h,alpha)=>{
   const px=new Uint8Array(w*h*4)
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)px.set([255,255,255,Math.round(255*Math.min(1,Math.max(0,alpha((x+.5)/w,(y+.5)/h))))],4*(y*w+x))
   const sheet=new T.DataTexture(px,w,h)
   sheet.colorSpace=T.SRGBColorSpace;sheet.magFilter=T.LinearFilter;sheet.minFilter=T.LinearMipmapLinearFilter;sheet.generateMipmaps=true
   sheet.needsUpdate=true
   return sheet
 }
 const tower=new T.Group(),band=alloy(0xb5452f,.1,.6),brass=neon(0xffc46b,1.5)
 const speck=(x,y)=>{const v=Math.sin(x*12.9898+y*78.233)*43758.5453;return v-Math.floor(v)}
 const daub=(w,h,tone)=>{
   const px=new Uint8Array(w*h*4)
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const c=tone(x/w,y/h,x,y)
     px.set([c[0],c[1],c[2],255],4*(y*w+x))
   }
   const sheet=new T.DataTexture(px,w,h)
   sheet.colorSpace=T.SRGBColorSpace;sheet.wrapS=sheet.wrapT=T.RepeatWrapping
   sheet.magFilter=T.LinearFilter;sheet.minFilter=T.LinearMipmapLinearFilter;sheet.generateMipmaps=true
   sheet.needsUpdate=true
   return sheet
 }
 // Limewash with two hand-painted vermilion hoops, brush drag, rain streaks and a tide stain.
 const plaster=new T.MeshStandardMaterial({metalness:.04,roughness:.74,map:daub(256,256,(u,v,x,y)=>{
   const wobble=.008*Math.sin(u*Math.PI*10)+.005*Math.sin(u*Math.PI*26+2)+.006*(speck(x>>2,7)-.5)
   const hoop=(a,b)=>Math.min(1,Math.max(0,Math.min(v+wobble-a,b-v-wobble)*90))
   const red=Math.max(hoop(.27,.45),hoop(.62,.78))
   const drag=speck(3,y>>1)-.5,grit=speck(x,y)-.5,course=(y%16<1?1:0)*.5
   const streak=Math.max(0,speck(x>>1,11)-.72)*3.5*Math.max(0,1-Math.abs(((v+.1)%.35)-.12)*9)
   const damp=Math.max(0,1-v*9)
   const base=[236+10*drag,222+12*drag,198+14*drag],hoopTone=[186+24*drag,66+18*drag,44+10*drag]
   return base.map((c,k)=>{
     let tone=c+(hoopTone[k]-c)*red
     tone*=1+.07*grit-.07*course-.16*streak
     tone+=([70,96,84][k]-tone)*.55*damp
     return Math.max(0,Math.min(255,tone))
   })
 })})
 const masonry=new T.MeshStandardMaterial({color:0x8d7c74,metalness:.05,roughness:.9,flatShading:true})
 const rockwork=[0x4b3a42,0x65525a,0x3a4a48].map(c=>new T.MeshStandardMaterial({color:c,metalness:.08,roughness:.88,flatShading:true}))
 const ironwork=alloy(0x2b2531,.35,.55),teal=alloy(0x1f5560,.1,.6)
 const girth=y=>.95-(y+.2)*.33/5.2
 mesh(tower,new T.CylinderGeometry(.62,.95,5.2,28),plaster,0,2.4,0)
 mesh(tower,new T.CylinderGeometry(1.0,1.1,.5,9),masonry,0,.05,0)
 mesh(tower,new T.CylinderGeometry(.74,.6,.3,14),band,0,4.85,0)
 mesh(tower,new T.CylinderGeometry(.96,.96,.1,14),band,0,5.05,0)
 mesh(tower,new T.ConeGeometry(.74,.7,12),band,0,6.15,0)
 mesh(tower,new T.CylinderGeometry(.58,.58,.08,12),ironwork,0,5.84,0)
 mesh(tower,new T.SphereGeometry(.09,8,6),brass,0,6.56,0)
 box(tower,ironwork,0,6.72,0,.03,.3,.03)
 mesh(tower,new T.TorusGeometry(.93,.025,5,20),ironwork,0,5.48,0).rotation.x=Math.PI/2
 for(let k=0;k<10;k++){
   const a=k*Math.PI/5
   box(tower,ironwork,.93*Math.sin(a),5.29,.93*Math.cos(a),.04,.4,.04)
   if(k<8)box(tower,ironwork,.51*Math.sin(a*1.25),5.47,.51*Math.cos(a*1.25),.05,.72,.05).rotation.y=a*1.25
 }
 // A sea door with its step, and a shuttered frame behind each window that lights.
 {
   const a=.62,r=girth(.5)
   const place=(o,out)=>{o.position.x=(r+out)*Math.sin(a);o.position.z=(r+out)*Math.cos(a);o.rotation.y=a}
   place(box(tower,band,0,.62,0,.6,.98,.1),-.02)
   place(box(tower,teal,0,.58,0,.44,.86,.1),.02)
   place(box(tower,brass,.13,.58,0,.05,.05,.04),.08)
   place(box(tower,masonry,0,.2,0,.8,.14,.42),.16)
 }
 for(let i=0;i<5;i++){
   const x=i%2?.3:-.3,y=.9+i*.82,r=girth(y),a=Math.asin(x/r),z=Math.sqrt(r*r-x*x)
   box(tower,band,x,y,z-.02,.3,.42,.08).rotation.y=a
   box(tower,ironwork,x,y,z+.005,.2,.32,.06).rotation.y=a
   box(tower,band,x,y-.23,z+.03,.36,.05,.1).rotation.y=a
 }
 mesh(tower,new T.CylinderGeometry(1.5,1.9,.5,10),rockwork[0],0,-.1,0)
 for(let k=0;k<13;k++){
   const a=k*2.4,far=1.5+.55*speck(k,3)
   const rock=mesh(tower,new T.IcosahedronGeometry(1,0),rockwork[k%3],far*Math.sin(a),-.05+.12*speck(k,5),far*Math.cos(a)*.8)
   rock.scale.set(.42+.4*speck(k,1),.3+.34*speck(k,2),.4+.3*speck(k,4))
   rock.rotation.set(k,k*1.7,k*.6)
 }
 weld(tower)
 tower.position.set(0,0,-8.3);tower.scale.setScalar(.5);scene.add(tower)
 const lampRoom=mesh(tower,new T.CylinderGeometry(.5,.5,.72,10),brass,0,5.47,0)
 const windows=Array.from({length:5},(_,i)=>glow(tower,0xffb44e,.9,(i%2?.3:-.3),.9+i*.82,.86,0))
 const beam=new T.Group()
 // The ray is two crossed sheets of painted light: bright along its axis, soft at both edges and gone well before
 // its far end, so it is never a hard-edged cone against the painted hills.
 const rayInk=new T.MeshBasicMaterial({color:0xffe2a3,map:daub(64,32,(u,v)=>{
   const across=(v-.5)/(.07+.36*u),edge=Math.max(0,1-(2*Math.abs(v-.5))**2)
   const g=255*Math.exp(-across*across*3.2)*edge*(1-u)**1.7*Math.min(1,u*14)*(.86+.14*speck(Math.floor(u*24),7))
   return [g,g,g]
 }),transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
 rayInk.map.wrapS=rayInk.map.wrapT=T.ClampToEdgeWrapping
 const ray=new T.Mesh(new T.PlaneGeometry(15,3.6),rayInk)
 ray.position.x=7.5
 beam.add(ray)
 beam.add(new T.Mesh(ray.geometry,rayInk).rotateX(Math.PI/2).translateX(7.5))
 const halo=glow(beam,0xffe2a3,3.4,0,0,0,.9)
 beam.position.set(0,2.735,-8.3);beam.scale.setScalar(.5);beam.name='Beam';scene.add(beam)
 // The sea ends at the painted cliffs in a band of mist over a brushed foam line, never at a hard edge.
 const mistDay=new T.Color(0xeaf4ee),mistNight=new T.Color(0x6f8fbe)
 const mistInk=new T.MeshBasicMaterial({color:0xeaf4ee,map:veil(4,64,(u,v)=>.86*(1-v)**2.4),transparent:true,depthWrite:false,fog:false})
 const lapInk=new T.MeshBasicMaterial({color:0xeaf4ee,map:veil(64,64,(u,v)=>{
   const brush=.72+.28*Math.sin(u*Math.PI*2*5+3*Math.sin(u*Math.PI*2*2))
   return .8*v**2.6+.5*Math.exp(-(((v-.9+.03*Math.sin(u*Math.PI*2*3))/.035)**2))*brush
 }),transparent:true,depthWrite:false,fog:false})
 lapInk.map.wrapS=T.RepeatWrapping;lapInk.map.repeat.set(6,1)
 mesh(scene,new T.PlaneGeometry(46,2.6),mistInk,0,1.14,-11.46).renderOrder=-1
 mesh(scene,flat,lapInk,0,-.03,-9.7).scale.set(46,1,3.6)
 const pavement=alloy(0x253040,.18,.57),bank=alloy(0x553723,.16),lamp=neon(0xffa314)
 const driftwood=alloy(0x4a3a31,.05,.9),moss=alloy(0x5d7a45,.05,.9),reed=alloy(0x6f9c57,.05,.8)
 const rag=neon(0xff5a44,1.2)
 // Trucks: light, saturated bodies that stand off the dark tarmac, lit lamps at both ends and a throw of light ahead.
 const carPaint=[0x35d6c4,0xff5140,0x5b9bff,0xffb52e]
 // Three bodies share the lanes: a saloon with one stripe, a tall plain van and a low coupe with twin stripes. Each is
 // built once from the shared shell kit and cloned; the paint keeps the name the per-car repaint looks for. Every body
 // is drawn well inside its lane, so the road shows between neighbours from the lens's angle. Collision is untouched.
 const carParts=carKit(),carStripe=alloy(0xfff0d2,.1,.55),carBand=alloy(0x1c2233,.2,.5)
 const carKinds=[['saloon',.3,.285,.39,carStripe,false],['van',.295,.25,.4,null,false],['coupe',.31,.3,.385,carBand,true]].map(([kind,sx,sy,sz,stripe,twin])=>{
   const paint=alloy(0xe9dcc0,.3,.36),proto=new T.Group()
   paint.name='Racing red'
   shell(proto,kind,carParts,paint,stripe,{twin})
   proto.scale.set(sx,sy,sz)
   return proto
 })
 const carShade=new T.MeshBasicMaterial({color:0x04060f,map:umbra,transparent:true,opacity:.7,depthWrite:false})
 const beamInk=new T.MeshBasicMaterial({color:0xffe2a0,map:soft,transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending})
 for(const n of [0,11,12])box(scene,bank,0,.015,6-n,12,.12,.999)
 const uses=(n,kind)=>Object.values(layouts).some(l=>l.rows[n-1]===kind)
 const rows=[]
 // Sandbars are painted rather than lit: a pale dry crown, a darker wet rim, ripple lines left by the ebb and a
 // brushed foam line where the water meets the sand.
 const sandDay=new T.Color(0xffffff),sandNight=new T.Color(0x7388b4)
 const sandInk=new T.MeshBasicMaterial({map:daub(128,64,(u,v,x,y)=>{
   const px=2*u-1,pz=2*v-1,turn=Math.atan2(pz,px)
   const r=Math.hypot(px,pz)+.05*Math.sin(turn*5+1.3)+.03*Math.sin(turn*9+.4)
   const k1=T.MathUtils.smoothstep(r,.05,.56),k2=T.MathUtils.smoothstep(r,.56,.8),k3=T.MathUtils.smoothstep(r,.84,.98)
   const wx=px*1.04,wz=pz*.44,wave=Math.sin(wz*40+2.2*Math.sin(wx*3.1+.6)+1.1*Math.sin(wx*7.3))
   const band=T.MathUtils.smoothstep(r,.12,.3)*(1-T.MathUtils.smoothstep(r,.72,.9))
   const line=1-.21*band*T.MathUtils.smoothstep(wave,.5,1)+.07*band*T.MathUtils.smoothstep(-wave,.6,1)
   const form=(1-.1*px-.16*pz)*line*(.965+.07*speck(x,y))
   const tone=(dry,mid,wet,deep)=>Math.min(255,form*(((dry+(mid-dry)*k1)*(1-k2)+wet*k2)*(1-k3)+deep*k3))
   return [tone(250,226,150,88),tone(232,196,122,116),tone(188,146,92,110)]
 })})
 sandInk.map.wrapS=sandInk.map.wrapT=T.ClampToEdgeWrapping
 const barShape=new T.IcosahedronGeometry(1,3)
 for(let i=0,at=barShape.attributes.position,uv=barShape.attributes.uv;i<at.count;i++)uv.setXY(i,.5+.5*at.getX(i),.5+.5*at.getZ(i))
 const foamInk=new T.MeshBasicMaterial({map:veil(128,72,(u,v)=>{
   const wx=(2*u-1)*1.35,wz=(2*v-1)*.75,r=Math.hypot(wx/1.04,wz/.44)
   if(r<.2)return 0
   const d=(r-1)*r/Math.hypot(wx/1.0816,wz/.1936),turn=Math.atan2(wz/.44,wx/1.04)
   const brush=.66+.34*Math.sin(turn*9+2.4*Math.sin(turn*3+.7))
   return d<0?.9*Math.exp(-((d/.04)**2)):.9*Math.exp(-((d/.065)**2))+.42*brush*Math.exp(-(((d-.17)/.045)**2))
 }),transparent:true,opacity:.95,depthWrite:false})
 const conchInk=new T.MeshLambertMaterial({color:0xf7dccb}),shellShape=new T.SphereGeometry(1,8,5),whelkShape=new T.ConeGeometry(.045,.15,7)
 for(let n=1;n<=10;n++){
   const z=6-n,row={n,z,kind:'_',speed:0,cars:[],rafts:[],logs:[],bars:[]}
   row.bank=new T.Group()
   box(row.bank,bank,0,.015,z,12,.12,.999)
   planks(row.bank,z)
   weld(row.bank);scene.add(row.bank)
   row.road=new T.Group()
   box(row.road,pavement,0,.015,z,12,.12,.999)
   for(let i=-5;i<=5;i++)box(row.road,field.gold,i,.083,z-.47,.51,.014,.045)
   weld(row.road);scene.add(row.road)
   row.kerbs=[.43,-.43].map(offset=>{
     const kerb=new T.Group()
     for(let k=-3;k<=3;k++)box(kerb,field.gold,k*1.69,.078,z+offset,1.64,.012,.044)
     weld(kerb);scene.add(kerb)
     return kerb
   })
   for(let j=0;j<3;j++){
     if(uses(n,'c')){
       const obj=new T.Group();obj.name='traffic';scene.add(obj);obj.position.z=z
       // obj.children[0] is the body: it is turned to face the way its lane runs, and repainted once per car.
       const body=new T.Group()
       // Each body rides the far side of its lane from the lens, so the otter waiting on the near kerb stands clear of it.
       body.name='Comet';body.userData.ready=true;body.position.set(0,.077,-.1)
       body.add(carKinds[(j+2*n)%3].clone());obj.add(body)
       obj.userData.body={x:.9,z:.38}
       const shade=mesh(obj,flat,carShade,.02,.099,-.08)
       shade.scale.set(1.95,1,.84)
       obj.userData.paint=carPaint[(j+n)%4]
       // The shell carries its own lamps. Each end adds only a small warm bloom and a faint throw on the tarmac, in a
       // group mirrored to face the way the lane runs, so the lamps never outshine a pearl or a lantern.
       const lights=new T.Group()
       obj.add(lights);lights.position.z=-.1
       for(const s of [-1,1]){
         glow(lights,0xffc27a,.24,.84,.23,s*.19,.42)
         glow(lights,0xff4a30,.2,-.86,.27,s*.14,.38)
       }
       const throwLight=mesh(lights,flat,beamInk,1.4,.02,0)
       throwLight.scale.set(1.05,1,.6);throwLight.renderOrder=2
       obj.userData.lights=lights
       row.cars.push(obj)
     }
     if(uses(n,'r')){
       const obj=new T.Group();obj.name='raft';scene.add(obj);obj.position.z=z
       artifact(obj,'LanternRaft')
       row.rafts.push(obj)
     }
     if(uses(n,'s')){
       const obj=new T.Group();obj.name='sinker';scene.add(obj);obj.position.z=z
       for(let k=-2;k<=2;k++)box(obj,k%2?moss:driftwood,.07*(k%2),.05,k*.17,2.74-.11*Math.abs(k),.13,.15)
       for(const s of [-1,1])box(obj,edge,s*.95,.115,0,.07,.03,.84)
       box(obj,driftwood,1.12,.36,.3,.045,.6,.045)
       box(obj,rag,1.26,.56,.3,.26,.16,.02)
       weld(obj)
       obj.userData.load=0;obj.userData.down=false
       row.logs.push(obj)
     }
   }
   if(uses(n,'t'))for(const x of barColumns(n)){
     const turn=(n+row.bars.length)%2?1:-1
     const obj=new T.Group();obj.name='sandbar';scene.add(obj)
     obj.userData.x=x;obj.position.z=z
     const mound=mesh(obj,barShape,sandInk,0,-.09,0)
     mound.scale.set(1.04*turn,.16,.44)
     // Reeds, two shells and a whelk sit on the crown, merged into one piece per paint.
     const dress=new T.Group(),lie=(px,pz)=>-.09+.16*Math.sqrt(Math.max(0,1-(px/1.04)**2-(pz/.44)**2))
     for(let k=0;k<5;k++){
       const blade=box(dress,reed,turn*(-.7+k*.07),lie(-.7+k*.07,.12)+.14+.04*(k%3),.12+.05*(k%2),.028,.36+.09*(k%3),.028)
       blade.rotation.z=turn*(.09*k-.2);blade.rotation.x=.08*(k%2)
     }
     for(const [px,pz,size,spin] of [[.5,.14,.075,.4],[.28,-.16,.055,1.9]]){
       const shellAt=mesh(dress,shellShape,conchInk,turn*px,lie(px,pz)+.012,pz)
       shellAt.scale.set(size,size*.5,size*.82);shellAt.rotation.y=spin
     }
     const whelk=mesh(dress,whelkShape,conchInk,turn*-.18,lie(-.18,.2)+.03,.2)
     whelk.rotation.set(0,turn*.7,1.35)
     weld(dress);obj.add(dress)
     // The foam line lies on the water and follows the waterline in as the tide covers the bar.
     obj.userData.foam=mesh(obj,flat,foamInk,0,-.146,0)
     obj.userData.foam.scale.set(2.7,1,1.5)
     row.bars.push(obj)
   }
   rows[n]=row
 }
 // The goal ring is a cast bronze hoop with a lit inner lip, a skin of light across the opening,
 // rivets, a halo behind it and a pool of gold on the planks below.
 const bronze=alloy(0xc9781e,.55,.34),rivet=alloy(0xffd98a,.7,.25)
 const queueShape=new T.SphereGeometry(.26,14,10),queueCap=new T.CylinderGeometry(.12,.12,.06,10),queueInk=new T.MeshStandardMaterial({color:0xff9a3c,emissive:0xff6a10,emissiveIntensity:.75,roughness:.7,metalness:0}),queueRib=new T.TorusGeometry(.262,.014,5,20).rotateX(Math.PI/2),queueDark=alloy(0x1b1216,.2,.6)
 const film=new T.MeshBasicMaterial({color:0xffc04a,map:soft,transparent:true,opacity:.34,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
 const filmShape=new T.CircleGeometry(.5,28),hoopShape=new T.TorusGeometry(.63,.075,10,48),stud=new T.OctahedronGeometry(.07)
 const gates=gateColumns.map((x,i)=>{
   const gate=ring(scene,lamp,.54,.059,x,.47,-6.55)
   gate.name='Lantern gate '+i
   const frame=new T.Group()
   mesh(frame,hoopShape,bronze,0,0,0)
   for(let k=0;k<8;k++)mesh(frame,stud,rivet,.63*Math.cos(k*Math.PI/4),.63*Math.sin(k*Math.PI/4),0).scale.set(1,1,2.2)
   weld(frame);gate.add(frame)
   gate.userData.film=mesh(gate,filmShape,film,0,0,0)
   gate.userData.halo=glow(gate,0xffb236,2.5,0,0,-.12,.5)
   return gate
 })
 const gatePool=pool(0xffa62e,2.7,.6),gateLight=new T.PointLight(0xffb040,0,4.2)
 scene.add(gateLight)
 const charmPool=pool(0xff5f86,1.5,.5)
 // The lanterns still to be carried wait in a row on the dock behind the start, one fewer after every crossing.
 const queue=Array.from({length:4},(_,i)=>{
   const waitingLamp=new T.Group()
   waitingLamp.position.set((i<2?-1:1)*(.95+.66*(i%2)),.1,6.66+.06*(i%2));waitingLamp.name='Waiting lantern';scene.add(waitingLamp)
   mesh(waitingLamp,queueShape,queueInk,0,.3,0).scale.set(1,.86,1)
   for(const s of [-1,1])mesh(waitingLamp,queueCap,s>0?rivet:queueDark,0,.3+s*.23,0).scale.setScalar(s>0?.6:1)
   box(waitingLamp,queueDark,0,.03,0,.3,.06,.3)
   for(const k of [-1,0,1])mesh(waitingLamp,queueRib,band,0,.3+k*.1,0).scale.setScalar(k?.9:1)
   weld(waitingLamp)
   glow(waitingLamp,0xffb44e,.8,0,.34,0,.22)
   return waitingLamp
 })
 // A delivered lantern stays lit at its door.
 const lit=gateColumns.map(x=>glow(scene,0xffb74a,1.5,x,.62,-6.75,0))
 const charm=mesh(scene,new T.OctahedronGeometry(.31),neon(0xff557e),2,.61,1)
 charm.name='Charm'
 // The brass band lies level round the jewel: seen edge-on it read as a flag on a pole.
 ring(charm,edge,.4,.034,0,0,0).rotation.x=Math.PI/2
 charm.scale.setScalar(.66)
 glow(charm,0xff6280,1.5,0,0,0)
 const pearlShell=new T.SphereGeometry(.23,14,10),mote=new T.OctahedronGeometry(.04)
 const shellInk=new T.MeshBasicMaterial({color:0x9ff4ff,transparent:true,opacity:.26,depthWrite:false,blending:T.AdditiveBlending})
 const moteInk=new T.MeshBasicMaterial({color:0xf2ffff})
 const pearls=Array.from({length:3},()=>{
   const pearl=mesh(scene,new T.SphereGeometry(.15,14,10),neon(0xe6fbff,1.5),0,.5,0)
   pearl.name='Pearl'
   glow(pearl,0x9ff4ff,.95,0,0,0,.7)
   // A soft shell of light and two motes in orbit give the pearl a body; its pool lights whatever carries it.
   mesh(pearl,pearlShell,shellInk,0,0,0)
   for(const s of [-1,1])mesh(pearl,mote,moteInk,s*.27,s*.06,0)
   pearl.userData.pool=pool(0xa9f4ff,1.15,.5)
   return pearl
 })
 // Beads above the head count an unbroken run of forward hops.
 const beads=new T.Group()
 beads.name='Chain';scene.add(beads)
 const beadInk=neon(0x9dfff0,1.6)
 for(let i=0;i<9;i++)mesh(beads,new T.OctahedronGeometry(.055),beadInk,(i-4)*.15,.07*Math.cos((i-4)*.5),0)
 // Chevrons slide across the board one beat before a gust lands.
 const gustSign=new T.Group()
 gustSign.name='Gust';gustSign.visible=false;scene.add(gustSign)
 const gustInk=new T.MeshBasicMaterial({color:0xd8f4ff,transparent:true,opacity:.9})
 for(let k=-1;k<=1;k++)for(const s of [-1,1])box(gustSign,gustInk,k*.62+.11,s*.13,0,.4,.07,.03).rotation.z=-s*.7
 const streaks=180,rain=new Float32Array(streaks*6),drops=new Float32Array(streaks*3)
 for(let i=0;i<streaks*3;i+=3){
   drops[i]=18*(((i*.6180339)%1)-.5);drops[i+1]=7*((i*.3819)%1);drops[i+2]=16*(((i*.7548)%1)-.5)
 }
 const rainGeometry=new T.BufferGeometry()
 rainGeometry.setAttribute('position',new T.BufferAttribute(rain,3))
 const rainfall=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({color:0xcfe6f5,transparent:true,opacity:.42,depthWrite:false}))
 rainfall.name='Rain';rainfall.frustumCulled=false;rainfall.visible=false
 scene.add(rainfall)
 const fx=sparks(scene,90,.2)
 // Round, soft motes: a bare point is a hard square, which reads as a debug mark at this size.
 fx.points.material.map=soft
 fx.gravity=5
 // Bespoke beats, all pooled and made here: ripples that spread on water or planks, a column of spray or light,
 // a star where a truck hits, streaks of wind, and a ribbon behind an unbroken run of hops.
 const lit0=color=>new T.MeshBasicMaterial({color,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
 // A ripple is a brushed ring, not a ruled circle: a soft band that thins and breaks round its length like a dry
 // brush stroke, so it reads as paint on the water or the planks and never as a targeting mark.
 const loop=new T.PlaneGeometry(2,2),strokePixels=new Uint8Array(96*96*4)
 for(let i=0;i<9216;i++){
   const u=(i%96-47.5)/48,v=(Math.floor(i/96)-47.5)/48,r=Math.hypot(u,v),a=Math.atan2(v,u)
   const body=.62+.38*Math.sin(a*3+1.3)*Math.sin(a*7+.4),width=.05+.045*body
   const band=Math.max(0,1-Math.abs(r-.86)/width),dry=.55+.45*Math.sin(a*23+r*40)
   strokePixels.set([255,255,255,Math.round(255*band*band*(3-2*band)*Math.max(0,body)*(.7+.3*dry))],4*i)
 }
 const strokeMap=new T.DataTexture(strokePixels,96,96)
 strokeMap.magFilter=strokeMap.minFilter=T.LinearFilter;strokeMap.needsUpdate=true
 const ripples=Array.from({length:10},()=>{
   const ink=lit0(0xffffff),object=mesh(scene,loop,ink,0,0,0)
   ink.map=strokeMap
   object.visible=false;object.renderOrder=3;object.name='Ripple'
   return {object,ink,age:1,size:1,rate:1,upright:false,strength:1}
 })
 let rippleNext=0
 function ripple(px,py,pz,color,size,rate=2,upright=false,strength=.85){
   // Rings stay local to the point of contact. One on the river lies on the water itself, so every raft, log and
   // sandbar is drawn over it; anything wider than a body is quick and faint.
   if(!upright&&py<.1)py=(water?water.position.y:-.09)+.03
   size=Math.min(size,upright?1.6:1.15)
   if(size>.8){rate=Math.max(rate,4.2);strength=Math.min(strength,.5)}
   const wave=ripples[rippleNext++%ripples.length]
   wave.object.position.set(px,py,pz);wave.ink.color.setHex(color)
   wave.age=0;wave.size=size;wave.rate=rate;wave.upright=upright;wave.strength=strength
   if(!upright)wave.object.rotation.set(-Math.PI/2,0,0)
   wave.object.scale.setScalar(.01);wave.object.visible=true
 }
 const spout=new T.CylinderGeometry(.34,.1,1,14,1,true).translate(0,.5,0)
 const columns=Array.from({length:4},()=>{
   const ink=lit0(0xffffff),object=mesh(scene,spout,ink,0,0,0)
   object.visible=false;object.name='Column'
   return {object,ink,age:1,height:1,width:1,strength:.8}
 })
 let columnNext=0
 // A column that rises where the otter stands is kept faint, so it never veils the body inside it.
 function column(px,py,pz,color,height,width=1,strength=.8){
   const jet=columns[columnNext++%columns.length]
   jet.object.position.set(px,py,pz);jet.ink.color.setHex(color)
   jet.age=0;jet.height=height;jet.width=width;jet.strength=strength;jet.object.visible=true
 }
 const starShape=new T.BufferGeometry()
 {
   const at=[],order=[]
   for(let k=0;k<16;k++){const a=k*Math.PI/8,r=k%2?.34:1;at.push(Math.cos(a)*r,Math.sin(a)*r,0)}
   at.push(0,0,0)
   for(let k=0;k<16;k++)order.push(16,k,(k+1)%16)
   starShape.setAttribute('position',new T.Float32BufferAttribute(at,3));starShape.setIndex(order)
 }
 const starInk=lit0(0xffb24a),star=mesh(scene,starShape,starInk,0,0,0)
 star.visible=false;star.renderOrder=4;star.name='Impact'
 let starAge=1
 const gale=Array.from({length:6},()=>{
   const ink=lit0(0xe4f6ff),object=mesh(scene,flat,ink,0,0,0)
   object.visible=false;object.name='Wind'
   return {object,ink,age:1,speed:0}
 })
 function wind(direction,count,power=1){
   for(let i=0;i<count;i++){
     const gust=gale[i]
     gust.age=-.05*i;gust.speed=direction*(7+2*i)*power
     gust.object.position.set(pip.position.x-direction*(1.1+.3*i),pip.position.y+.25+.22*((i*5)%4),pip.position.z+.5-.33*((i*3)%4))
     gust.object.scale.set(1.5+.3*i,1,.05);gust.object.visible=true
   }
 }
 const tailN=12,tailAt=new Float32Array(tailN*6),tailPast=new Float32Array(tailN*3),tailShape=new T.BufferGeometry()
 {
   const fade=new Float32Array(tailN*6),order=[]
   for(let i=0;i<tailN;i++){
     fade.fill((1-i/(tailN-1))**1.4,i*6,i*6+6)
     if(i<tailN-1)order.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2)
   }
   tailShape.setAttribute('position',new T.BufferAttribute(tailAt,3))
   tailShape.setAttribute('color',new T.BufferAttribute(fade,3))
   tailShape.setIndex(order)
 }
 const tailInk=lit0(0x9dfff0)
 tailInk.vertexColors=true
 const tail=new T.Mesh(tailShape,tailInk)
 tail.frustumCulled=false;tail.visible=false;tail.name='Run ribbon'
 scene.add(tail)
 // A ring of frost lies round the otter for as long as the river is held.
 const frost=mesh(scene,new T.RingGeometry(.57,.62,40),lit0(0xcdf6ff),0,0,0)
 frost.rotation.x=-Math.PI/2;frost.visible=false;frost.name='Frost'
 // Springs carry the otter's weight: a squash on landing, a lantern that swings past and settles, a lean into a sidestep.
 function settle(spring,stiff,damp,dt){
   for(let left=Math.min(dt,.1);left>1e-6;left-=1/90){
     const h=Math.min(left,1/90)
     spring.v+=(-stiff*spring.x-damp*spring.v)*h;spring.x+=spring.v*h
   }
 }
 // Project the next hop onto the lane at landing time, including the end of a freeze.
 const preview=new T.Group()
 preview.name='Next landing'
 scene.add(preview)
 // A paper lantern on a cord hangs over the landing: lit jade inside a jade ring when the hop is safe,
 // a dark vermilion lantern with no light while the player should wait. The first child is the lit state.
 const safe=new T.Group()
 preview.add(safe)
 const paper=(lit)=>new T.MeshBasicMaterial({map:daub(64,64,(u,v,x,y)=>{
   const rib=Math.abs(((v*7+.5)%1)-.5)<.09?1:0,grain=speck(x,y)-.5
   const side=Math.abs(((u*2)%1)-.5)*2,core=Math.max(0,1-Math.abs(v-.5)*2.1)
   const drag=speck(x>>3,3)-.5
   return (lit?[128,255,226]:[150,44,34]).map((c,k)=>{
     let tone=lit?c*(.6+.46*core)+[70,12,30][k]*core*core*(1-.5*side):c*(.5+.55*core)+[70,26,8][k]*core*core
     tone*=1-(lit?.3:.5)*rib+.1*drag+.07*grain
     return Math.max(0,Math.min(255,tone))
   })
 })})
 const globe=new T.SphereGeometry(.3,20,14)
 const lacquer=new T.MeshBasicMaterial({color:0x1b1216}),gilt=new T.MeshBasicMaterial({color:0xe2ad55}),cord=new T.MeshBasicMaterial({color:0x8d2f2c})
 const litBody=mesh(safe,globe,paper(true),0,0,0)
 litBody.scale.set(1.06,.9,1.06)
 glow(safe,0x8ffff2,1.5,0,0,.1,.5)
 glow(safe,0xf2fff6,.55,0,0,.34,.6)
 mesh(safe,new T.TorusGeometry(.47,.028,6,44),new T.MeshBasicMaterial({color:0x8ffff2}),0,0,0)
 const stop=new T.Group()
 preview.add(stop)
 mesh(stop,globe,paper(false),0,0,0).scale.set(.98,.84,.98)
 glow(stop,0xff5a36,.5,0,-.03,.32,.3)
 // Ink keyline, lacquer caps, cord and tassel are shared by both states.
 mesh(preview,globe,new T.MeshBasicMaterial({color:0x160d12,side:T.BackSide}),0,0,0).scale.set(1.15,.98,1.15)
 for(const s of [-1,1]){
   mesh(preview,new T.CylinderGeometry(.13,.15,.07,14),lacquer,0,s*.275,0).scale.y=s
   mesh(preview,new T.CylinderGeometry(.155,.155,.02,14),gilt,0,s*.24,0)
 }
 box(preview,cord,0,.43,0,.026,.24,.012)
 mesh(preview,new T.OctahedronGeometry(.05),gilt,0,.57,0)
 mesh(preview,new T.OctahedronGeometry(.042),gilt,0,-.35,0)
 for(const k of [-1,0,1])box(preview,cord,k*.028,-.49,0,.02,.22,.01).rotation.z=k*.12
 let collected,refill,difficulty,voyage,quota,reason,layout,charmRow,river
 let lift=0,x,n,jump,origin,waiting,cool,ice,life,delivered,clock,time,penalty
 let top,chain,chainTime,maxChain,hopPoints,haul,tripHaul,sets,deaths,tripDeaths,stormDeaths,freezes,shoved
 let checkpoint,banner,gustTime,gustCount,warned,flash,thunder,gloom,shake,ending,elapsed,carrier,finished
 const gateX=()=>gateColumns[voyage.gates[Math.min(delivered,quota-1)]]
 function home(row=0){
   n=row;x=jump=lift=0;waiting=null;pip.rotation.set(-.28,0,0);pip.position.set(0,.08,6-row);origin=pip.position.clone()
   face=turn=idle=0;wasFlying=false;tailLive=0;tail.visible=false
   for(let i=0;i<tailN;i++){tailPast[3*i]=0;tailPast[3*i+1]=.63;tailPast[3*i+2]=6-row}
 }
 // Swap the ten middle rows for the next crossing.
 function sail(){
   layout=layouts[voyage.trips[Math.min(delivered,quota-1)]]
   // Later crossings run faster. The world clock itself keeps one rate, so tide and bobbing stay readable.
   let roads=0,rivers=5
   const surge=1+.08*Math.min(delivered,quota-1)
   charmRow=river=0
   for(let k=1;k<=10;k++){
     const row=rows[k],kind=row.kind=layout.rows[k-1]
     const side=k%2?1:-1
     row.speed=kind==='c'?side*(1.78+.32*++roads)*surge*(layout.storm?1.1:1):kind==='_'||kind==='t'?0:side*(1.04+.07*++rivers)*surge*(layout.storm?1.25:1)
     if(kind==='_'&&!charmRow)charmRow=k
     if(kind!=='_'&&kind!=='c'&&!river)river=k
     row.bank.visible=kind==='_';row.road.visible=kind==='c'
     row.kerbs[0].visible=kind==='c'&&layout.rows[k-2]!=='c'
     row.kerbs[1].visible=kind==='c'&&layout.rows[k]!=='c'
     for(const [list,match] of [[row.cars,'c'],[row.rafts,'r'],[row.logs,'s'],[row.bars,'t']])for(const o of list){
       o.visible=kind===match
       // Parked pieces stay far outside every reach.
       if(!o.visible)o.position.x=99
     }
     for(const o of row.logs){o.userData.load=0;o.userData.down=false}
     for(const o of row.cars)o.userData.lights.scale.x=Math.sign(row.speed||1)
     for(const o of row.cars)o.children[0].rotation.y=-Math.sign(row.speed||1)*Math.PI/2
   }
   layout.pearls.forEach(([row,column],i)=>{
     const pearl=pearls[i],kind=layout.rows[row-1]
     pearl.visible=true
     pearl.userData.row=row
     pearl.userData.ride=kind==='r'?rows[row].rafts[column]:kind==='s'?rows[row].logs[column]:null
     pearl.position.set(column,.5,6-row)
   })
   charm.visible=true
   charm.position.set(delivered%2?-2:2,.3,6.26-charmRow)
   top=checkpoint=tripHaul=tripDeaths=gustTime=0;warned=false;carrier=null
   flow(0);showGate()
 }
 function showGate(){
   gates.forEach((o,i)=>{o.visible=ending<=0&&i===voyage.gates[Math.min(delivered,quota-1)]})
   queue.forEach((o,i)=>{o.visible=i<quota-delivered-1})
 }
 // Place every moving piece for the current world clock. still is unfrozen real time.
 function flow(still){
   const tide=tideAt(clock)
   for(let k=1;k<=10;k++){
     const lane=rows[k]
     if(lane.kind==='c')lane.cars.forEach((o,i)=>{
       o.position.x=mod(lane.speed*clock+i*5+lane.n*2.1+7.5,15)-7.5
       if(o.userData.paint&&o.children[0].userData.ready){
         o.children[0].traverse(m=>{
           if(m.isMesh&&m.material.name==='Racing red'){
             m.material=m.material.clone();m.material.color.setHex(o.userData.paint)
             m.material.emissive.setHex(o.userData.paint);m.material.emissiveIntensity=.16
           }
         })
         o.userData.paint=null
       }
     })
     else if(lane.kind==='r')lane.rafts.forEach((o,i)=>{
       o.position.x=mod(lane.speed*clock+i*5+lane.n*2.1+7.5,15)-7.5
       o.position.y=.39+.39*Math.sin(clock*2.4+lane.n*1.03)
     })
     else if(lane.kind==='s')lane.logs.forEach((o,i)=>{
       const state=o.userData
       o.position.x=mod(lane.speed*clock+i*5+lane.n*2.1+7.5,15)-7.5
       // An empty log drains and floats back up. A drowned one must drain completely first.
       if(o!==carrier){
         state.load=Math.max(0,state.load-still/1.5)
         if(!state.load)state.down=false
       }
       const sunk=state.down?1:T.MathUtils.smoothstep(state.load,.2,1)
       o.position.y=.24-.62*sunk+.02*Math.sin(clock*3+i)
       o.rotation.z=.16*state.load*Math.sin(elapsed*17+i)*(state.down?0:1)
       o.rotation.x=.05*Math.sin(clock*2.1+i*2)
     })
     else if(lane.kind==='t')lane.bars.forEach(o=>{
       o.position.x=o.userData.x
       o.position.y=.07-.4*T.MathUtils.smoothstep(tide,ebb-.22,ebb+.2)
       const foam=o.userData.foam,level=(water?water.position.y:-.09)+.014-o.position.y,cut=1-((level+.09)/.16)**2
       foam.visible=cut>.03;foam.position.y=level
       if(foam.visible){const f=Math.sqrt(cut);foam.scale.set(2.7*f,1,1.5*f)}
     })
   }
 }
 function reset(){
   difficulty=modeIndex(api.mode);voyage=voyages[difficulty];quota=voyage.trips.length
   delivered=0
   home();reason='';collected=refill=0;life=voyage.lives
   clock=penalty=cool=ice=0;time=voyage.start
   chain=chainTime=maxChain=hopPoints=haul=sets=deaths=stormDeaths=freezes=shoved=0
   banner=gustCount=flash=thunder=shake=ending=elapsed=0;finished=false
   sail()
   gloom=gloomOf[voyage.trips[0]]
   fx.reset()
   for(const o of lit)o.material.opacity=0
   for(const wave of ripples){wave.age=1;wave.object.visible=false}
   for(const jet of columns){jet.age=1;jet.object.visible=false}
   for(const gust of gale){gust.age=1;gust.object.visible=false}
   star.visible=frost.visible=false;starAge=1
   bounce.x=bounce.v=swing.x=swing.v=lean.x=lean.v=0
   beat=dizzy=nearCool=cheer=spark=0;arrive=1
   pip.scale.setScalar(.94)
 }
 reset()
 function press(key){
   if(ending>0||finished)return
   if(key==='action'&&!blocked(api,'freeze',{cool:cool>1e-6})){
     ice=[2.6,1.85,1.6][difficulty];cool=[4,7,7][difficulty];freezes++;api.sound?.('freeze')
     ripple(pip.position.x,pip.position.y+.05,pip.position.z,0xcdf6ff,.86,4.4,false,.4);ripple(pip.position.x,pip.position.y+.05,pip.position.z,0xffffff,.55,3.4,false,.6)
     fx.emit(pip.position,0xdffaff,14,2.4,1.6,.6);bounce.v-=1.6
   }
   if(['up','left','right','down'].includes(key))waiting=key
 }
 function follow(){
   // One rule for every row and both formats: the lens keeps a fixed offset from the otter, so the otter is always
   // the same size in the lower middle of the frame. It looks down steeply enough that a raft riding high in the lane
   // in front never stands across the otter, and steeper still on a tall screen, where the lanes fill the height.
   const px=pip.position.x,tall=1-T.MathUtils.smoothstep(camera.aspect,.62,1.05)
   const ahead=1.7+.6*tall,rise=4.31+3.49*tall,back=3.9+2.95*tall
   // On the last rows the gate has to be in view as well. The lens slides toward it only while the otter stays in
   // the middle third of the width, and backs off for whatever the slide cannot cover.
   const finish=T.MathUtils.smoothstep(6-pip.position.z,9.6,10.9)
   const span=Math.hypot(rise-.13,back),lens=.488*camera.aspect,line=pip.position.z-ahead
   const near=span-((rise-.13)*.37+back*ahead)/span,deep=span-((rise-.13)*.34+back*(-6.55-line))/span
   const gap=gateX()-px,far=Math.abs(gap)
   const dolly=1+Math.max(0,(far-lens*(.31*near+.72*deep))/(1.03*lens*span))*finish
   const slide=Math.min(Math.max(0,far-.72*lens*(deep+(dolly-1)*span)),.31*lens*(near+(dolly-1)*span))*finish
   // On a tall screen the lens stops short of the far bank, so the painted shore never fills more than the top quarter.
   const top=Math.atan2(rise-.13,back)-Math.atan(.244/camera.zoom)
   const reach=(.13+(rise-.13)*dolly)/Math.tan(top)-back*dolly
   pivot.set(px+Math.sign(gap)*slide,.13,Math.max(line,reach-11.5-40*(1-tall)))
   if(shake>0)pivot.x+=.07*shake*Math.sin(elapsed*83)
   camera.position.set(pivot.x,.13+(rise-.13)*dolly,pivot.z+back*dolly)
   camera.lookAt(pivot)
   // On a tall screen the lighthouse stands only as far out of the sea as the frame can hold, so its lamp is never cut
   // by the top edge and it rises over the water as the otter nears the far bank. A wide screen lowers it by no more than its rocks and first storey.
   const edge=Math.atan2(camera.position.y-pivot.y,camera.position.z-pivot.z)-Math.atan(.488/camera.zoom)
   tower.position.y=edge>0?Math.max(-1.5-9*tall,Math.min(0,camera.position.y-(camera.position.z+8.3)*Math.tan(edge)-3.62)):0
   beam.position.y=2.735+tower.position.y
   key.target.position.set(Math.round(pivot.x*8)/8,0,Math.round((pivot.z-.6)*8)/8)
   key.position.copy(key.target.position).add(sunFrom)
   rim.target.position.copy(pip.position)
   rim.position.set(pip.position.x-2.6,3.4,pip.position.z-6)
 }
 // The platform under a column of this row, at an offset of world time.
 function footing(row,column,ahead=0){
   const at=o=>Math.abs(column-o.position.x-row.speed*ahead)
   if(row.kind==='c')return !row.cars.some(o=>at(o)<reach.c)
   if(row.kind==='r')return row.rafts.some(o=>at(o)<reach.r)
   if(row.kind==='s')return row.logs.some(o=>!o.userData.down&&at(o)<reach.s)
   if(row.kind==='t')return row.bars.some(o=>Math.abs(column-o.userData.x)<reach.t)&&tideAt(clock+ahead)<ebb
   return true
 }
 function finish(won){
   finished=true
   const stormClear=won&&!!layout.storm
   const score=hopPoints+haul*150+sets*300+collected*120+delivered*500+(stormClear?500:0)+(won?Math.ceil(time)*10+life*100:0)
   api.finish(won?'燈塔點亮':'錯過船班',(won?'':life<=0?reason+' · ':'時間到 · ')+delivered+' 盞 · 珍珠 '+haul+' · 連跳 ×'+maxChain+' · '+score+' 分',score,won,
     {acts:quota,delivered,deaths,pearls:haul,pearlSets:sets,charms:collected,maxChain,freezes,shoved,stormDeaths,stormClear,
      lives:life,time:+elapsed.toFixed(1),left:Math.max(0,Math.ceil(time))})
 }
 function update(dt,active,h){
   if(!active)dt=0
   refill-=dt;banner-=dt
   charm.position.x=delivered%2?-2:2
   charm.position.z=6.26-charmRow
   charm.rotation.y+=dt*2.2
   charm.position.y=.3+.04*Math.sin(clock*4)
   field.tick(dt);ice-=dt;cool-=dt;penalty-=dt
   if(ending<=0&&!finished){time-=dt;elapsed+=dt}
   if(ice<=0&&ice+dt>0)api.sound?.('thaw')
   if(cool<=0&&cool+dt>0)api.sound?.('ready')
   const speed=[.72,1,1.15][difficulty]
   const still=Math.min(dt,Math.max(0,-ice)),delta=still*speed
   clock+=delta
   const tide=tideAt(clock),tidal=layout.rows.includes('t')
   if(water)water.position.y=-.09+(tidal?.045*tide:0)
   flow(still)
   for(const pearl of pearls){
     if(!pearl.visible)continue
     const ride=pearl.userData.ride
     if(ride){pearl.position.x=ride.position.x;pearl.position.y=ride.position.y+.62}
     else pearl.position.y=.5+.06*Math.sin(clock*3+pearl.position.x)
     pearl.rotation.y+=dt*1.5
   }
   showGate()
   gates.forEach(o=>{o.rotation.y=.47*Math.sin(clock*2);o.position.y=.62+.1*Math.sin(time*4)})
   beat+=dt
   {
     const gate=gates[voyage.gates[Math.min(delivered,quota-1)]],pulse=.5+.5*Math.sin(beat*3.1)
     gatePool.visible=gate.visible
     gatePool.position.set(gate.position.x,.142,gate.position.z+.25)
     gatePool.material.opacity=.5+.2*pulse
     gateLight.position.set(gate.position.x,gate.position.y+.1,gate.position.z+.7)
     gateLight.intensity=gate.visible?2.6+1.2*pulse+2.4*gloom:0
     film.opacity=.26+.16*pulse
     gate.userData.halo.material.opacity=.4+.2*pulse
     charmPool.visible=charm.visible
     charmPool.position.set(charm.position.x,.142,charm.position.z)
     charmPool.material.opacity=.42+.16*Math.sin(beat*4)
     for(const pearl of pearls){
       const under=pearl.userData.pool,ride=pearl.userData.ride
       under.visible=pearl.visible
       under.position.set(pearl.position.x,ride?ride.position.y+.21:.142,pearl.position.z)
       pearl.scale.setScalar(1+.07*Math.sin(beat*5+pearl.position.z))
     }
   }
   // Weather follows the crossing: dusk for the tide, night, then the storm.
   gloom+=(gloomOf[voyage.trips[Math.min(delivered,quota-1)]]-gloom)*(1-Math.exp(-dt*1.4))
   flash=Math.max(0,flash-dt*3.2)
   if(layout.storm&&ending<=0){
     thunder+=dt
     if(thunder>5.4){thunder=0;flash=1;api.sound?.('rock',0,.6)}
   }
   scene.background.copy(calm).lerp(dark,gloom).lerp(bolt,.55*flash)
   sky.material.uniforms.skyGain.value=.91*(1-.2*gloom)+.5*flash;sky.material.uniforms.gloom.value=gloom
   for(const {light,base} of lights)light.intensity=base*(1-.62*gloom)+(light.isHemisphereLight?2.2*flash:0)
   lampLight.intensity=.56+1.5*gloom
   // The fill takes its colours from the painted sky above and the planks or the night water below.
   fill.color.copy(skyDay).lerp(skyNight,gloom);fill.groundColor.copy(floorDay).lerp(floorNight,gloom)
   rim.color.copy(rimDay).lerp(rimNight,gloom)
   sandInk.color.copy(sandDay).lerp(sandNight,.85*gloom);foamInk.color.copy(sandDay).lerp(mistNight,.6*gloom)
   mistInk.color.copy(mistDay).lerp(mistNight,gloom);lapInk.color.copy(mistInk.color)
   rim.intensity+=1.5*gloom
   // Less of the flat sky fill, so the key and its shadows carry the modelling.
   if(scene.environmentIntensity>.95)scene.environmentIntensity=.95
   for(const grove of groves){
     const k=1-T.MathUtils.smoothstep(grove.z-pivot.z,1.1,3.1)
     grove.leaf.visible=k>.03;grove.leaf.castShadow=k>.6
     grove.leaf.material.opacity=k
   }
   windows.forEach((o,i)=>{o.material.opacity=i<Math.min(delivered,5)?.85:0})
   const glowing=delivered===quota?1:.25+.5*delivered/quota
   lampRoom.material.color.setHex(0xffc46b).multiplyScalar(.5+1.6*glowing)
   beam.rotation.y+=dt*(delivered===quota?4.2:.7)
   ray.material.opacity=delivered===quota?.34:.05+.12*gloom
   halo.material.opacity=.35+.6*glowing
   rainfall.visible=!!layout.storm
   if(rainfall.visible){
     rainfall.position.copy(pivot)
     const fall=dt*15,lean=(gustCount%2?1:-1)*(warned?1.6:.5)
     for(let i=0;i<streaks;i++){
       const j=i*3,k=i*6
       drops[j+1]-=fall;drops[j]+=lean*fall*.3
       if(drops[j+1]<0)drops[j+1]+=7
       if(Math.abs(drops[j])>9)drops[j]-=18*Math.sign(drops[j])
       rain[k]=drops[j];rain[k+1]=drops[j+1];rain[k+2]=drops[j+2]
       rain[k+3]=drops[j]-lean*.16;rain[k+4]=drops[j+1]+.5;rain[k+5]=drops[j+2]
     }
     rainGeometry.attributes.position.needsUpdate=true
   }
   fx.update(dt)
   for(const wave of ripples){
     if(!wave.object.visible)continue
     wave.age+=dt*wave.rate
     const out=1-(1-Math.min(1,wave.age))**3
     wave.object.scale.setScalar(Math.max(.01,wave.size*out))
     wave.ink.opacity=wave.strength*Math.max(0,1-wave.age)**1.5
     if(wave.upright)wave.object.quaternion.copy(camera.quaternion)
     if(wave.age>=1)wave.object.visible=false
   }
   for(const jet of columns){
     if(!jet.object.visible)continue
     jet.age+=dt*2
     const up=1-(1-Math.min(1,jet.age))**3,wide=jet.width*(.7+.9*jet.age)
     jet.object.scale.set(wide,Math.max(.01,jet.height*up*(1-.35*jet.age)),wide)
     jet.ink.opacity=jet.strength*Math.max(0,1-jet.age)**1.3
     if(jet.age>=1)jet.object.visible=false
   }
   if(star.visible){
     starAge+=dt*4.4
     const out=1-(1-Math.min(1,starAge))**4
     star.scale.setScalar(.2+.75*out);star.quaternion.copy(camera.quaternion);star.rotateZ(starAge*.9)
     starInk.opacity=.95*Math.max(0,1-starAge)
     if(starAge>=1)star.visible=false
   }
   for(const gust of gale){
     if(!gust.object.visible)continue
     gust.age+=dt*2.6
     if(gust.age>0)gust.object.position.x+=gust.speed*dt
     gust.ink.opacity=gust.age<0?0:.75*Math.sin(Math.PI*Math.min(1,gust.age))
     if(gust.age>=1)gust.object.visible=false
   }
   frost.visible=ice>0&&ending<=0
   if(frost.visible){
     // The frost ring stays on the ground under the otter, at the size of its shadow: it never rides a hop
     // into the air, where it would hang over the logs ahead like an overlay.
     frost.position.set(blot.position.x,blot.position.y+.006,blot.position.z)
     frost.rotation.z=beat*.6;frost.scale.setScalar(.7+.03*Math.sin(beat*7))
     frost.material.opacity=.24*Math.min(1,ice*2.5)
   }
   nearCool-=dt
   shake=Math.max(0,shake-dt*3)
   if(!active||finished){follow();return}
   if(ending>0){
     ending-=dt
     pip.rotation.y+=dt*7;pip.position.y=.08+.3*Math.abs(Math.sin(ending*9))
     handle.rotation.z=1.4+.25*Math.sin(beat*11)
     // The winning dance stretches at the top of each bounce and squashes on the planks; gold rises round the tower.
     {
       const high=Math.abs(Math.sin(ending*9)),size=.94
       pip.scale.set(size*(1.1-.2*high),size*(.86+.3*high),size*(1.1-.2*high))
       blot.position.set(pip.position.x,.144,pip.position.z);blot.scale.setScalar(2.1-.8*high)
       lampPool.position.set(pip.position.x,.141,pip.position.z);lampPool.scale.setScalar(2.6);lampPool.material.opacity=.6
       tail.visible=false
       spark-=dt
       if(spark<=0){
         spark=.14
         const turnAt=ending*7
         fx.emit(aim.set(beam.position.x+1.4*Math.cos(turnAt),beam.position.y-.6,beam.position.z+1.4*Math.sin(turnAt)),turnAt%2<1?0xffe2a3:0xfff6d8,5,2.2,2.6,1)
         ripple(pip.position.x,.146,pip.position.z,0xffd36a,2.2,2.2,false,.7)
         ripple(beam.position.x,beam.position.y,beam.position.z,0xffe2a3,1.6,4.2,true,.5)
       }
     }
     follow()
     preview.visible=beads.visible=gustSign.visible=false
     api.suggest?.('')
     api.cue('燈塔點亮',true)
     if(ending<=0)finish(true)
     return
   }
   const landed=jump>0
   jump-=dt
   chainTime-=dt
   if(chainTime<=0)chain=0
   // Storm gusts shove anyone standing on a road or on the water one cell sideways.
   const gustDirection=gustCount%2?1:-1
   if(layout.storm&&voyage.gust){
     gustTime+=still
     if(!warned&&gustTime>voyage.gust-1.2){warned=true;api.sound?.('vault',gustDirection*.6)}
     if(gustTime>=voyage.gust){
       gustTime=0;warned=false;gustCount++
       api.sound?.('dash',gustDirection*.7)
       wind(gustDirection,6)
       if(rows[n]&&rows[n].kind!=='_'&&jump<=0&&penalty<=0&&Math.abs(x+gustDirection)<=5.6){
         origin.copy(pip.position)
         x+=gustDirection;jump=.17;shoved++;waiting=null
         face=gustDirection*.67;pip.rotation.y=turn=face*.6
         lean.v-=gustDirection*9;swing.v+=7;dizzy=.5
         api.feedback?.('陣風推了一格',.7,false)
       }
     }
   }
   if(!landed&&jump<=0&&penalty<=0&&waiting){
     const key=waiting;waiting=null
     origin.copy(pip.position)
     const a=Number(key==='right')-Number(key==='left'),b=Number(key==='up')-Number(key==='down')
     if(Math.abs(x+a)<=5.6&&n+b>=0&&n+b<=12){
       const next=rows[n+b]
       if(next?.kind==='r'&&next.rafts[0].position.y>lift+.59)api.feedback?.('等浮台下降')
       else{
         n+=b;x+=a;jump=Math.max(0,.17-dt);face=a*.67;api.sound?.('hop',x/9,1+n*.035)
         lean.v-=a*6;idle=0
         if(n>top){
           // Only a new row scores, and only hops taken without stopping keep the multiplier.
           top=n
           chain=chainTime>0?Math.min(9,chain+1):1
           chainTime=1.1;maxChain=Math.max(maxChain,chain)
           hopPoints+=20*chain
           if(chain>=3){
             api.sound?.('combo',x/9,.9+chain*.06)
             ripple(blot.position.x,blot.position.y+.012,blot.position.z,chain>=6?0xffd98a:0xf2c890,.4+.02*chain,4.2,false,.5)
           }
         }
       }
     }else api.feedback?.('已到邊界')
   }
   let danger=false,cause=''
   const lane=rows[n]
   carrier=null
   if(lane&&jump<=0){
     if(lane.kind==='c'){
       danger=!footing(lane,x);cause='car'
       // A truck that clears the otter by less than half a cell leaves a rush of air.
       if(!danger&&nearCool<=0&&still>0){
         let gap=9
         for(const o of lane.cars)gap=Math.min(gap,Math.abs(x-o.position.x))
         if(gap<reach.c+.45){
           nearCool=.9
           wind(Math.sign(lane.speed)||1,3,.8)
           ripple(blot.position.x,blot.position.y+.012,blot.position.z,0xffe6c0,.5,4.2,false,.45)
           lean.v-=(Math.sign(lane.speed)||1)*5;swing.v+=4;bounce.v+=1.2
         }
       }
     }
     else if(lane.kind==='r'){
       if(footing(lane,x)){x+=lane.speed*delta;api.learn?.()}else{danger=true;cause='water'}
     }else if(lane.kind==='s'){
       carrier=lane.logs.find(o=>!o.userData.down&&Math.abs(x-o.position.x)<reach.s)||null
       if(carrier){
         x+=lane.speed*delta;api.learn?.()
         const state=carrier.userData,before=state.load
         state.load+=still/voyage.sink
         if(before<.45&&state.load>=.45)api.sound?.('strain',x/9)
         if(state.load>=1){state.down=true;danger=true;cause='sunk'}
       }else{danger=true;cause='water'}
     }else if(lane.kind==='t'){
       if(!footing(lane,x)){danger=true;cause=lane.bars.some(o=>Math.abs(x-o.userData.x)<reach.t)?'tide':'water'}
     }
     if(lane.kind!=='_'&&lane.kind!=='c'&&Math.abs(x)>5.85){danger=true;cause='edge'}
     if(lane.kind==='_'&&!danger)checkpoint=Math.max(checkpoint,n)
   }
   if(landed&&jump<=0&&!danger){
     const wet=lane&&lane.kind!=='_'&&lane.kind!=='c'
     api.sound?.(wet?'raft':'land',x/9)
     fx.emit(pip.position,wet?0xbff6ff:0xe9c79a,wet?6:4,1.3,.6,.3)
     // A raft or log pushes a ripple out across the water; planks and tarmac give a low puff of dust.
     if(wet){ripple(x,.02,6-n,0xbfe9e4,.95,4.2,false,.36);ripple(x,.02,6-n,0xd8f2ea,.62,3.4,false,.4)}
     else ripple(x,.146,6-n,lane?.kind==='c'?0xb9c2cc:0xf0cf9a,.55,4,false,.36)
     bounce.v+=3.4;swing.v-=5
   }
   lift=!lane?0:lane.kind==='r'?lane.rafts[0].position.y:lane.kind==='s'?(carrier?carrier.position.y:.24):lane.kind==='t'?.07:0
   const mix=Math.min(1,1-jump/.17)
   const ground=lane&&lane.kind!=='_'&&lane.kind!=='c' ? .19+lift : .08
   pip.position.lerpVectors(origin,aim.set(x,ground,6-n),mix)
   const hop=Math.sin(mix*Math.PI)
   pip.position.y+=hop*.71
   {
     // Anticipation, stretch and settle: the body dips as it leaves, stretches through the arc, lands in a squash
     // that springs back, and the lantern arm swings behind the move and catches up.
     const flying=jump>0
     if(flying&&!wasFlying)swing.v+=6
     wasFlying=flying
     settle(bounce,210,13,dt);settle(swing,70,6.5,dt);settle(lean,120,11,dt)
     idle=flying||penalty>0?0:idle+dt
     arrive=Math.min(1,arrive+dt/.42);dizzy=Math.max(0,dizzy-dt*1.5);cheer=Math.max(0,cheer-dt*1.4)
     const dip=flying&&mix<.22?Math.sin(mix/.22*Math.PI):0,air=flying&&mix>=.22?Math.sin((mix-.22)/.78*Math.PI):0
     const tense=waiting&&!flying?.06:0,load=carrier?carrier.userData.load:0
     const squash=T.MathUtils.clamp(bounce.x+.13*dip+tense-.2*air-.12*cheer*Math.abs(Math.sin(beat*13)),-.26,.26)
     const breath=.018*Math.sin(beat*2.3),back=1+2.2*(arrive-1)**3+1.2*(arrive-1)**2
     const size=.94*(arrive<1?Math.max(.05,back):1)
     pip.scale.set(size*(1+.55*squash-.5*breath),size*(1-squash+breath),size*(1+.55*squash-.5*breath))
     turn+=(face-turn)*(1-Math.exp(-dt*24))
     const look=idle>2.4?.32*Math.sin((idle-2.4)*1.6)*Math.min(1,idle-2.4):0
     pip.rotation.y=turn+look
     pip.rotation.x=-.28-hop*.12+.026*Math.sin(4*clock)+.16*dip-.05*cheer
     pip.rotation.z=T.MathUtils.clamp(lean.x,-.4,.4)+.26*dizzy*Math.sin(beat*17)+(load>.45?.05*Math.sin(beat*31):0)+(ground>.1?.035*Math.sin(clock*2.3+n):0)
     handle.rotation.z=.27+.22*Math.sin(4*clock)+hop*.82+T.MathUtils.clamp(swing.x,-.7,.9)+.5*cheer
     handle.rotation.x=.23+hop*.62+.4*T.MathUtils.clamp(swing.x,-.7,.9)
     // Grounding: the blot tightens as the otter leaves the deck and the lantern's pool opens up as the light fails.
     blot.position.set(pip.position.x,ground>.1?ground+.022:.144,pip.position.z)
     blot.scale.setScalar(2.1*(1-.42*hop));blot.material.opacity=.66*(1-.45*hop)
     lampPool.position.set(pip.position.x+.3,ground>.1?ground+.019:.141,pip.position.z+.28)
     lampPool.scale.setScalar((1.7+1.5*gloom)*(1+.25*hop));lampPool.material.opacity=(.42+.4*gloom)*(1-.3*hop)
     // A run of three or more draws a ribbon behind the lantern.
     tailPast.copyWithin(3,0,(tailN-1)*3)
     tailPast[0]=pip.position.x;tailPast[1]=pip.position.y+.06;tailPast[2]=pip.position.z+.12
     tailLive=chain>=3?1:tailLive-dt*3
     // The run ribbon read as a pale streak through the otter on every hop toward the lens; the chain beads carry the run.
     tail.visible=false
     if(tail.visible){
       for(let i=0;i<tailN;i++){
         const k=3*i,j=6*i,half=(.07+.01*chain)*(1-i/tailN)
         tailAt[j]=tailPast[k]-half;tailAt[j+3]=tailPast[k]+half
         tailAt[j+1]=tailAt[j+4]=tailPast[k+1];tailAt[j+2]=tailAt[j+5]=tailPast[k+2]
       }
       tailShape.attributes.position.needsUpdate=true
       tailInk.color.setHex(chain>=6?0xfff1a8:0x9dfff0);tailInk.opacity=.2*Math.max(0,tailLive)
     }
   }
   if(n===charmRow&&jump<=0&&!danger&&charm.visible&&Math.abs(x-charm.position.x)<.57){
     charm.visible=false;collected++;cool=0;refill=1;api.sound?.('collect')
     fx.emit(charm.position,0xff7a9a,12,2,1.2,.5)
     column(charm.position.x,.11,charm.position.z,0xff6f96,2.6,.9,.22)
     ripple(charm.position.x,.146,charm.position.z,0xff8fb0,1.9,2,false,.8);ripple(charm.position.x,charm.position.y,charm.position.z,0xffd0de,1.1,2.8,true,.8)
     bounce.v-=2.4;swing.v+=5;cheer=.6
   }
   if(jump<=0&&!danger)for(const pearl of pearls){
     if(!pearl.visible||pearl.userData.row!==n||Math.abs(x-pearl.position.x)>=.62)continue
     pearl.visible=false;haul++;tripHaul++
     fx.emit(pearl.position,0xc8fbff,12,2,1.4,.5)
     api.sound?.('early',x/9,1+.12*tripHaul)
     column(pearl.position.x,pearl.position.y-.3,pearl.position.z,0xbff6ff,1.4+.5*tripHaul,.55,.22)
     ripple(pearl.position.x,pearl.position.y,pearl.position.z,0xeaffff,.7+.2*tripHaul,3,true,.9)
     bounce.v-=2.2;swing.v+=4
     if(tripHaul===3){
       // A full haul: the three pearls answer with a tall warm column and a double ring round the otter.
       column(pip.position.x,pip.position.y,pip.position.z,0xfff0b8,4.2,1.1,.22)
       ripple(pip.position.x,pip.position.y+.06,pip.position.z,0xfff0b8,2.6,1.6,false,.85);ripple(pip.position.x,pip.position.y+.5,pip.position.z,0xa8ffd0,1.5,2.2,true,.8)
       fx.emit(pip.position,0xfff0b8,16,2.4,2.6,.8);cheer=1
       // A full haul is worth a spare life, up to the number the voyage began with.
       sets++
       const spare=life<voyage.lives
       if(spare)life++
       api.sound?.('heal')
       api.feedback?.('滿載 +300'+(spare?' · 補一命':''),1.1,false)
     }else api.feedback?.('珍珠 +150',.7,false)
   }
   if(danger){
     refill=0
     reason={car:'撞車，先看車流再跳',water:'落水，等木筏到圈下',edge:'漂出河道，往中央跳',sunk:'朽木沉了，踩了就走',tide:'漲潮淹過沙洲，等退潮'}[cause]
     life--;deaths++;tripDeaths++;if(layout.storm)stormDeaths++
     chain=chainTime=0;shake=1
     penalty=.49;api.sound?.(cause==='car'?'damage':'water');field.pop(x,6-n)
     fx.emit(pip.position,cause==='car'?0xffb061:0xbfeaff,18,2.6,2,.6)
     // A truck leaves a hard star and a skid ring; the river throws up a spout and two widening rings.
     if(cause==='car'){
       star.position.set(pip.position.x,pip.position.y+.5,pip.position.z+.2);star.visible=true;starAge=0
       ripple(pip.position.x,.146,pip.position.z,0xffb061,2.3,2.4,false,.9)
       fx.emit(pip.position,0xfff0c8,10,3.4,1.2,.4)
     }else{
       const deep=cause==='sunk'||cause==='tide'
       column(pip.position.x,-.02,pip.position.z,deep?0x9fe6ff:0xeaffff,deep?2.1:2.8,deep?1.3:1)
       ripple(pip.position.x,.03,pip.position.z,0xeaffff,1.15,4.2,false,.5);ripple(pip.position.x,.03,pip.position.z,0xbfeaff,.78,2.6,false,.7)
       fx.emit(pip.position,0xffffff,12,1.6,3.4,.8)
     }
     home(difficulty===0?checkpoint:0)
     // Back on the bank the otter pops in from nothing, shakes its head and settles.
     arrive=0;dizzy=1;bounce.x=bounce.v=lean.x=lean.v=0;swing.v=6
     ripple(pip.position.x,.146,pip.position.z,0xfff6e0,1.3,2.6,false,.6)
   }else if(n===12&&jump<=0&&Math.abs(x-gateX())<.68){
     const door=voyage.gates[delivered]
     lit[door].material.opacity=.9
     fx.emit(gates[door].position,0xffc45a,26,3,2.4,.8)
     // The lantern is home: a column of gold stands in the doorway and rings open through the hoop and along the bank.
     column(gates[door].position.x,.1,gates[door].position.z-.35,0xffc45a,4.6,1.3,.5)
     ripple(gates[door].position.x,gates[door].position.y,gates[door].position.z,0xffe6a8,1.7,2,true,.9)
     ripple(gates[door].position.x,.146,gates[door].position.z+.2,0xffb840,3.6,1.5,false,.8)
     delivered++;time+=voyage.extend;api.sound?.('lantern')
     if(delivered===quota){
       ending=1.15;api.sound?.('wave');showGate()
       fx.emit(beam.position,0xffe2a3,30,5,2,1)
       column(beam.position.x,beam.position.y-1,beam.position.z,0xffe2a3,7,2.2)
       ripple(beam.position.x,beam.position.y,beam.position.z,0xfff2c8,1.6,4.2,true,.5)
     }else{
       sail();home();cool=0
       banner=2.4;chain=chainTime=0
       // On the near bank again with a new lantern: a small jump for joy.
       cheer=1;bounce.v=-3.2;swing.v=8
       ripple(0,.146,6,0xffd36a,1.6,2.2,false,.6)
       api.sound?.(layout.storm?'rush':'section')
     }
   }
   follow()
   const next=rows[n+1],hazard=!!next&&next.kind!=='_'
   const high=next?.kind==='r'&&next.rafts[0].position.y>lift+.59
   preview.visible=hazard&&jump<=0&&penalty<=0
   if(preview.visible){
     const duration=dt>0?Math.ceil(.17/dt)*dt:.17
     const ahead=Math.max(0,duration-Math.max(0,ice))*speed
     safe.visible=!high&&footing(next,x,ahead)
     stop.visible=!safe.visible
     // Seen from higher up on a tall screen, the lantern hangs lower so it still reads as over the next cell.
     preview.position.set(x,1.42-.5*(1-T.MathUtils.smoothstep(camera.aspect,.62,1.05))+Math.max(lift,next.kind==='r'?next.rafts[0].position.y:0),5-n)
     preview.quaternion.copy(camera.quaternion)
   }
   beads.visible=chain>=2
   if(beads.visible){
     beads.position.set(pip.position.x,pip.position.y+1.22,pip.position.z)
     beads.quaternion.copy(camera.quaternion)
     beads.children.forEach((bead,i)=>{bead.visible=Math.abs(i-4)<chain/2;bead.rotation.y+=dt*5})
   }
   gustSign.visible=warned
   if(warned){
     gustSign.position.set(pip.position.x+gustDirection*(1.3-1.9*(voyage.gust-gustTime)),1.9,pip.position.z-1.4)
     gustSign.quaternion.copy(camera.quaternion)
     gustSign.scale.set(gustDirection*1.5,1.5,1.5)
   }
   api.suggest?.(preview.visible&&safe.visible?'up':'')
   api.stats('送達 '+delivered+'/'+quota+'　命 '+life+'　凝時 '+(cool>1e-6?Math.ceil(cool)+'s':'就緒')+'　'+Math.max(0,Math.ceil(time))+'s')
   const goal=gateX()-x
   const sinking=carrier&&carrier.userData.load>.45
   const flooding=lane?.kind==='t'&&tide>ebb-.3
   api.cue(penalty>-.5&&reason?reason:refill>0?'凝時恢復　加 120 分':
     banner>0?'第 '+(delivered+1)+' 趟 · '+layout.name+' · '+layout.hint:
     warned?'陣風向'+(gustDirection>0?'右':'左')+'，上岸或站穩':
     ice>0?'潮汐暫停':sinking?'朽木下沉，快跳':flooding?'快漲潮了，離開沙洲':
     n>=11?Math.abs(goal)<.68?'向上送燈':goal>0?'金環在右側':'金環在左側':high?'等浮台下降':
     chain>=2?'連跳 ×'+chain+'　不停步再加分':
     n===charmRow&&charm.visible?'取粉燈恢復凝時':n===0?layout.hint:'',warned&&!!lane&&lane.kind!=='_')
   if(ending<=0&&(life<=0||time<=0))finish(false)
 }
 return {portraits:[photoAnchor(pip,.79,1.01)],reset,press,update,pivot,cancelInput(){waiting=null},
  get intensity(){return layout.storm||river&&n>=river?1:0},get ambience(){return {frozen:ice>0}},
  // Read-only snapshot for tests and replays.
  get state(){return {trip:delivered,layout:voyage.trips[Math.min(delivered,quota-1)],rows:layout.rows,row:n,column:x,top,chain,maxChain,
   life,pearls:haul,sets,charms:collected,deaths,freezes,shoved,checkpoint,tide:tideAt(clock),clock,time,ending:ending>0,
   gust:layout.storm?voyage.gust-gustTime:null,points:hopPoints}}}
},true),{medals,feats})
