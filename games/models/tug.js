import {T,mesh,box} from '../stage.js'
import {alloy,neon,weld} from '../cinema.js'
const {PI}=Math
// The Drift Foundry tug, in its own units (the game and the exhibits scale it). A pure builder: it returns a
// group and touches no scene. The hull is welded; the whip aerial ('mast') and the two elevons ('flap0',
// 'flap1') stay separate so the game can move them. userData.skins holds the materials the game reuses.
export function tug(){
 const model=new T.Group()
 model.name='tug'
 const rose=new T.MeshStandardMaterial({color:0xb00a4c,emissive:0xe00c5c,emissiveIntensity:.3,metalness:.1,roughness:.55})
 const ivory=new T.MeshStandardMaterial({color:0xd9c8ac,emissive:0x5a4a3a,emissiveIntensity:.22,metalness:.1,roughness:.6})
 const tugDark=alloy(0x161d33,.5,.5),roseLamp=neon(0xff6ab4,2.2)
 // The tug is a dart: an ivory fuselage drawn out to a lamp-tipped nose, one rose delta wing swept back
 // from it, and two dark engine pods with a V tail at the stern. Seen from behind or banked hard, the
 // arrowhead says which way is forward.
 const canopy=new T.MeshStandardMaterial({color:0x0c2038,emissive:0x1c6f8c,emissiveIntensity:.55,metalness:.6,roughness:.16})
 const lampWhite=new T.MeshBasicMaterial({color:new T.Color(0xfff4cf).multiplyScalar(1.7),fog:false})
 const kit=new T.Group()
 {
   const profile=[[0,-1.3],[.3,-1.28],[.4,-.9],[.46,-.2],[.4,.6],[.25,1.7],[.11,2.5],[0,2.74]].map(([r,y])=>new T.Vector2(r,y))
   mesh(kit,new T.LatheGeometry(profile,14).rotateX(-PI/2).scale(1.12,.66,1),ivory,0,.06,0)
   const plan=new T.Shape()
   plan.moveTo(0,-1.75)
   for(const [x,z] of [[.3,-1.2],[2.12,.98],[2.12,1.34],[.95,1.14],[0,1.3],[-.95,1.14],[-2.12,1.34],[-2.12,.98],[-.3,-1.2]])plan.lineTo(x,z)
   plan.closePath()
   mesh(kit,new T.ExtrudeGeometry(plan,{depth:.1,bevelEnabled:true,bevelThickness:.035,bevelSize:.05,bevelSegments:2,curveSegments:1}).rotateX(PI/2),rose,0,.06,0)
   mesh(kit,new T.SphereGeometry(.3,12,8).scale(.9,.72,2.3),canopy,0,.26,-.75)
   mesh(kit,new T.SphereGeometry(.12,10,8),lampWhite,0,.06,-2.72)
   mesh(kit,new T.CylinderGeometry(.16,.2,.16,10).rotateX(PI/2),tugDark,0,.06,-2.58)
   for(const s of [-1,1]){
     // Engine pod: ivory intake lip, dark barrel, glowing nozzle ring.
     mesh(kit,new T.CylinderGeometry(.3,.33,1.05,12).rotateX(PI/2),tugDark,s*.74,0,.84)
     mesh(kit,new T.CylinderGeometry(.35,.3,.14,12).rotateX(PI/2),ivory,s*.74,0,.3)
     mesh(kit,new T.TorusGeometry(.27,.06,6,16),roseLamp,s*.74,0,1.37)
     // V tail over the pods and a dark rail closing each wingtip.
     box(kit,rose,s*.98,.5,1,.07,.74,.62).rotation.set(-.38,0,-s*.5)
     box(kit,tugDark,s*2.12,.03,1.14,.1,.16,.56)
     box(kit,roseLamp,s*2.12,.03,1.44,.07,.08,.05)
   }
   // Paint that stays readable under the engine light: dark panel lines and an ivory chevron on each wing,
   // a dark spine stripe and a rose band round the nose.
   for(const s of [-1,1]){
     box(kit,tugDark,s*1.02,.118,.5,.05,.012,1.5).rotation.y=-s*.7
     box(kit,ivory,s*1.32,.12,.86,.9,.012,.13).rotation.y=s*.42
     box(kit,tugDark,s*1.5,.12,1.08,1.1,.012,.05).rotation.y=s*.17
   }
   box(kit,tugDark,0,.5,.1,.05,.02,1.1)
   mesh(kit,new T.CylinderGeometry(.262,.3,.16,14).rotateX(PI/2).scale(1.12,.66,1),rose,0,.06,-1.55)
   // Winch drum on the spine, where the cable pays out.
   mesh(kit,new T.CylinderGeometry(.17,.17,.3,12).rotateZ(PI/2),tugDark,0,.4,.55)
   for(const x of [-.17,.17])mesh(kit,new T.CylinderGeometry(.22,.22,.04,12).rotateZ(PI/2),ivory,x,.4,.55)
 }
 weld(kit)
 kit.name='hull';model.add(kit)
 const mast=new T.Group()
 mast.position.set(0,.42,.86);model.add(mast);mast.name='mast'
 mesh(mast,new T.CylinderGeometry(.012,.022,.7,5),tugDark,0,.35,0)
 mesh(mast,new T.SphereGeometry(.05,8,6),roseLamp,0,.72,0)
 const flaps=[-1,1].map(s=>{
   const flap=new T.Group()
   flap.position.set(s*1.53,.03,1.25);flap.rotation.y=-s*.17;model.add(flap);flap.name='flap'+(s<0?0:1)
   box(flap,ivory,0,0,.1,1.05,.035,.2)
   return flap
 })
 model.userData.skins={dark:tugDark,lamp:roseLamp,ivory,rose}
 return model
}
