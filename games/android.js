import {fit} from './models.js'
import {T,mesh,box,ring} from './stage.js'
import {alloy,neon,glow,weld} from './cinema.js'

const sphere=new T.SphereGeometry(1,20,14)
function shell(group,mat,x,y,z,a,b,c){
  const part=mesh(group,sphere,mat,x,y,z)
  part.scale.set(a,b,c)
  return part
}
const up=new T.Vector3(0,1,0),forward=new T.Vector3(0,0,1)
// Equal-length rigid links. Project the bend pole onto the plane normal
// to the target ray so elbows stay out and knees flex forward.
function hinge(start,end,pole,length,joint,axis){
  axis.subVectors(end,start)
  const span=Math.min(axis.length(),2*length-.001)
  axis.normalize()
  end.copy(start).addScaledVector(axis,span)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  joint.copy(start).lerp(end,.5).addScaledVector(pole,Math.sqrt(length*length-span*span*.25))
}
export function android(scene,red){
  const root=new T.Group(),torso=new T.Group()
  scene.add(root)
  root.add(torso)
  const metal=alloy(red?0xcf1926:0xc9d9ea,.78,.23)
  const inner=alloy(0x171921,.57,.35), silver=alloy(0x8596aa)
  const accent=alloy(red?0xd48726:0x123eb5,.62,.29)
  const light=neon(red?0xff2408:0x26faff,4)
  shell(torso,inner,0,.18,0,.19,.34,.136)
  for(let i=0;i<5;i++) shell(torso,i===2?silver:inner,0,i*.053,0,.176+i*.005,.049,.145)
  shell(torso,metal,0,.395,0,.314,.205,.192)
  for(const s of [-1,1]){
    shell(torso,metal,s*.153,.412,.12,.15,.114,.097).rotation.z=s*.26
    for(let i=0;i<4;i++)box(torso,inner,s*.133,.32+i*.047,-.163,.151,.021,.043)
    shell(torso,silver,s*.142,.73,0,.042,.077,.067)
    shell(torso,light,s*.179,.73,0,.009,.038,.035)
  }
  shell(torso,inner,0,.6,0,.107,.14,.095)
  shell(torso,inner,0,.71,.034,.14,.177,.159)
  shell(torso,metal,0,.773,.006,.155,.153,.163)
  shell(torso,metal,0,.645,.12,.107,.086,.069)
  shell(torso,inner,0,.729,.123,.146,.062,.089)
  box(torso,light,0,.729,.209,.184,.016,.011)
  ring(torso,light,.046,.007,0,.395,.203)
  weld(torso)
  const character=red?'Kiln':'Tide'
  root.name=character+'Rig'
  torso.name='Chest'
  fit(torso,character)
  glow(torso,red?0xff2914:0x44ffff,.42,0,.729,.22)
  if(red)torso.scale.set(1.13,1,1.11)
  const limbs=[]
  function segment(width,name){
    const part=new T.Group()
    part.name=name;root.add(part)
    mesh(part,new T.CylinderGeometry(width*.86,width*.62,1,16),inner,0,.5,0)
    shell(part,metal,0,.47,0,width,.43,width*.97)
    for(const t of [.15,.84,.91])mesh(part,new T.CylinderGeometry(width*.8,width*.8,.042,16),t===.91?light:silver,0,t,0)
    for(const side of [-1,1]){
      box(part,accent,side*width*.88,.5,0,.028,.55,width*.94).rotation.z=side*.051
      for(let j=0;j<3;j++)box(part,silver,side*width,.38+j*.086,0,.018,.036,width*.64)
    }
    weld(part)
    const direction=new T.Vector3()
    return (a,b)=>{
      direction.subVectors(b,a)
      part.position.copy(a)
      part.scale.y=direction.length()
      part.quaternion.setFromUnitVectors(up,direction.normalize())
    }
  }
  for(const side of [-1,1]){
    const shoulder=new T.Group()
    root.add(shoulder)
    shell(shoulder,metal,0,0,0,.142,.145,.14)
    fit(shoulder,character+'Mantle')
    shoulder.scale.x=side
    const elbow=shell(root,inner,0,0,0,.083,.093,.081)
    const fist=new T.Group()
    root.add(fist)
    shell(fist,metal,0,0,0,.114,.117,.146)
    fit(fist,character+'Fist')
    fist.scale.setScalar(red?1.17:1)
    fist.scale.x*=-side
    const knee=shell(root,silver,0,0,0,.114,.115,.124)
    const foot=new T.Group()
    root.add(foot)
    shell(foot,inner,0,0,0,.119,.085,.221)
    fit(foot,character+'Boot')
    const sign=side===1?'Lead':'Rear'
    shoulder.name=sign+'Shoulder';elbow.name=sign+'Elbow';fist.name=sign+'Glove'
    knee.name=sign+'Knee';foot.name=sign+'Foot'
    const upper=segment(.098,sign+'Arm'),lower=segment(.103,sign+'Forearm')
    const thigh=segment(.134,sign+'Thigh'),shin=segment(.112,sign+'Shin')
    const base=new T.Vector3(),ankle=new T.Vector3(),axis=new T.Vector3(),pole=new T.Vector3()
    const knuckles=new T.Group()
    knuckles.name=sign+'Contact'
    knuckles.position.z=.1745
    fist.add(knuckles)
    limbs.push((stride,walk,punch,guard)=>{
      const lead=side===1?punch:0
      const step=Math.sin(stride)*walk*side
      base.set(side*.135,0,0).applyMatrix4(torso.matrix)
      // Both exported boots have sole minY = -.079 and ankle centre behind the toe.
      foot.position.set(side*.23,.079+Math.max(0,step)*.11,side*.225+.055+Math.cos(stride)*walk*side*.115)
      foot.rotation.y=side*.18
      ankle.set(0,.081,-.055).applyQuaternion(foot.quaternion).add(foot.position)
      hinge(base,ankle,pole.set(side*.28,0,1),.48,knee.position,axis)
      thigh(base,knee.position);shin(knee.position,ankle)
      shoulder.position.set(side*.326,.436,.01).applyMatrix4(torso.matrix)
      const width=red ? .286 : .221
      fist.position.set(side*(width-lead*.14),1.345+guard*.19,.412+lead*.558+guard*.102)
      hinge(shoulder.position,fist.position,pole.set(side*.51,-1,-.5),.389,elbow.position,axis)
      upper(shoulder.position,elbow.position);lower(elbow.position,fist.position)
      axis.subVectors(elbow.position,shoulder.position).normalize()
      shoulder.quaternion.copy(torso.quaternion)
      shoulder.rotateX(-.42*axis.z)
      axis.subVectors(fist.position,elbow.position).normalize()
      fist.quaternion.setFromUnitVectors(forward,axis)
      fist.rotateZ(side*(.12+lead*.62))
    })
  }
  // `rise` lifts or sinks the hips over planted feet: positive straightens the legs, negative deepens the crouch.
  root.userData.pose=(stride,punch,guard,walk,pitch=0,roll=0,t=stride,rise=0)=>{
    torso.position.y=.89+Math.sin(t*4)*.013-.031*walk-.027*guard+rise
    torso.rotation.set(.07+punch*.137+pitch,-punch*.42,roll+(red ? .025 : .04)*Math.sin(t*3))
    torso.updateMatrix()
    for(const move of limbs)move(stride,walk,punch,guard*(1-punch))
  }
  root.userData.pose(0,0,0,0)
  return root
}
