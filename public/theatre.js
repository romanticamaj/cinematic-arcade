import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
// Campaign set pieces: flagships, saucer, generators, shards, rocks, pickups and their effects.
// Everything here is plain scene graph work, so the headless tests can drive it without a renderer.
export const tints={spread:0xffb347,rapid:0x7df9ff,shield:0x9dff8a,repair:0xff7da8}
const tmp=new T.Object3D(),color=new T.Color(),face=new T.Quaternion(),front=new T.Vector3(0,0,1),v=new T.Vector3(),w=new T.Vector3()
const look=new T.Matrix4(),rise=new T.Vector3(0,1,0)
// Hull plating never falls to black against space: it carries a little light of its own, and every facet
// that turns away from the eye picks up a cold rim.
const edged=(m,gain)=>{
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float hullEdge=1.-abs(dot(normalize(normal),normalize(vViewPosition)));
      totalEmissiveRadiance+=vec3(.4,.66,1.)*(${gain}*smoothstep(.3,.95,hullEdge));`)
  }
  m.customProgramCacheKey=()=>'hull-edge'+gain
  return m
}
const steel=()=>painted(0x7286ac,0x16233c,'.8')
const plate=()=>painted(0x3c4e78,0x0f1b36,'.62')
const glow=c=>new T.MeshBasicMaterial({color:c})
const haze=(c,opacity=.5)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false})
function batch(scene,geo,mat,n){
  const mesh=new T.InstancedMesh(geo,mat,n)
  mesh.count=0;mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return mesh
}
function put(mesh,p,x,y,z,c,q){
  if(mesh.count>=mesh.instanceMatrix.count)return
  tmp.position.copy(p);tmp.scale.set(x,y,z)
  if(q)tmp.quaternion.copy(q)
  else tmp.rotation.set(0,0,0)
  tmp.updateMatrix()
  mesh.setColorAt(mesh.count,color.set(c))
  mesh.setMatrixAt(mesh.count++,tmp.matrix)
}
function part(group,geo,mat,x,y,z,sx=1,sy=sx,sz=sx){
  const mesh=new T.Mesh(geo,mat)
  mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz)
  group.add(mesh)
  return mesh
}
const box=new T.BoxGeometry(),gem=new T.IcosahedronGeometry(1,1),octa=new T.OctahedronGeometry(1)
const quad=new T.PlaneGeometry(1,1)
// Painted rock. The planet behind is gouache: broad flat passes of light with a warm edge. A boulder is given
// the same treatment in three ways. Its shape is a worn sphere with hewn faces, not a faceted ball; its own
// colour is laid in stepped passes (pale crown, mid body, dark seams, a few bright flecks) baked per vertex;
// and it is lit in bands through a short ramp, with a warm rim where it turns away from the eye.
const grain=(x,y,z)=>{
  const h=(i,j,k)=>{let n=Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(k,1274126177);n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967295}
  const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z)
  let fx=x-ix,fy=y-iy,fz=z-iz
  fx*=fx*(3-2*fx);fy*=fy*(3-2*fy);fz*=fz*(3-2*fz)
  const l=(a,b,t)=>a+(b-a)*t
  return l(l(l(h(ix,iy,iz),h(ix+1,iy,iz),fx),l(h(ix,iy+1,iz),h(ix+1,iy+1,iz),fx),fy),l(l(h(ix,iy,iz+1),h(ix+1,iy,iz+1),fx),l(h(ix,iy+1,iz+1),h(ix+1,iy+1,iz+1),fx),fy),fz)
}
export function boulder(detail=3,seed=0){
  const raw=new T.IcosahedronGeometry(1,detail)
  raw.deleteAttribute('uv');raw.deleteAttribute('normal')
  const g=mergeVertices(raw,1e-4),at=g.attributes.position,tint=new Float32Array(at.count*3)
  // Hewn faces: planes that slice a little off the ball, so the outline has flats and corners.
  const cuts=[]
  for(let k=0;k<7;k++){
    const a=grain(k*3.1+seed,1.7,9.2)*Math.PI*2,y=grain(k*5.3,seed+4.4,2.1)*2-1,r=Math.sqrt(1-y*y)
    cuts.push([Math.cos(a)*r,y,Math.sin(a)*r,.8+.14*grain(k*7.7,3.3,seed)])
  }
  // Craters: a dished floor with a raised, paler lip. They give the eye something to hold as the rock turns.
  const pits=[]
  for(let k=0;k<6;k++){
    const a=grain(k*4.7+seed,8.1,3.3)*Math.PI*2,y=grain(k*2.9,seed+1.2,6.6)*2-1,r=Math.sqrt(1-y*y)
    pits.push([Math.cos(a)*r,y,Math.sin(a)*r,.3+.26*grain(k*6.1,seed,4.4)])
  }
  for(let i=0;i<at.count;i++){
    const x=at.getX(i),y=at.getY(i),z=at.getZ(i)
    let dish=0,lip=0
    for(const [cx,cy,cz,size] of pits){
      const d=Math.acos(Math.max(-1,Math.min(1,x*cx+y*cy+z*cz)))/size
      if(d<1)dish=Math.max(dish,1-d*d)
      else if(d<1.35)lip=Math.max(lip,1-(d-1)/.35)
    }
    const lump=grain(x*1.6+seed,y*1.6+3,z*1.6+7),fine=grain(x*4.3+11,y*4.3+seed,z*4.3+5)
    let r=.93+.16*lump+.05*fine,flat=0
    for(const [cx,cy,cz,h] of cuts){
      const d=x*cx+y*cy+z*cz
      if(d>.2&&h/d<r){r=h/d;flat=1}
    }
    r*=1-.09*dish+.035*lip
    at.setXYZ(i,x*r,y*r,z*r)
    // Stepped passes of paint, broken along their edges by the finer grain.
    const pass=Math.floor((lump*.7+fine*.3)*4.2+.5*grain(x*9,y*9,z*9))/4
    let v=.4+.42*pass+(flat?.1:0)
    if(fine<.2&&lump<.5)v*=.6
    if(grain(x*13+seed,y*13,z*13)>.93)v=1.05
    v*=1-.42*dish*dish+.3*lip
    // Seams lean cool, crowns lean warm, like the shadow and light sides of the painted rings.
    tint.set([v*(1+.1*(pass-.5)),v,v*(1-.14*(pass-.5))],i*3)
  }
  g.setAttribute('color',new T.BufferAttribute(tint,3))
  g.computeVertexNormals()
  return g
}
const ramp=new T.DataTexture(new Uint8Array([10,10,10,255,22,22,22,255,120,120,120,255,200,200,200,255,255,255,255,255]),5,1)
ramp.minFilter=ramp.magFilter=T.NearestFilter;ramp.needsUpdate=true
// Brush work, shared by everything painted: long slanted strokes laid in three stepped values, in the object's
// own space so the paint stays on the form as it turns.
const brush=`
  float bh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
  float bn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(bh(i),bh(i+vec3(1.,0.,0.)),f.x),mix(bh(i+vec3(0.,1.,0.)),bh(i+vec3(1.,1.,0.)),f.x),f.y),
      mix(mix(bh(i+vec3(0.,0.,1.)),bh(i+vec3(1.,0.,1.)),f.x),mix(bh(i+vec3(0.,1.,1.)),bh(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
  float brushed(vec3 p){
    vec3 q=vec3(p.x+p.y*.6,p.y*3.6-p.x*1.3,p.z*1.4+p.x*.5);
    float a=bn(q*2.1),b=bn(q*6.3+7.);
    return .74+.4*floor(a*3.+b*.9)/3.+.12*(b-.5);
  }
`
export function gouache(rim='vec3(1.,.62,.3)',gain='.5',lift='.1',grainSize='1.'){
  const m=new T.MeshToonMaterial({vertexColors:true,gradientMap:ramp})
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vBrush;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBrush=position;')
    shader.fragmentShader='varying vec3 vBrush;\n'+brush+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb*=brushed(vBrush*${grainSize});`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float paintEdge=1.-abs(dot(normalize(normal),normalize(vViewPosition)));
      totalEmissiveRadiance+=${rim}*diffuseColor.rgb*(${gain}*smoothstep(.5,.9,paintEdge))+diffuseColor.rgb*${lift};`)
  }
  m.customProgramCacheKey=()=>'gouache'+rim+gain+lift+grainSize
  return m
}
// Flagship and station plating in the same paint: faceted, lit in bands through the ramp, brushed, with the cold
// rim that keeps a hull from falling to black against space.
export function painted(c,glowing=0,gain='.7',grainSize='2.6'){
  const m=new T.MeshToonMaterial({color:c,emissive:glowing,gradientMap:ramp})
  m.flatShading=true
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vBrush;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBrush=position;')
    shader.fragmentShader='varying vec3 vBrush;\n'+brush+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb*=brushed(vBrush*${grainSize});`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float hullEdge=1.-abs(dot(normalize(normal),normalize(vViewPosition)));
      totalEmissiveRadiance+=vec3(.4,.66,1.)*(${gain}*smoothstep(.3,.95,hullEdge));`)
  }
  m.customProgramCacheKey=()=>'painted'+gain+grainSize
  return m
}
// The ink line round a painted form: the same geometry turned inside out and pushed a little along its normals.
export function inked(c=0x0b0716,grow='.05'){
  const m=new T.MeshBasicMaterial({color:c,side:T.BackSide})
  m.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position+normalize(normal)*${grow};`)
  }
  m.customProgramCacheKey=()=>'inked'+grow
  return m
}
const softData=new Uint8Array(64*64*4)
for(let i=0;i<4096;i++){
  const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
  softData.set([255,255,255,Math.round(255*Math.max(0,1-r)**2)],4*i)
}
const soft=new T.DataTexture(softData,64,64)
soft.magFilter=T.LinearFilter;soft.needsUpdate=true
// Deck windows and marker lamps for a flagship: one instanced batch of small lit boxes per hull.
function lamps(group,list){
  const mesh=new T.InstancedMesh(box,new T.MeshBasicMaterial(),list.length)
  list.forEach(([x,y,z,w,h,d,c,roll],i)=>{
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(0,0,roll||0);tmp.updateMatrix()
    mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,color.set(c))
  })
  mesh.frustumCulled=false
  group.add(mesh)
  return mesh
}
// Running lights: a bright bead with a soft bloom, pulsed from update().
function beacon(group,list,c,x,y,z,size=4){
  const bead=part(group,gem,glow(c),x,y,z,size)
  const bloom=new T.Sprite(new T.SpriteMaterial({map:soft,color:c,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false}))
  bloom.position.set(x,y,z);bloom.scale.setScalar(size*9);group.add(bloom)
  list.push({bead,bloom,size})
}
// Window rows on the forward hull, which is an ellipsoid: two belts of warm ports below and above the waist.
function ports(list,rx,ry,rz,z0){
  for(const [lat,tint] of [[-.42,0xffc27a],[-.2,0xffe2b0],[.3,0xbfeaff]]){
    for(let k=0;k<23;k++){
      const a=.12+k*.132
      if(k%6===5)continue
      list.push([rx*Math.cos(a)*Math.cos(lat)*.99,ry*Math.sin(lat)*.99,z0+rz*Math.sin(a)*Math.cos(lat)*.99,5.5,3,5.5,k%7===3?0x7befff:tint])
    }
  }
}
// A lidded eye. Six plates slide outward while the weak point is exposed.
// The core is built in depth so it is never one flat disc: a ribbed steel socket, a glossy lit iris that takes
// the sun and throws a highlight, a banded ring and a white-hot pupil inside it, and six iris blades that
// overlap like a camera shutter, each with a raised spine and a lit inner edge. Shut, the blades still leave
// a small aperture with the pupil burning behind it.
function eye(group,size){
  const socket=new T.Group()
  group.add(socket)
  part(socket,new T.TorusGeometry(size*1.12,size*.2,8,36),steel(),0,0,size*.2)
  part(socket,new T.TorusGeometry(size*1.36,size*.07,6,36),glow(0x2b4a78),0,0,size*.34)
  for(let k=0;k<12;k++){
    const a=k*Math.PI/6+Math.PI/12
    part(socket,box,k%2?plate():steel(),Math.cos(a)*size*1.3,Math.sin(a)*size*1.3,size*.1,size*.42,size*.15,size*.4).rotation.z=a
  }
  const iris=new T.MeshPhongMaterial({color:0xffa25a,emissive:0xff4a14,emissiveIntensity:.8,shininess:120,specular:0xffffff})
  const core=part(group,new T.SphereGeometry(1,28,18),iris,0,0,0,size)
  const band=part(group,new T.TorusGeometry(size*.56,size*.07,6,30),new T.MeshPhongMaterial({color:0x2a1830,emissive:0x1a0c12,shininess:60}),0,0,size*.8)
  const pupil=part(group,new T.SphereGeometry(1,16,10),glow(0xfff2c8),0,0,size*.74,size*.36)
  const glint=part(group,new T.SphereGeometry(1,10,6),glow(0xffffff),-size*.34,size*.4,size*.84,size*.1)
  const flare=part(group,new T.SphereGeometry(1,16,10),haze(0xffa860,.32),0,0,0,size*1.5)
  // The weak point is always marked: a soft aura round the socket, cold while the lids are shut and furnace-hot when they part.
  const aura=new T.Sprite(new T.SpriteMaterial({map:soft,color:0x4a86ff,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false}))
  aura.position.set(0,0,size*.5);aura.scale.setScalar(size*5.2);group.add(aura)
  const lids=new T.Group()
  group.add(lids)
  const edges=[]
  for(let k=0;k<6;k++){
    const lid=new T.Group()
    lids.add(lid)
    part(lid,box,plate(),0,0,0,size*.78,size*1.05,size*.16).rotation.y=.22
    part(lid,box,steel(),0,-size*.12,size*.1,size*.2,size*.74,size*.16).rotation.y=.22
    part(lid,box,steel(),size*.27,-size*.36,size*.02,size*.16,size*.2,size*.2)
    edges.push(part(lid,box,glow(0x7befff),0,size*.5,size*.07,size*.62,size*.06,size*.1))
    lid.userData.a=k*Math.PI/3
  }
  return {core,iris,band,pupil,glint,flare,aura,lids,edges,size,heat:0}
}
function blink(e,open,t,wind,sting=0){
  e.gap=(e.gap??0)+((open?1:0)-(e.gap??0))*.16
  for(const lid of e.lids.children){
    const a=lid.userData.a,r=e.size*(.66+e.gap*.78)
    lid.position.set(Math.cos(a)*r,Math.sin(a)*r,e.size*(.84+.05*Math.sin(a*3)))
    lid.rotation.z=a+Math.PI/2+e.gap*.7
  }
  // Heat eases between the banked ember of a shut eye and the open furnace; a hit stings it white.
  e.heat+=((open?1:wind>0?.7:0)-e.heat)*.14
  const hot=Math.min(1,e.heat+sting)
  e.iris.color.setHex(0x3d5c94).lerp(color.setHex(wind>0?0xff5a6a:0xffa25a),hot)
  e.iris.emissive.setHex(0x12306a).lerp(color.setHex(wind>0?0xff1c34:0xff4a14),hot)
  e.iris.emissiveIntensity=.55+.5*hot+.25*Math.sin(t*9)*hot+1.5*sting
  e.pupil.material.color.setHex(0x6fc8ff).lerp(color.setHex(0xfff2c8),hot)
  for(const edge of e.edges)edge.material.color.setHex(wind>0?0xff4a5c:open?0xffb070:0x7befff)
  const pulse=1+.08*Math.sin(t*9)+wind*.5
  e.core.scale.setScalar(e.size*(open?pulse:.9))
  e.pupil.scale.setScalar(e.size*(.26+.14*hot+.05*Math.sin(t*13)+.25*wind))
  e.band.scale.setScalar(1+.12*wind+.04*Math.sin(t*4))
  e.flare.visible=open||wind>0
  e.flare.scale.setScalar(e.size*(1.35+.25*Math.sin(t*6)+wind*.7))
  e.flare.material.color.setHex(wind>0?0xff4a5c:0xffa860)
  e.aura.material.color.setHex(0x3f7dff).lerp(color.setHex(wind>0?0xff2a40:0xff8a3a),hot)
  e.aura.material.opacity=.4+.35*hot+.08*Math.sin(t*5)
}
// 鐵幕旗艦: an armored prow behind sliding curtain slabs and a rail for its shield pods.
function bulwark(){
  const group=new T.Group()
  group.name='Bulwark'
  part(group,gem,steel(),0,0,-58,92,54,70)
  part(group,gem,plate(),0,8,-96,70,66,96)
  part(group,box,plate(),0,62,-70,44,30,130)
  part(group,box,glow(0xff9a52),0,78,-28,30,3,8)
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const slab=part(group,box,i%2?plate():steel(),s*(74+i*36),0,-34-i*14,28,168-i*30,16)
      slab.rotation.z=-s*.12
      part(group,box,glow(i===1?0xff9a52:0x7befff),s*(74+i*36),0,-25-i*14,3,120-i*30,2).rotation.z=-s*.12
    }
    part(group,gem,steel(),s*58,-46,-110,22,22,60)
    part(group,box,glow(0x69e8ff),s*58,-46,-172,14,14,4)
  }
  const list=[],beacons=[]
  ports(list,92,54,70,-58)
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const cx=s*(74+i*36),h=168-i*30,r=-s*.12
      for(let y=-h/2+12;y<h/2-8;y+=11)for(const dx of [-8.5,8.5]){
        if((Math.round(y)+i*3+(dx>0?1:0))%5===0)continue
        list.push([cx+dx*Math.cos(r)-y*Math.sin(r),dx*Math.sin(r)+y*Math.cos(r),-25.4-i*14,4.6,3,1.6,(Math.round(y)+i)%4?0xffd9a0:0x9cf4ff,r])
      }
      beacon(group,beacons,s<0?0xff4a5c:0x6dffb0,cx+s*(h/2+3)*Math.sin(.12),(h/2+3)*Math.cos(.12),-34-i*14,3.4)
      beacon(group,beacons,0xffc070,cx-s*(h/2+3)*Math.sin(.12),-(h/2+3)*Math.cos(.12),-34-i*14,3)
    }
    for(let z=-128;z<-14;z+=10)list.push([s*22.4,64,z,1.4,3.2,5,z%20?0xffe2b0:0xffc27a])
    for(let z=-150;z<-74;z+=12)list.push([s*58,-67,z,7,1.4,6,0xffb060])
  }
  for(let x=-16;x<=16;x+=8)list.push([x,66,-4.6,5,3.4,1.4,0xfff0c8])
  for(let z=-150;z<-30;z+=13)list.push([0,-58+(z+150)*.05,z,12,1.6,5,0xffa860])
  lamps(group,list)
  beacon(group,beacons,0xffffff,0,84,-120,3.6)
  const rail=part(group,new T.TorusGeometry(85,1.1,6,72),glow(0x35506e),0,0,26)
  return {group,rail,eye:eye(group,26),beacons}
}
// 子午線母艦: a meridian wheel around the eye, four battery spokes and a long keel.
function meridian(){
  const group=new T.Group()
  group.name='Meridian'
  // The forward hull is the largest thing on screen in the last wave, so it is pale lit plating, not shadow.
  const pale=()=>painted(0xa9bde0,0x2e4470,'1.1')
  const mid=()=>painted(0x7a90c0,0x223660,'.9')
  part(group,new T.IcosahedronGeometry(1,2),pale(),0,0,-60,74,74,66)
  // A stepped collar seats the eye in the bow instead of leaving it on a bare facet.
  part(group,new T.CylinderGeometry(50,58,14,24,1,true),mid(),0,0,-2).rotation.x=Math.PI/2
  part(group,new T.TorusGeometry(50,3,6,40),steel(),0,0,5)
  for(let k=0;k<8;k++){
    const a=k*Math.PI/4+Math.PI/8
    part(group,box,k%2?mid():steel(),Math.cos(a)*56,Math.sin(a)*56,-4,16,6,20).rotation.z=a
  }
  part(group,box,steel(),0,-6,-190,96,70,280)
  part(group,box,mid(),0,40,-200,40,34,220)
  part(group,new T.TorusGeometry(74.6,1.5,6,64),glow(0xffe0a8),0,0,-60)
  part(group,new T.TorusGeometry(52,1,6,48),glow(0x8fefff),0,0,-13)
  for(const s of [-1,1]){
    const wing=part(group,box,steel(),s*150,-20,-210,230,10,120)
    wing.rotation.z=s*.16;wing.rotation.y=-s*.3
    part(group,box,glow(0x7befff),s*150,-13,-150,190,2,3).rotation.z=s*.16
    part(group,gem,plate(),s*70,-40,-300,24,24,70)
    part(group,box,glow(0xff9a52),s*70,-40,-372,16,16,4)
  }
  // Seen from the pilot's seat the ship is met head on, so its mass has to stand in that view: a dark armoured
  // drum fills the wheel, four pale shoulder plates bolt across it, and a brow and jaw close round the eye as a face.
  const hide=inked(0x05070f,'2.6'),dark=()=>painted(0x2c3860,0x0c1430,'.7')
  const drum=new T.CylinderGeometry(132,150,46,12,1).rotateX(Math.PI/2)
  part(group,drum,dark(),0,0,-44);part(group,drum,hide,0,0,-44)
  const slab=new T.Shape()
  slab.absarc(0,0,150,-.6,.6,false);slab.absarc(0,0,70,.5,-.5,true);slab.closePath()
  const shoulder=new T.ExtrudeGeometry(slab,{depth:20,bevelEnabled:true,bevelSize:5,bevelThickness:5,bevelSegments:1,curveSegments:7})
  const notch=new T.Shape()
  notch.absarc(0,0,134,-.3,.3,false);notch.absarc(0,0,112,.26,-.26,true);notch.closePath()
  const inlay=new T.ExtrudeGeometry(notch,{depth:4,bevelEnabled:false,curveSegments:6})
  for(let k=0;k<4;k++){
    const a=Math.PI/4+k*Math.PI/2
    part(group,shoulder,k%2?pale():mid(),0,0,-24).rotation.z=a
    part(group,shoulder,hide,0,0,-24).rotation.z=a
    part(group,inlay,dark(),0,0,2).rotation.z=a
    part(group,box,glow(k%2?0xffb060:0x7befff),Math.cos(a)*123,Math.sin(a)*123,7,4,34,2).rotation.z=a
  }
  for(const s of [-1,1]){
    // Brow and jaw: slanted slabs that give the eye a scowl.
    const brow=part(group,box,dark(),s*34,45,16,64,17,22);brow.rotation.z=-s*.42
    part(group,box,hide,s*34,45,13,70,23,22).rotation.z=-s*.42
    part(group,box,glow(0xff7a3c),s*34,36.5,27,50,2.4,2).rotation.z=-s*.42
    const jaw=part(group,box,mid(),s*30,-50,14,46,14,20);jaw.rotation.z=s*.34
    part(group,box,hide,s*30,-50,11,52,20,20).rotation.z=s*.34
    part(group,box,pale(),s*13,-62,18,9,26,12).rotation.z=s*.12
  }
  const wheel=new T.Group()
  wheel.position.z=10
  group.add(wheel)
  part(wheel,new T.TorusGeometry(168,11,8,96),steel(),0,0,0)
  const band=part(wheel,new T.TorusGeometry(168,2.2,6,96),glow(0x7befff),0,0,8)
  for(let k=0;k<24;k++){
    const a=k*Math.PI/12
    const tooth=part(wheel,box,k%3?plate():steel(),Math.cos(a)*168,Math.sin(a)*168,0,k%3?10:22,16,k%3?18:26)
    tooth.rotation.z=a
  }
  for(const side of [-1,1]){
    part(group,box,mid(),side*75,0,6,150,9,9)
    part(group,box,mid(),0,side*54,6,9,108,9)
  }
  const list=[],beacons=[],rim=[]
  ports(list,74,74,66,-60)
  // Extra decks of lit windows on the bow, and a row of lamps along each spoke.
  for(const [lat,tint] of [[-.68,0xffb060],[.08,0xfff0c8],[.56,0xbfeaff],[.8,0x9cf4ff]]){
    for(let k=0;k<21;k++){
      const a=.2+k*.137
      if(k%5===4)continue
      list.push([74*Math.cos(a)*Math.cos(lat)*.99,74*Math.sin(lat)*.99,-60+66*Math.sin(a)*Math.cos(lat)*.99,6.5,3.4,6.5,k%6===2?0x7befff:tint])
    }
  }
  for(const side of [-1,1])for(let d=46;d<150;d+=13){
    list.push([side*d,0,11,6,2.2,2,d%2?0xffd9a0:0x9cf4ff])
    if(d<104)list.push([0,side*d,11,2.2,6,2,0xffd9a0])
  }
  for(const s of [-1,1]){
    for(const [y,tint] of [[-24,0xffc27a],[-6,0xffe2b0],[12,0xbfeaff]]){
      for(let z=-322;z<-70;z+=12)if((z+y*5)%5)list.push([s*48.4,y,z,1.4,3.4,6,(z+y)%7?tint:0x7befff])
    }
    for(let z=-300;z<-110;z+=14)list.push([s*20.4,48,z,1.4,3.2,7,0xfff0c8])
    for(let z=-320;z<-60;z+=16)list.push([s*22,-41.6,z,9,1.4,7,0xffa860])
    beacon(group,beacons,s<0?0xff4a5c:0x6dffb0,s*258,-2,-178,4.4)
    beacon(group,beacons,0xffc070,s*70,-40,-378,4)
  }
  lamps(group,list)
  beacon(group,beacons,0xffffff,0,60,-300,4)
  // Lamps ride the wheel: a warm pair on every heavy tooth and a cool one between.
  for(let k=0;k<24;k++){
    const a=k*Math.PI/12,x=Math.cos(a),y=Math.sin(a)
    if(k%3)rim.push([x*168,y*168,10,4,4,2,0x9cf4ff,a])
    else for(const d of [-6,6])rim.push([x*168-y*d,y*168+x*d,14,5,5,2,0xffd9a0,a])
  }
  lamps(wheel,rim)
  return {group,wheel,band,eye:eye(group,32),beacons}
}
function turret(scale){
  const group=new T.Group()
  part(group,octa,steel(),0,0,0,17*scale,17*scale,14*scale)
  const ring=part(group,new T.TorusGeometry(15*scale,1.6*scale,6,28),glow(0xff9a52),0,0,4*scale)
  const barrel=part(group,new T.CylinderGeometry(2.4*scale,3.4*scale,20*scale,8),plate(),0,0,16*scale)
  barrel.rotation.x=Math.PI/2
  part(group,box,glow(0xffe0a8),0,0,27*scale,3*scale,3*scale,2*scale)
  return {group,ring}
}
function relay(){
  const group=new T.Group()
  part(group,octa,glow(0x9af6ff),0,0,0,9,14,9)
  part(group,octa,steel(),0,0,0,15,8,15)
  const rings=[0,1].map(k=>part(group,new T.TorusGeometry(19+k*5,1.3,6,36),glow(k?0x35c8e8:0xd8fdff),0,0,0))
  const aura=part(group,gem,haze(0x54e6ff,.2),0,0,0,30)
  return {group,rings,aura}
}
function visitor(){
  const group=new T.Group()
  group.name='Saucer'
  const hull=[[0,-9],[18,-8],[38,-2],[40,2],[20,7],[0,8]].map(([x,y])=>new T.Vector2(x,y))
  // The hull is shaded in bands from a pale crown to a dark keel, lit from within so it never goes flat,
  // and wrapped in a bright outline shell and a soft halo that hold its shape against planet or space.
  const lathe=new T.LatheGeometry(hull,20).toNonIndexed()
  const shade=[],hp=lathe.attributes.position
  for(let i=0;i<hp.count;i+=3){
    const y=(hp.getY(i)+hp.getY(i+1)+hp.getY(i+2))/3,r=Math.hypot(hp.getX(i)+hp.getX(i+1)+hp.getX(i+2),hp.getZ(i)+hp.getZ(i+1)+hp.getZ(i+2))/3
    const a=Math.atan2(hp.getZ(i)+hp.getZ(i+1)+hp.getZ(i+2),hp.getX(i)+hp.getX(i+1)+hp.getX(i+2))
    const panel=Math.floor((a+Math.PI)/(Math.PI/5))%2
    color.set(y>3?0xcdb4ff:y>-4?(panel?0x9a78ec:0x7a58c9):0x4a3590).multiplyScalar(r>30?1.15:1)
    for(let k=0;k<3;k++)shade.push(color.r,color.g,color.b)
  }
  lathe.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  lathe.computeVertexNormals()
  part(group,lathe,new T.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:70,specular:0xd8c8ff,emissive:0x3a2478,emissiveIntensity:.9}),0,0,0)
  const shell=new T.MeshBasicMaterial({color:0xf3e4ff,side:T.BackSide})
  part(group,lathe,shell,0,0,0,1.07,1.3,1.07)
  const mist=new T.SphereGeometry(1,24,12)
  part(group,mist,haze(0xb890ff,.1),0,0,0,62,22,62)
  part(group,mist,haze(0xd8b8ff,.12),0,0,0,50,15,50)
  part(group,new T.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI/2),glow(0xffd98a),0,6,0,13,11,13)
  part(group,new T.SphereGeometry(1,10,6,0,Math.PI*2,0,Math.PI/2),glow(0xfffbe8),-3,10,3,6,5,6)
  part(group,new T.TorusGeometry(13.4,1.3,5,24),new T.MeshPhongMaterial({color:0x35246e,flatShading:true}),0,6.6,0).rotation.x=Math.PI/2
  for(let k=0;k<10;k++){
    const a=k*Math.PI/5
    const rib=part(group,box,glow(k%2?0xe9d8ff:0xff9ad8),Math.cos(a)*26,5.6,Math.sin(a)*26,11,.9,1.1)
    rib.rotation.set(0,-a,-.21,'YXZ')
  }
  const lights=new T.Group()
  group.add(lights)
  for(let k=0;k<8;k++)part(lights,box,glow(k%2?0xff7ad1:0xfff2b0),Math.cos(k*Math.PI/4)*39.5,0,Math.sin(k*Math.PI/4)*39.5,5,4.4,5)
  // Seen from the cockpit the saucer is mostly underside, so that is where the detail goes:
  // a bright rim band, a plated belly with a glowing intake, and a beam that thins out instead of ending as a solid cone.
  part(group,new T.TorusGeometry(39,1.6,6,40),new T.MeshPhongMaterial({color:0xd9c8ff,flatShading:true,shininess:90,specular:0xffffff}),0,0,0).rotation.x=Math.PI/2
  part(group,new T.TorusGeometry(27,1.1,5,32),new T.MeshPhongMaterial({color:0x4a3590,flatShading:true}),0,-6.4,0).rotation.x=Math.PI/2
  for(let k=0;k<12;k++){
    const a=k*Math.PI/6
    part(group,box,new T.MeshPhongMaterial({color:k%3?0x5b44a8:0x9a80e6,flatShading:true}),Math.cos(a)*20,-8.6,Math.sin(a)*20,7,1.2,2.4).rotation.y=-a
  }
  part(group,new T.CylinderGeometry(9,12,2.4,16),glow(0xfff2b0),0,-9.6,0)
  const cone=new T.ConeGeometry(22,46,20,6,true)
  const tint=[],at=cone.attributes.position
  for(let i=0;i<at.count;i++){const lit=Math.max(0,(at.getY(i)+23)/46)**1.6;tint.push(lit,lit,lit)}
  cone.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  const shaft=haze(0xc8a0ff,.16);shaft.vertexColors=true;shaft.side=T.DoubleSide
  const beam=part(group,cone,shaft,0,-30,0)
  const core=haze(0xfff2d0,.1);core.vertexColors=true
  part(beam,cone,core,0,0,0,.42,1,.42)
  return {group,lights,beam}
}
function crate(){
  const group=new T.Group()
  const heart=part(group,octa,glow(0xffffff),0,0,0,7,10,7)
  const ring=part(group,new T.TorusGeometry(13,1.3,6,30),glow(0xffffff),0,0,0)
  const aura=part(group,gem,haze(0xffffff,.22),0,0,0,19)
  return {group,heart,ring,aura}
}
export class Theatre{
  constructor(scene){
    this.scene=scene
    this.shards=batch(scene,octa,new T.MeshPhongMaterial({flatShading:true,shininess:60}),48)
    this.rocks=batch(scene,boulder(3,2),gouache('vec3(1.7,1.05,.6)','2.2','.1','1.3'),20)
    this.rockInk=batch(scene,this.rocks.geometry,inked(0x0c0814,'.075'),20)
    // Every rock is solid paint. One that drifts across the ranks on screen draws itself in, easing to a
    // smaller stone, so it never hides a hull. covers(p,r) is supplied by the drawing code; headless, nothing shrinks.
    this.rockSize=new WeakMap()
    this.covers=null
    this.bubbles=batch(scene,gem,haze(0xffffff,.17),48)
    this.chunks=batch(scene,box,new T.MeshBasicMaterial(),520)
    // Debris and sparks live in a fixed pool: nothing is allocated while the fight is on.
    this.pieces=Array.from({length:520},()=>({p:new T.Vector3(),v:new T.Vector3(),axis:new T.Vector3(0,0,1),turn:0,life:0,size:1,tint:0,streak:false}))
    this.head=0
    const hoop=new T.TorusGeometry(1,.035,6,56)
    // Wide rings are drawn as a thin line, so a wave-clear salute frames the view instead of covering it.
    this.hoop=hoop;this.fine=new T.TorusGeometry(1,.011,5,96)
    this.rings=Array.from({length:18},()=>{
      const mesh=part(scene,hoop,haze(0xffffff,1),0,0,0)
      mesh.visible=false;mesh.frustumCulled=false
      return {mesh,life:0,inward:false}
    })
    // Star flares: eight tapering rays, long and short by turns, for pickups, perfect routes and wave clears.
    const rays=[]
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4,l=k%2?.5:1,c=Math.cos(a),s=Math.sin(a)
      rays.push(-s*.035,c*.035,0,s*.035,-c*.035,0,c*l,s*l,0)
    }
    const burst=new T.BufferGeometry()
    burst.setAttribute('position',new T.Float32BufferAttribute(rays,3))
    this.stars=Array.from({length:5},()=>{
      const m=haze(0xffffff,1);m.side=T.DoubleSide
      const mesh=part(scene,burst,m,0,0,0)
      mesh.visible=false;mesh.frustumCulled=false
      return {mesh,life:0}
    })
    // A hit on the pilot draws a red shock ring and star just ahead of the canopy.
    this.wound=part(scene,hoop,haze(0xff3a2c,1),0,0,0)
    this.gash=part(scene,burst,haze(0xff6a4a,1),0,0,0)
    this.gash.material.side=T.DoubleSide
    this.wound.visible=this.gash.visible=false;this.wound.frustumCulled=this.gash.frustumCulled=false
    this.hurt=0
    // Two real lights: the flagship's eye lights its own bow, wheel and turrets, and the newest large blast
    // lights whatever hull is beside it.
    this.eyeLight=new T.PointLight(0xff7a3c,0,620,1)
    this.blast=new T.PointLight(0xffd0a0,0,760,1)
    this.blastLife=this.blastMax=1;this.blastPower=0
    scene.add(this.eyeLight,this.blast)
    this.reel=this.surge=0;this.coreHp=null
    this.flashes=Array.from({length:8},()=>{
      const mesh=part(scene,gem,haze(0xffffff,1),0,0,0)
      mesh.visible=false
      return {mesh,life:0}
    })
    this.bosses=[null,bulwark(),meridian()]
    // Two soft lights stand behind a flagship, on the far side from the eye, so its outline is cut out of a
    // glow whether the backdrop is space or the planet.
    this.backs=[[0x3f7dff,.55],[0xff9a52,.26]].map(([c,opacity])=>{
      const m=haze(c,opacity);m.map=soft
      const mesh=part(scene,quad,m,0,0,0)
      mesh.visible=false;mesh.renderOrder=-2
      return mesh
    })
    this.pods=[0,1,2,3].map(()=>turret(1))
    this.relays=[0,1,2,3].map(()=>relay())
    this.crates=[0,1,2,3].map(()=>crate())
    this.saucer=visitor()
    this.guard=part(scene,gem,haze(0x9dff8a,.16),0,0,0,15)
    for(const o of [...this.bosses.slice(1),...this.pods,...this.relays,...this.crates,this.saucer]){
      o.group.visible=false;scene.add(o.group)
    }
    // Plating casts and takes the sun's shadow; lamps, glows and haze do not.
    for(const o of [...this.bosses.slice(1),...this.pods,this.saucer])o.group.traverse(m=>{
      if(m.isMesh&&(m.material.isMeshPhongMaterial||m.material.isMeshToonMaterial)&&!m.isInstancedMesh&&m.material.side!==T.BackSide)m.castShadow=m.receiveShadow=true
    })
    this.rocks.castShadow=this.rocks.receiveShadow=true;this.shards.castShadow=true
    this.shake=this.fall=this.trail=0
    // Where the pilot's own ship is drawn, and how large: the drawing code sets these each frame. Effects that
    // belong to the ship (a hit, a pickup, a dash) are played there, small, and travel with it.
    this.anchor=null;this.reach=1
    this.sparks=()=>{}
  }
  idle(list){
    let best=list[0]
    for(const item of list)if(item.life<best.life)best=item
    return best
  }
  // inward=true closes on its centre (a pickup being drawn in) instead of spreading from it.
  ring(p,size,tint,life=.5,inward=false){
    const ring=this.idle(this.rings)
    ring.life=ring.max=life;ring.size=size;ring.inward=inward
    ring.mesh.position.copy(p);ring.mesh.material.color.setHex(tint)
    ring.mesh.geometry=size>100?this.fine:this.hoop
    ring.hold=false
    return ring
  }
  flash(p,size,tint,life=.3){
    const flash=this.idle(this.flashes)
    flash.life=flash.max=life;flash.size=size
    flash.mesh.position.copy(p);flash.mesh.material.color.setHex(tint)
    if(size>=30&&size*life>=this.blastPower*this.blastLife){
      this.blast.position.copy(p);this.blast.color.setHex(tint)
      this.blastPower=size;this.blastLife=this.blastMax=life+.25
    }
  }
  star(p,size,tint,life=.5){
    const star=this.idle(this.stars)
    star.life=star.max=life;star.size=size;star.turn=Math.random()*3
    star.mesh.position.copy(p);star.mesh.material.color.setHex(tint)
    star.hold=false
    return star
  }
  // No effect may stand over what the pilot has to read. One that has grown past about a sixth of the screen
  // height thins to a faint wash (under a quarter opacity) as it grows; small ones keep their full strength.
  veil(mesh,cam){
    const far=mesh.position.distanceTo(cam.position)||1,size=mesh.scale.x*cam.projectionMatrix.elements[5]/far
    return size<.12?1:Math.max(.22,1-(size-.12)*16)
  }
  piece(){return this.pieces[this.head++%this.pieces.length]}
  // streak=true draws each piece as a spark drawn out along its flight instead of a tumbling chunk.
  scatter(p,n,tint,speed=60,size=3,streak=false){
    for(let i=0;i<n;i++){
      const a=this.piece()
      a.p.copy(p);a.v.randomDirection().multiplyScalar(speed*(.3+Math.random()))
      a.axis.randomDirection();a.turn=Math.random()*6
      a.life=(streak?.25:.5)+Math.random()*(streak?.45:.9);a.size=size*(.5+Math.random());a.tint=tint;a.streak=streak
    }
  }
  // A point straight ahead of the pilot, for effects that belong to the ship itself.
  ahead(game,far){return w.set(0,0,-1).applyQuaternion(game.q).multiplyScalar(far).add(game.pos)}
  // Simulation events arrive here. Each one gets a distinct silhouette of light and debris.
  cue(type,p,extra,game){
    if(type==='kill'||type==='crash'){
      const kind=extra||'ship'
      if(kind==='ship'||kind==='splitter')this.scatter(p,kind==='ship'?9:16,kind==='ship'?0x8fa4c8:0xff5cc0,70,3.4)
      // An invader goes out like a struck lantern: a white core, a quick pale ring and sparks thrown along their flight.
      if(kind==='ship'){this.flash(p,17,0xffffff,.14);this.ring(p,36,0xbdf7ff,.28);this.scatter(p,9,0xfff2b0,150,2.6,true)}
      if(kind==='splitter'){this.flash(p,26,0xffd0f0,.2);this.ring(p,64,0xff5cc0,.4);this.ring(p,34,0xffffff,.25);this.scatter(p,14,0xff9ae0,170,2.8,true)}
      // A collision is red and ragged, not a clean kill.
      if(type==='crash'){this.ring(p,70,0xff4a3a,.35);this.star(p,60,0xff8a5a,.3);this.scatter(p,10,0xff6a3a,190,3,true)}
      if(kind==='shard'){this.scatter(p,6,0xff8ad8,50,2.2);this.ring(p,26,0xff8ad8,.3)}
      if(kind==='drone'){this.scatter(p,8,0xff6a4a,60,2.6);this.flash(p,16,0xff8a5a,.2)}
      if(kind==='gen'){this.scatter(p,18,0x9af6ff,90,3);this.ring(p,90,0x7befff,.6);this.flash(p,34,0xd8fdff)}
      if(kind==='pod'){this.scatter(p,20,0xffb070,90,3.6);this.ring(p,70,0xffa860,.5);this.flash(p,30,0xffd0a0)}
      if(kind==='saucer'){this.scatter(p,30,0xc8a0ff,110,3.6);this.ring(p,130,0xe0c0ff,.7);this.ring(p,70,0xfff2b0,.45);this.flash(p,46,0xffffff,.4)}
    }
    if(type==='shield'){this.ring(p,extra==='core'?52:26,0x7befff,.28);this.flash(p,extra==='core'?34:19,0x54e6ff,.16)}
    if(type==='break'&&game){
      this.ring(p,220,0x7befff,.8);this.flash(p,60,0xd8fdff,.4)
      for(const e of game.enemies.slice(0,10))this.ring(e.p,34,0x9af6ff,.45)
    }
    if(type==='split'){this.ring(p,60,0xff5cc0,.45);this.flash(p,26,0xffb0e6,.2)}
    // A graze is a whisker of light and a few sparks whipped off the canopy.
    if(type==='graze'){this.ring(p,extra?20:13,extra?0xfff2b0:0xbdf7ff,.24);this.scatter(p,extra?6:3,extra?0xfff2b0:0xbdf7ff,120,1.6,true)}
    if(type==='guard'){this.ring(p,46,0x9dff8a,.5);this.flash(p,24,0xd8ffd0,.25)}
    // A pickup is drawn in: its ring closes on the ship and a star in the crate's colour opens behind it.
    if(type==='pickup'){
      const tint=tints[extra]||0xffffff
      if(this.anchor){
        const k=this.reach
        this.ring(this.anchor,24*k,tint,.42,true).hold=true;this.ring(this.anchor,13*k,0xffffff,.3,true).hold=true
        this.star(this.anchor,20*k,tint,.4).hold=true
      }else{
        const at=game?this.ahead(game,130):p
        this.ring(at,40,tint,.42,true);this.ring(at,18,0xffffff,.3,true);this.star(at,38,tint,.45)
      }
    }
    if(type==='drop'){this.flash(p,18,tints[extra]||0xffffff,.3);this.star(p,30,tints[extra]||0xffffff,.35)}
    if(type==='rock'){this.scatter(p,12,0x9a8f84,55,Math.max(2.4,(extra||16)*.16));this.ring(p,(extra||16)*2.2,0xd8c8b0,.3)}
    if(type==='chip'&&p)this.scatter(v.set(p.x,p.y,p.z),3,0x7befff,40,2)
    if(type==='gate'){this.ring(p,52,0xffce68,.5);this.star(game?this.ahead(game,170):p,50,0xffce68,.4)}
    // A perfect route: gold and white rings and a long-rayed star ahead of the nose.
    if(type==='perfect'){
      const at=game?this.ahead(game,230):p
      this.ring(at,70,0xffe7a0,.8);this.ring(at,40,0xffffff,.5);this.star(at,105,0xffe7a0,.7);this.star(at,48,0xffffff,.45)
    }
    // Wave clear: three rings in the rank colours roll out ahead and sparks rain back past the canopy.
    if(type==='clear'&&game){
      const at=this.ahead(game,300)
      this.ring(at,170,0x5ae9ff,.9);this.ring(at,125,0xc79aff,.75);this.ring(at,82,0xff5aa6,.6);this.star(at,120,0xffffff,.6)
      for(const tint of [0x5ae9ff,0xc79aff,0xff5aa6,0x7dffb4])this.scatter(at,8,tint,150,2.6,true)
    }
    // Victory: the same salute, larger and in gold, with a second star off each wing.
    if(type==='win'&&game){
      const at=this.ahead(game,320).clone()
      for(const [size,tint,life] of [[230,0xffe7a0,1.2],[160,0xffffff,1],[98,0x7befff,.8]])this.ring(at,size,tint,life)
      this.star(at,200,0xffe7a0,1.2);this.flash(at,40,0xfff2c8,.5)
      for(const tint of [0xffe7a0,0x5ae9ff,0xff5aa6,0x7dffb4,0xffffff])this.scatter(at,16,tint,200,3.4,true)
    }
    if(type==='dash'&&game){
      if(this.anchor){this.ring(this.anchor,20*this.reach,0x9cf4ff,.3,true).hold=true;this.scatter(this.anchor,8,0xbff6ff,60*this.reach,.7*this.reach,true)}
      else{this.ring(this.ahead(game,90),70,0x9cf4ff,.3,true);this.scatter(this.ahead(game,120),8,0xbff6ff,220,2,true)}
    }
    if(type==='saucer'){this.ring(p,150,0xc8a0ff,.7,true);this.star(p,90,0xe0c0ff,.6)}
    if(type==='fade')this.ring(p,90,0x9a78ec,.5)
    if(type==='intercept'){this.flash(p,26,0xfff2b0,.2);this.star(p,40,0xfff2b0,.25)}
    if(type==='dive')this.ring(p,30,0xff5a3a,.4)
    if(type==='hit'){this.shake=Math.max(this.shake,.5);this.hurt=1}
    if(type==='end')this.hurt=1.6
    if(type==='boss'){this.fall=0;this.down=null;this.coreHp=null;if(p){this.ring(p,300,0x3f7dff,1.1);this.ring(p,190,0xffa860,.9)}}
    if(type==='phase'){
      this.ring(p,150,0xffa860,.7);this.ring(p,90,0xffffff,.5);this.flash(p,70,0xffd0a0,.4)
      this.scatter(p,26,0x6c7a96,120,4);this.shake=Math.max(this.shake,.6)
      this.star(p,150,0xffd0a0,.5);this.scatter(p,18,0xffe0a8,230,3.4,true);this.reel=1
    }
    // The volley leaves the eye with a kick: the hull swells and settles after it.
    if(type==='burst'){this.ring(p,80,0xff4a5c,.4);this.flash(p,52,0xff8a8a,.22);this.surge=1}
    if(type==='bossdown'){this.down={p:p.clone(),kind:extra,t:0,pop:0};this.shake=1}
  }
  // The flagship entrance: the camera leaves the seat, circles the hull and returns.
  camera(cam,game,t,steady){
    if(steady)return false
    if(this.shake>.01){
      cam.position.x+=Math.sin(t*61)*this.shake*1.6
      cam.position.y+=Math.cos(t*47)*this.shake*1.6
    }
    const b=game.boss
    if(!(game.intro>0)||!b)return false
    const k=1-game.intro/2.6,back=Math.min(1,Math.max(0,(k-.72)/.28)),ease=back*back*(3-2*back)
    const a=-.7+k*1.5
    v.set(b.p.x+Math.sin(a)*300,b.p.y-70+k*90,b.p.z+250+Math.cos(a)*120)
    face.setFromRotationMatrix(look.lookAt(v,b.p,rise))
    cam.position.lerpVectors(v,cam.position,ease)
    cam.quaternion.copy(face.slerp(cam.quaternion,ease))
    return true
  }
  update(game,t,dt,cam){
    const {boss}=game
    this.shake=Math.max(0,this.shake-dt*1.6)
    for(const m of [this.shards,this.rocks,this.rockInk,this.bubbles,this.chunks])m.count=0
    let pods=0,relays=0
    for(const e of game.enemies){
      if(e.kind==='shard'){
        face.setFromAxisAngle(front,t*4+e.k)
        put(this.shards,e.p,8,13,8,e.shielded?0x8adfff:0xff5cc0,face)
      }else if(e.kind==='drone'){
        face.setFromUnitVectors(front,v.copy(e.dv).normalize())
        put(this.shards,e.p,7,7,17,0xff6a4a,face)
      }else if(e.kind==='gen'&&relays<4){
        const o=this.relays[relays++]
        o.group.visible=true;o.group.position.copy(e.p)
        o.rings[0].rotation.set(t*2.1,t*1.3,0);o.rings[1].rotation.set(t*-1.4,0,t*1.9)
        o.aura.scale.setScalar(30+4*Math.sin(t*5+e.k))
      }else if(e.kind==='pod'&&pods<4){
        const o=this.pods[pods++]
        o.group.visible=true;o.group.position.copy(e.p)
        o.group.scale.setScalar(boss?.kind===2?1.3:1)
        o.group.lookAt(game.pos)
        o.ring.rotation.z=t*3
      }
      if(e.shielded&&e.kind!=='core')put(this.bubbles,e.p,e.r*2.3,e.r*2.1,e.r*2.3,0x54e6ff)
      if(e.dive&&!e.dive.back&&(this.trail+=dt)>.03){
        this.trail=0
        const a=this.piece()
        a.p.copy(e.p);a.v.set(0,0,0);a.axis.copy(front);a.turn=0;a.life=.35;a.size=2.6;a.tint=0xff7a3c;a.streak=false
      }
    }
    for(let i=pods;i<4;i++)this.pods[i].group.visible=false
    for(let i=relays;i<4;i++)this.relays[i].group.visible=false
    for(const r of game.rocks){
      face.setFromAxisAngle(v.set(.4,.8,.3).normalize(),t*.5+r.spin)
      const over=this.covers&&this.covers(r.p,r.r),was=this.rockSize.get(r)
      const k=was==null?(over?.45:1):was+((over?.45:1)-was)*Math.min(1,dt*5),size=r.r*k
      this.rockSize.set(r,k)
      put(this.rocks,r.p,size,size*.82,size*.9,r.gold?0xf6b640:0xc9b6a8,face)
      put(this.rockInk,r.p,size,size*.82,size*.9,0x0c0814,face)
    }
    this.crates.forEach((o,i)=>{
      const item=game.pickups[i]
      o.group.visible=!!item
      if(!item)return
      const tint=tints[item.type]
      o.group.position.copy(item.p)
      // A crate homing on the ship shrinks away before it can fill the canopy.
      const near=item.p.distanceTo(game.pos)
      o.group.scale.setScalar(Math.min(1,Math.max(0,(near-26)/90)))
      o.group.visible=near>30
      o.heart.material.color.setHex(tint);o.ring.material.color.setHex(tint);o.aura.material.color.setHex(tint)
      o.heart.rotation.y=t*3;o.ring.rotation.set(t*1.7,t*2.3,0)
      o.aura.scale.setScalar(19+3*Math.sin(t*7))
    })
    const s=game.saucer
    this.saucer.group.visible=!!s
    if(s){
      this.saucer.group.position.copy(s.p)
      this.saucer.group.rotation.set(.32+.08*Math.sin(t*2),0,.1*Math.sin(t*1.3))
      this.saucer.lights.rotation.y=t*3
      this.saucer.beam.material.opacity=.16+.08*Math.sin(t*11)
    }
    this.guard.visible=game.guard>0
    if(game.guard>0){this.guard.position.copy(game.pos);this.guard.rotation.y=t;this.guard.scale.setScalar(15+Math.sin(t*6))}
    for(const o of this.bosses.slice(1))o.group.visible=false
    for(const back of this.backs)back.visible=false
    if(boss){
      const o=this.bosses[boss.kind]
      o.group.visible=true
      o.group.position.copy(boss.p)
      if(cam&&!(boss.dead&&this.down?.done)){
        v.copy(boss.p).sub(cam.position).normalize()
        const wide=boss.kind===2?1.12:1,breath=1+.04*Math.sin(t*1.7)
        this.backs.forEach((back,i)=>{
          back.visible=true
          back.position.copy(boss.p).addScaledVector(v,i?150:230)
          if(boss.kind===2&&!i)back.position.z-=120
          back.quaternion.copy(cam.quaternion)
          back.scale.set((i?480:960)*wide*breath,(i?370:720)*wide*breath,1)
        })
      }
      for(const [k,b] of o.beacons.entries()){
        const pulse=Math.max(0,Math.sin(t*2.6+k*1.3))**6
        b.bead.scale.setScalar(b.size*(.7+.5*pulse))
        b.bloom.scale.setScalar(b.size*(5+9*pulse))
      }
      o.group.rotation.set(0,Math.sin(boss.t*.4)*.12,Math.sin(boss.t*.6)*.04)
      const wind=boss.state==='wind'&&boss.phase===2&&boss.kind===2||boss.phase===4&&boss.wind>0?1-Math.min(1,boss.wind/1.4):0
      // A machine with mass: it breathes, draws itself in while a volley winds up, swells as the volley
      // leaves, and is thrown back on its keel, nose up, when the core takes a hit.
      const hp=boss.core?boss.core.hp:0
      if(this.coreHp!=null&&hp<this.coreHp&&!boss.dead)this.reel=Math.max(this.reel,.7)
      this.coreHp=hp
      this.reel=Math.max(0,this.reel-dt*3.2);this.surge=Math.max(0,this.surge-dt*2.6)
      const reel=this.reel*this.reel
      o.group.scale.setScalar(1+.008*Math.sin(t*1.3)-.035*wind+.05*this.surge*Math.sin(this.surge*Math.PI))
      // The hull stays exactly on the simulated position: the recoil is a pitch and a shudder, not a move.
      o.group.rotation.x=.09*reel;o.group.rotation.z+=.012*wind*Math.sin(t*57)+.03*reel*Math.sin(t*33)
      blink(o.eye,!!boss.open,t,wind,reel)
      this.eyeLight.position.copy(boss.p);this.eyeLight.position.z+=46
      this.eyeLight.color.setHex(wind>0?0xff3a4c:boss.open?0xff8a4a:0x4a86ff)
      this.eyeLight.intensity=boss.dead?0:(boss.open?360:130)+260*wind+520*reel+40*Math.sin(t*9)
      if(o.rail)o.rail.visible=game.enemies.some(e=>e.kind==='pod')
      if(o.wheel){
        o.wheel.rotation.z=boss.t*(.2+.25*boss.phase)
        o.band.material.color.setHex([0,0x7befff,0xffce68,0xff7a3c,0xff3a4c][boss.phase])
      }
      const hurt=boss.core?1-boss.core.hp/boss.max:1
      if(!boss.dead&&hurt>.5&&Math.random()<dt*14*hurt){
        this.scatter(v.copy(boss.p).add(w.set(Math.random()*160-80,Math.random()*90-45,10)),2,0xff8a3a,40,2.4)
      }
      if(boss.dead&&this.down){
        // The hull lists, breaks up in a chain of detonations, then goes in one white flash.
        const d=this.down
        d.t+=dt
        o.group.position.y-=22*d.t*d.t
        o.group.rotation.z+=d.t*.16;o.group.rotation.x=-d.t*.1
        o.group.position.x+=Math.sin(t*70)*2.5
        if(d.t<2.9&&d.t>=d.pop){
          d.pop+=.2
          const at=o.group.position.clone().add(v.set(Math.random()*240-120,Math.random()*130-65,Math.random()*40))
          this.scatter(at,14,d.pop%.4<.2?0xffb070:0x6c7a96,110,4)
          this.flash(at,40,0xffd0a0,.22);this.ring(at,70,0xffa860,.4)
          this.sparks(at,26)
          this.shake=Math.max(this.shake,.35)
        }
        if(d.t>=2.9&&!d.done){
          d.done=true
          const at=o.group.position.clone()
          this.flash(at,boss.kind===2?330:240,0xffffff,.7)
          for(const [size,tint,life] of [[420,0xffe7a0,1.1],[280,0xffffff,.8],[160,0xff7a3c,.6]])this.ring(at,size,tint,life)
          this.scatter(at,170,0x6c7a96,220,5);this.scatter(at,70,0xffb070,260,3.4)
          this.sparks(at,160)
          this.shake=1
        }
        if(d.done)o.group.visible=false
      }
    }
    if(!boss)this.eyeLight.intensity=0
    this.blastLife=Math.max(0,this.blastLife-dt)
    this.blast.intensity=this.blastPower*9*(this.blastLife/this.blastMax)**2
    if(this.blastLife<=0)this.blastPower=0
    for(const a of this.pieces){
      if(a.life<=0||(a.life-=dt)<=0)continue
      a.p.addScaledVector(a.v,dt)
      const k=Math.min(1,a.life*2.5)
      if(a.streak){
        face.setFromUnitVectors(front,v.copy(a.v).normalize())
        put(this.chunks,a.p,a.size*k*.32,a.size*k*.32,a.size*(1.5+5*k),a.tint,face)
      }else{
        a.turn+=dt*5
        face.setFromAxisAngle(a.axis,a.turn)
        put(this.chunks,a.p,a.size*k,a.size*k*.6,a.size*k*1.4,a.tint,face)
      }
    }
    for(const r of this.rings){
      r.mesh.visible=(r.life-=dt)>0
      if(!r.mesh.visible)continue
      const k=1-r.life/r.max,ease=1-(1-k)*(1-k)
      r.mesh.scale.setScalar(r.size*(r.inward?1-.88*ease:.15+.85*ease))
      r.mesh.material.opacity=(r.inward?.25+.75*k:1-k)*.9
      if(r.hold&&this.anchor)r.mesh.position.copy(this.anchor)
      if(cam){
        r.mesh.quaternion.copy(cam.quaternion)
        r.mesh.material.opacity*=this.veil(r.mesh,cam)
      }
    }
    for(const s of this.stars){
      s.mesh.visible=(s.life-=dt)>0
      if(!s.mesh.visible)continue
      const k=1-s.life/s.max
      s.mesh.scale.setScalar(s.size*(.35+.65*(1-(1-k)*(1-k))))
      s.mesh.material.opacity=(1-k)*(1-k)
      if(s.hold&&this.anchor)s.mesh.position.copy(this.anchor)
      if(cam){s.mesh.quaternion.copy(cam.quaternion);s.mesh.rotateZ(s.turn+k*.5);s.mesh.material.opacity*=this.veil(s.mesh,cam)}
    }
    // The pilot's own hit: a red ring and star open just ahead of the lens and pass out of frame.
    this.hurt=Math.max(0,this.hurt-dt*(this.anchor?4.4:2.4))
    this.wound.visible=this.gash.visible=this.hurt>0&&!!cam
    if(this.wound.visible){
      const k=1-Math.min(1,this.hurt)
      v.set(0,0,-1).applyQuaternion(cam.quaternion).multiplyScalar(42).add(cam.position)
      this.wound.position.copy(v);this.gash.position.copy(v)
      this.wound.quaternion.copy(cam.quaternion);this.gash.quaternion.copy(cam.quaternion);this.gash.rotateZ(.4+k)
      this.wound.scale.setScalar(9+44*k);this.gash.scale.setScalar(16+50*k)
      this.wound.material.opacity=.9*(1-k);this.gash.material.opacity=.7*(1-k)*(1-k)
      if(this.anchor){
        // With the ship in shot the hit is shown on the ship: a tight red ring and star around its hull.
        this.wound.position.copy(this.anchor);this.gash.position.copy(this.anchor)
        this.wound.scale.setScalar((7+9*k)*this.reach);this.gash.scale.setScalar((9+11*k)*this.reach)
      }
      this.wound.material.opacity*=this.veil(this.wound,cam);this.gash.material.opacity*=this.veil(this.gash,cam)
    }
    for(const f of this.flashes){
      f.mesh.visible=(f.life-=dt)>0
      if(!f.mesh.visible)continue
      const k=1-f.life/f.max
      f.mesh.scale.setScalar(f.size*(.4+.6*k))
      f.mesh.material.opacity=(1-k)*.85*(cam?this.veil(f.mesh,cam):1)
    }
    for(const m of [this.shards,this.rocks,this.rockInk,this.bubbles,this.chunks]){
      m.instanceMatrix.needsUpdate=true
      if(m.instanceColor)m.instanceColor.needsUpdate=true
    }
  }
}
