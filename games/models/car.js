import {T,mesh,box} from '../stage.js'
import {alloy,neon,glow,weld} from '../cinema.js'
const {sin,cos,abs,min}=Math
// Sunward's cars as pure builders: nothing here touches a scene. The games and the museum exhibits (through
// arcade/artifact.js) share them.
// A lofted shell: rounded-rectangle sections [z, half width, bottom, top, squareness] joined nose to tail with
// shared vertices, so the body shades as one curved panel and its ends close into soft caps.
export function loft(st,seg=20,power=3.2){
 const pos=[],uv=[],idx=[],n=st.length
 for(const [z,hw,yb,yt,p=power] of st)for(let j=0;j<seg;j++){
   const a=j/seg*Math.PI*2,c=cos(a),s=sin(a),e=2/p
   pos.push(hw*Math.sign(c)*abs(c)**e,(yb+yt)/2+(yt-yb)/2*Math.sign(s)*abs(s)**e,z);uv.push(j/seg,z)
 }
 for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){
   const a=i*seg+j,b=i*seg+(j+1)%seg,c=a+seg,d=b+seg
   idx.push(a,b,c,b,d,c)
 }
 const last=(n-1)*seg
 pos.push(0,(st[0][2]+st[0][3])/2,st[0][0],0,(st[n-1][2]+st[n-1][3])/2,st[n-1][0]);uv.push(.5,0,.5,1)
 for(let j=0;j<seg;j++)idx.push(n*seg,(j+1)%seg,j,n*seg+1,last+j,last+(j+1)%seg)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
