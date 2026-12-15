import {fit} from './models.js'
import {T,mesh,box,ring} from './stage.js'
import {alloy,neon,glow,weld} from './cinema.js'

const sphere=new T.SphereGeometry(1,20,14)
function shell(group,mat,x,y,z,a,b,c){
  const part=mesh(group,sphere,mat,x,y,z)
  part.scale.set(a,b,c)
  return part
}
const up=new T.Vector3(0,1,0)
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
  fit(torso,character)
  glow(torso,red?0xff2914:0x44ffff,.42,0,.729,.22)
  if(red)torso.scale.set(1.13,1,1.11)
  const limbs=[]
  function segment(width){
    const part=new T.Group()
    root.add(part)
    mesh(part,new T.CylinderGeometry(width*.86,width*.62,1,16),inner,0,.5,0)
    shell(part,metal,0,.47,0,width,.43,width*.97)
    for(const t of [.15,.84,.91])mesh(part,new T.CylinderGeometry(width*.8,width*.8,.042,16),t===.91?light:silver,0,t,0)
    for(const side of [-1,1]){
      box(part,accent,side*width*.88,.5,0,.028,.55,width*.94).rotation.z=side*.051
      for(let j=0;j<3;j++)box(part,silver,side*width,.38+j*.086,0,.018,.036,width*.64)
    }
    weld(part)
    return (a,b)=>{
      const direction=b.clone().sub(a)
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
    const upper=segment(.098),lower=segment(.103),thigh=segment(.134),shin=segment(.112)
    limbs.push((t,punch,guard,walk)=>{
      const lead=side===1?punch:0
      const step=Math.sin(t*12)*walk*side
      const base=new T.Vector3(side*.135,.88,0)
      const ankle=new T.Vector3(side*.23,.11+Math.max(0,step)*.11,side*.27+step*.17)
      knee.position.set(side*.215,.51,.17+side*.12+step*.12)
      foot.position.copy(ankle);foot.position.y-=.037;foot.position.z+=.075
      thigh(base,knee.position);shin(knee.position,ankle)
      shoulder.position.set(side*(red ? .365 : .32),1.35,lead*.21)
      shoulder.rotation.x=-lead*.41+guard*.24
      fist.rotation.z=side*(.28+lead*.8)
      fist.rotation.x=guard*.55
      foot.rotation.y=side*.18
      elbow.position.set(side*.346,1.06+lead*.3+guard*.17,.18+lead*.36)
      fist.position.set(side*(.21-guard*.11),1.34+guard*.21,.41+lead*.52)
      upper(shoulder.position,elbow.position);lower(elbow.position,fist.position)
    })
  }
  root.userData.pose=(t,punch,guard,walk)=>{
    torso.position.y=.905+Math.sin(t*4)*.018
    torso.rotation.set(.07+punch*.17,-punch*.42,(red ? .025 : .062)*Math.sin(t*3))
    for(const move of limbs)move(t,punch,guard,walk)
  }
  return root
}
