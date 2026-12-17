import {interceptor} from './jet.js'
import * as T from 'three'

import {solid} from './pilot.js'
import {lens} from '../games/lens.js'
import {model} from './scene.js'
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
function orbit(scene){
  const dome=new T.Mesh(new T.SphereGeometry(10800,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{sky:{value:texture(skyURL)},rear:{value:texture(rearURL)}},
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
    fragmentShader:`uniform sampler2D sky,rear;varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        vec2 uv=(d.z<0.?vec2(.336,.627):vec2(.5,.46))+d.xy*vec2(.33,.65)/max(.01,abs(d.z));
        vec2 edge=smoothstep(vec2(.0),vec2(.085),min(uv,1.-uv));
        vec3 nebula=d.z<0.?texture2D(sky,uv).rgb*vec3(.52,.48,.55):texture2D(rear,uv).rgb;
        if(d.z<0.)nebula*=.34+.66*smoothstep(.04,.49,length(d.xy-vec2(0.,.125)));
        gl_FragColor=vec4(mix(vec3(.001,.002,.009),nebula,edge.x*edge.y),1.);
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
  const rocks=instances(belt,new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({flatShading:true}),1150)
  for(let i=0;i<1150;i++){
    const a=random()*Math.PI*2,d=2600+random()*1600
    const size=3+random()**5*49
    put(rocks,d*Math.sin(a),-890+random()*420+540*Math.sin(a),d*Math.cos(a),size,size*(.36+random()),size*.77,0x776c83,new T.Quaternion().setFromEuler(new T.Euler(a,a*5,0)))
  }
  scene.add(belt)
  const station=new T.Group()
  scene.add(station)
  station.position.set(1740,902,-2310)
  station.scale.setScalar(.87)
  station.rotation.set(.45,.17,-.52)
  const drum=new T.Group()
  station.add(drum)
  const metal=new T.MeshPhongMaterial({color:0x3d5266,shininess:28})
  for(const z of [-42,42]){
    for(const [r,tint,tube] of [[364,null,26],[326,null,6],[394,0x7befff,2],[336,0xffc774,2]]){
      const hoop=new T.Mesh(new T.TorusGeometry(r,tube,8,128),tint?new T.MeshBasicMaterial({color:tint}):metal)
      hoop.position.z=z;drum.add(hoop)
    }
  }
  const cube=new T.BoxGeometry()
  const body=instances(drum,cube,new T.MeshPhongMaterial({shininess:18}),800)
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
  scene.add(new T.HemisphereLight(0xc0daff,0x787ac3,1.35))
  const sun=new T.DirectionalLight(0xffe2bf,3.7)
  sun.position.set(-.8,.42,.33);scene.add(sun)
  const rim=new T.DirectionalLight(0x408cff,3.4)
  rim.position.set(1,.1,-1);scene.add(rim)
  return t=>{drum.rotation.z=t*.048;belt.rotation.y=t*.002}
}
export class World{
  constructor(){
    this.r=new T.WebGLRenderer({canvas:document.querySelector('#game'),antialias:true,powerPreference:'high-performance'})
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
    this.models=[0,1,2,3].map(row=>model(row).map((geo,i)=>instances(scene,geo,i?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshPhongMaterial({vertexColors:true,shininess:30}),20)))
    this.fx=instances(scene,new T.BoxGeometry(),new T.MeshBasicMaterial(),900)
    this.debris=[]
    this.jet=interceptor();scene.add(this.jet)
    this.gates=[0,1,2].map(()=>{
      const hoop=new T.Group()
      scene.add(hoop)
      for(const r of [40,43,45]){
        const arc=new T.Mesh(new T.TorusGeometry(r,r===43?1.3:.27,8,80),new T.MeshBasicMaterial({color:r===43?0x24384a:0x377884}))
        hoop.add(arc)
      }
      const struts=instances(hoop,new T.BoxGeometry(),new T.MeshStandardMaterial({metalness:.38,roughness:.37}),96)
      const lights=instances(hoop,new T.BoxGeometry(),new T.MeshBasicMaterial(),96)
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
  }
  resize(w,h){
    this.cam.aspect=w/h
    this.cam.fov=Math.max(67,Math.min(105,T.MathUtils.radToDeg(2*Math.atan(.59/this.cam.aspect))))
    this.r.setPixelRatio(Math.min(1.5,devicePixelRatio))
    this.r.setSize(w,h,false)
    this.cam.updateProjectionMatrix()
  }
  drawSight(height,charge,route){
    const radius=Math.max(.021,12/height)*2
    this.crosshair.scale.set(radius/this.cam.aspect,radius,1)
    this.crosshair.material.color.setHex(route||charge>0?0xffbe52:0xfff3cb)
    const clear=this.r.autoClear
    this.r.autoClear=false
    this.r.render(this.sight,this.sightCamera)
    this.r.autoClear=clear
  }
  burst(p,n){
    for(let i=0;i<n;i++)this.debris.push({p:p.clone(),v:new T.Vector3().randomDirection().multiplyScalar(18+Math.random()*55),life:.3+Math.random()*.7})
  }
  render(game,t,dt,bank,portraits){
    const {cam,fx}=this
    this.animate(t)
    game.gates.forEach((g,i)=>{this.gates[i].position.copy(g.p)
      const active=g===game.route
      this.gates[i].children[0].material.color.setHex(active?0xffce68:0x377884)
      this.gates[i].children[1].material.color.setHex(active?0xc56c26:0x24384a)
      this.gates[i].visible=!g.done;this.gates[i].rotation.z=t*(i%2?.17:-.16)})
    const bob=Math.sin(t*1.3)*.45
    cam.position.copy(game.pos)
    cam.quaternion.copy(game.q)
    cam.rotateZ(-bank*.15+game.hit*.027*Math.sin(t*53))
    cam.position.y+=bob
    let external=this.chase
    if(external){
      const offset=new T.Vector3(0,15,49).applyQuaternion(cam.quaternion)
      for(let i=1;i<=8;i++){
        if(solid(game.pos.clone().addScaledVector(offset,i/8),1)){external=false;break}
      }
      if(external){cam.position.add(offset);cam.rotateX(-.075)}
    }
    if(!external)cam.rotateZ(game.roll)
    const base=Math.max(67,Math.min(105,T.MathUtils.radToDeg(2*Math.atan(.59/cam.aspect))))
    cam.fov+=((base+(game.boost?16:0))-cam.fov)*(1-Math.exp(-dt*6))
    cam.updateProjectionMatrix()


    for(const m of this.models.flat())m.count=0
    const drawShip=(p,q,row,k)=>{
      for(const m of this.models[row])put(m,p.x,p.y,p.z,k,k,k,null,q)
    }
    fx.count=0
    for(const b of game.blocks)put(fx,b.x,b.y,b.z,6.85,7.65,3,[0xacffff,0x42eefe,0x22aacc,0x117eaa][(111-b.y)/9])
    const q=new T.Quaternion(),front=new T.Vector3(0,0,1)
    for(const e of game.enemies){
      q.setFromUnitVectors(front,game.pos.clone().sub(e.p).normalize())
      drawShip(e.p,q,3-e.row,.86)
    }
    this.jet.visible=external
    if(external){
      this.jet.position.copy(game.pos)
      this.jet.quaternion.copy(game.q)
      this.jet.rotateZ(game.roll-bank*.32)
      for(const plume of this.jet.children.slice(0,2)){
        plume.scale.y=(game.boost?13:3+game.vel.length()*.025)*(1+Math.sin(t*40)*.1)
        plume.position.z=7.6+plume.scale.y*.5
      }
    }
    for(const m of this.models.flat())refresh(m)
    for(const {p,v,friend} of game.shots){
      q.setFromUnitVectors(front,v.clone().normalize())
      put(fx,p.x,p.y,p.z,1.15,1.15,friend?24:12,friend?0x5affff:0xff3916,q)
    }
    this.debris=this.debris.filter(a=>(a.life-=dt)>0)
    for(const a of this.debris.slice(-700)){
      const p=a.p.addScaledVector(a.v,dt)
      put(fx,p.x,p.y,p.z,2*a.life,2*a.life,2*a.life,a.life>.55?0xffed97:0xff5b14)
    }
    refresh(fx)
    portraits?.update(cam)
    this.draw(this.scene,cam)
  }
}





