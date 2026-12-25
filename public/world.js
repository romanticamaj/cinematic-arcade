import {interceptor} from './jet.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

import {baseFov,flightCamera} from './flight-camera.js'
import {lens} from '../games/lens.js'
import {model} from './scene.js'
import {Theatre,boulder,gouache,inked,painted} from './theatre.js'
import skyURL from '../arcade/gouache/starfall.webp'
import rearURL from './vista.png'
const texture=url=>{
  const t=new T.TextureLoader().load(url)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}
const tmp=new T.Object3D(),color=new T.Color()
function instances(scene,geo,mat,n){
  const mesh=new T.InstancedMesh(geo,mat,n)
  mesh.count=0;mesh.frustumCulled=false;scene.add(mesh)
  return mesh
}
function put(mesh,x,y,z,w,h,d,c,rot){
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d)
  if(rot)tmp.quaternion.copy(rot)
  else tmp.rotation.set(0,0,0)
  tmp.updateMatrix()
  if(c!=null)mesh.setColorAt(mesh.count,color.set(c))
  mesh.setMatrixAt(mesh.count++,tmp.matrix)
}
function refresh(mesh){
  mesh.instanceMatrix.needsUpdate=true
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
}
// A nebula wash for the open sky, painted once into a small equirectangular plate: teal veils folding into
// violet with a few rose cores, strongest up and to port where the painted planet leaves the frame empty.
function veil(){
  const w=768,h=384,data=new Uint8Array(w*h*4)
  const hash=(x,y,z)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967295}
  const noise=(x,y,z)=>{
    const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z)
    let fx=x-ix,fy=y-iy,fz=z-iz
    fx*=fx*(3-2*fx);fy*=fy*(3-2*fy);fz*=fz*(3-2*fz)
    const a=hash(ix,iy,iz),b=hash(ix+1,iy,iz),c=hash(ix,iy+1,iz),d=hash(ix+1,iy+1,iz)
    const e=hash(ix,iy,iz+1),f=hash(ix+1,iy,iz+1),g=hash(ix,iy+1,iz+1),k=hash(ix+1,iy+1,iz+1)
    const lo=a+(b-a)*fx+(c+(d-c)*fx-a-(b-a)*fx)*fy,hi=e+(f-e)*fx+(g+(k-g)*fx-e-(f-e)*fx)*fy
    return lo+(hi-lo)*fz
  }
  const fbm=(x,y,z)=>.5*noise(x,y,z)+.27*noise(x*2.1+3,y*2.1+1,z*2.1+7)+.15*noise(x*4.3+7,y*4.3+2,z*4.3+5)+.08*noise(x*8.9+1,y*8.9+9,z*8.9+4)
  const step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
  for(let j=0;j<h;j++){
    const lat=(j/(h-1)-.5)*Math.PI,cy=Math.cos(lat),dy=Math.sin(lat)
    for(let i=0;i<w;i++){
      const lon=(i/w-.5)*Math.PI*2,dx=Math.sin(lon)*cy,dz=-Math.cos(lon)*cy
      const a=fbm(dx*2.3+1.7,dy*2.3+4.2,dz*2.3),b=fbm(dx*3.9+3.1*a+8,dy*3.9+1,dz*3.9+5)
      // Laid in flat passes like gouache: the density is stepped, with the step edges broken by the finer noise.
      let m=step(.4,.7,a)*(.3+.7*b)
      m=(Math.floor(m*5+.6*b)+step(.3,.7,(m*5+.6*b)%1))/5
      const lobe=.3+.7*step(-.35,.75,dx*-.5+dy*.52+dz*-.69)
      const k=Math.min(1,m*lobe),rose=step(.62,.9,a)*b*lobe
      const o=4*(j*w+i)
      data[o]=255*Math.min(1,k*(.06+.32*b)+.42*rose)
      data[o+1]=255*Math.min(1,k*(.3-.17*b)+.15*rose)
      data[o+2]=255*Math.min(1,k*(.44+.06*b)+.2*rose)
      data[o+3]=255
    }
  }
  const t=new T.DataTexture(data,w,h)
  t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true
  return t
}
// One box, flat-coloured, for the merged background hulls.
function slab(list,c,w,h,d,x,y,z,roll=0){
  const g=new T.BoxGeometry(w,h,d).toNonIndexed()
  g.deleteAttribute('uv')
  if(roll)g.rotateZ(roll)
  g.translate(x,y,z)
  const n=g.attributes.position.count,tint=new Float32Array(n*3)
  color.set(c)
  for(let i=0;i<n;i++)tint.set([color.r,color.g,color.b],i*3)
  g.setAttribute('color',new T.BufferAttribute(tint,3))
  list.push(g)
}
// A capital ship of the home fleet, two units long: plated hull, lit decks, running lights and drive glow.
function cruiser(soft,warm){
  const ship=new T.Group(),hull=[],lit=[]
  let seed=warm?77:211
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const a=0x5b6c8c,b=0x3c4a68,c=0x7f90ae,d=0x2a3550
  slab(hull,a,.3,.16,1.9,0,0,0)
  slab(hull,b,.22,.13,.46,0,-.005,-1.12);slab(hull,c,.12,.09,.3,0,-.01,-1.46);slab(hull,d,.05,.05,.2,0,-.01,-1.7)
  slab(hull,c,.17,.13,.95,0,.135,.18);slab(hull,b,.12,.2,.24,0,.3,.42);slab(hull,d,.2,.035,.12,0,.39,.42)
  slab(hull,d,.012,.3,.012,.03,.52,.46);slab(hull,d,.012,.2,.012,-.03,.48,.4)
  slab(hull,b,.24,.08,.8,0,-.115,-.15);slab(hull,d,.16,.05,.5,0,-.17,-.2)
  for(const s of [-1,1]){
    slab(hull,b,.13,.13,.82,s*.26,-.02,.46);slab(hull,c,.1,.1,.2,s*.26,-.02,-.02)
    slab(hull,d,.035,.02,.5,s*.19,.02,-.55);slab(hull,c,.3,.02,.26,s*.34,.03,.72,s*.5)
    slab(hull,d,.02,.2,.3,s*.2,.16,.82,-s*.3)
    for(let k=0;k<5;k++)slab(hull,k%2?d:a,.02,.17,.16,s*.156,0,-.75+k*.36)
    slab(lit,s<0?0xff5a62:0x6dffb0,.03,.03,.03,s*.47,.07,.74)
    slab(lit,0x9cf4ff,.085,.085,.04,s*.26,-.02,.885)
  }
  slab(lit,0xffc070,.12,.08,.04,0,0,.965)
  slab(lit,0xffffff,.02,.02,.02,0,.67,.46)
  // Deck lights: short dashes proud of both flanks, in rows, with gaps where compartments are dark.
  for(const [y,width,z0,z1,tint] of [[.04,.31,-.86,.9,0xffd9a0],[-.035,.31,-.8,.9,0xffc27a],[.15,.18,-.22,.6,0xbfeaff],[.31,.13,.33,.52,0xfff0c8],[.25,.13,.33,.52,0xffd9a0]]){
    for(let z=z0;z<z1;z+=.062)if(random()>.3)slab(lit,random()>.86?0x7befff:tint,width,.02,.034,0,y,z)
  }
  for(let z=-.45;z<.15;z+=.1)slab(lit,0xffb060,.1,.012,.04,0,-.2,z)
  // The fleet is scenery, a long way off: held down in value and colour so nothing in it outshines a play piece.
  const body=new T.MeshPhongMaterial({color:0x5a6688,vertexColors:true,flatShading:true,shininess:8,specular:0x263248,emissive:0x05080f})
  body.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float fleetEdge=1.-abs(dot(normalize(normal),normalize(vViewPosition)));
      totalEmissiveRadiance+=vec3(.3,.45,.8)*(.12*smoothstep(.35,.95,fleetEdge))+vColor.rgb*.03;`)
  }
  body.customProgramCacheKey=()=>'fleet-far'
  ship.add(new T.Mesh(mergeGeometries(hull),body),new T.Mesh(mergeGeometries(lit),new T.MeshBasicMaterial({color:0x6f6a78,vertexColors:true})))
  for(const [x,y,z,size,tint,opacity] of [[-.26,-.02,.93,.4,0x58d8ff,.26],[.26,-.02,.93,.4,0x58d8ff,.26],[0,0,1,.5,0xffa050,.22],[0,.1,0,2.2,0x3f78ff,.05]]){
    const halo=new T.Sprite(new T.SpriteMaterial({map:soft,color:tint,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false}))
    halo.position.set(x,y,z);halo.scale.setScalar(size);ship.add(halo)
  }
  return ship
}
function orbit(scene){
  const dome=new T.Mesh(new T.SphereGeometry(10800,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{sky:{value:texture(skyURL)},rear:{value:texture(rearURL)},veil:{value:veil()}},
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
    fragmentShader:`uniform sampler2D sky,rear,veil;varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        // The forward painting is hung a little larger and nearer the default heading, so the planet and its
        // rings hold the lower right third of the frame instead of only its corner.
        vec2 uv=(d.z<0.?vec2(.392,.602):vec2(.5,.46))+d.xy*(d.z<0.?vec2(.3,.59):vec2(.33,.65))/max(.01,abs(d.z));
        // The painting dissolves into space along a soft, slightly uneven oval that closes well inside
        // its own border, so no straight edge or corner of the picture can show from any heading.
        vec2 m=(uv-.5)*2.;
        float reach=length(m)+.05*sin(d.x*6.+d.y*4.)+.035*sin(d.y*9.-d.x*5.);
        float fade=1.-smoothstep(.3,.98,reach);fade*=fade*(3.-2.*fade);
        vec3 paint=d.z<0.?texture2D(sky,uv).rgb:texture2D(rear,uv).rgb;
        // In the picture the planet's limb shows through the rings as a hard vertical step, with the rings paler
        // to its right. Left of the limb, inside each ring band only, the stripes are continued from the far
        // side along their own slope and eased back to the picture, so the band crosses the planet unbroken.
        vec2 px=vec2(uv.x*1774.,(1.-uv.y)*887.);
        float ea=768.-(px.y-430.)*.085-px.x,eb=761.+(px.y-740.)*.3-px.x;
        float sa=px.y+.26*(px.x-755.),sb=px.y-.1*(px.x-755.);
        float ka=step(0.,ea)*(1.-smoothstep(0.,170.,ea))*smoothstep(428.,446.,sa)*(1.-smoothstep(548.,570.,sa));
        float kb=step(0.,eb)*(1.-smoothstep(0.,190.,eb))*smoothstep(742.,762.,sb);
        vec2 qa=px+vec2(1.,-.26)*(ea*1.45+7.),qb=px+vec2(1.,.1)*(eb*1.45+7.);
        vec3 ra=texture2D(sky,vec2(qa.x/1774.,1.-qa.y/887.)).rgb,rb=texture2D(sky,vec2(qb.x/1774.,1.-qb.y/887.)).rgb;
        if(d.z<0.)paint=mix(mix(paint,ra,ka),rb,kb);
        // The planet keeps its full colour. Only the painted sky is held down, evenly, so ships read against it
        // and the picture's own night meets the star field without a darker ring around the planet.
        float lit=smoothstep(.13,.34,dot(paint,vec3(.3,.59,.11)));
        // The planet stands behind the right of the playfield, so it is held to dusk: its oranges are drawn
        // toward a cool umber, two values under the hulls and shots that cross it.
        float tone=dot(paint,vec3(.3,.59,.11));
        vec3 dusk=mix(vec3(tone),paint,.42)*vec3(.3,.29,.4);
        vec3 nebula=d.z<0.?mix(paint*vec3(.52,.48,.55)*.42,dusk,lit):paint;
        vec3 wash=texture2D(veil,vec2(atan(d.x,-d.z)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5)).rgb;
        gl_FragColor=vec4(mix(vec3(.001,.002,.009)+wash*.8,nebula,fade),1.);
        #include <colorspace_fragment>
      }`
  }))
  dome.frustumCulled=false;dome.renderOrder=-100;scene.add(dome)
  let seed=142
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const stars=[]
  for(let i=0;i<13500;i++){
    const a=random()*Math.PI*2,y=random()*2-1,r=Math.sqrt(1-y*y)
    stars.push(Math.sin(a)*r*8300,y*8300,Math.cos(a)*r*8300)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(stars,3))
  scene.add(new T.Points(geo,new T.PointsMaterial({size:11,transparent:true,opacity:.48,color:0xc2e4ff})))
  const belt=new T.Group()
  const rocks=instances(belt,boulder(1,5),gouache('vec3(1.3,.75,.4)','.25','.03'),1150)
  for(let i=0;i<1150;i++){
    const a=random()*Math.PI*2,d=2600+random()*1600
    // Belt stones are far-off dust on the painted rings: small, dark and well below the flight plane, never
    // something to steer round.
    const size=2+random()**5*22
    put(rocks,d*Math.sin(a),-1150+random()*420+540*Math.sin(a),d*Math.cos(a),size,size*(.36+random()),size*.77,0x4a4258,new T.Quaternion().setFromEuler(new T.Euler(a,a*5,0)))
  }
  scene.add(belt)
  const station=new T.Group()
  scene.add(station)
  station.position.set(1740,902,-2310)
  station.scale.setScalar(.87)
  station.rotation.set(.45,.17,-.52)
  const drum=new T.Group()
  station.add(drum)
  const metal=painted(0x46607a,0x0a121c,'.35')
  for(const z of [-42,42]){
    for(const [r,tint,tube] of [[364,null,26],[326,null,6],[394,0x7befff,2],[336,0xffc774,2]]){
      const hoop=new T.Mesh(new T.TorusGeometry(r,tube,8,128),tint?new T.MeshBasicMaterial({color:tint}):metal)
      hoop.position.z=z;drum.add(hoop)
    }
  }
  const cube=new T.BoxGeometry()
  const body=instances(drum,cube,painted(0xffffff,0x070b12,'.35','3.'),800)
  const leds=instances(drum,cube,new T.MeshBasicMaterial(),850)
  for(let i=0;i<144;i++){
    const a=i*Math.PI/72,x=Math.cos(a),y=Math.sin(a)
    const q=new T.Quaternion().setFromEuler(new T.Euler(0,0,a))
    if(i%24===0){
      put(body,x*172,y*172,0,350,16,32,0x9aa8b8,q)
      put(leds,x*182,y*182,17,250,2,2,0xffd798,q)
    }
    const thick=i%6===0
    put(body,x*367,y*367,0,thick?78:36,thick?28:15,thick?183:92,i%3?0x465466:0x6c768b,q)
    for(const z of [-1,1]){
      put(body,x*360,y*360,z*72,random()*28+14,13,14,0x42495a,q)
      put(leds,x*359,y*359,z*81,4,12,2,i%5?0xffcf9f:0x40fdff,q)
    }
  }
  for(let i=-6;i<=6;i++){
    const hub=new T.Mesh(new T.CylinderGeometry(63,66,35,24),metal)
    hub.rotation.x=Math.PI/2;hub.position.z=i*35;drum.add(hub)
    const light=new T.Mesh(new T.TorusGeometry(66,2,6,48),new T.MeshBasicMaterial({color:0x82fcff}))
    light.position.z=i*35;drum.add(light)
  }
  for(const z of [-1,1]){
    for(const radius of [18,33,54]){
      const hoop=new T.Mesh(new T.TorusGeometry(radius,2,6,48),new T.MeshBasicMaterial({color:radius===33?0xffb875:0x58bcff}))
      hoop.position.z=229*z;drum.add(hoop)
    }
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12
      const q=new T.Quaternion().setFromEuler(new T.Euler(0,0,a))
      put(body,Math.cos(a)*62,Math.sin(a)*62,z*209,16,9,58,0x1a263c,q)
      put(leds,Math.cos(a)*62,Math.sin(a)*62,z*239,2,3,2,0xffbd58,q)
    }
  }
  // The home fleet holds station high to port and overhead, where the default heading would otherwise show
  // only stars: a carrier, two frigates and their escorts, all outside the flight volume.
  const softData=new Uint8Array(64*64*4)
  for(let i=0;i<4096;i++){
    const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
    softData.set([255,255,255,Math.round(255*Math.max(0,1-r)**2.2)],4*i)
  }
  const soft=new T.DataTexture(softData,64,64)
  soft.magFilter=T.LinearFilter;soft.needsUpdate=true
  const fleet=[]
  for(const [x,y,z,size,yaw,pitch,roll,warm] of [[-760,2150,-3650,420,.78,.16,-.1,0],[1060,2300,-3450,360,1.26,.12,.12,0],[-3350,2450,-3500,220,1.15,.1,-.06,0],[120,3000,-3200,240,1.0,.2,.1,1]]){
    const ship=cruiser(soft,warm)
    ship.position.set(x,y,z);ship.scale.setScalar(size*.5);ship.rotation.set(pitch,yaw,roll,'YXZ')
    ship.userData.y=y;ship.userData.k=fleet.length
    // Each ship can be faded like the station: scenery never stands among the targets.
    const skin=[]
    ship.traverse(o=>{if(o.material){o.material.transparent=true;o.userData.full=o.material.opacity;skin.push(o)}})
    ship.userData.skin=skin;ship.userData.fade=1
    scene.add(ship);fleet.push(ship)
  }
  // A wreck field turns between the flight volume and the belt, so plating and spars slide across the fleet
  // and the planet as the pilot moves.
  const wreck=new T.Group()
  const scrap=instances(wreck,cube,new T.MeshPhongMaterial({color:0x4a4e5e,flatShading:true,shininess:6,emissive:0x04060c}),520)
  const embers=instances(wreck,cube,new T.MeshBasicMaterial(),70)
  const spin=new T.Quaternion(),turn=new T.Euler()
  for(let i=0;i<520;i++){
    const a=random()*Math.PI*2,r=2150+random()*400,y=-420+random()*1900
    const size=5+random()**3*38,plate=random()>.45
    spin.setFromEuler(turn.set(random()*6,random()*6,random()*6))
    put(scrap,r*Math.sin(a),y,r*Math.cos(a),plate?size:size*.16,plate?size*(.5+random()):size*.16,plate?size*.1:size*(1.6+random()),[0x66738f,0x49566f,0x8494ae,0x8a6c56][i%4],spin)
    if(i%8===0)put(embers,r*Math.sin(a)+size*.2,y+size*.2,r*Math.cos(a),2.4,2.4,2.4,i%16?0xffa25c:0x7befff,spin)
  }
  refresh(scrap);refresh(embers)
  scene.add(wreck)
  // Sky light is the nebula's cold blue from above and the planet's amber from below.
  scene.add(new T.HemisphereLight(0xb4d2ff,0x9a6a4e,1.25))
  const sun=new T.DirectionalLight(0xffe2bf,3.7)
  sun.position.set(-.8,.42,.33);scene.add(sun,sun.target)
  const rim=new T.DirectionalLight(0x408cff,3.4)
  rim.position.set(1,.1,-1);scene.add(rim)
  // The station can be faded: it is set dressing and must never sit across the formation.
  const fade=new Set()
  station.traverse(o=>{if(o.material)fade.add(o.material)})
  for(const m of fade)m.transparent=true
  const animate=t=>{
    drum.rotation.z=t*.048;belt.rotation.y=t*.002;wreck.rotation.y=-t*.006
    for(const ship of fleet)ship.position.y=ship.userData.y+9*Math.sin(t*.21+ship.userData.k*1.9)
  }
  return Object.assign(animate,{sun,station,stationSkin:[...fade],fleet})
}
export class World{
  constructor(){
    this.r=new T.WebGLRenderer({canvas:document.querySelector('#game'),antialias:true,powerPreference:'high-performance'})
    this.r.shadowMap.enabled=true
    this.r.shadowMap.type=T.PCFSoftShadowMap
    this.draw=lens(this.r)
    // Four tapered brush arcs share one small, fixed screen-space mesh.
    this.sight=new T.Scene()
    this.sightCamera=new T.OrthographicCamera(-1,1,1,-1,.1,4)
    this.sightCamera.position.z=2
    const pts=[]
    const arc=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r,0]
    for(let k=0;k<4;k++){
      const point=(i,outer)=>{
        const t=i/16
        const radius=.94+.014*Math.cos(i*4+k)
        return arc((k+.09+t*.82)*Math.PI/2,radius+(outer ? .12*(1-t)+.01:0))
      }
      for(let i=0;i<16;i++)pts.push(...point(i,0),...point(i,1),...point(i+1,1),...point(i,0),...point(i+1,1),...point(i+1,0))
      const a=k*Math.PI/2
      pts.push(...arc(a-.07,.78),...arc(a+.07,.78),...arc(a,1.32))
      pts.push(0,0,0,...arc(a,.13),...arc(a+Math.PI/2,.13))
    }
    const brush=new T.BufferGeometry()
    brush.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    this.crosshair=new T.Mesh(brush,new T.MeshBasicMaterial({color:0xfff3cb,depthTest:false,depthWrite:false,toneMapped:false,side:T.DoubleSide}))
    this.sight.add(this.crosshair)
    this.cam=new T.PerspectiveCamera(68,1,.25,14000)
    const scene=this.scene=new T.Scene()
    this.animate=orbit(scene)
    // The sun is the key light and the only shadow caster. Its shadow box is kept tight around whatever the
    // pilot is fighting (the formation, or a flagship), so hulls shade one another and a flagship's wheel,
    // spokes and turrets fall across its own plating.
    const coarse=matchMedia('(pointer: coarse)').matches
    const sun=this.sun=this.animate.sun
    sun.castShadow=true
    sun.shadow.mapSize.set(coarse?512:1024,coarse?512:1024)
    Object.assign(sun.shadow.camera,{left:-340,right:340,top:340,bottom:-340,near:60,far:1700})
    sun.shadow.bias=-.0006;sun.shadow.normalBias=1.8
    this.sunDir=new T.Vector3(-.8,.42,.33).normalize()
    this.focus=new T.Vector3(0,200,-600);this.aim=new T.Vector3()
    this.stationAt=new T.Vector3();this.stationFade=1;this.seen=-9;this.discs=new Float32Array(4*160)
    this.acts=new WeakMap();this.spin=new T.Quaternion();this.side=new T.Vector3(1,0,0);this.front=new T.Vector3(0,0,1);this.q=new T.Quaternion();this.dir=new T.Vector3()
    this.models=[0,1,2,3].map(row=>model(row).map((geo,i)=>instances(scene,geo,i?new T.MeshBasicMaterial({vertexColors:true}):gouache('vec3(.9,1.,1.25)','.55','.3','.045'),20)))
    // The formation has to read against deep space and against the lit planet alike: each hull glows in its
    // own colours with a cold edge light, wears a bright outline shell, and sits on a soft backlight.
    const rowTint=[0xff5aa6,0xc79aff,0x5ae9ff,0x7dffb4]
    for(const [hull,lamps] of this.models){
      hull.castShadow=hull.receiveShadow=true
      lamps.material.color.setScalar(1.15)
    }
    this.rims=this.models.map(([hull],row)=>{
      // A dark ink line in the row's own hue, as the rocks and bunkers wear.
      const ink=new T.MeshBasicMaterial({color:new T.Color(rowTint[row]).multiplyScalar(.1),side:T.BackSide})
      ink.onBeforeCompile=shader=>{
        shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position*1.03+normalize(normal)*2.4;')
      }
      ink.customProgramCacheKey=()=>'ship-ink'
      return instances(scene,hull.geometry,ink,20)
    })
    const soft=new Uint8Array(64*64*4)
    for(let i=0;i<4096;i++){
      const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
      soft.set([255,255,255,Math.round(255*Math.max(0,1-r)**2.2)],4*i)
    }
    const bloom=new T.DataTexture(soft,64,64)
    bloom.magFilter=T.LinearFilter;bloom.needsUpdate=true
    this.halos=instances(scene,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:bloom,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false}),80)
    this.rowTint=rowTint
    // A pool of shade sits behind every hull, beyond the deepest rank, so the formation holds a dark field of
    // its own over the lit planet. Blades above, below and at the wing tips lengthen each silhouette.
    this.shades=instances(scene,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:bloom,color:0x01030a,transparent:true,opacity:.93,depthWrite:false}),80)
    this.shades.renderOrder=-1
    const blade=(w,h,d,x,y,z,roll)=>{
      const g=new T.ConeGeometry(1,1,4).toNonIndexed().translate(0,.5,0).scale(w,h,d).rotateZ(roll).translate(x,y,z)
      g.deleteAttribute('uv');g.deleteAttribute('normal')
      return g
    }
    const blades=[blade(2.6,15,8,0,13,-3,0),blade(2.2,10,6,0,-11,-2,Math.PI)]
    for(const s of [-1,1])blades.push(blade(2,13,6,s*35,2,-3,-s*.3),blade(1.7,9,5,s*35,-3,-2,Math.PI+s*.3),blade(1.3,10,4,s*17,10,-4,-s*.5))
    this.fins=instances(scene,mergeGeometries(blades),new T.MeshBasicMaterial(),80)
    this.finTint=rowTint.map(c=>new T.Color(c).lerp(new T.Color(0xffffff),.3))
    this.away=new T.Vector3()
    this.fx=instances(scene,new T.BoxGeometry(),new T.MeshBasicMaterial(),1800)
    this.stage=new Theatre(scene)
    this.stage.sparks=(p,n)=>this.burst(p,n)
    this.debris=Array.from({length:700},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0}))
    this.debrisHead=0
    // Bunkers are armour: chamfered plates laid edge to edge, each brushed in its own blue with a pale face and a
    // dark foot, parted by ink seams, in the same paint as the rocks and the planet.
    const outline=new T.Shape(),e=.42,c=.16
    outline.moveTo(-e+c,-e);outline.lineTo(e-c,-e);outline.lineTo(e,-e+c);outline.lineTo(e,e-c);outline.lineTo(e-c,e);outline.lineTo(-e+c,e);outline.lineTo(-e,e-c);outline.lineTo(-e,-e+c);outline.closePath()
    const tile=new T.ExtrudeGeometry(outline,{depth:.4,bevelEnabled:true,bevelThickness:.3,bevelSize:.08,bevelSegments:1}).translate(0,0,-.2)
    tile.deleteAttribute('uv')
    const glaze=new Float32Array(tile.attributes.position.count*3)
    for(let i=0;i<glaze.length/3;i++){
      const y=tile.attributes.position.getY(i),z=tile.attributes.position.getZ(i)
      const v=(.74+.4*(y+.5))*(z>.4?1.12:z<-.4?.6:.82)
      glaze.set([v,v,v],i*3)
    }
    tile.setAttribute('color',new T.BufferAttribute(glaze,3))
    this.wallInk=instances(scene,tile,inked(0x061422,'.07'),130)
    this.wall=instances(scene,tile,gouache('vec3(.7,1.1,1.3)','.6','.22','2.2'),130)
    // A plate that stands in front of a hull on screen turns to glass, so no invader is read through armour.
    const pane=gouache('vec3(.7,1.1,1.3)','.6','.22','2.2')
    pane.transparent=true;pane.opacity=.16;pane.depthWrite=false
    this.wallGhost=instances(scene,tile,pane,130)
    this.wall.receiveShadow=true;this.wallTint=[0xa6ece8,0x4cc4d6,0x2690b4,0x1a6690]
    // The pilot's own ship. It is always in shot: seen from the seat it flies just ahead and low, where the eye
    // falls below the sight. Nothing else in the sky is red and white, it wears a pale keyline all round, sits on
    // a soft backlight, and its drives burn brighter than any lamp in the fleet.
    this.jet=interceptor();scene.add(this.jet)
    const [,,skin]=this.jet.children
    const livery=[[0xc2d0dd,0xfbf6ec],[0x162336,0x2a3d66],[0x08798d,0xffc93c],[0x096887,0xffc93c],[0x536077,0x8793ad],[0x112942,0x2fa8e8]].map(([a,b])=>[new T.Color(a),new T.Color(b)])
    const paint=skin.geometry.attributes.color
    for(let i=0;i<paint.count;i++)for(const [a,b] of livery){
      if(Math.abs(paint.getX(i)-a.r)+Math.abs(paint.getY(i)-a.g)+Math.abs(paint.getZ(i)-a.b)<.004){
        // The upper wing skins are the livery colour; fuselage and fins stay white.
        const wing=a===livery[0][0]&&Math.abs(skin.geometry.attributes.position.getX(i))>2.3&&skin.geometry.attributes.position.getY(i)<.45
        if(wing)paint.setXYZ(i,.78,.012,.02)
        else paint.setXYZ(i,b.r,b.g,b.b)
        break
      }
    }
    skin.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float ownEdge=1.-abs(dot(normalize(normal),normalize(vViewPosition)));
        totalEmissiveRadiance+=vColor.rgb*.4+vec3(1.,.86,.62)*(.3*smoothstep(.6,.97,ownEdge));`)
    }
    skin.material.customProgramCacheKey=()=>'own-ship'
    this.jetSkin=skin.material
    const keyline=new T.MeshBasicMaterial({color:new T.Color(0xfff3cb).multiplyScalar(1.5),side:T.BackSide})
    keyline.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normalize(normal)*.3;')
    }
    keyline.customProgramCacheKey=()=>'own-keyline'
    this.keyline=keyline
    this.jet.add(new T.Mesh(skin.geometry,keyline))
    this.jetGlow=[[-3,.35,8,6,0x9ff8ff,.85],[3,.35,8,6,0x9ff8ff,.85],[0,.6,1,50,0x4f8cff,.2]].map(([x,y,z,size,tint,opacity])=>{
      const glow=new T.Sprite(new T.SpriteMaterial({map:bloom,color:tint,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false}))
      glow.position.set(x,y,z);glow.scale.setScalar(size);this.jet.add(glow)
      return glow
    })
    this.jet.traverse(o=>{if(o.isMesh&&o.material.isMeshPhongMaterial)o.castShadow=o.receiveShadow=true})
    const dart=new T.OctahedronGeometry(1,1)
    this.dartGlow=instances(scene,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:bloom,color:0xff2a1c,transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false}),120)
    this.dartRim=instances(scene,dart,new T.MeshBasicMaterial({color:0x2a0006,side:T.BackSide}),120)
    this.dartInk=instances(scene,dart,new T.MeshBasicMaterial({color:new T.Color(0xff1626).multiplyScalar(1.3),side:T.BackSide}),120)
    this.darts=instances(scene,dart,new T.MeshBasicMaterial({color:new T.Color(0xfff1b8).multiplyScalar(1.6)}),120)
    this.stage.covers=(p,r)=>this.covering(p,r)
    this.marks=0
    this.shift=this.lift=0;this.red=new T.Color(0xff2a1c)
    this.gates=[0,1,2].map(()=>{
      const hoop=new T.Group()
      scene.add(hoop)
      for(const r of [40,43,45]){
        const arc=new T.Mesh(new T.TorusGeometry(r,r===43?1.3:.27,8,80),new T.MeshBasicMaterial({color:r===43?0x24384a:0x377884,transparent:true,depthWrite:false}))
        hoop.add(arc)
      }
      const struts=instances(hoop,new T.BoxGeometry(),new T.MeshStandardMaterial({metalness:.38,roughness:.37,transparent:true,depthWrite:false}),96)
      const lights=instances(hoop,new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true,depthWrite:false}),96)
      hoop.userData.heavy=hoop.userData.light=0
      const axis=new T.Vector3(0,0,1)
      for(let j=0;j<48;j++){
        const a=Math.PI*j/24,x=Math.cos(a),y=Math.sin(a)
        const q=new T.Quaternion().setFromAxisAngle(axis,a)
        put(struts,42.9*x,42.9*y,0,j%6?3.4:6.5,1.38,3.4,j%6?0x385069:0xbb783e,q)
        put(lights,40.4*x,40.4*y,1.84,.69,j%6?1.16:3.8,.46,j%6?0x369caa:0xe3a25d,q)
      }
      refresh(struts);refresh(lights)
      return hoop
    })
    this.chase=false
    this.steady=matchMedia('(prefers-reduced-motion: reduce)')
  }
  resize(w,h){
    this.cam.aspect=w/h
    this.cam.fov=baseFov(this.cam.aspect)
    // The field of view belongs to the flight model; the lens only tightens. On a tall screen the formation,
    // bunkers and gates sit in a narrow band, so the picture is drawn in until they fill the width.
    const a=this.cam.aspect
    // A wide screen takes a slightly longer lens too, which draws the formation, the fleet and the planet closer.
    // A phone gets no extra lens at all: seven columns of the formation must stand inside its width with room to march.
    this.cam.zoom=a<1?1.12-.12*Math.min(1,Math.max(0,(1-a)/.45)):1.12+.1*Math.min(1,(a-1)/.4)
    this.r.setPixelRatio(Math.min(1.5,devicePixelRatio))
    this.r.setSize(w,h,false)
    this.cam.updateProjectionMatrix()
  }
  drawSight(height,charge,route){
    const radius=Math.max(.021,12/height)*2
    this.crosshair.scale.set(radius/this.cam.aspect,radius,1)
    // The sight marks where the guns point, which is off the middle of the picture while the lens is shifted.
    this.crosshair.position.set(this.shift,this.lift||0,0)
    this.crosshair.material.color.setHex(route||charge>0?0xffbe52:0xfff3cb)
    const clear=this.r.autoClear
    this.r.autoClear=false
    this.r.render(this.sight,this.sightCamera)
    this.r.autoClear=clear
  }
  // Does a ball of this radius stand across any hull of the formation on screen? Uses the discs of the last frame drawn.
  covering(p,r,reach=.8){
    const cam=this.cam,ndc=this.away.copy(p).applyMatrix4(cam.matrixWorldInverse),depth=-ndc.z
    if(depth<1)return false
    ndc.applyMatrix4(cam.projectionMatrix)
    const rx=r*cam.projectionMatrix.elements[0]/depth,ry=r*cam.projectionMatrix.elements[5]/depth,discs=this.discs
    for(let k=0;k<this.marks;k+=4)if(Math.abs(ndc.x-discs[k])<rx+discs[k+2]*reach&&Math.abs(ndc.y-discs[k+1])<ry+discs[k+3]*reach)return true
    return false
  }
  cue(type,p,extra,game){this.stage.cue(type,p,extra,game)}
  burst(p,n){
    for(let i=0;i<n;i++){
      const a=this.debris[this.debrisHead++%this.debris.length]
      a.p.copy(p);a.v.randomDirection().multiplyScalar(18+Math.random()*55);a.life=.3+Math.random()*.7
    }
  }
  render(game,t,dt,bank,portraits){
    const {cam,fx}=this
    this.animate(t)
    game.gates.forEach((g,i)=>{this.gates[i].position.copy(g.p)
      const active=g===game.route
      this.gates[i].children[0].material.color.setHex(active?0xffe08a:0x377884)
      this.gates[i].children[2].material.color.setHex(active?0xfff3c4:0x377884)
      this.gates[i].children[1].material.color.setHex(active?0xc56c26:0x24384a)
      this.gates[i].rotation.z=t*(i%2?.17:-.16)})
    let external=flightCamera(cam,game,t,dt,bank,this.chase,this.steady.matches)
    const tall=cam.aspect<1,ndc=this.away
    // After a pause in drawing (a tab switch, a replayed frame) fades and poses settle at once instead of easing in.
    const fresh=!(t-this.seen>=0&&t-this.seen<.25)
    this.seen=t
    // A tall screen is a narrow window: a rolled horizon throws the ranks out of it corner first. There the
    // picture stays close to level. The dodge roll is flown by the ship in shot, and the view only rocks.
    if(tall&&!external&&!this.steady.matches){
      if(game.roll)cam.rotateZ(.3*Math.sin(game.roll)-game.roll)
      const lean=this.dir.set(1,0,0).applyQuaternion(cam.quaternion).y,nose=ndc.set(0,0,-1).applyQuaternion(cam.quaternion).y
      cam.rotateZ(-Math.asin(Math.max(-1,Math.min(1,lean)))*.92*(1-Math.abs(nose)))
    }
    // During a flagship entrance the camera leaves the seat, so the pilot's own ship is in shot.
    const cut=this.stage.camera(cam,game,t,this.steady.matches)
    cam.updateMatrixWorld()
    let px=cam.projectionMatrix.elements[0]
    const py=cam.projectionMatrix.elements[5]
    // The guns follow the locked target, and a target at the end of a rank would drag the rest of the formation
    // off the side of the picture. The lens is shifted sideways (the aim is untouched, and the sight moves with
    // it) just far enough to keep every hull of the formation inside the frame.
    let want=0
    if(!cut){
      let lo=9,hi=-9
      for(const e of game.enemies){
        if(e.kind!=='ship'&&e.kind!=='splitter')continue
        ndc.copy(e.p).applyMatrix4(cam.matrixWorldInverse)
        const depth=-ndc.z
        if(depth<60)continue
        lo=Math.min(lo,(ndc.x-46)*px/depth);hi=Math.max(hi,(ndc.x+46)*px/depth)
      }
      if(hi>lo&&Math.abs(lo+hi)<3){
        const edge=.95,most=tall?.6:.32
        want=Math.max(-most,Math.min(most,hi-lo>2*edge?-(lo+hi)/2:lo<-edge?-edge-lo:hi>edge?edge-hi:0))
      }
    }
    this.shift+=(want-this.shift)*(fresh?1:Math.min(1,dt*3))
    // A tall screen has sky to spare above the ranks and little below: the picture is hung higher, so formation,
    // bunkers and the pilot's ship fill the height.
    this.lift+=((cut||external?0:tall?.18:.16)-this.lift)*(fresh?1:Math.min(1,dt*4))
    if(Math.abs(this.shift)>1e-4||this.lift>1e-4){
      cam.projectionMatrix.elements[8]-=this.shift;cam.projectionMatrix.elements[9]-=this.lift
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    }
    // The pilot's ship: at the simulated position when the camera is outside it, otherwise flying formation
    // with the lens, low in the frame under the sight.
    const jet=this.jet,hit=Math.min(1,game.hit||0)
    if(external||cut){
      jet.position.copy(game.pos);jet.quaternion.copy(game.q);jet.scale.setScalar(1)
      jet.rotateZ(game.roll-bank*.32)
    }else{
      const far=30,size=(tall?.37:.2)*2*far/(22*px)
      jet.scale.setScalar(size)
      jet.position.set((Math.max(-.42,Math.min(.42,this.shift))-this.shift-bank*.05)*far/px+hit*.5*Math.sin(t*61),(tall?-.5-this.lift:-.66-this.lift)*far/py+.25*Math.sin(t*1.7)+hit*.4*Math.cos(t*47),-far).applyMatrix4(cam.matrixWorld)
      jet.quaternion.copy(cam.quaternion)
      jet.rotateX(.3+(game.boost?.06:0));jet.rotateZ((tall?game.roll:0)-bank*.5+.03*Math.sin(t*1.1))
    }
    jet.visible=true
    for(let k=0;k<2;k++){
      const plume=jet.children[k]
      plume.scale.y=(game.boost?13:3+game.vel.length()*.025)*(external||cut?1:.55)*(1+Math.sin(t*40)*.1)
      plume.position.z=7.6+plume.scale.y*.5
    }
    const burn=(game.boost?1.5:1)*(1+.08*Math.sin(t*33))
    this.jetGlow[0].scale.setScalar(6*burn);this.jetGlow[1].scale.setScalar(6*burn)
    // Struck, the hull burns red for a moment and its keyline with it.
    this.jetSkin.emissive.setRGB(hit*.9,hit*.05,0)
    this.keyline.color.setRGB(1.5,1.43,1.2).lerp(this.red,hit)
    this.stage.anchor=jet.position;this.stage.reach=jet.scale.x
    this.stage.update(game,t,dt,cam)
    let count=0,marks=0
    const aim=this.aim.set(0,0,0),discs=this.discs
    // Screen discs of everything the pilot has to read: each hull with its own radius, and a flagship whole.
    const cover=(p,r)=>{
      ndc.copy(p).applyMatrix4(cam.matrixWorldInverse)
      const depth=-ndc.z
      if(depth<1||marks>=discs.length)return
      ndc.applyMatrix4(cam.projectionMatrix)
      discs[marks++]=ndc.x;discs[marks++]=ndc.y;discs[marks++]=r*px/depth;discs[marks++]=r*py/depth
    }
    for(const e of game.enemies){cover(e.p,46);aim.add(e.p);count++}
    if(game.boss&&!game.boss.dead)cover(game.boss.p,game.boss.kind===2?285:215)
    if(game.saucer)cover(game.saucer.p,48)
    // Does a disc of this radius touch any of them on screen?
    const across=(p,r)=>{
      ndc.copy(p).applyMatrix4(cam.matrixWorldInverse)
      const depth=-ndc.z
      if(depth<1)return false
      ndc.applyMatrix4(cam.projectionMatrix)
      const rx=r*px/depth+.03,ry=r*py/depth+.03
      for(let k=0;k<marks;k+=4)if(Math.abs(ndc.x-discs[k])<rx+discs[k+2]&&Math.abs(ndc.y-discs[k+1])<ry+discs[k+3])return true
      return false
    }
    // No ring is ever drawn across the targets as structure. A gate that is not the current route vanishes
    // where it would cross them; the one the pilot must fly keeps only its thin bright arcs and lamps there.
    const ease=fresh?1:Math.min(1,dt*7)
    game.gates.forEach((g,i)=>{
      const hoop=this.gates[i],u=hoop.userData,active=g===game.route,over=across(g.p,48)
      // Only the ring being flown is drawn. An idle ring hanging in empty space reads as a stray object.
      u.heavy+=((active&&!over?.85:0)-u.heavy)*ease
      u.light+=((active?1:0)-u.light)*ease
      const parts=hoop.children
      parts[1].material.opacity=parts[3].material.opacity=u.heavy
      parts[0].material.opacity=parts[2].material.opacity=parts[4].material.opacity=u.light
      parts[1].visible=parts[3].visible=u.heavy>.02
      hoop.visible=!g.done&&u.light>.02
    })
    // The station wheel is scenery too: it thins away while any part of it stands behind the targets.
    const station=this.animate.station
    this.stationFade+=((across(station.getWorldPosition(this.stationAt),370)?0:1)-this.stationFade)*(fresh?1:Math.min(1,dt*4))
    for(const m of this.animate.stationSkin)m.opacity=this.stationFade
    station.visible=this.stationFade>.02
    this.marks=marks
    for(const ship of this.animate.fleet){
      const u=ship.userData
      u.fade+=((across(ship.position,ship.scale.x*1.3)?0:1)-u.fade)*(fresh?1:Math.min(1,dt*4))
      ship.visible=u.fade>.02
      for(const o of u.skin)o.material.opacity=o.userData.full*u.fade
    }
    // The shadow box follows the fight.
    if(game.boss)aim.copy(game.boss.p)
    else if(count)aim.multiplyScalar(1/count)
    else aim.copy(game.pos)
    this.focus.lerp(aim,fresh?1:Math.min(1,dt*2.5))
    this.sun.target.position.copy(this.focus);this.sun.position.copy(this.focus).addScaledVector(this.sunDir,820)
    for(const m of this.models.flat())m.count=0
    for(const m of this.rims)m.count=0
    this.halos.count=this.shades.count=this.fins.count=0
    const step=Math.max(dt,1e-4)
    const drawShip=(e,q,row,k)=>{
      // Each invader is a small animal: it pops into the rank, breathes, sways, beats its wing blades, banks
      // with the march and into a dive, and flinches (squashed, thrown back, flashing white) when a bolt lands.
      // Only the drawing moves; the hull the simulation aims at stays where the rules put it.
      let a=this.acts.get(e)
      if(!a){a={hp:e.hp,flinch:0,born:fresh?1:0,x:e.p.x,y:e.p.y,bank:0,dip:0};this.acts.set(e,a)}
      if(e.hp<a.hp)a.flinch=1
      a.hp=e.hp
      a.flinch=Math.max(0,a.flinch-dt*4.5);a.born=Math.min(1,a.born+dt*2.4)
      const vx=(e.p.x-a.x)/step,vy=(e.p.y-a.y)/step,soft=Math.min(1,dt*5),n=e.i||0
      a.x=e.p.x;a.y=e.p.y
      a.bank+=(Math.max(-.6,Math.min(.6,-vx*.006))-a.bank)*soft
      a.dip+=(Math.max(-.4,Math.min(.4,vy*.004))-a.dip)*soft
      q.multiply(this.spin.setFromAxisAngle(this.front,a.bank+.07*Math.sin(t*1.9+n*.8)+.3*a.flinch*Math.sin(t*41)))
      q.multiply(this.spin.setFromAxisAngle(this.side,a.dip-.3*a.flinch))
      const b=a.born-1,pop=1+2.70158*b*b*b+1.70158*b*b,breath=1+.04*Math.sin(t*2.6+n*1.1)
      const away=this.away.copy(e.p).sub(cam.position).normalize()
      const x=e.p.x+away.x*8*a.flinch,y=e.p.y+away.y*8*a.flinch+1.2*Math.sin(t*1.3+n),z=e.p.z+away.z*8*a.flinch
      // Ranks stand 74 apart and 64 above one another: the hull takes nearly all of that, mostly in height.
      const kx=k*1.05*pop*breath*(1+.2*a.flinch),ky=k*(k>1.2?1.1:1.27)*pop*(1-.2*a.flinch)/breath,kz=k*1.1*pop
      for(const m of this.models[row])put(m,x,y,z,kx,ky,kz,null,q)
      put(this.rims[row],x,y,z,kx,ky,kz,null,q)
      if(this.halos.count>=80)return
      put(this.fins,x,y,z,kx*(1+.1*Math.sin(t*6+n*1.7)),ky,kz,a.flinch>.35?0xffffff:this.finTint[row],q)
      put(this.halos,x,y,z,172*k*(1+.7*a.flinch),128*k*(1+.7*a.flinch),1,a.flinch>.35?0xffffff:this.rowTint[row],cam.quaternion)
      put(this.shades,x+away.x*150,y+away.y*150,z+away.z*150,420*k,330*k,1,null,cam.quaternion)
    }
    fx.count=this.darts.count=this.dartInk.count=this.dartRim.count=this.dartGlow.count=0
    const wall=this.wall
    wall.count=0
    const ghost=this.wallGhost
    ghost.count=0
    for(const b of game.blocks){
      if(wall.count+ghost.count>=130)break
      const n=Math.abs(Math.sin(b.x*12.9898+b.y*78.233)*43758.5453)%1
      tmp.position.set(b.x,b.y,b.z);tmp.scale.set(7.9,8.9,5);tmp.rotation.set(0,0,(n-.5)*.05);tmp.updateMatrix()
      color.set(this.wallTint[(111-b.y)/9]).offsetHSL((n-.5)*.035,0,(n-.5)*.09)
      if(this.covering(b,3,.5)){ghost.setColorAt(ghost.count,color);ghost.setMatrixAt(ghost.count++,tmp.matrix);continue}
      wall.setColorAt(wall.count,color)
      this.wallInk.setMatrixAt(wall.count,tmp.matrix)
      wall.setMatrixAt(wall.count++,tmp.matrix)
    }
    this.wallInk.count=wall.count
    refresh(ghost)
    refresh(wall);refresh(this.wallInk)
    const q=this.q,front=this.front,dir=this.dir
    for(const e of game.enemies){
      if(e.kind!=='ship'&&e.kind!=='splitter')continue
      q.setFromUnitVectors(front,dir.copy(game.pos).sub(e.p).normalize())
        if(e.hp>1)put(fx,e.p.x,e.p.y+18,e.p.z,26,1.7,1.7,0xffcd64,q)
        drawShip(e,q,3-e.row,e.kind==='splitter'?1.34+.05*Math.sin(t*6+e.i):e.hp>1?1.15:.86)
    }
    for(const m of this.models.flat())refresh(m)
    for(const m of this.rims)refresh(m)
    refresh(this.halos);refresh(this.shades);refresh(this.fins)
    for(const {p,v,friend} of game.shots){
      // A bolt at the canopy, arriving or just fired, would paint a slab across the view (and the share card).
      if(p.distanceToSquared(game.pos)<(friend?46*46:34*34))continue
      q.setFromUnitVectors(front,dir.copy(v).normalize())
      if(friend){put(fx,p.x,p.y,p.z,1.15,1.15,24,0x5affff,q);continue}
      // Enemy fire is the thing the pilot most needs to see: a white-hot dart inside a thick red outline, on a
      // red glow, dragging a tail that gives its heading in a still.
      if(this.darts.count>=120)continue
      // One design at one size on screen, whoever fired it and however far off: the dart is scaled with its
      // distance, within limits, and is drawn only while its head is inside the frame.
      ndc.copy(p).applyMatrix4(cam.matrixWorldInverse)
      const depth=-ndc.z
      if(depth<8||Math.abs(ndc.x*px/depth+this.shift)>.98||Math.abs(ndc.y*py/depth+this.lift)>1.1)continue
      const k=Math.max(.25,Math.min(7,depth*.0084/Math.max(px,py)))
      put(this.darts,p.x,p.y,p.z,2.2*k,2.2*k,7*k,null,q)
      put(this.dartInk,p.x,p.y,p.z,3.7*k,3.7*k,9.4*k,null,q)
      put(this.dartRim,p.x,p.y,p.z,5.2*k,5.2*k,11.4*k,null,q)
      put(this.dartGlow,p.x,p.y,p.z,26*k,26*k,1,null,cam.quaternion)
      put(fx,p.x-dir.x*16*k,p.y-dir.y*16*k,p.z-dir.z*16*k,1.3*k,1.3*k,14*k,0xff3a1c,q)
    }
    // Sparks are drawn as streaks along their flight, white-hot first, then ember.
    for(const a of this.debris){
      if(a.life<=0||(a.life-=dt)<=0)continue
      const p=a.p.addScaledVector(a.v,dt)
      q.setFromUnitVectors(front,dir.copy(a.v).normalize())
      put(fx,p.x,p.y,p.z,1.3*a.life,1.3*a.life,2+9*a.life,a.life>.55?0xffed97:0xff5b14,q)
    }
    refresh(fx);refresh(this.darts);refresh(this.dartInk);refresh(this.dartRim);refresh(this.dartGlow)
    portraits?.update(cam)
    this.draw(this.scene,cam)
  }
}





