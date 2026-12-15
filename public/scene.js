import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const $=id=>document.getElementById(id)
const palette=[0xff288a,0xb570ff,0x15dfff,0x45ff98]
const hull=0x414e73,steel=0xa3bcdb
// Assemble faceted interceptor hulls and illuminated panels in two batches per class.
export function model(row){
  const parts=[[],[]]
  const gem=new T.IcosahedronGeometry(1),box=new T.BoxGeometry(2,2,2).toNonIndexed()
  function part(shape,color,x,y,z,a,b,c,roll=0,lit=0){
    const geo=shape.clone().scale(a,b,c).rotateZ(roll).translate(x,y,z)
    const attr=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3)
    const col=new T.Color(color)
    for(let i=0;i<attr.count;i++)attr.setXYZ(i,col.r,col.g,col.b)
    geo.setAttribute('color',attr)
    parts[lit].push(geo)
  }
  const tint=palette[row]
  part(gem,hull,0,0,0,21,16,17)
  part(gem,tint,0,5,3,19,12,14)
  part(gem,0x070915,0,-1,13,16,8,7)
  part(box,tint,0,0,20,10,2,1,0,1)
  part(box,0xfffbff,0,0,21,5,1,1,0,1)
  for(const s of [-1,1]){
    const tilt=[.65,-.8,.12,-.44][row]*s
    part(box,steel,s*16,-4,0,6,3,9,.35*s)
    part(gem,tint,s*23,0,-2,16,7,12,tilt)
    part(box,hull,s*25,-3,1,10,3,6,tilt)
    part(box,tint,s*25,0,8,11,1.6,2,tilt,1)
    part(gem,steel,s*28,-5,1,4,4,12)
    part(box,tint,s*28,-5,11,2,2,1,0,1)
    if(row%2===0)part(box,tint,s*15,-10,3,2,8,3,.45*s,1)
    if(row===1||row===3)part(box,steel,s*17,9,-2,2,9,4,-.45*s)
  }
  return parts.map(p=>mergeGeometries(p))
}
function batch(scene,geometry,capacity,lit=false){
  const mat=lit?new T.MeshBasicMaterial({vertexColors:!!geometry.attributes.color}):
    new T.MeshPhongMaterial({vertexColors:true,flatShading:true,specular:0x8ca5c4,shininess:14})
  const mesh=new T.InstancedMesh(geometry,mat,capacity)
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return mesh
}
const depth=y=>590+(771-y)*1.12
const altitude=y=>depth(y)*(.34-(y-143)*.00083)/.87
export class Flight{
  constructor(){
    this.renderer=new T.WebGLRenderer({canvas:$('game'),alpha:true,antialias:true})
    this.ctx=$('glass').getContext('2d')
    this.scene=new T.Scene()
    this.cam=new T.PerspectiveCamera(59.8,1,1,6000)
    this.scene.add(new T.HemisphereLight(0xbfdfff,0xa899ff,1.6))
    const key=new T.DirectionalLight(0xfff4fa,2.6)
    key.position.set(3,6,4)
    this.scene.add(key)
    this.fleet=palette.map((_,r)=>model(r).map((geo,i)=>batch(this.scene,geo,9,i)))
    this.tiles=batch(this.scene,new T.BoxGeometry(1,1,1),400,true)
    this.bolts=batch(this.scene,new T.OctahedronGeometry(1),64,true)
    this.particles=batch(this.scene,new T.OctahedronGeometry(1),500,true)
    const pos=[]
    for(let i=0;i<2500;i++)pos.push(Math.random()*7000-3500,Math.random()*4000-2000,-1500-Math.random()*3900)
    const field=new T.BufferGeometry()
    field.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    this.scene.add(new T.Points(field,new T.PointsMaterial({size:4,color:0xa3d9ff,transparent:true,opacity:.75})))
    this.level=this.height=this.bank=this.hit=this.kick=0
    this.last=600
    $('view').onclick=()=>this.seat(1,true)
  }
  seat(delta,cycle=false){
    this.level=cycle&&this.level===1?-1:T.MathUtils.clamp(this.level+delta,-1,1)
    $('view').textContent=['LOW','MID','HIGH'][this.level+1]
  }
  effect(name){
    if(name==='hit')this.hit=1
    if(name==='fire')this.kick=1
  }
  resize(){
    const w=this.w=innerWidth,h=this.h=innerHeight
    const d=Math.min(devicePixelRatio,1.75)
    this.renderer.setPixelRatio(d)
    this.renderer.setSize(w,h,false)
    this.cam.aspect=w/h
    this.cam.updateProjectionMatrix()
    $('glass').width=w*d;$('glass').height=h*d
    this.ctx.setTransform(d,0,0,d,0,0)
  }
  render(game,sparks,time,state){
    const {w,h,cam,ctx:g}=this
    const dt=Math.min(.1,time-(this.time??0))
    this.time=time
    this.bank+=(T.MathUtils.clamp((game.x-this.last)/Math.max(1,dt*510),-1,1)-this.bank)*(1-Math.exp(-8*dt))
    this.last=game.x
    this.height+=(this.level-this.height)*(1-Math.exp(-7*dt))
    this.hit*=Math.exp(-5*dt);this.kick*=Math.exp(-17*dt)
    const scale=w/h*.97,shake=this.hit*Math.sin(time*89)
    cam.position.set((game.x-600)*scale,85*this.height+shake*14+Math.sin(time*1.7)*2,5*this.kick)
    cam.rotation.set(-this.height*.083,0,this.bank*.043+shake*.02)
    cam.updateMatrixWorld()
    $('sky').style.transform='scale(1.06) translate('+((600-game.x)*.005)+'%,'+(-this.height*2)+'%) rotate('+this.bank*2+'deg)'
    const obj=new T.Object3D(),v=new T.Vector3(),c=new T.Color()
    const place=(x,y)=>obj.position.set((x-600)*scale,altitude(y),-depth(y))
    const project=(x,y)=>{
      v.set((x-600)*scale,altitude(y),-depth(y)).project(cam)
      return [(v.x+1)*w/2,(1-v.y)*h/2]
    }
    g.clearRect(0,0,w,h)
    const aura=(x,y,r,color)=>{
      const grad=g.createRadialGradient(x,y,0,x,y,r)
      grad.addColorStop(0,color);grad.addColorStop(1,'transparent')
      g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r)
    }
    const batches=[...this.fleet.flat(),this.tiles,this.bolts,this.particles]
    for(const mesh of batches)mesh.count=0
    for(const e of game.enemies){
      place(e.x,e.y)
      const phase=time*2+e.x*.009+e.row
      obj.position.y+=Math.sin(phase)*3
      obj.rotation.set(.12*Math.cos(phase),.22*Math.sin(phase),.09*Math.cos(phase))
      obj.scale.set(scale,Math.min(1.35,scale),1)
      obj.updateMatrix()
      for(const mesh of this.fleet[e.row])mesh.setMatrixAt(mesh.count++,obj.matrix)
      const [x,y]=project(e.x,e.y)
      aura(x,y,46*w/depth(e.y),'#'+palette[e.row].toString(16)+'44')
    }
    obj.rotation.set(0,0,0)
    obj.scale.set(7.8*scale,4.2,5.5)
    for(const b of game.blocks){
      place(b.x,b.y)
      obj.updateMatrix()
      this.tiles.setColorAt(this.tiles.count,c.set([0xabffff,0x40edff,0x24bfd7,0x1388a8,0x0d6279,0x184865][b.j]))
      this.tiles.setMatrixAt(this.tiles.count++,obj.matrix)
    }
    for(const p of sparks.slice(-500)){
      place(p.x,p.y)
      obj.position.z+=p.vx*.3
      obj.scale.setScalar(6*p.t)
      obj.updateMatrix()
      this.particles.setColorAt(this.particles.count,c.set(p.color))
      this.particles.setMatrixAt(this.particles.count++,obj.matrix)
    }
    for(const s of game.shots){
      place(s.x,s.y)
      obj.scale.set(4,13,19)
      obj.rotation.x=-.68
      obj.updateMatrix()
      this.bolts.setColorAt(this.bolts.count,c.set(s.v<0?0xcfffff:0xff8844))
      this.bolts.setMatrixAt(this.bolts.count++,obj.matrix)
    }
    for(const m of batches){
      m.instanceMatrix.needsUpdate=true
      if(m.instanceColor)m.instanceColor.needsUpdate=true
    }
    this.renderer.render(this.scene,cam)
    const line=(a,b,color,width=1)=>{
      g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=color;g.lineWidth=width;g.stroke()
    }
    for(const s of game.shots){
      const friendly=s.v<0,col=friendly?'#52faff':'#ff3523'
      const head=project(s.x,s.y),tail=project(s.x,s.y+(friendly?65:-32))
      aura(...head,h*.05,col)
      line(head,tail,col,6);line(head,tail,'white',2)
    }
    if(state==='play'){
      const danger=game.shots.some(s=>s.v>0&&s.y>480&&Math.abs(s.x-game.x)<27)
      const tint=danger?'#ff472e':'#71ffff'
      for(let i=150;i<740;i+=16)line(project(game.x,i),project(game.x,i+6),tint+'80')
      const [cx,cy]=project(game.x,400),r=h*.024
      g.strokeStyle=tint;g.lineWidth=1.5
      for(let j=0;j<4;j++){
        g.beginPath();g.arc(cx,cy,r,j*Math.PI/2+.25,(j+1)*Math.PI/2-.25);g.stroke()
      }
      line([cx-5,cy],[cx+5,cy],tint);line([cx,cy-5],[cx,cy+5],tint)
      if(game.delay>0||danger||game.immune>0){
        g.fillStyle=tint;g.textAlign='center';g.font='bold '+Math.max(13,h*.021)+'px Space'
        g.fillText(game.delay>0?'WAVE CLEAR':danger?'EVADE':'SHIELD ACTIVE',w/2,h*.55)
      }
    }
    // Match the instrument glass to the central dial in the cockpit plate.
    const cy=h*(w/h<=.8?.918:.891)
    for(const e of game.enemies){
      g.fillStyle='#'+palette[e.row].toString(16)
      g.fillRect(w*(.5+(e.x-600)*.000067),cy+(e.y-440)*h*.00016,Math.max(1,w*.0028),h*.004)
    }
    const marker=w*(.5+(game.x-600)*.000067)
    line([marker,cy-h*.057],[marker,cy+h*.052],'#eaffffbb',1.5)
    if(this.hit>.02){
      g.globalAlpha=this.hit*.55;g.fillStyle='#ff320e';g.fillRect(0,0,w,h);g.globalAlpha=1
    }
    if(state==='pause'||state==='over'){
      g.fillStyle='#01071b99';g.fillRect(0,0,w,h)
    }
  }
}


