import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
// Swept wings, twin drive nacelles, split stabilizers and a smoked canopy.
export function interceptor(){
  const group=new T.Group(),parts=[[],[]]
  const white=0xc2d0dd,metal=0x536077,dark=0x162336,ion=0x44f7ff
  function add(geo,c,x,y,z,rx=0,rz=0,lit=false){
    const shape=geo.index?geo.toNonIndexed():geo
    shape.rotateX(rx).rotateZ(rz).translate(x,y,z)
    const a=new T.BufferAttribute(new Float32Array(shape.attributes.position.count*3),3)
    const col=new T.Color(c)
    for(let i=0;i<a.count;i++)a.setXYZ(i,col.r,col.g,col.b)
    shape.setAttribute('color',a)
    parts[+lit].push(shape)
  }
  const tube=(r,s,len)=>new T.CylinderGeometry(r,s,len,12)
  const panel=(x,y,z,a,b,d,c,lit=false)=>add(new T.BoxGeometry(a,b,d),c,x,y,z,0,0,lit)
  add(tube(.18,2.25,15),white,0,0,-2,-Math.PI/2)
  add(tube(2.3,1.4,5),metal,0,0,4,-Math.PI/2)
  add(new T.SphereGeometry(1,14,10).scale(1.12,1.18,3.45),0x112942,0,1,-.9)
  panel(0,1.86,3.6,1.2,.23,3.5,dark)
  for(let i=0;i<6;i++)panel(0,2,2.5+i*.46,.92,.06,.17,metal)
  for(const s of [-1,1]){
    function wing(points,c,y,h){
      const outline=new T.Shape(points.map(([x,z])=>new T.Vector2(s*x,z)))
      add(new T.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false}),c,0,y,0,Math.PI/2)
    }
    wing([[.4,-6],[3,-4],[11,5],[10,6],[1,4]],dark,.02,.6)
    wing([[1,-5],[3,-3.5],[10.7,5],[7,4.5],[2,2]],white,.16,.2)
    wing([[4,-1.9],[4.7,-1.22],[10,5],[8.8,4.7]],0x08798d,.22,.15)
    wing([[1,2],[7,4],[6,5.5],[1,4.9]],metal,.24,.12)
    panel(10*s,.15,4.9,.38,.45,3,metal)
    panel(10*s,.15,6.5,.3,.32,.35,ion,true)
    const x=s*3
    add(tube(.62,1.32,9),metal,x,.35,.45,-Math.PI/2)
    add(tube(1.3,1,2.62),dark,x,.35,5.95,-Math.PI/2)
    for(let i=0;i<6;i++)add(tube(1.33-i*.05,1.31-i*.05,.14),metal,x,.35,4.9+i*.42,-Math.PI/2)
    add(tube(1,.86,.25),ion,x,.35,7.3,-Math.PI/2,0,true)
    add(tube(.74,.66,.28),0xf2ffff,x,.35,7.48,-Math.PI/2,0,true)
    add(new T.BoxGeometry(.28,4.6,2.8),white,s*4.25,2.35,3.25,.48,-s*.53)
    add(new T.BoxGeometry(.33,1.15,2.9),0x096887,s*5.07,3.75,4.12,.48,-s*.53)
    panel(s*3,1.59,3,.46,.09,3.3,dark)
    panel(s*3,1.65,3,.14,.1,2.8,ion,true)
    const plume=new T.Mesh(tube(.04,.83,1),new T.MeshBasicMaterial({color:ion,transparent:true,opacity:.64,blending:T.AdditiveBlending,depthWrite:false}))
    plume.rotation.x=Math.PI/2;plume.position.set(x,.35,7.6)
    group.add(plume)
  }
  for(const [i,list] of parts.entries()){
    const mat=i?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshPhongMaterial({vertexColors:true,specular:0xb5dcff,shininess:18})
    group.add(new T.Mesh(mergeGeometries(list),mat))
  }
  return group
}