// Stations are drawn by hand, a few to a body. fair() runs a smooth curve through them (three spans for each
// one drawn), so a shell bends continuously from nose to tail instead of breaking at every station.
export function fair(st,steps=3){
 if(st.length<3)return st
 const out=[],n=st.length,at=i=>st[Math.max(0,Math.min(n-1,i))]
 for(let i=0;i<n-1;i++)for(let k=0;k<steps;k++){
   const t=k/steps,a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),row=[]
   for(let j=0;j<4;j++){
     const v=.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)
     // Never past the hand-drawn extremes of the span: the outline and the footprint stay as designed.
     row.push(j?Math.max(Math.min(b[j],c[j]),Math.min(Math.max(b[j],c[j]),v)):b[j]+(c[j]-b[j])*t)
   }
   if(b.length>4)row.push(b[4])
   out.push(row)
 }
 out.push(st[n-1])
 return out
}
// Height of a body's top and its half width at a station along its length.
const sample=(st,z)=>{
 let i=0
 while(i<st.length-2&&st[i+1][0]<z)i++
 const a=st[i],b=st[i+1],t=Math.max(0,Math.min(1,(z-a[0])/(b[0]-a[0])))
 return [a[1]+(b[1]-a[1])*t,a[3]+(b[3]-a[3])*t]
}
// Three bodies share one builder: a wedge coupe (the hero and the rival), a saloon and a van.
const bodies={
 coupe:{axles:[-1.28,1.33],wheel:.37,tail:[2.2,.84,.66],nose:[-2.2,.6,.44],
  body:[[-2.3,.5,.3,.4],[-2.16,.86,.22,.5],[-1.7,.98,.18,.6],[-1.28,1.02,.17,.68],[-.6,1,.17,.74],[.3,1,.17,.78],[1,1.03,.19,.82],[1.6,1.04,.27,.86],[2.05,1,.35,.86],[2.22,.9,.42,.8]],
  glass:[[-.78,.58,.66,.7],[-.3,.78,.7,1],[.4,.8,.7,1.08],[1,.76,.7,1.02],[1.72,.58,.76,.86]],
  roof:[[-.1,.46,.975,1.04],[.4,.6,1.03,1.1],[.9,.5,.99,1.06]],hoop:[.3,.815,.72,1.095]},
 saloon:{axles:[-1.3,1.3],wheel:.34,tail:[2.1,.8,.68],nose:[-2.08,.62,.5],
  body:[[-2.16,.6,.34,.5],[-2,.88,.25,.62],[-1.3,.97,.2,.74],[-.5,.98,.2,.8],[.6,.98,.2,.82],[1.5,.97,.22,.84],[2,.92,.27,.82],[2.13,.74,.36,.74]],
  glass:[[-.9,.62,.74,.8],[-.38,.78,.78,1.22],[.5,.8,.78,1.3],[1.05,.76,.78,1.24],[1.62,.6,.8,.9]],
  roof:[[-.2,.52,1.19,1.25],[.5,.64,1.25,1.32],[1.05,.56,1.2,1.26]],hoop:[.3,.815,.8,1.315]},
 van:{axles:[-1.3,1.3],wheel:.36,tail:[2.08,.84,.8],nose:[-2.02,.66,.62],
  body:[[-2.1,.7,.34,.7],[-1.94,.92,.26,.95],[-1.2,.98,.2,1.05],[1.9,.98,.2,1.1],[2.1,.9,.26,1.05]],
  glass:[[-1.72,.7,.98,1.05],[-1.25,.86,1,1.6],[-.5,.9,1,1.68],[-.2,.9,1,1.68]],
  roof:[[-.6,.93,.96,1.72,6],[1.9,.93,.96,1.76,6],[2.08,.86,1,1.7,6]],hoop:null}
}
// Shared car parts. Everything is made once at scene creation; each car welds to a handful of draw calls.
export function carKit(){
 const chrome=alloy(0xcfd6e2,.9,.2);chrome.side=T.DoubleSide
 return {glass:alloy(0x0b1226,.35,.07),trim:alloy(0x12161f,.5,.5),rubber:alloy(0x0b0d12,.1,.8),chrome,
  white:neon(0xfff2c8,1.6),red:neon(0xff1508,1.5),plate:neon(0xe9dcc0,.8),
  tyre:new T.CylinderGeometry(1,1,1,18),dome:new T.SphereGeometry(1,14,6,0,Math.PI*2,0,Math.PI/2),
  tread:new T.LatheGeometry([[.6,-.5],[.86,-.5],[.97,-.42],[1,-.3],[1,.3],[.97,.42],[.86,.5],[.6,.5]].map(([r,y])=>new T.Vector2(r,y)),20),
  burnt:Object.assign(alloy(0x241c26,.7,.45),{side:T.DoubleSide}),lip:new T.TorusGeometry(1,.09,6,20).rotateY(Math.PI/2),shine:neon(0x7fb4dc,.3),
  capsule:new T.CapsuleGeometry(.065,.42,4,10),pipe:new T.CylinderGeometry(.14,.115,.22,14,1,true)}
}
export function shell(root,kind,kit,paint,stripe,o={}){
 const b=bodies[kind],g=new T.Group(),[zf,zr]=b.axles,first=b.body[0],[tz,thw,ty]=b.tail,[nz,nx,ny]=b.nose
 mesh(g,loft(fair(b.body),28),paint,0,0,0)
 mesh(g,loft(fair(b.glass),24,2.6),kit.glass,0,0,0)
 mesh(g,loft(fair(b.roof),20,4),paint,0,0,0)
 // Light lying on the glass: two pale bars down the screens, one broad and one thin.
 for(const [x,w] of [[.2,.11],[-.34,.04]])mesh(g,loft(fair(b.glass).map(([z,hw,yb,yt])=>[z,Math.min(w,hw*.3),yt-.03,yt+.006,6]),8),kit.shine,x,0,0)
 // Shut lines: bonnet, boot and a door seam down each flank.
 for(const z of [zf+.42,zr+.28]){
   const [hw,yt]=sample(b.body,z)
   mesh(g,loft([[z-.012,hw*.86,yt-.04,yt+.004,8],[z+.012,hw*.86,yt-.04,yt+.004,8]],12),kit.trim,0,0,0)
 }
 for(const z of [zf+.62,zr-.62])for(const side of [-1,1]){
   const [hw,yt]=sample(b.body,z)
   box(g,kit.trim,side*(hw-.004),(yt+.3)/2+.02,z,.016,yt-.36,.018)
 }
 if(b.hoop){const [z,hw,yb,yt]=b.hoop;mesh(g,loft([[z,hw,yb,yt],[z+.15,hw,yb,yt]],20,2.8),paint,0,0,0)}
 if(stripe)for(const x of o.twin?[-.17,.17]:[0])mesh(g,loft(b.body.map(([z,hw,yb,yt])=>[z,min(hw*.6,o.twin?.08:.2),yt-.1,yt+.012,8]),8),stripe,x,0,0)
 // Sills, splitter and diffuser in dark trim; the tail panel carries the lamp cluster.
 mesh(g,loft([[zf+.45,1.04,.13,.3,5],[zr-.45,1.06,.13,.3,5]],12),kit.trim,0,0,0)
 mesh(g,loft([[first[0]-.03,first[1]+.15,.19,.26,5],[first[0]+.3,.96,.17,.26,5]],12),kit.trim,0,0,0)
 mesh(g,loft([[tz-.22,thw*.92,.2,.42,5],[tz+.07,thw*.88,.22,.4,5]],12),kit.trim,0,0,0)
 mesh(g,loft([[tz-.1,thw,ty-.15,ty+.14,6],[tz+.05,thw*.98,ty-.13,ty+.12,6]],14),kit.trim,0,0,0)
 const lamp=o.rear||kit.red
 for(const side of [-1,1]){
   const tailLamp=mesh(g,kit.capsule,lamp,side*thw*.55,ty+.02,tz+.055)
   tailLamp.rotation.z=Math.PI/2;tailLamp.scale.set(1,thw,1.2)
   const head=mesh(g,kit.capsule,kit.white,side*nx,ny,nz)
   head.rotation.z=Math.PI/2;head.scale.set(1.1,.62,1.3)
   const mirror=mesh(g,kit.dome,paint,side*(b.glass[1][1]+.1),b.glass[1][2]+.14,b.glass[1][0]-.02)
   mirror.scale.set(.1,.09,.13)
   if(o.jets){
     mesh(g,kit.pipe,kit.burnt,side*.674,.309,tz+.01).rotation.x=Math.PI/2
   }
   for(const z of b.axles){
     // Rear tyres are wider and stand proud of the body, so the chase camera sees rubber on the road.
     const r=z>0?b.wheel+.012:b.wheel,fat=z>0?.38:.3,out=side*(z>0?1.01:.97)
     // A tyre with rounded shoulders round a dark dished wheel: a bright rim lip, six spokes and a painted cap.
     const tyre=mesh(g,kit.tread,kit.rubber,out,r,z);tyre.rotation.z=Math.PI/2;tyre.scale.set(r,fat,r)
     const rimDisc=mesh(g,kit.tyre,kit.trim,out,r,z);rimDisc.rotation.z=Math.PI/2;rimDisc.scale.set(r*.62,fat*.9,r*.62)
     const face=out+side*fat*.47
     mesh(g,kit.lip,kit.chrome,face-side*.01,r,z).scale.set(.22,r*.62,r*.62)
     for(let k=0;k<3;k++)box(g,kit.chrome,face-side*.008,r,z,.02,r*1.2,r*.13).rotation.x=k*Math.PI/3
     const hub=mesh(g,kit.tyre,stripe||paint,face,r,z);hub.rotation.z=Math.PI/2;hub.scale.set(r*.22,.03,r*.22)
     // A flared arch sits over each wheel.
     mesh(g,kit.dome,paint,side*.85,r+.19,z).scale.set(.3,.23,.6)
     mesh(g,kit.dome,kit.trim,side*.86,r+.17,z).scale.set(.27,.2,.52)
   }
 }
 box(g,lamp,0,ty+.02,tz+.055,thw*.5,.03,.04)
 box(g,kit.plate,0,ty-.19,tz+.075,.4,.12,.02)
 weld(g);root.add(g)
 return g
}
// Lamp glow: additive sprites that a game dims and brightens with the hour and the brakes. Exhibits go without.
export function lamps(root,kind,o={}){
 const [tz,thw,ty]=bodies[kind].tail,[nz,nx,ny]=bodies[kind].nose
 const rear=glow(root,o.glow||0xff3418,o.jets?1.15:1,-thw*.55,ty+.02,tz+.12,.6),front=glow(root,0xfff2c8,1.5,-nx,ny,nz-.1,.2)
 const rear2=new T.Sprite(rear.material),front2=new T.Sprite(front.material)
 rear2.scale.copy(rear.scale);rear2.position.set(thw*.55,ty+.02,tz+.12);front2.scale.copy(front.scale);front2.position.set(nx,ny,nz-.1)
 root.add(rear2,front2)
 return {rear,front,rear2,front2}
}
// A rear wing: an aerofoil blade between two end plates. Its uprights belong to the car, so the blade can tip as an air brake.
export function wing(parent,kit,paint,y,z,span=1){
 const w=new T.Group()
 mesh(w,loft([[-.19,span,-.03,0,8],[-.1,span,-.035,.035,8],[.12,span,-.03,.03,8],[.19,span,-.012,.012,8]],10),kit.trim,0,0,0)
 mesh(w,loft([[-.06,span*.98,.03,.042,8],[.1,span*.98,.026,.038,8]],8),paint,0,0,0)
 for(const side of [-1,1])box(w,paint,side*span,.03,.02,.04,.24,.46)
 weld(w);w.position.set(0,y,z);parent.add(w)
 for(const side of [-1,1])box(parent,kit.trim,side*.55,y-.09,z,.05,.2,.16)
 return w
}
// A whole car as the games first built it: shell, then lamp sprites unless o.plain.
export function motor(root,kind,kit,paint,stripe,o={}){
 const g=shell(root,kind,kit,paint,stripe,o)
 return o.plain?g:lamps(root,kind,o)
}
let shared
// The exhibit models, in the units of the models they replace.
// 'Vector' is the hero coupe at full size (about 2.1 by 4.5 m): userData carries the tipping wing, the brake-lamp
// material and the paint. 'Comet' is the traffic saloon, scaled to the footprint of the old small model
// (about 1.2 wide, 0.7 high, 2.45 long), which the other games' lanes and markers were laid out for.
export function car(name){
 const model=new T.Group(),kit=shared??=carKit()
 model.name='car'
 if(name==='Vector'){
   const paint=alloy(0xff4a1c,.4,.3),stripe=alloy(0xfff0d2,.2,.45),lamp=neon(0xff1508,1.5)
   shell(model,'coupe',kit,paint,stripe,{jets:true,rear:lamp})
   model.userData.wing=wing(model,kit,paint,1.02,1.86)
   Object.assign(model.userData,{paint,stripe,lamp})
 }else{
   const body=new T.Group()
   // Games repaint traffic per car by this material name, as they did with the model this one replaces.
   const paint=alloy(0xe9dcc0,.3,.36)
   paint.name='Racing red'
   shell(body,'saloon',kit,paint,alloy(0xc2452a,.2,.5))
   body.scale.set(.62,.54,.57);model.add(body)
 }
 return model
}
