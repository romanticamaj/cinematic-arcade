import {anchor as photoAnchor} from '../arcade/portrait.js'
import {blocked} from '../arcade/locks.js'
import {modeIndex} from '../arcade/pace.js'
import {T,mesh,box,ring,axis,game,neon,alloy,glow,clamp,weld,artifact} from './terminal.js'
import {sparks} from './sparks.js'
import {wake} from './wake.js'
import {loft,carKit,motor,lamps,wing} from './models/car.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

const {sin,cos,abs,max,min}=Math, V=(...p)=>new T.Vector3(...p),up=V(0,1,0)
const smooth=T.MathUtils.smoothstep
// Centre lines in road arc length. The second bend cuts inward; the third climbs again;
// the fourth, only on the longest course, sits between them.
export const splits=[[-10,25],[-5.6,12.5],[-7.2,19.5],[-8.8,16]]
export function lineHint(offset){
 return abs(offset)<2.85?'保持':offset<0?'左修':'右修'
}
// Arc length across the road, including its bank. Both tyres and the mesh sample this surface.
export function surface(d,u){
 const t=((d%600)+600)%600
 const bank=smooth(t,165,290)*(1-smooth(t,385,510))
 const a=max(0,u)*bank/25
 const x=11*sin(d*.011)+(a?25*sin(a)/bank:u)
 const y=1.7*sin(.021*d)+(a?25*(1-cos(a))/bank:0)
 return V(x,y,-d)
}
export function rideHeight(d,u,normal){
 const p=surface(d,u)
 let h=0
 for(const x of [-.97,.97])for(const z of [-1.28,1.33]){
   h+=surface(d-z,u+x).sub(p).dot(normal)
 }
 return .0025+h*.25
}
export function replaySample(samples,time){
 const n=time*10,i=Math.floor(n),a=samples[i],b=samples[i+1]
 if(!a||!b)return a
 return [a[0]+(b[0]-a[0])*(n-i),a[1]+(b[1]-a[1])*(n-i)]
}
export function drive(s,steer,brake,dt){
 const t=s.d%600
 s.boost=max(0,s.boost-dt)
 // A slipstream adds to the cruising speed only. Wet asphalt answers the wheel late.
 const speed=brake?13:s.boost?54:(s.u>14?41:s.u< -6?27:34)+(s.draft||0)
 s.speed+=(speed-s.speed)*(1-Math.exp(-dt*2.4))
 const slope=max(0,s.u)/25*smooth(t,165,290)*(1-smooth(t,385,510))
 const slip=sin(slope)*max(0,44-s.speed)*1.4
 s.dx+=(steer*16-slip+(s.gust||0)-s.dx)*min(1,9*(s.grip||1)*dt)
 const start=s.u
 s.d+=s.speed*dt
 const margin=1.19+abs(s.yaw||0)*1.93
 s.u=clamp(start+s.dx*dt,width(s.d,-1)+margin,width(s.d,1)-margin)
 s.lateral=(s.u-start)/dt
 const yaw=clamp(-Math.atan2(s.lateral,s.speed),-.27,.27)
 s.yaw=((s.yaw||0)-yaw)*Math.exp(-dt*10)+yaw
 if(abs(s.lateral)<.01)s.dx=0
 if(s.u>17&&slope>.55)s.high+=dt
}
export function width(d,side){
 const t=((d%600)+600)%600
 return side*(7+(side>0?23:8)*smooth(t,105,165)*(1-smooth(t,510,580)))
}
const side0=d=>(d/40|0)%2===0
function road(scene,weather){
 const root=new T.Group()
 scene.add(root)
 const amber=neon(0xffac33),mint=neon(0x52ffea),nickel=alloy(0x3d515b,.57,.28),iron=alloy(0x172332,.55,.39)
 const asphalt=alloy(0x26313e,.28,.42)
 // Painted in road space (arc length across, distance along, metres to the nearest barrier),
 // so the banked wall carries the same grain and paint as the flat lanes.
 const roadNoise=new T.DataTexture(new Uint8Array(64*64*4),64,64)
 {
   let seed=20261
   const px=roadNoise.image.data
   for(let i=0;i<px.length;i++){seed=(seed*1103515245+12345)&0x7fffffff;px[i]=seed>>>16&255}
   roadNoise.wrapS=roadNoise.wrapT=T.RepeatWrapping;roadNoise.magFilter=roadNoise.minFilter=T.LinearFilter;roadNoise.needsUpdate=true
 }
 asphalt.onBeforeCompile=shader=>{
   shader.uniforms.night=weather.night;shader.uniforms.rain=weather.rain
   shader.uniforms.wetClock=weather.clock;shader.uniforms.beams={value:weather.beams}
   shader.vertexShader='attribute vec3 lane;\nvarying vec3 roadP;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nroadP=lane;')
   shader.uniforms.roadNoise={value:roadNoise}
   // The road takes the cars' shadows through four taps laid as one bilinear patch, not the seventeen of the soft filter.
   shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',T.ShaderChunk.shadowmap_pars_fragment.replace(
     /shadow = \(\s*texture2DCompare\( shadowMap, uv, shadowCoord\.z \) \+[\s\S]*?\* \( 1\.0 \/ 9\.0 \);/,
     `shadow=mix(mix(texture2DCompare(shadowMap,uv,shadowCoord.z),texture2DCompare(shadowMap,uv+vec2(dx,0.),shadowCoord.z),f.x),
       mix(texture2DCompare(shadowMap,uv+vec2(0.,dy),shadowCoord.z),texture2DCompare(shadowMap,uv+texelSize,shadowCoord.z),f.x),f.y);`))
   // Every random number the surface needs is read from one small tiling table: a cell of it is a hash,
   // and a smoothed read between cells is value noise, at one sample where the arithmetic took four hashes.
   shader.fragmentShader=`varying vec3 roadP;uniform float night,rain,wetClock;uniform vec4 beams[8];uniform sampler2D roadNoise;
    vec4 pick(vec2 i){return textureLod(roadNoise,(i+.5)*.015625,0.);}
    float rvn(vec2 v){vec2 f=fract(v);return textureLod(roadNoise,(floor(v)+f*f*(3.-2.*f)+.5)*.015625,0.).r;}
    `+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec2 q=roadP.xy;float verge=roadP.z;
    float fy=fwidth(q.y)+.0005,fx=fwidth(q.x)+.0005,fe=fwidth(verge)+.0005;
    float close=1.-smoothstep(.02,.12,max(fx,fy));
    float near=1.-smoothstep(.12,.7,max(fx,fy));
    vec2 tile=vec2(q.x,mod(q.y,32.));
    float fine=fract(sin(dot(floor(tile*38.),vec2(12.98,78.23)))*4375.545);
    float chip=fract(sin(dot(floor(tile*vec2(5.,2.5)+3.),vec2(39.34,11.13)))*2531.17);
    // A clean surface: one even tone, graded cool on the seaward side to warm under the sun, with a fine tooth
    // up close and the faintest polish where the wheels run. Nothing blotched, nothing patched.
    const float mottle=.5;
    float inLane=abs(mod(q.x+2.,4.)-2.);
    float worn=1.-smoothstep(.2,.6,abs(inLane-.95));
    // The magnetic lane beyond the eighth metre is plated steel, not asphalt.
    float stage=mod(q.y,600.);
    float bank=smoothstep(165.,290.,stage)*(1.-smoothstep(385.,510.,stage));
    float mag=smoothstep(7.5,8.3,q.x);
    vec3 road=diffuseColor.rgb*1.16*(1.+.1*(fine-.5)*close);
    road*=mix(vec3(.9,.98,1.12),vec3(1.12,1.02,.9),smoothstep(-9.,8.,q.x))*mix(vec3(1.),vec3(.8,.9,1.2),night);
    road*=1.+.07*worn*(1.-mag);
    float flatRoad=(1.-mag)*smoothstep(.55,.8,verge);
    float fq=max(fx,fy);
    // Standing water gathers only in the storm, and holds the sky.
    float pool=0.;
    if(rain>.01&&flatRoad>0.){
      pool=.62*rvn(vec2(q.x*.2+4.3,q.y*.0625+17.))+.38*rvn(vec2(q.x*.55,q.y*.125)+9.);
      pool=smoothstep(.56-.13*rain,.8-.13*rain,pool)*flatRoad*rain;
      road=mix(road,road*vec3(.2,.25,.36),pool*.85);
    }
    vec2 pid=vec2(floor((q.x-7.35)/4.),floor((q.y+6.)/8.));
    float cell=mod(q.x-7.35,4.)-2.;
    if(mag>0.){
      road=mix(road,road*vec3(.88,1.12,1.38)+vec3(.008,.017,.026),.8*mag);
      // No two plates of the magnetic lane weathered alike: each takes its own tone, some gone to rust.
      float ptone=pick(pid+vec2(3.,1.)).a;
      road*=1.+mag*(.3*(ptone-.5)+.08*step(.82,ptone));
    }
    // Expansion joints: a tar seam with a pale worn lip, every sixteen metres (eight on the plates).
    float span=mix(16.,8.,step(.5,mag));
    float jd=abs(mod(q.y+6.,span)-span*.5);
    if(jd<.24+fy){
      float seam=1.-smoothstep(.05,.09+fy,jd);
      float lip=(1.-smoothstep(.1,.24+fy,jd))*(1.-seam);
      float jointFade=clamp(.5/fy,0.,1.);
      road*=1.-.4*seam*jointFade;
      road+=vec3(.03,.028,.025)*lip*jointFade;
    }

    float rail=0.,core=0.;
    if(mag>0.){
      // Plate seams run along the lane boundaries of the magnetic track.
      float plateSeam=(1.-smoothstep(.03,.05+fx,abs(abs(cell)-2.)))*mag*clamp(.4/fx,0.,1.);
      road*=1.-.4*plateSeam;
      // Sleepers and twin rails carry the car up the wall.
      float tieFade=clamp(.45/fy,0.,1.);
      float tie=(1.-smoothstep(.2,.24+fy,abs(mod(q.y,2.)-1.)))*(1.-smoothstep(1.2,1.3,abs(cell)));
      road=mix(road,vec3(.055,.072,.095),mag*.7*mix(.22,tie,tieFade));
      float railFade=clamp(.085/fx,0.,1.);
      float railD=abs(abs(cell)-.95);
      rail=(1.-smoothstep(.055,.065+fx,railD))*mag*railFade;
      core=(1.-smoothstep(.02,.03+fx,railD))*mag*railFade;
      road=mix(road,vec3(.085,.11,.135),.62*rail);
    }
    float widen=smoothstep(105.,165.,stage)*(1.-smoothstep(510.,580.,stage));
    float lx=q.x+9.4+8.*widen;
    float lamps=1.-smoothstep(225.,240.,stage)*(1.-smoothstep(420.,435.,stage));
    // The banked wall is pale brushed steel, a value above the car's shadow side, so the car never merges into it.
    if(mag>0.){
      road=mix(road,road*vec3(1.4,1.46,1.56)+vec3(.012,.016,.022),.7*mag*bank);
      // A built wall, not a slab: a coral coach line under the hazard band, and painted boards in three
      // liveries between the rail pairs, each with a slanted cream flash.
      float wall=mag*bank*smoothstep(11.5,12.5,q.x);
      float coach=smoothstep(2.05-fe,2.05+fe,verge)*(1.-smoothstep(2.4-fe,2.4+fe,verge));
      road=mix(road,vec3(.8,.17,.1),.92*coach*wall);
      float by=mod(q.y,40.);
      if(wall>0.&&verge>2.8-fe&&verge<4.5+fe&&by>6.-fy&&by<17.+fy){
        float board=smoothstep(2.8-fe,2.8+fe,verge)*(1.-smoothstep(4.5-fe,4.5+fe,verge))*smoothstep(6.-fy,6.+fy,by)*(1.-smoothstep(17.-fy,17.+fy,by))*wall*clamp(2.5/fy,0.,1.);
        float livery=pick(vec2(7.,floor(q.y/40.))).g;
        vec3 ink=livery<.34?vec3(.02,.2,.3):livery<.67?vec3(.34,.04,.2):vec3(.05,.1,.34);
        float flash=smoothstep(.5-fy,.5+fy,abs(fract(((by-6.)*.5-(verge-2.8)*.9)*.5)-.5)*2.)*step(7.5,by)*step(by,11.5);
        road=mix(road,mix(ink,vec3(.8,.72,.56),flash),.9*board);
      }
    }
    diffuseColor.rgb=road;
    diffuseColor.rgb*=.86+.14*smoothstep(.25,1.5,verge);
    roughnessFactor=mix(.5-.12*worn-.14*(1.-mottle),.4,.5*mag);
    roughnessFactor=mix(roughnessFactor,.24,rail);
    roughnessFactor=mix(roughnessFactor,.16,rain*(.35+.65*smoothstep(.35,.75,mottle)));
    roughnessFactor=mix(roughnessFactor,.03,pool);
    // The rails are live in short runs, staggered lane by lane, not as unbroken lines of light.
    if(core>0.){
      float run=fract(q.y/14.+pid.x*.37);
      totalEmissiveRadiance+=vec3(.16,.95,.86)*core*(.02+.26*bank)*smoothstep(0.,.05,run)*(1.-smoothstep(.15,.2,run));
    }
    // Kerb blocks under both barriers and a hazard band below the top rail of the wall.
    float kerb=0.;
    if(verge<.52+fe){
      kerb=smoothstep(.13-fe,.13+fe,verge)*(1.-smoothstep(.52-fe,.52+fe,verge));
      float block=mix(.5,smoothstep(.5-fy*.4,.5+fy*.4,abs(fract(q.y*.25)-.5)*2.),clamp(.8/fy,0.,1.));
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.62,.2,.11),vec3(.82,.74,.6),block)*(.82+.18*chip),kerb*.92);
    }

    if(mag>0.&&verge>1.05-fe&&verge<1.75+fe){
      float band=mag*smoothstep(1.05-fe,1.05+fe,verge)*(1.-smoothstep(1.75-fe,1.75+fe,verge));
      float hatch=mix(.5,smoothstep(.5-fy*.5,.5+fy*.5,abs(fract((q.y+q.x)*.4)-.5)*2.),clamp(.6/fy,0.,1.));
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.07,.08,.1),vec3(.9,.58,.12),hatch),band*.9);
      totalEmissiveRadiance+=vec3(.9,.5,.1)*band*hatch*.16;
    }
    float edgeLine=(1.-smoothstep(.085-fe,.085+fe,abs(verge-.72)))*clamp(.5/fe,0.,1.);
    float dash=0.,arrow=0.,stud=0.,gore=0.;
    if(verge>1.3){
      float lineX=abs(mod(abs(q.x)-1.35,4.)-2.),dashY=abs(mod(q.y,8.)-4.);
      if(lineX<.06+fx){
        float inside=smoothstep(1.3,1.7,verge);
        dash=(1.-smoothstep(.06-fx,.06+fx,lineX))*clamp(.3/fx,0.,1.);
        dash*=smoothstep(2.75-fy,2.75+fy,dashY)*step(5.,abs(q.x))*inside;
        // Cat's eyes sit in the gap between dashes on every lane line.
        stud=(1.-smoothstep(.04,.06+fx,lineX))*(1.-smoothstep(.07,.1+fy,dashY))*inside;
        stud*=clamp(.3/fy,0.,1.)*clamp(.3/fx,0.,1.);
      }
      // Lane arrows, staggered lane by lane, and hatched tapers where the left shoulder opens and closes.
      float laneId=abs(q.x)<3.35?0.:sign(q.x)*(1.+floor((abs(q.x)-3.35)/4.));
      float ay=mod(q.y+laneId*23.,69.)-20.;
      if(ay>=0.&&ay<=8.3&&mag<1.){
        float lanePos=abs(q.x)<3.35?q.x:abs(q.x)-5.35-4.*floor((abs(q.x)-3.35)/4.);
        float headT=(ay-5.2)/3.1;
        arrow=max((1.-smoothstep(.17-fx,.17+fx,abs(lanePos)))*step(ay,5.3),
          step(0.,headT)*step(headT,1.)*(1.-smoothstep(-fx,fx,abs(lanePos)-.82*(1.-headT))));
        arrow*=smoothstep(1.3,1.7,verge)*(1.-mag)*clamp(1.2/fy,0.,1.)*(1.-smoothstep(236.,256.,stage)*(1.-smoothstep(372.,390.,stage)));
        arrow*=.5+.5*step(.22,chip)*(.7+.3*mottle);
      }
    }
    if(q.x<-7.25&&verge>.95){
      float taper=(1.-smoothstep(160.,182.,stage))*step(100.,stage)+smoothstep(494.,512.,stage);
      gore=smoothstep(7.25,7.6,-q.x)*smoothstep(.95,1.25,verge)*taper;
      gore*=mix(.5,smoothstep(.5-fq*.5,.5+fq*.5,abs(fract((q.y+q.x)*.3)-.5)*2.),clamp(.7/fq,0.,1.))*(.6+.4*step(.2,chip));
    }

    float paint=max(max(edgeLine,.86*dash),max(.8*arrow,.72*gore))*(.82+.18*step(.14,chip));
    // Three amber chevrons between the rails of each plated lane, staggered lane by lane.
    if(mag>0.){
      float cv=mod(q.y+pid.x*13.,48.)-8.+abs(cell)*1.2;
      if(cv>=0.&&cv<=2.7){
        float chev=smoothstep(.5-fy,.5+fy,abs(fract(cv/.9)-.5)*2.+.12)*(1.-smoothstep(.4-fx,.4+fx,abs(cell)));
        chev*=mag*clamp(1.2/fy,0.,1.)*(.55+.45*step(.25,chip));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.6,.16),chev*.6);
        totalEmissiveRadiance+=vec3(.9,.5,.1)*chev*.12;
      }
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.8,.5),paint);
    totalEmissiveRadiance+=vec3(1.,.8,.5)*paint*.3;
    roughnessFactor=mix(roughnessFactor,.55,paint);
    // Iron drain grates sit inside the edge line every twenty-four metres.
    if(mag<1.&&verge>.95-fe&&verge<1.4+fe){
      float grate=smoothstep(.95-fe,.95+fe,verge)*(1.-smoothstep(1.4-fe,1.4+fe,verge))*(1.-smoothstep(.42-fy,.42+fy,abs(mod(q.y+3.,24.)-12.)))*(1.-mag)*clamp(.7/fy,0.,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.012,.014,.02),vec3(.2,.22,.25),mix(.4,step(.5,fract(q.y*5.)),clamp(.12/fy,0.,1.))),grate);
    }

    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.7,.4),stud);
    totalEmissiveRadiance+=mix(vec3(1.,.72,.3),vec3(.75,.9,1.),night)*stud*(.7+1.2*night+1.1*rain);
    // A grazing sheen: the wet-looking road catches the sunset by day and the moon by night.
    // On the flat lanes the sheen is taken off the level, not off each facet, so it lies even and unbanded.
    vec3 level=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
    float fres=1.-abs(dot(normalize(mix(level,normalize(vNormal),mag)),normalize(vViewPosition)));
    fres*=fres*fres;
    float graze=fres*fres*fres;
    // The low sun (the moon, after dark) lies down the road as one long streak toward the light.
    vec3 sunward=normalize((viewMatrix*vec4(.4476,.2293,-.864,0.)).xyz);
    float streak=pow(max(dot(level,normalize(sunward+normalize(vViewPosition))),0.),220.);
    totalEmissiveRadiance+=mix(vec3(1.,.5,.2),vec3(.42,.55,.9),night)*streak*mix(1.15,.8,night)*(.85+.3*fine*close)*(1.-.8*paint)*(1.-.6*rain)*(1.-.7*mag);
    vec3 glow=mix(vec3(1.,.4,.16),vec3(.2,.3,.62),night);
    glow=mix(glow,vec3(.2,.62,.7),rain*.7);
    totalEmissiveRadiance+=glow*graze*(.1+.24*mottle+.12*rain)*(1.-.75*paint);
    totalEmissiveRadiance+=diffuseColor.rgb*mag*(.03+.2*night);
    totalEmissiveRadiance+=mix(mix(glow,vec3(.55,.5,.62)*(1.-.8*night),.35),vec3(.22,.5,.72),.8*rain)*pool*(1.-paint)*(.05+.85*fres);
    // Storm grade. The wet road is blue-black glass, and every light on the causeway lies on it as colour:
    // the mint rail and the amber kerb as long washes, each lamp standard dragged toward the eye as a broken
    // streak, and the tail lights of every car as red spears that widen as they come.
    if(rain>.01){
      float keep=1.-.75*paint;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.13,.23,.44)+vec3(.001,.004,.012),.9*rain*keep*(1.-.6*kerb));
      float sheen=.55+.45*rvn(vec2(q.x*1.3,q.y*.22)+3.);
      vec2 rc=vec2(q.x,mod(q.y,96.))*3.1+.37*vec2(rvn(q*1.3),rvn(q*1.3+5.)),ri=floor(rc);
      float rk=pick(ri).g,rp=fract(wetClock*(1.3+.9*rk)+rk*9.);
      float drop=(1.-smoothstep(.0,.05,abs(length(fract(rc)-.5)-.4*rp)))*(1.-rp)*(1.-rp)*step(.45,rk)*close;
      vec3 wet=mix(vec3(1.,.52,.12),vec3(.08,.95,.82),step(0.,q.x))*exp(-verge*.36)*.5;
      float ahead=20.-mod(q.y,20.);
      float post=exp(-ahead*.15)*exp(-pow((lx-2.6)/(1.+.13*ahead),2.))*lamps*step(0.,lx);
      wet+=vec3(1.,.6,.2)*post*(.55+.45*sin(q.y*7.+sheen*9.))*1.5;
      for(int i=0;i<8;i++){
        vec4 b=beams[i];
        float t=b.y-q.y;
        float spear=smoothstep(-1.4,0.,t)*exp(-max(t,0.)*.13)*exp(-pow((q.x-b.x)/(.62+.045*max(t,0.)),2.));
        wet+=(b.w<.5?vec3(1.,.1,.04):b.w<1.5?vec3(1.,.88,.66):vec3(1.,.22,.6))*b.z*spear;
      }
      totalEmissiveRadiance+=rain*keep*(wet*sheen+vec3(.4,.62,.85)*drop*.3);
      roughnessFactor=mix(roughnessFactor,.34,.5*rain*keep*(1.-pool));
    }
    `)
 }
 weather.lamps=[amber,mint]
 for(const lamp of weather.lamps)lamp.userData.base=lamp.color.clone()
 asphalt.side=T.DoubleSide
 asphalt.name='asphalt'
 const markings=neon(0xffe9bc,.93)
 const frond=alloy(0x2f6a55,.05,.7),frondLit=alloy(0x5c9a5e,.05,.6),husk=alloy(0x6b4a3a,.06,.85),sand=alloy(0xd9b48c,.04,.9)
 // A leaning palm on a sandbar: a tapered, ringed trunk that curves into its lean, a crown of arched and folded
 // fronds in two greens, and a cluster of nuts. Round stock and bent blades, nothing boxed.
 frond.side=frondLit.side=T.DoubleSide
 const round=new T.CylinderGeometry(1,1,1,9),taper=new T.CylinderGeometry(.84,1,1,8),nut=new T.SphereGeometry(1,7,5),bar=new T.CylinderGeometry(.86,1,1,11)
 const frondGeo=new T.PlaneGeometry(1,1,9,2)
 {
   const q=frondGeo.getAttribute('position')
   for(let k=0;k<q.count;k++){
     const t=q.getX(k)+.5,across=q.getY(k)*2,wide=.52*sin(Math.PI*min(1,.1+t*.92))**.7
     q.setXYZ(k,t*3.5,.5*sin(t*2.3)-1.25*t*t-.3*abs(across)*wide,across*wide)
   }
   frondGeo.computeVertexNormals()
 }
 const up3=V(0,1,0),strut=(g,m,a,b,r)=>{
   const o=mesh(g,round,m,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)
   o.scale.set(r,a.distanceTo(b),r);o.quaternion.setFromUnitVectors(up3,b.clone().sub(a).normalize())
   return o
 }
 const palm=(g,x,z,n,top)=>{
   const lean=.9*sin(n*1.7+1),h=top+6
   mesh(g,bar,sand,x,-5.95,z).scale.set(2.5,.5,2)
   mesh(g,bar,sand,x+.9*cos(n),-5.95,z+1.1).scale.set(1.4,.44,1.6)
   let tx=x,ty=-6
   for(let k=0;k<7;k++){
     const f=(k+.5)/7,w=.3-.021*k
     tx=x+lean*f*f*2.4;ty=-6+h*f
     const seg=mesh(g,taper,k%2?husk:timberTone,tx,ty,z)
     seg.scale.set(w,h/7+.1,w);seg.rotation.z=-lean*f*.6
   }
   tx=x+lean*2.4;ty=-6+h
   mesh(g,nut,husk,tx,ty-.05,z).scale.set(.34,.42,.34)
   for(let k=0;k<11;k++){
     const a=k*2.399+n,low=k%2
     const leaf=mesh(g,frondGeo,low?frond:frondLit,tx+.15*cos(a),ty+.12,z+.15*sin(a))
     leaf.rotation.set(0,-a,low?-.22:.3+.12*sin(k*1.3+n),'YZX')
     leaf.scale.set(low?1.02:.9,1,1)
   }
   for(let k=0;k<3;k++)mesh(g,nut,husk,tx+.26*cos(k*2.1+n),ty-.34,z+.26*sin(k*2.1+n)).scale.setScalar(.19)
 }
 const timberTone=alloy(0x4d3930,.06,.85),gantryPaint=alloy(0xe4d6ba,.15,.55),concreteTone=alloy(0x9a8a86,.1,.8),boardTeal=alloy(0x1f6f78,.15,.6)
 const breakwater=alloy(0x6d5a5c,.05,.9),timber=alloy(0x3b2b2c,.08,.82),cream=alloy(0xe9dcc0,.05,.7),caution=alloy(0xe2a02c,.1,.6),vermilion=alloy(0xc2452a,.1,.6)
 for(let section=-1;section<33;section++){
   const g=new T.Group();root.add(g)
   const vertices=[],indices=[],lanes=[]
   // Denser asphalt under tyres on transition curves. Keep barrier and
   // marking intervals unchanged.
   for(let i=0;i<=50;i++){
     const d=section*100+i*2
     for(let j=0;j<=36;j++){
       const u=j<7?width(d,-1)*(7-j)/7:width(d,1)*(j-7)/29
       vertices.push(...surface(d,u).toArray())
       lanes.push(u,d,min(u-width(d,-1),width(d,1)-u))
       if(j&&i){const k=i*37+j;indices.push(k-38,k-37,k,k,k-1,k-38)}
     }
     if(i%2)continue
     for(const side of [-1,1]){
       const a=surface(d,width(d,side)),b=surface(d+4,width(d+4,side)),mid=a.clone().lerp(b,.5)
       if(i<50){
         for(const [h,y,m] of [[.24,.08,iron],[.15,.31,nickel],[.055,.422,side<0?amber:mint],[.047,.62,nickel]]){
           const rail=box(g,m,mid.x,mid.y+y,mid.z,.18,h,a.distanceTo(b)+.09)
           rail.lookAt(b.x,b.y+y,b.z)
         }
         box(g,iron,a.x,a.y+.29,a.z,.12,.76,.17)
         if(i%4===0){
           if(Math.abs(width(d,side))>(side>0?18.4:10)){
             const stripePoint=surface(d,side*(side>0?18:9.5))
             const post=box(g,side>0?mint:amber,stripePoint.x,stripePoint.y+.08,stripePoint.z,.26,.13,2.6)
             post.lookAt(surface(d+4,side*(side>0?18:9.5)))
           }
           const p=surface(d,side*3.35)
           box(g,markings,p.x,p.y+.066,p.z,.116,.028,2.5).lookAt(surface(d+4,side*3.35).add(V(0,.066,0)))
         }
       }
     }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   geo.setAttribute('lane',new T.Float32BufferAttribute(lanes,3))
   geo.setIndex(indices);geo.computeVertexNormals()
   mesh(g,geo,asphalt,0,0,0)
   for(let i=0;i<5;i++){
     const d=section*100+i*20, p=surface(d,0),t=(d+600)%600
     if(t>=240&&t<=420){
       for(const [r,h,m] of [[35,.94,nickel],[33.8,.09,mint],[36,.45,iron]])ring(g,m,r,h,p.x,p.y+27,-d)
       for(let k=0;k<24;k++){
         const a=k*Math.PI/12
         box(g,k%4?iron:amber,p.x+35*sin(a),p.y+27+35*cos(a),-d,1.4,4,2.5).rotation.z=-a
       }
       for(const x of [-18])box(g,iron,p.x+x,-1,-d,1.25,17,1.5)
       box(g,nickel,p.x-11,p.y+7,-d,19,1.1,6)
       box(g,iron,p.x-15,p.y+10,-d,.65,11.7,1.3).rotation.z=-.92
       box(g,amber,p.x-10,p.y+6.4,-d+3,12,.19,.2)
     }else{
       for(const side of [-1,1]){
         // Lamps stand on outriggers beyond the barrier, clear of the car on a narrow phone frame.
         const q=surface(d,width(d,side))
         box(g,iron,q.x+side*1.2,q.y+.2,-d,2.4,.16,.3)
         q.x+=side*2.4
         mesh(g,taper,nickel,q.x,q.y+3,-d).scale.set(.1,7,.1)
         mesh(g,round,iron,q.x,q.y-2.9,-d).scale.set(.16,6.2,.16)
         mesh(g,taper,iron,q.x,q.y+.5,-d).scale.set(.27,1.26,.27)
         // A pennant on every other lamp.
         if((d/20|0)%2===0){
           const tone=[vermilion,cream,caution][(d/20|0)%3]
           box(g,tone,q.x+side*.5,q.y+4.6,-d,.8,1.5,.05)
           box(g,iron,q.x+side*.5,q.y+5.4,-d,.9,.07,.07)
         }
         box(g,nickel,q.x-side*.58,q.y+6.28,-d,1.33,.16,.33)
         box(g,amber,q.x-side*.74,q.y+6.17,-d,.88,.07,.18)
         box(g,nickel,q.x-side*.4,q.y+5.84,-d,.1,1.16,.13).rotation.z=side*.71
         mesh(g,round,side>0?mint:amber,q.x,q.y+6,-d).scale.set(.17,1,.17)
         mesh(g,taper,nickel,q.x,q.y+6.62,-d).scale.set(.24,.24,.24)
       }
       if(t===0&&d>0){
         // The stage gantry: two round columns on plinths and an open lattice truss in cream paint that catches
         // the sun, with a lit lane board hung over each lane. Nothing solid spans the sky.
         for(const side of [-1,1]){
           const x=p.x+side*10.8
           mesh(g,taper,gantryPaint,x,2.2,-d).scale.set(.42,17.6,.42)
           mesh(g,bar,concreteTone,x,-5.2,-d).scale.set(1.2,2.4,1.2)
           mesh(g,round,vermilion,x,7.9,-d).scale.set(.47,.7,.47)
           mesh(g,round,gantryPaint,x,11.15,-d).scale.set(.56,.3,.56)
           strut(g,gantryPaint,V(x,7.4,-d),V(x-side*2.6,9.5,-d),.1)
         }
         for(const [y,z] of [[9.5,-.55],[9.5,.55],[10.9,-.55],[10.9,.55]])strut(g,gantryPaint,V(p.x-10.8,y,-d+z),V(p.x+10.8,y,-d+z),.085)
         for(let k=0;k<12;k++){
           const x0=p.x-10.8+k*1.8,x1=x0+1.8,flip=k%2
           for(const z of [-.55,.55])strut(g,gantryPaint,V(x0,flip?10.9:9.5,-d+z),V(x1,flip?9.5:10.9,-d+z),.05)
           strut(g,gantryPaint,V(x0,10.9,-d-.55),V(x0,10.9,-d+.55),.045)
           strut(g,gantryPaint,V(x0,9.5,-d-.55),V(x0,9.5,-d+.55),.045)
         }
         for(const lane of [-4,0,4]){
           const x=p.x+lane
           box(g,cream,x,8.55,-d+.62,2.5,1.5,.1)
           box(g,lane?boardTeal:vermilion,x,8.55,-d+.68,2.3,1.3,.06)
           box(g,markings,x,8.72,-d+.72,.16,.62,.03)
           for(const v of [-1,1])box(g,markings,x+v*.17,8.32,-d+.72,.16,.5,.03).rotation.z=v*.72
           for(const v of [-.9,.9])strut(g,gantryPaint,V(x+v,9.5,-d+.55),V(x+v,9.25,-d+.62),.04)
           box(g,gantryPaint,x,9.42,-d+.95,2.2,.07,.34)
           box(g,amber,x,9.37,-d+.95,2,.04,.16)
         }
       }
     }
   }
   // Roadside life rides with each section: a pole line and its wires, signs, shelters, boats.
   // Everything stands outside the barriers so nothing covers the lanes.
   for(let i=0;i<10;i++){
     const d=section*100+i*10,t=(d+600)%600
     const flat=smooth(t,165,290)*(1-smooth(t,385,510))<.01
     const L=surface(d,width(d,-1)),R=surface(d,width(d,1))
     const poleAt=q=>{const e=surface(q,width(q,-1));return V(e.x-4.4,e.y,e.z)}
     if(d%40===20){
       const a=poleAt(d),b=poleAt(d+40)
       box(g,timber,a.x,a.y+1.2,a.z,.24,13.6,.24)
       box(g,timber,a.x,a.y+7.3,a.z,2.5,.15,.17)
       box(g,timber,a.x-.55,a.y+6.75,a.z,1.3,.09,.1).rotation.z=.75
       for(const x of [-1,0,1])box(g,cream,a.x+x,a.y+7.5,a.z,.11,.24,.11)
       box(g,side0(d)?amber:mint,a.x+1.05,a.y+7.1,a.z,.2,.2,.2)
       for(const x of [-1,1]){
         const from=V(a.x+x,a.y+7.6,a.z),to=V(b.x+x,b.y+7.6,b.z),sag=from.clone().lerp(to,.5).add(V(0,-.7,0))
         for(const [p,q] of [[from,sag],[sag,to]]){
           const m=p.clone().lerp(q,.5)
           box(g,iron,m.x,m.y,m.z,.045,.045,p.distanceTo(q)).lookAt(q)
         }
       }
     }
     if(d%20===10)for(const side of flat?[-1,1]:[-1]){
       if(side<0&&d%200===110)continue
       // Signs stand on piles out in the water, wide of the car even on a narrow phone frame.
       const e=side<0?L:R,x=e.x+side*3.8,kind=((d-10)/20+(side>0?1:0))%3
       // Each sign is a round steel post on a concrete pile, tied back to the barrier by a strut, with a framed board.
       mesh(g,round,nickel,x,e.y*.5-1.85,e.z).scale.set(.09,e.y+8.3,.09)
       mesh(g,bar,concreteTone,x,-5.5,e.z).scale.set(.42,1.5,.42)
       strut(g,nickel,V(x,e.y+1.1,e.z),V(e.x+side*.1,e.y+.5,e.z),.05)
       mesh(g,nut,nickel,x,e.y+3.25,e.z).scale.setScalar(.12)
       if(kind===0){
         // Chevrons lean into the coming bend: a cream-framed board with lit arrows.
         const turn=cos((d+30)*.011)>0?1:-1
         box(g,cream,x,e.y+2.45,e.z-.01,2.3,1.08,.1)
         box(g,iron,x,e.y+2.45,e.z+.02,2.12,.9,.1)
         for(let k=-1;k<=1;k++)for(const v of [-1,1])box(g,markings,x+k*.6+turn*.06,e.y+2.45+v*.17,e.z+.08,.42,.13,.04).rotation.z=-v*turn*.82
       }else if(kind===1){
         box(g,cream,x,e.y+2.5,e.z,.95,1.25,.1)
         box(g,vermilion,x,e.y+2.93,e.z+.06,.95,.26,.03)
         for(let k=0;k<2;k++)box(g,iron,x,e.y+2.52-k*.3,e.z+.06,.6,.1,.03)
       }else{
         box(g,iron,x,e.y+2.55,e.z,1.22,1.22,.09).rotation.z=Math.PI/4
         box(g,caution,x,e.y+2.55,e.z+.03,1.04,1.04,.09).rotation.z=Math.PI/4
         box(g,iron,x,e.y+2.66,e.z+.09,.13,.46,.03)
         box(g,iron,x,e.y+2.26,e.z+.09,.13,.13,.03)
       }
     }
     // Palms pass on the landward side all the way, and on the sea side wherever the road lies flat.
     if(d%30===0&&d%200!==50&&d%200!==170&&d%200!==110)palm(g,L.x-6.4-1.3*sin(d*.7),L.z,d/30,L.y+7.2+1.4*sin(d*.31))
     if(flat&&d%40===0&&(t>30&&t<570))palm(g,R.x+6.6+1.2*sin(d*.9),R.z,d/40+3,R.y+6.6+1.3*cos(d*.23))
     // A breakwater of tumbled blocks follows the landward rail; net floats string along the sea side.
     {
       const n=d/10,bx=L.x-8.5-2.2*sin(n*1.3)
       for(let k=0;k<3;k++){
         const block=box(g,k%2?breakwater:timber,bx-k*1.9+sin(n*2.1+k),-5.9+.55*((n+k)%3),L.z+3.1*k-3,2.3,2.3,2.3)
         block.rotation.set(.5*sin(n+k),n*.9+k,.6*cos(n*1.7+k*2))
       }
       if(flat){
         const fx=R.x+5.5+1.5*sin(n*.7)
         box(g,n%3?cream:vermilion,fx,-5.85,R.z,.5,.5,.5)
         box(g,n%3?caution:cream,fx+.6*sin(n),-5.85,R.z+5,.36,.4,.36)
       }
     }
     if(d%200===50||d%200===170){
       // A lit kiosk and a row of vending machines on a deck outside the landward rail.
       const x=L.x-3,y=L.y
       box(g,nickel,x,y-.05,L.z,3.2,.28,5.4)
       for(const z of [-2.2,2.2])box(g,timber,x-.8,y-4,L.z+z,.3,8,.3)
       box(g,cream,x-.5,y+1.25,L.z-1.2,1.5,2.3,2.2)
       box(g,side0(d)?vermilion:caution,x-.4,y+2.55,L.z-1.2,2,.2,2.7)
       box(g,amber,x+.27,y+1.5,L.z-1.2,.05,.9,1.5)
       for(let k=0;k<2;k++){
         box(g,k?vermilion:iron,x-.6,y+1,L.z+1+k*1.05,.8,1.9,.9)
         box(g,mint,x-.18,y+1.3,L.z+1+k*1.05,.05,.8,.6)
       }
     }
     if(d%200===110){
       // A waiting shelter on stilts over the water.
       const x=L.x-3.1,y=L.y
       box(g,nickel,x,y-.05,L.z,3.4,.3,6.2)
       for(const z of [-2.6,2.6])box(g,timber,x-.9,y-4,L.z+z,.3,8,.3)
       box(g,iron,x-1.5,y+1.4,L.z,.14,2.7,5.6)
       for(const z of [-2.7,2.7])box(g,iron,x+1.3,y+1.4,L.z+z,.14,2.7,.14)
       box(g,vermilion,x-.1,y+2.9,L.z,3.5,.16,6.4).rotation.z=-.09
       box(g,amber,x-.2,y+2.66,L.z,.1,.07,5.2)
       box(g,timber,x-1.05,y+.55,L.z,.55,.1,4.2)
       box(g,cream,x-1.38,y+1.75,L.z,.06,.9,1.5)
     }
     if(d%60===30)for(const far of flat?[false,true]:[true]){
       // Fishing boats ride at anchor beyond the sea rail.
       const boat=new T.Group(),n=d/30
       box(boat,iron,0,.1,0,2.3,1.1,6.6)
       box(boat,vermilion,0,.62,0,2.46,.42,6.7)
       box(boat,iron,0,.2,-3.7,1.5,.9,1.2)
       box(boat,cream,0,1.45,1.2,1.7,1.4,2.4)
       box(boat,timber,0,2.05,1.2,1.9,.14,2.6)
       box(boat,timber,0,2.9,-1.2,.12,4.6,.12)
       box(boat,timber,0,3.6,-.2,.08,.08,2.4).rotation.x=.5
       box(boat,amber,0,5.3,-1.2,.42,.42,.42)
       box(boat,amber,0,1.5,2.42,.9,.5,.04)
       box(boat,mint,0,2.3,2.2,.2,.2,.2)
       if(far)boat.position.set(L.x-12-3*sin(n*1.3),-5.8,L.z+6*cos(n*1.1))
       else boat.position.set(R.x+11+5*sin(n*1.9),-5.8,R.z+6*cos(n*2.3))
       boat.rotation.set(.04*sin(n),n*1.7,.05*cos(n*1.3))
       boat.updateMatrixWorld(true)
       for(const piece of [...boat.children]){
         const q=mesh(g,piece.geometry,piece.material,0,0,0)
         piece.matrixWorld.decompose(q.position,q.quaternion,q.scale)
       }
     }
   }
   weld(g)
   // Roadside dressing does not cast: its real-time shadows were cut off square at the edge of the shadow map.
   // The long lamp and pole shadows are painted into the asphalt; the cars alone throw live shadows.
   g.traverse(o=>{o.castShadow=false})
   g.userData.d=section*100
 }
 return root
}
export const stageLength=600
// One stage is one period of the banked road. Each difficulty strings a different journey.
export const courses=[['station','coast','harbor'],['station','coast','rain','harbor'],['station','coast','rain','night','harbor']]
export const stageNames={station:'潮汐電站',coast:'玄武海岸',rain:'雨幕堤道',night:'夜幕長橋',harbor:'日落港'}
// Crosswind zones inside the rain stage, in metres from its checkpoint: start, end, direction.
export const gusts=[[70,150,1],[215,285,-1],[430,505,1]]
export const rules=[
 {start:42,extend:17,need:1,rivalFrom:2,pace:32.5,duel:false},
 {start:32,extend:14,need:2,rivalFrom:1,pace:35.5,duel:false},
 {start:28,extend:13,need:3,rivalFrom:0,pace:37,duel:true}
]
const looks={
 station:{fog:0xcc8a71,density:.0034,hemi:1.22,sun:3.8,night:0,rain:0},
 coast:{fog:0xb56f8c,density:.0039,hemi:1.08,sun:3.2,night:.2,rain:0},
 rain:{fog:0x27465f,density:.0066,hemi:.88,sun:1.9,night:.45,rain:1},
 night:{fog:0x18203f,density:.0064,hemi:.4,sun:.45,night:1,rain:0},
 harbor:{fog:0x3b2f5e,density:.0047,hemi:.6,sun:1,night:.74,rain:0}
}
// Bronze is the road itself: any arrival earns it. Gold needs grazes on top of a clean line of gold rings and the duel.
const medals={practice:[1800,5600,8600],arcade:[2400,6800,10200],expert:[3000,8000,10400]}
const feats=[
 {id:'clean-run',name:'漆面無痕',hint:'街機或挑戰不擦撞、不碰對手抵港',test:(f,run)=>run.won&&run.mode!=='practice'&&f.crashes===0&&f.bumps===0},
 {id:'chain-five',name:'車流織線',hint:'擦身、正中過門與超車連成 ×5 連段',test:f=>f.maxChain>=5},
 {id:'bullseye',name:'環心穿針',hint:'一局正中穿過 3 道光環',test:f=>f.perfect>=3},
 {id:'photo-finish',name:'船笛之前',hint:'街機領先對手衝線',test:(f,run)=>run.won&&run.mode==='arcade'&&f.beatRival===true},
 {id:'night-gold',name:'夜幕全金',hint:'挑戰難度四道門全走金環並抵港',test:(f,run)=>run.won&&run.mode==='expert'&&f.gold===4}
]
export const tidal=Object.assign(game('sunward','每段在岔路選一扇門，依地面箭頭修正路線。左側青環加 4 秒，右側爬牆穿金環加 350 分並充電，正中穿過再加分。貼著車流擦身可充電並累積連段倍率，擦撞會歸零。跟在對手車尾吃尾流，再用渦輪超車。雨幕會打滑並有陣風，夜幕有對向來車。進港前電量全滿，搶在對手之前衝線。','← → 轉向　Space 渦輪　↓ 煞車　X 換台',[['action','渦輪'],['down','煞車'],['alt','換台']],({scene,camera,api})=>{
 const weather={night:{value:0},rain:{value:0},clock:{value:0},bolt:{value:0},beams:Array.from({length:8},()=>new T.Vector4(0,-1e4,0,0))}
 const hemi=new T.HemisphereLight(0xffe6cb,0x71506c,1.22)
 scene.add(hemi)
 if(typeof window!=='undefined'){
   const env=new T.TextureLoader().load('archipelago.png')
   env.colorSpace=T.SRGBColorSpace;env.mapping=T.EquirectangularReflectionMapping
   scene.environment=env;scene.environmentIntensity=1.32
   const ready={value:0}
   const coast=new T.TextureLoader().load('gouache/sunward.webp',()=>{ready.value=1})
   coast.colorSpace=T.SRGBColorSpace
   const sky=mesh(scene,new T.SphereGeometry(312,40,26),new T.ShaderMaterial({
     uniforms:{coast:{value:coast},ready,night:weather.night,rain:weather.rain,bolt:weather.bolt},side:T.BackSide,depthWrite:false,
     vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
     fragmentShader:`varying vec3 ray;uniform sampler2D coast;uniform float ready,night,rain,bolt;
      float ch(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float cn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(ch(i),ch(i+vec2(1.,0.)),f.x),mix(ch(i+vec2(0.,1.)),ch(i+vec2(1.,1.)),f.x),f.y);}
      float cf(vec2 p){return .5*cn(p)+.26*cn(p*2.03+7.3)+.13*cn(p*4.01+3.1)+.07*cn(p*8.1+1.7)+.04*cn(p*16.3+5.);}
      void main(){
       vec3 v=normalize(ray);
       float u=.474+atan(v.x,-v.z)*.449;
       float h=.506+.91*asin(v.y);
       float fold=1.-abs(mod(u,2.)-1.);
       // A tall frame looks above the top of the plate, so the plate dissolves into a wash painted here: its own
       // orange low down, rose above, deep violet at the zenith. The same wash stands in while the plate loads.
       vec3 dome=mix(vec3(.94,.05,.006),vec3(.72,.075,.1),smoothstep(.9,1.14,h));
       dome=mix(dome,vec3(.3,.04,.17),smoothstep(1.06,1.4,h));
       dome=mix(dome,vec3(.07,.022,.15),smoothstep(1.3,1.8,h));
       vec2 pl=v.xz/(max(v.y,0.)+.3);
       vec2 cp=vec2(pl.x*.878+pl.y*.479,pl.x*.479-pl.y*.878);
       float stroke=cn(vec2(cp.x*1.7,cp.y*24.));
       dome*=.955+.09*stroke;
       float up=smoothstep(.83,1.,h+.07*(cn(vec2(u*9.,h*5.))-.5));
       vec3 c=mix(dome,texture2D(coast,vec2(fold,clamp(h,.01,.99))).rgb,ready*(1.-up));
       // Clouds above the plate: soft layered noise drawn out across the light, a dry-brush grain on the edges,
       // and the side facing the low sun (or moon, once the night grade below turns it) catching the glow.
       if(h>.84){
         vec2 q=vec2(cp.x*.62,cp.y*1.75)+vec2(3.7,1.9);
         q+=.3*vec2(cn(q*.7+9.),cn(q*.7+2.))-.15;
         float n=cf(q),far=cf(q+vec2(0.,-.2));
         float cover=smoothstep(.84,1.06,h)*(1.-.5*smoothstep(1.3,1.8,h));
         float edge=.555+.05*(stroke-.5);
         float body=smoothstep(edge,edge+.15,n)*cover;
         float lit=smoothstep(.0,.09,n-far);
         vec3 cloud=mix(vec3(.62,.13,.17),vec3(1.,.5,.3),lit*(.5+.5*smoothstep(1.7,.9,h)));
         cloud=mix(cloud,dome,.25*smoothstep(1.1,1.8,h));
         c=mix(c,cloud*(.95+.1*stroke),body*.9);
       }
       // Repaint the plate's blank sun: lemon crown to coral foot, haze bars, a brushed rim and halo.
       vec2 s=vec2((fold-.6886)/.449,(h-.7165)/.91)/.1405;
       float sr=length(s),turn=atan(s.y,s.x);
       float rim=sr+.011*sin(turn*7.+1.3)+.007*sin(turn*17.);
       float disc=1.-smoothstep(.975,1.03,rim);
       float tooth=fract(sin(dot(floor(s*70.),vec2(12.98,78.23)))*4375.545);
       float lift=s.y*.5+.5;
       vec3 body=mix(vec3(.93,.17,.05),vec3(1.,.47,.13),smoothstep(.0,.42,lift));
       body=mix(body,vec3(1.,.86,.5),smoothstep(.34,.95,lift));
       body*=(1.-.16*smoothstep(.55,1.,sr))*(.96+.08*tooth);
       float drop=.28-s.y-.035*sin(s.x*5.+2.);
       float bar=fract(pow(max(drop,0.)/1.3,.8)*5.5);
       float gap=smoothstep(.0,.06,drop)*smoothstep(1.-.12-.42*drop,1.-.07-.42*drop,bar)*(1.-smoothstep(.93,1.,bar));
       body=mix(body,vec3(.9,.13,.035),.82*gap);
       float halo=exp(-max(sr-1.,0.)*2.4);
       float wisp=.6+.4*sin(turn*5.+sr*3.);
       float rings=exp(-pow((sr-1.33)/.035,2.))*.5+exp(-pow((sr-1.74)/.05,2.))*.3;
       c+=(1.-disc)*vec3(1.,.42,.12)*(.3*halo+.2*rings*wisp);
       c=mix(c,body,disc);
       float mist=1.-smoothstep(-.025,.098,v.y);
       c=mix(c,vec3(.119,.201,.352),mist);
       // Storm: a cold palette on purpose. Blue-black cloud overhead with paler bellies, a band of steel-cyan
       // light left open along the horizon, and the sun kept as one small coral ember so the frame has a warm note.
       float scud=cn(vec2(cp.x*.5,cp.y*2.2)+7.);
       vec3 storm=mix(vec3(.19,.36,.44),vec3(.012,.035,.095),smoothstep(-.01,.24,v.y));
       storm*=.68+.64*scud;
       storm+=vec3(.05,.1,.15)*smoothstep(.5,.8,cf(vec2(cp.x*.9+3.,cp.y*3.)))*smoothstep(.02,.3,v.y);
       c=mix(c,storm,rain*(.95-.5*disc));
       c+=rain*vec3(.2,.07,.04)*exp(-sr*sr*.9);
       // Sheet lightning lifts the cloud bellies for a moment.
       c+=rain*bolt*vec3(.42,.55,.75)*(.3+.7*scud)*smoothstep(-.02,.3,v.y);
       // Night grade: mostly by value, so the orange sky cools to indigo and the violet zenith to navy.
       c=mix(c,mix(c*vec3(.13,.17,.4),dot(c,vec3(.2126,.7152,.0722))*vec3(.09,.12,.62),.8)+vec3(.004,.007,.026),night);
       // After dark the same disc turns: an ember at dusk, a cratered moon on the night bridge.
       float lunar=smoothstep(.8,1.,night);
       c+=disc*body*vec3(.5,.2,.12)*night*(1.-lunar)*(1.-.8*rain);
       vec2 m=s+.035*sin(s.yx*9.+vec2(1.,4.));
       float sea=smoothstep(.46,.2,length(m-vec2(-.3,.36)))+.8*smoothstep(.32,.12,length(m-vec2(.36,.12)))+.7*smoothstep(.38,.15,length(m-vec2(-.06,-.46)))
        +.6*smoothstep(.17,.07,length(m-vec2(.52,-.5)))+.6*smoothstep(.13,.05,length(m-vec2(-.64,-.14)))+.5*smoothstep(.1,.04,length(m-vec2(.1,.68)));
       vec3 moon=mix(vec3(.5,.58,.74),vec3(.27,.33,.5),min(sea,1.)*.8)*(1.02-.3*smoothstep(.5,1.,sr))*(.95+.1*tooth);
       moon*=.55+.45*smoothstep(-1.1,.5,s.x*.6+s.y*.8);
       c=mix(c,moon,disc*lunar);
       c+=(1.-disc)*lunar*vec3(.1,.15,.3)*(.55*halo+.3*rings*wisp);
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
      }`
   }),0,0,0)
   sky.frustumCulled=false;sky.renderOrder=-100
 }
 const sun=new T.DirectionalLight(0xffdfb4,3.8)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:.1,far:100})
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.025
 scene.add(sun,sun.target)
 scene.fog=new T.FogExp2(0xcc8a71,.0034)
 camera.far=380
 const track=road(scene,weather)
 const waterTime={value:0}
 const sea=mesh(scene,new T.PlaneGeometry(720,720),new T.ShaderMaterial({
  uniforms:{clock:waterTime,night:weather.night,rain:weather.rain},
  vertexShader:`varying vec3 p;void main(){
    vec4 w=modelMatrix*vec4(position,1.);
    p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
  }`,
  // Painted in world metres on a 240 m repeat, so the swell keeps one scale from the
  // bridge piers to the horizon instead of smearing at grazing angles.
  fragmentShader:`varying vec3 p;uniform float clock,night,rain;
   float sh(vec2 i,float per){return fract(sin(dot(vec2(i.x,mod(i.y,per)),vec2(12.98,78.23)))*4375.545);}
   float svn(vec2 v,float per){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
     return mix(mix(sh(i,per),sh(i+vec2(1.,0.),per),f.x),mix(sh(i+vec2(0.,1.),per),sh(i+vec2(1.,1.),per),f.x),f.y);}
   float strokes(vec2 w,float spacing,float seed,float drift){
     float bend=svn(w*vec2(.07,.05)+seed,12.);
     float s=(w.y+7.*bend)/spacing+drift;
     float aa=fwidth(s)+.0005;
     float line=1.-smoothstep(.09,.09+aa*1.2,abs(fract(s)-.5));
     float gaps=smoothstep(.42,.6,svn(vec2(w.x*.11+floor(s)*3.7+seed,floor(s)*.5),20.));
     return line*gaps*(1.-smoothstep(.22,.5,aa));
   }
   void main(){
     vec2 w=vec2(p.x,mod(p.z,240.));
     vec3 view=normalize(cameraPosition-p);
     float dist=distance(p,cameraPosition);
     vec2 fw=fwidth(p.xz);float f=max(fw.x,fw.y)+.0005;
     float big=svn(w*.05+vec2(clock*.02,0.),12.),med=svn(w*.125+vec2(3.,clock*.05),30.);
     float depth=smoothstep(.2,.8,.62*big+.38*med);
     vec3 c=mix(vec3(.012,.066,.11),vec3(.045,.25,.31),.2+.8*depth);
     // Swell lines: pale crests and dark troughs laid as broken brush strokes, two sizes.
     float crest=strokes(w,6.,1.,clock*.09)+strokes(w,24.,5.,clock*.04);
     float trough=strokes(w+vec2(11.,2.6),6.,8.,clock*.09)+strokes(w+vec2(5.,11.),24.,3.,clock*.04);
     c=mix(c,vec3(.24,.5,.56),.5*min(crest,1.));
     c*=1.-.3*min(trough,1.);
     // The sky lies on the water at grazing angles.
     float graze=pow(1.-max(view.y,0.),9.);
     c=mix(c,mix(vec3(.72,.3,.2),vec3(.16,.3,.4),rain),.38*graze);
     c=mix(c,c*vec3(.45,.6,.8),.6*rain);
     // Sun glitter: short horizontal dabs on a fixed world grid, lit inside the reflection lobe.
     vec3 n=normalize(vec3((med-.5)*.3,1.,(big-.5)*.3));
     float lobe=max(0.,dot(reflect(-view,n),normalize(vec3(.448,.229,-.864))));
     vec2 g=w*vec2(.8,2.5);vec2 gi=floor(g);
     float h=sh(gi,600.);
     float dab=1.-smoothstep(.2,.4,length((fract(g)-.5)*vec2(.9,1.5)));
     float lit=step(.5,fract(h*7.+clock*(.35+.5*h)));
     float glint=mix(.1,dab*lit,1.-smoothstep(.12,.34,f*2.5));
     vec3 glitter=mix(vec3(1.7,.72,.26),vec3(.5,.66,1.),smoothstep(.75,1.,night))*(1.-.85*rain);
     c+=glitter*(1.5*pow(lobe,22.)*glint+1.2*pow(lobe,180.));
     c+=glitter*.2*min(crest,1.)*pow(lobe,5.);
     c=mix(c,vec3(.119,.201,.352),smoothstep(46.,275.,dist));
     gl_FragColor=vec4(c*(1.-.74*night),1.);
     #include <colorspace_fragment>
   }`
 }),0,-6,0)
 sea.rotation.x=-Math.PI/2
 // Separate elevated return viaduct. The changing offset reads as parallax from the road.
 const coastworks=new T.Group()
 scene.add(coastworks)
 const concrete=alloy(0x766460,.28,.65),edge=alloy(0x91370e,.65,.26),guide=neon(0xfcb358,1.02)
 const path=d=>V(52+20*sin(d*.016),6+4*cos(d*.022),-d)
 for(let d=-100;d<3460;d+=10){
   const a=path(d),b=path(d+10),m=a.clone().lerp(b,.5)
   for(const [y,w,h,mat] of [[0,7,1.21,concrete],[.53,7.2,.42,edge],[.88,7.24,.096,guide]]){
     box(coastworks,mat,m.x,m.y+y,m.z,w,h,a.distanceTo(b)+.95).lookAt(b.x,b.y+y,b.z)
   }
   if(d%30===0){
     box(coastworks,concrete,a.x,a.y-10,a.z,2.39,19,2.77)
     for(const s of [-1,1])box(coastworks,concrete,a.x,a.y-3,a.z+s*2,1.7,7.5,1.51).rotation.x=-s*.75
   }
 }
 // Irregular basalt outcrops overlap the atmospheric horizon.
 const stone=alloy(0x604953,.19,.84),basalt=alloy(0x362d38,.22,.75)
 const chalk=alloy(0xe2b79d,.1,.47)
 const rough=new T.IcosahedronGeometry(1,2)
 const v=rough.getAttribute('position')
 for(let k=0;k<v.count;k++){
   const x=v.getX(k),y=v.getY(k),z=v.getZ(k)
   const growth=.94+.14*sin(x*6+z*7)*cos(y*6)+.078*sin(11*y+z*4+x*9)
   v.setXYZ(k,x*growth,y*growth,z*growth)
 }
 // Shared vertices give the outcrops rounded, brushed shading in place of flat facets.
 rough.deleteAttribute('uv');rough.deleteAttribute('normal')
 const crag=mergeVertices(rough);crag.computeVertexNormals()
 // Sea stacks are weathered columns, not cones: a stepped shaft with a broken, tilted crown and a spread foot.
 const stackGeo=new T.CylinderGeometry(.8,1,1,11,7).translate(0,.5,0)
 {
   const q=stackGeo.getAttribute('position')
   for(let k=0;k<q.count;k++){
     const x=q.getX(k),y=q.getY(k),z=q.getZ(k),a=Math.atan2(z,x),r=Math.hypot(x,z)
     const flare=1+.5*(1-y)**4-.1*sin(y*9)+.14*sin(a*3+y*5)+.07*sin(a*7+1)
     q.setXYZ(k,x*flare,r>.01?y*(1+.05*sin(a*2+.6)+.03*sin(a*5)):y*1.02,z*flare)
   }
   stackGeo.deleteAttribute('uv');stackGeo.deleteAttribute('normal')
 }
 const stack=mergeVertices(stackGeo);stack.computeVertexNormals()
 for(const mat of [stone,basalt])mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 cliff;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncliff=position;')
   shader.fragmentShader='varying vec3 cliff;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     float bed=cliff.y+.23*cliff.x+.19*sin(cliff.z*1.4+cliff.y);
     float strata=sin(12.*bed+.34*sin(9.*cliff.z))*.1+.18*sin(3.1*bed);
     float grit=fract(sin(dot(floor(cliff*25.),vec3(12.91,42.52,6.38)))*7851.91);
     diffuseColor.rgb*=.71+strata+.41*grit;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.031,.041),.8*(1.-smoothstep(-5.5,-2.,cliff.y)));
     roughnessFactor=.81+strata*.47;
   `)
 }
 for(let j=0;j<196;j++){
   const z=100-j*18.1
   const x=-48-12*sin(j*.49)-8*cos(j*.92)
   const height=8+8*sin(j*.61)+4*cos(j*1.2)
   for(let k=0;k<4;k++){
     const h=max(2,height*(1-k*.227))
     const rock=mesh(coastworks,crag,(k+j)%3?stone:basalt,x+4*k,-7,z+sin(j*k)*6)
     rock.scale.set(10-k*1.71,h,11-k*1.37)
     rock.rotation.set(.16*cos(j*1.97),j*.78,.23*sin(j))
   }
   const foam=mesh(coastworks,crag,chalk,x+13,-6.21,z)
   foam.scale.set(6.4,.36,8.51)
 }
 // Sea stacks stand between the road and the viaduct and far out beyond it; freighters ride the horizon.
 for(let k=0;k<62;k++){
   const d=30+k*55,centre=11*sin(d*.011),near=k%2===0
   const x=centre+(near?33+3*sin(k*2.3):96+22*sin(k*1.9)),tall=near?7+3*sin(k*1.3):17+7*sin(k*.8)
   if(abs(x-path(d).x)<11)continue
   for(let j=0;j<3;j++){
     const rock=mesh(coastworks,stack,(k+j)%2?stone:basalt,x+(near?2.6:6.5)*j*cos(k+j),-7,-d+(near?2.8:7)*j*sin(k*2+j))
     rock.scale.set((near?2.3:6)*(1-j*.2),(tall+7)*(1-j*.3),(near?2.1:5.4)*(1-j*.18))
     rock.rotation.set(.06*sin(k),k*1.3+j,.07*cos(k*1.7))
   }
   const wash=mesh(coastworks,crag,chalk,x,-6.15,-d)
   wash.scale.set(near?6:14,.3,near?5.4:12.5)
 }
 const shipHull=alloy(0x232c44,.3,.6),shipDeck=alloy(0xe6dccb,.1,.7),shipBand=alloy(0xb9432a,.15,.6),shipLoad=alloy(0x3f7f86,.15,.6),shipLamp=neon(0xffd08a,1.4)
 for(let k=0;k<12;k++){
   const d=180+k*270,x=11*sin(d*.011)+(k%3===2?-1:1)*(150+18*sin(k*2.1)),ship=new T.Group()
   if(k%3===2&&k%2)continue
   box(ship,shipHull,0,1.6,0,7.5,4.6,44)
   box(ship,shipBand,0,.1,0,7.7,1.3,44.3)
   box(ship,shipHull,0,2.4,-23.5,5,3.2,4)
   box(ship,shipDeck,0,7.4,15,6.6,7,7)
   box(ship,shipDeck,0,11.6,15,7.6,1.2,4)
   box(ship,shipBand,0,13.6,17,2.2,4.2,2.6)
   for(let j=0;j<5;j++)box(ship,[shipLoad,shipBand,shipDeck][(j+k)%3],0,5.3+(j%2)*.9,-17+j*5.6,6.2,2.8+(j%2)*1.8,4.9)
   box(ship,shipLamp,0,9,11.4,5.6,.35,.1)
   box(ship,shipLamp,0,15.9,17,.5,.5,.5)
   ship.position.set(x,-6,-d);ship.rotation.y=.25*sin(k*1.7)
   ship.updateMatrixWorld(true)
   for(const piece of [...ship.children]){
     const q=mesh(coastworks,piece.geometry,piece.material,0,0,0)
     piece.matrixWorld.decompose(q.position,q.quaternion,q.scale)
   }
 }
 weld(coastworks)
 coastworks.traverse(m=>{m.castShadow=false})
 // The cars are modelled here: lofted shells with separate glass, arches over the wheels and lamp clusters that glow.
 const kit=carKit(),named=name=>{const o=new T.Group();o.name=name;scene.add(o);return o}
 // The hero is the museum's 'Vector': the same builder serves the hangar and the gallery.
 const car=artifact(scene,'Vector'),exhaust=wake(scene,car)
 const hero=car.children[0],heroLamp=hero.userData.lamp,heroLampBase=heroLamp.color.clone()
 const heroGlow=lamps(car,'coupe',{jets:true})
 const tail=new T.PointLight(0xff3414,1.13,3.6)
 tail.position.set(0,.55,2.5);car.add(tail)
 const spoiler=hero.userData.wing
 // The burn: the shared jets are widened, and each nozzle gets a white-hot core, a halo and a row of shock diamonds.
 const flames=[]
 // The shared jet is painted in flame colours, thin enough that the road shows through and never burnt to white.
 for(const jet of car.children)if(jet.name==='Nozzle'){
   jet.scale.set(1.5,1.5,1.5)
   // Its paint is replaced before first use: a thin veil of flame, amber at the nozzle and blue down its length, that gutters as it burns.
   jet.material.fragmentShader=`
     varying vec2 v;
     uniform float clock,flow,sideSign;
     void main(){
       float brush=sin(6.283185*v.x*5.+v.y*4.+sideSign);
       float lick=.5+.5*sin(37.*v.y-41.*clock+2.*brush+sideSign);
       float t=v.y+.05*brush;
       float fade=(1.-smoothstep(.05,.85,t))*smoothstep(0.,.04,v.y);
       float gutter=.72+.28*sin(clock*53.+sideSign*2.)*sin(clock*17.);
       // Amber down the middle of the jet, blue at its skin and its tail; nothing at all until the burn is on.
       float skin=abs(sin(3.14159*v.x*2.));
       vec3 color=mix(vec3(1.,.42,.06),vec3(.05,.26,.9),max(smoothstep(.15,.6,t),.6*smoothstep(.45,.95,skin)));
       gl_FragColor=vec4(color,smoothstep(.22,.5,flow)*(.34+.34*flow)*fade*(.7+.3*lick)*gutter);
     }`
 }
 {
   const coreGeo=new T.ConeGeometry(.05,1,10,6,true).rotateX(Math.PI/2).translate(0,0,.5)
   {
     // The hot core is a gradient, white at the nozzle and gone to nothing by its tip: light, not a paper cone.
     const at=coreGeo.attributes.position,tint=new Float32Array(at.count*3)
     for(let i=0;i<at.count;i++){const k=(1-Math.abs(at.getZ(i)))**2;tint.set([k,k*.9,k*.7],i*3)}
     coreGeo.setAttribute('color',new T.BufferAttribute(tint,3))
   }
   const coreMat=new T.MeshBasicMaterial({color:0xff6a14,vertexColors:true,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false})
   const jets=car.children.filter(o=>o.name==='Nozzle')
   for(const side of [-1,1]){
     const f=new T.Group();f.position.set(side*.674,.309,2.3);car.add(f)
     const core=mesh(f,coreGeo,coreMat,0,0,0),halo=glow(f,0x58e8ff,1,0,0,.05,.8)
     const diamonds=[.3,.62,.95].map(z=>glow(f,0xffb45e,.3,0,0,z,.9))
     flames.push({f,core,halo,diamonds,side,jet:jets[side<0?0:1]})
   }
 }
 const shadow=mesh(scene,new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x070f19,opacity:.53,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),0,0,0)
 shadow.scale.set(1.045,2.05,1);shadow.rotation.x=-Math.PI/2
 const headlight=new T.SpotLight(0xfff1cf,0,80,.52,.6,1.1)
 headlight.position.set(0,.9,-1.1);headlight.target.position.set(0,-.5,-26)
 car.add(headlight,headlight.target)
 const traffic=Array.from({length:6},(_,i)=>{
   const obj=named('Comet')
   // Three bodies in six liveries: saloons, vans with a roof rack, coupes with a wing. Each sits on a contact shadow.
   const tone=[0xf4ead2,0x1f62d8,0xffb81c,0x12b5b0,0xf6f0e4,0xd83a8c][i],paint=alloy(tone,.3,.36)
   const band=alloy([0xd8401f,0xf6f0e4,0x1a2230,0xf6f0e4,0x1f62d8,0xf6f0e4][i],.2,.5)
   const kind=['saloon','van','coupe'][i%3]
   const {rear,front,rear2}=motor(obj,kind,kit,paint,i%3===0?null:band,{twin:i%3===2})
   if(kind==='van'){
     for(const x of [-.6,.6])box(obj,kit.chrome,x,1.82,.6,.05,.05,2.2)
     for(const z of [-.3,.6,1.5])box(obj,kit.chrome,0,1.8,z,1.3,.04,.05)
     mesh(obj,loft([[.1,.5,1.84,2.04,5],[1.3,.5,1.84,2.04,5]],12),band,0,0,0).castShadow=true
   }else if(kind==='coupe')wing(obj,kit,band,.98,1.9,.94)
   else if(i===3)mesh(obj,loft([[-.2,.52,1.33,1.38,5],[0,.58,1.33,1.58,5],[.9,.58,1.33,1.6,5],[1.1,.5,1.33,1.42,5]],14),band,0,0,0).castShadow=true
   const blot=mesh(obj,new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0x070f19,opacity:.5,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),0,.012,0)
   blot.rotation.x=-Math.PI/2;blot.scale.set(1.06,2.12,1)
   return {obj,rear:rear,front:front,rear2,lampSize:rear.scale.x,lane:[-4,0,4,0,-4,4][i]}
 })
 // Gulls work the road in three loose skeins; each takes station ahead again once the car has passed under it.
 const plume=new T.MeshBasicMaterial({color:0xf3e6d2})
 const gulls=[0,1,2].map(k=>{
   const flock=new T.Group()
   for(let j=0;j<5+k;j++){
     const x=(j-2)*1.7+.5*sin(j*3.1+k),z=abs(j-2)*1.5+.6*cos(j*1.7)
     for(const side of [-1,1]){
       box(flock,plume,x+side*.5,.17,z,1.05,.05,.3).rotation.set(0,side*.18,side*.34)
       box(flock,plume,x+side*1.32,.4,z+.1,.7,.04,.22).rotation.set(0,side*.4,side*.12)
     }
     box(flock,plume,x,0,z+.05,.16,.14,.6)
   }
   weld(flock)
   flock.traverse(o=>{o.castShadow=o.receiveShadow=false;o.frustumCulled=false})
   flock.name='Gulls';scene.add(flock)
   return flock
 })
 const ghost=named('Vector')
 {
   const film=new T.MeshBasicMaterial({color:0x64fdff,transparent:true,opacity:.19,depthWrite:false})
   motor(ghost,'coupe',kit,film,null,{plain:true})
   ghost.traverse(o=>{if(o.isMesh){o.material=film;o.castShadow=o.receiveShadow=false}})
   ghost.userData.ready=ghost.userData.tinted=true
 }
 // The rival drives the same coupe in midnight violet with rose twin stripes, rose lamps and its own wing.
 const rival=named('Rival')
 const rivalPaint=alloy(0x4b2fb0,.45,.28),rose=neon(0xff4fa8,1.5)
 const rivalTail=motor(rival,'coupe',kit,rivalPaint,rose,{twin:true,jets:true,rear:rose,glow:0xff4fa8}).rear
 wing(rival,kit,rivalPaint,1.02,1.86)
 const badge=mesh(rival,new T.ConeGeometry(.3,.62,4),neon(0xff4fa8,1.8),0,2.1,.2)
 badge.rotation.x=Math.PI
 const fx=sparks(scene,96,.46)
 const coarse=typeof matchMedia!=='undefined'&&matchMedia('(pointer: coarse)').matches
 const calm=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches
 if(coarse)sun.shadow.mapSize.set(512,512)
 // A cool light from behind the camera rims the car's tail against the low sun, and one travelling lamp
 // lets the next ring throw its colour on the road and the bodywork.
 const rim=new T.DirectionalLight(0xc48cff,1.5),gateLight=new T.PointLight(0xffa52d,0,18)
 scene.add(rim,rim.target,gateLight)
 const skyDay=new T.Color(0xffe6cb),groundDay=new T.Color(0x71506c),skyStorm=new T.Color(0x9cc4e8),groundStorm=new T.Color(0x16263f)
 const skyNight=new T.Color(0x8a9cff),groundNight=new T.Color(0x1a1c3a),sunDay=new T.Color(0xffdfb4),sunStorm=new T.Color(0xc4dcff)
 const rimDay=new T.Color(0xc48cff),rimStorm=new T.Color(0x6fe0ff),rimNight=new T.Color(0x6a8cff)
 const softMap=glow(new T.Group(),0xffffff,1,0,0,0).material.map
 // Spray: soft blue-white mist thrown up behind every wheel on the wet causeway.
 const spray=sparks(scene,200,1.25)
 spray.points.name='Spray';spray.points.material.map=softMap;spray.gravity=5.5
 // Hit and gate sparks are round embers, not square points.
 fx.points.material.map=softMap;fx.points.material.size=.7
 // Shock rings for gates, grazes, knocks and the finish.
 const hoopGeo=new T.TorusGeometry(1,.03,5,56)
 const hoops=Array.from({length:8},()=>{
   const m=mesh(scene,hoopGeo,new T.MeshBasicMaterial({transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false}),0,0,0)
   m.visible=false;m.frustumCulled=false
   return {m,life:0,span:1,from:1,to:1,peak:.95}
 })
 let hoopIndex=0
 // flat=true lays the ring on the road under the car; otherwise it stands across the lane like a gate.
 function hoop(at,color,from,to,seconds=.45,flat=false,lift=.9){
   const h=hoops[hoopIndex++%hoops.length]
   h.life=h.span=seconds;h.from=from;h.to=to
   h.m.position.copy(at).addScaledVector(normal,flat?.06:lift);h.m.quaternion.copy(car.quaternion)
   if(flat)h.m.rotateX(-Math.PI/2)
   h.peak=to>3&&seconds>.25?.24:.95
   h.m.material.color.setHex(color);h.m.material.opacity=h.peak;h.m.scale.setScalar(from);h.m.visible=true
 }
 // Speed lines ride with the car under turbo and after a graze.
 const RUSH=40,rushAt=new Float32Array(RUSH*6),rushSeed=new Float32Array(RUSH*3)
 for(let i=0;i<RUSH;i++){
   const a=i*2.399,r=2.3+3.4*((i*.618)%1)
   rushSeed[i*3]=r*cos(a);rushSeed[i*3+1]=.5+abs(r*sin(a))*.75;rushSeed[i*3+2]=(i*.3819)%1
 }
 const rushGeometry=new T.BufferGeometry()
 rushGeometry.setAttribute('position',new T.BufferAttribute(rushAt,3))
 const rush=new T.LineSegments(rushGeometry,new T.LineBasicMaterial({color:0xbff6ff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
 rush.name='Rush';rush.frustumCulled=false;rush.visible=false;scene.add(rush)
 // Rain falls in sheets at four depths, each a streaked veil that scrolls at its own speed and takes the fog.
 const veilPx=new Uint8Array(64*128*4)
 {
   let seed=977
   const rnd=()=>(seed=seed*16807%2147483647)/2147483647
   const col=new Float32Array(64)
   for(let x=0;x<64;x++)col[x]=rnd()**3
   for(let y=0;y<128;y++)for(let x=0;x<64;x++){
     const run=.5+.5*sin(y*.19+x*2.7+5*col[x]),gap=sin(y*.045+x*1.3)>-.2?1:.25
     veilPx.set([255,255,255,Math.round(255*min(1,col[x]*1.6)*run*gap)],4*(y*64+x))
   }
 }
 const sheets=[[9,.3,22,3.2],[20,.24,30,2.3],[42,.2,44,1.6],[80,.17,70,1.1]].map(([far,opacity,size,speed])=>{
   const map=new T.DataTexture(veilPx,64,128)
   map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=map.minFilter=T.LinearFilter;map.repeat.set(size/7,size/22);map.needsUpdate=true
   const m=mesh(scene,new T.PlaneGeometry(size*2.4,size),new T.MeshBasicMaterial({map,color:0xa9d2f0,transparent:true,opacity:0,depthWrite:false}),0,0,0)
   m.name='Rain sheet';m.visible=false;m.frustumCulled=false
   return {m,map,far,opacity,speed}
 })
 const scratch=V()
 const anim={lean:0,leanV:0,squat:0,squatV:0,jolt:0,launch:0,was:23,rivalLean:0,rivalU:-3.4,rivalRock:0,vis:0,mist:0}
 const flash=ring(scene,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}),4.6,.2,0,0,0)
 flash.name='Gate burst';flash.visible=false
 // Wind turbines stand over the basalt of the second stage.
 const turbines=[],pale=alloy(0xe9ddd0,.2,.5)
 for(let k=0;k<5;k++){
   const z=-(655+k*112),x=-88-13*sin(k*1.7)
   mesh(scene,new T.CylinderGeometry(.5,.95,36,8),pale,x,11,z)
   const hub=new T.Group()
   hub.position.set(x+1.2,29,z);scene.add(hub)
   mesh(hub,new T.SphereGeometry(.9,10,8),pale,0,0,0)
   for(let b=0;b<3;b++){
     const arm=new T.Group()
     arm.rotation.x=b*Math.PI*2/3;hub.add(arm)
     box(arm,pale,0,6.2,0,.22,11.6,.95)
   }
   turbines.push(hub)
 }
 // Channel buoys mark the dark half of the course.
 for(let d=1230;d<3080;d+=74){
   const side=(d/74|0)%2?1:-1
   glow(scene,side>0?0xffb45e:0x74e8ff,2.6,11*sin(d*.011)+(side>0?44:-27),-5.1,-d,.8)
 }
 // The finish moves with the length of each difficulty.
 const port=new T.Group()
 port.name='Harbor';scene.add(port)
 const beacon=new T.Group()
 {
   const steel=alloy(0x2a3142,.6,.4),lamps=neon(0xffc56e,1.7),white=neon(0xf4f1e6,.95),dark=alloy(0x10141f,.4,.6)
   const arch=new T.Group()
   for(const side of [-1,1])box(arch,steel,side*8.7,5,0,.7,10.6,.7)
   box(arch,steel,0,10.4,0,18.2,.9,.8)
   for(let k=0;k<12;k++)for(const row of [0,1])box(arch,(k+row)%2?white:dark,-8.25+k*1.5,8.6+row*.75,0,1.5,.75,.16)
   box(arch,lamps,0,11,0,16.5,.13,.3)
   weld(arch);port.add(arch)
   const hull=alloy(0x1c2a44,.3,.5),deck=alloy(0xe8e2d6,.1,.6),funnel=alloy(0xd8672e,.2,.5)
   const ferry=new T.Group()
   box(ferry,hull,0,0,0,9.4,3.4,30)
   box(ferry,deck,0,2.7,1,7.4,2.2,19)
   box(ferry,deck,0,4.7,-2,5.4,1.8,9)
   box(ferry,funnel,0,6.9,3,1.9,3.2,2.6)
   for(const side of [-1,1])box(ferry,lamps,side*3.74,2.9,1,.06,.55,16)
   weld(ferry)
   ferry.position.set(27,-4.4,-64);port.add(ferry)
   for(let k=0;k<5;k++)glow(port,0xffc56e,3.4,27,-.4,-76+k*6,.75)
   const tower=new T.Group()
   mesh(tower,new T.CylinderGeometry(1.6,2.6,27,14),deck,0,7.5,0)
   for(const y of [2,10,17])mesh(tower,new T.CylinderGeometry(2.25-y*.035,2.33-y*.035,2.4,14),funnel,0,y,0)
   mesh(tower,new T.CylinderGeometry(2.3,2.3,.4,14),steel,0,21.2,0)
   mesh(tower,new T.CylinderGeometry(1.15,1.15,2.2,10),lamps,0,22.5,0)
   mesh(tower,new T.ConeGeometry(1.7,1.6,10),steel,0,24.4,0)
   weld(tower)
   tower.position.set(-31,-6,-104);port.add(tower)
   const ray=new T.Mesh(new T.CylinderGeometry(.5,5.2,70,14,1,true),new T.MeshBasicMaterial({color:0xffe2a3,transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}))
   ray.rotation.z=Math.PI/2;ray.position.x=35
   beacon.add(ray);glow(beacon,0xffe2a3,9,0,0,0,.9)
   beacon.position.set(-31,16.5,-104);port.add(beacon)
 }
 const streaks=280,rain=new Float32Array(streaks*6),drops=new Float32Array(streaks*3)
 for(let i=0;i<streaks*3;i+=3){
   drops[i]=36*(((i*.6180339)%1)-.5);drops[i+1]=17*((i*.3819)%1);drops[i+2]=6-52*((i*.7548)%1)
 }
 const rainGeometry=new T.BufferGeometry()
 rainGeometry.setAttribute('position',new T.BufferAttribute(rain,3))
 {
   // Near drops are long and bright, far ones short and faint.
   const shade=new Float32Array(streaks*6)
   for(let i=0;i<streaks;i++)shade.fill(.22+.78*(1-(6-drops[i*3+2])/52)**2,i*6,i*6+6)
   rainGeometry.setAttribute('color',new T.BufferAttribute(shade,3))
 }
 const rainfall=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({color:0xd6ecff,vertexColors:true,transparent:true,opacity:0,depthWrite:false}))
 rainfall.name='Rain';rainfall.frustumCulled=false;rainfall.visible=false
 scene.add(rainfall)
 let best=[]
 let save
 const s={},r={},normal=V(),ahead=V(),tintA=new T.Color(),tintB=new T.Color()
 // Both arches follow the road normal, including the near-vertical magnetic lane.
 const gates=[]
 for(let sector=0;sector<splits.length;sector++)for(const high of [false,true]){
   const d=sector*stageLength+364,u=splits[sector][Number(high)]
   const frame=new T.Group()
   frame.name=high?'Gold gate':'Time gate'
   scene.add(frame)
   pose(frame,d,u)
   const paint=neon(high?0xffa52d:0x36fff4,2)
   ring(frame,paint,4.6,.115,0,0,0)
   ring(frame,paint,4.91,.035,0,0,0)
   // The bright inner hoop is the bullseye.
   ring(frame,paint,1.3,.03,0,0,0)
   for(let k=-3;k<=3;k++){
     const a=k*.41
     box(frame,paint,4.75*sin(a),4.75*cos(a),0,.29,.59,.18).rotation.z=-a
   }
   weld(frame)
   const guide=new T.Group()
   for(let j=1;j<=6;j++){
     const mark=new T.Group()
     pose(mark,d-j*15,u)
     for(const s of [-1,1])box(mark,paint,s*.51,.055,0,1.37,.045,.22).rotation.y=-s*.56
     guide.add(mark)
   }
   // Six chevrons lead into the centre of each opening.
   scene.add(guide)
   gates.push({frame,d,u,high,guide,sector})
 }
 let course,rule,total,gateCount,cleared,gatePoints,passed,difficulty
 let radio,clock,battery,bonus,pass,delay,notice,stage,acc,tape,finished
 let chain,chainTime,maxChain,flowPoints,crashes,bumps,overtakes,perfect,gold,cyan,oncoming,boosts,drafting,shake,kick,wind,burst
 const kindAt=d=>course[clamp(Math.floor(d/stageLength),0,course.length-1)]
 function say(text,seconds){notice=text;delay=seconds}
 function link(n=1){
   chain=min(5,chain+n);chainTime=4.5;maxChain=max(maxChain,chain)
   api.sound?.('combo',0,1+chain*.07)
 }
 function snap(){
   if(chain>1)api.sound?.('drop')
   chain=1;chainTime=0
 }
 function summon(){
   Object.assign(r,{on:true,done:false,d:s.d+(stage?46:24),u:-3.4,speed:rule.pace,cool:0,passed:-1})
   r.gap=r.d-s.d
 }
 function reset(){
   difficulty=modeIndex(api.mode);course=courses[difficulty];rule=rules[difficulty]
   total=course.length*stageLength;gateCount=course.length-1
   save='arcade.sunward.replay.v3.'+difficulty
   best=[]
   try{
     const stored=JSON.parse(localStorage.getItem(save))
     if(Array.isArray(stored)&&stored.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))best=stored
   }catch{}
   Object.assign(s,{speed:23,d:0,u:0,dx:0,lateral:0,yaw:0,boost:0,high:0,brake:0,grip:1,gust:0,draft:0})
   Object.assign(r,{on:false,done:false,d:0,u:-3.4,speed:0,cool:0,passed:-1,gap:0})
   exhaust.reset();fx.reset();spray.reset();spray.gravity=5.5
   Object.assign(anim,{lean:0,leanV:0,squat:0,squatV:0,jolt:0,launch:0,was:23,rivalLean:0,rivalU:-3.4,rivalRock:0,mist:0})
   for(const h of hoops){h.life=0;h.m.visible=false}
   for(const o of traffic)o.rock=o.hit=0
   ghost.visible=rival.visible=flash.visible=false
   passed=cleared=gatePoints=0
   clock=pass=delay=stage=bonus=radio=acc=0;battery=70;notice='';finished=false;tape=[]
   chain=1;chainTime=maxChain=flowPoints=crashes=bumps=overtakes=perfect=gold=cyan=oncoming=boosts=drafting=shake=kick=wind=0
   maxChain=1;burst=null
   traffic.forEach((o,i)=>{o.at=58+i*47;o.v=12+i;o.past=false;o.obj.visible=false})
   port.position.copy(surface(total,0))
   if(rule.rivalFrom===0)summon()
 }
 reset()
 function press(a){
   if(a==='alt'){radio=1-radio;api.sound?.('radio')}
   if(a==='action'&&!blocked(api,'boost',{active:s.boost>0,low:battery<30})){
     battery-=30;s.boost=1.52;boosts++;api.sound?.('boost')
     // Turbo: the tail squats, a blue ring punches out behind the nozzles and the exhaust spits.
     anim.launch=1
     hoop(car.position,0x7bf7ff,.4,2.2,.32,false,.5);hoop(car.position,0xffffff,.3,1.3,.22,false,.5)
     fx.emit(car.position,0x7bf7ff,12,5,1,.4)
   }
 }
 function pose(o,d,u){
   const p=surface(d,u),f=surface(d+1.28,u).sub(surface(d-1.33,u)).normalize()
   const side=surface(d,u+.97).sub(surface(d,u-.97)).normalize()
   normal.crossVectors(side,f).normalize()
   ahead.copy(f)
   // Align the wheelbase with the secant through both axles. The tyres
   // in Vector extend 2.5 mm below its local origin.
   o.position.copy(p).addScaledVector(normal,o===car||o===ghost||o===rival?rideHeight(d,u,normal):o.name==='Comet' ? .0078 : .13)
   o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f.clone().cross(normal),normal,f.clone().negate()))
 }
 // One fixed 60 Hz step of the whole race: car, checkpoint, fork, traffic and rival.
 function step(steer,brake){
   const oldD=s.d,oldU=s.u,offset=s.d%stageLength
   s.grip=course[stage]==='rain'?.5:1
   s.gust=wind=0
   if(course[stage]==='rain')for(const [from,to,direction] of gusts){
     if(offset>from-60&&offset<to)wind=direction
     if(offset>=from&&offset<to)s.gust=direction*(6+difficulty)
   }
   drive(s,steer,brake,1/60)
   const fraction=s.d<=total?1:(total-oldD)/(s.d-oldD)
   clock+=fraction/60
   if(fraction<1){s.u=T.MathUtils.lerp(oldU,s.u,fraction);s.d=total}
   if(tape.length<=Math.floor(clock*10))tape.push([+s.d.toFixed(2),+s.u.toFixed(2)])
   if(chain>1&&(chainTime-=1/60)<=0){chain=1;api.sound?.('drop')}
   const now=min(course.length-1,Math.floor(s.d/stageLength))
   if(now>stage){
     stage=now;bonus+=rule.extend;api.learn()
     const sprint=course[stage]==='harbor'
     battery=sprint?100:min(100,battery+30)
     api.sound?.(sprint?'rush':'section')
     say((sprint?'終點衝刺 · 電量全滿':'檢查點 · '+stageNames[course[stage]])+' · +'+rule.extend+' 秒',1.7)
     fx.emit(car.position,sprint?0xff6fb0:0xffd27a,22,7,4,.8)
     // Checkpoint: two rings, white inside the stage's colour, run out across the lanes from under the car.
     hoop(car.position,sprint?0xff6fb0:0xffd27a,1.2,9,.8,true);hoop(car.position,0xffffff,.8,5,.5,true)
     if(!r.on&&stage>=rule.rivalFrom){summon();notice+=' · 對手現身';api.sound?.('rival')}
   }
   if(cleared<gateCount&&s.d>=gates[cleared*2].d){
     // Interpolate exactly at the plane, not at the end of a slow render frame.
     const u=T.MathUtils.lerp(oldU,s.u,(gates[cleared*2].d-oldD)/(s.d-oldD))
     const gate=gates[2*cleared+Number(u>0)]
     cleared++
     const error=abs(u-gate.u)
     if(error<4.6){
       passed++
       if(gate.high){gold++;gatePoints+=350;battery=min(100,battery+40);notice='磁軌 +350 分 · 電量 +40'}
       else{cyan++;bonus+=4;notice='橋下 +4 秒'}
       const exact=error<1.3
       if(exact){
         perfect++;gatePoints+=150*chain;notice+=' · 正中 +'+150*chain
         link();api.sound?.('perfect')
       }
       api.sound?.(gate.high?'gold':'cyan',gate.high?.54:-.54)
       burst={gate,time:0}
       fx.emit(gate.frame.position,gate.high?0xffb23a:0x4dfff2,exact?30:14,exact?11:7,2,.7)
       // A bullseye rings twice: the hoop's own colour, then white from the centre.
       if(exact){hoop(gate.frame.position,0xffffff,1.3,6.4,.45,false,0);hoop(gate.frame.position,gate.high?0xffd27a:0xa8fff6,.4,3,.6,false,0)}
       anim.launch=max(anim.launch,.5)
     }else{
       notice='錯過光環 · '+(u>gate.u?'太靠右':'太靠左')
       api.sound?.('blocked')
     }
     delay=1.25
   }
   for(const [i,o] of traffic.entries()){
     o.at+=o.v/60
     const gap=o.at-s.d
     if(gap< -16||gap>340){
       o.at=s.d+(course[stage]==='coast'?218:266)+i*4
       o.v=kindAt(o.at)==='night'&&i%2===0?-(15+i):12+i
       o.past=false
       continue
     }
     if(o.past||abs(gap)>=3.4)continue
     const here=surface(s.d,s.u),dx=surface(o.at,o.lane).distanceTo(here)
     if(dx<2.15){
       s.speed=9;s.boost=0;bonus-=1.3;crashes++;shake=1;o.past=true
       say('擦撞　−1.3 s',.82);snap()
       api.sound?.('damage',Math.tanh(o.lane-s.u)*.68)
       fx.emit(here.add(V(0,.7,0)),0xffb061,26,9,3,.55)
       // The knock: a scrape ring on the asphalt, paint chips, and both cars thrown off line.
       hoop(car.position,0xff8a3a,.7,4.6,.3,true);hoop(car.position,0xffe0b0,.5,2.4,.2)
       fx.emit(here,0xff3418,10,5,5,.7)
       anim.jolt=1;o.hit=1
     }else if(gap<0&&dx<3.75){
       const head=o.v<0,points=(head?240:120)*chain
       pass++;oncoming+=Number(head);flowPoints+=points;battery=min(100,battery+26);kick=1;o.past=true
       link(head?2:1)
       say((head?'對向擦身':'擦身充電')+' +'+points+(chain>1?' · 連段 ×'+chain:''),.7)
       api.sound?.('pass',o.lane>s.u?.75:-.75)
       fx.emit(here.add(V(0,.6,0)),head?0xfff0c0:0x7bf7ff,10,6,1,.4)
       // A graze tears a ring of air between the two cars and rocks the one left behind.
       hoop(here,head?0xfff0c0:0x7bf7ff,.5,1.7,.24,false,.6);o.rock=1;anim.mist=1
     }
   }
   s.draft=0
   if(r.on&&!r.done&&s.d<total){
     const before=r.gap,sprint=kindAt(r.d)==='harbor',pace=rule.pace
     const target=sprint?(before>40?pace+1.5:before>0?pace+4:before> -30?pace+6:pace+8):
       before>50?pace-5:before>0?pace:before> -60?pace+2.5:pace+8
     r.speed+=(target-r.speed)*(1-Math.exp(-1.6/60))
     r.d+=r.speed/60
     let want=3.1*sin(r.d*.017)
     for(const o of traffic){
       const lead=o.at-r.d
       if(lead> -5&&lead<(o.v<0?72:30)&&abs(o.lane-want)<2.7)want=o.lane+(o.lane>0||!o.lane&&want<0?-4.2:4.2)
     }
     r.u+=(want-r.u)*(1-Math.exp(-2.4/60))
     r.cool-=1/60
     const gap=r.d-s.d,side=abs(r.u-s.u)
     if(abs(gap)<3.3&&side<1.9){
       if(r.cool<=0){
         r.cool=1.4;bumps++;shake=.8
         s.speed=min(s.speed,22);s.boost=0;s.dx+=(s.u<r.u?-9:9);r.speed+=3
         say('碰到對手 · 連段歸零',.9);snap()
         api.sound?.('rival',Math.tanh(r.u-s.u)*.6)
         fx.emit(surface(s.d,s.u).add(V(0,.7,0)),0xff6fb0,18,8,3,.5)
         hoop(car.position,0xff6fb0,.7,4.2,.3,true);anim.jolt=.7;anim.rivalRock=1
       }
     }else if(gap>3.3&&gap<20&&side<1.8){
       s.draft=5;drafting+=1/60;battery=min(100,battery+11/60)
     }
     // One overtake bonus per stage: letting the rival by again cannot be farmed.
     if(before>0&&gap<=0&&r.passed!==stage){
       const points=300*chain
       overtakes++;flowPoints+=points;r.passed=stage;kick=1
       link()
       say('超車 +'+points+(chain>1?' · 連段 ×'+chain:''),.9)
       api.sound?.('pass',r.u>s.u?.7:-.7)
       // Overtake: rose rings peel off the rival as it falls behind.
       hoop(rival.position,0xff6fb0,1,3.6,.4);hoop(car.position,0xffd27a,1.1,6,.5,true)
       anim.rivalRock=.6;anim.mist=1
     }else if(before<=0&&gap>0){
       say('對手超前',.8);api.sound?.('rival')
     }
     r.gap=gap
     if(r.d>=total){r.d=total;r.done=true;if(!rule.duel)say('對手先衝線',1)}
   }
 }
 // Only the cars throw shadows, and only they and the road take them: the rest of the scene is compiled
 // without the shadow lookup it would never use.
 {
   const taking=new Set(),done=new Set()
   scene.traverse(o=>{if(o.isMesh&&(o.castShadow||o.material.name==='asphalt'))taking.add(o.material)})
   scene.traverse(o=>{
     const m=o.material
     if(!o.isMesh||!m||!m.isMaterial||m.isShaderMaterial||m.isMeshBasicMaterial||taking.has(m)||done.has(m)||m.userData.unshadowed)return
     done.add(m);m.userData.unshadowed=true
     const paint=m.onBeforeCompile,key=m.customProgramCacheKey
     m.onBeforeCompile=function(shader,renderer){
       paint.call(this,shader,renderer)
       shader.fragmentShader='#undef USE_SHADOWMAP\n'+shader.fragmentShader;shader.vertexShader='#undef USE_SHADOWMAP\n'+shader.vertexShader
     }
     m.customProgramCacheKey=function(){return 'unshadowed:'+key.call(this)+paint.toString()}
     m.needsUpdate=true
   })
 }
 function update(dt,active,h){
   if(!active&&!finished)s.d=0
   if(active){
     acc+=dt
     const steer=axis(h)*(this.throttle||1),brake=h.has('down')
     // The tolerance keeps 30, 60 and 120 Hz displays on the same count of steps.
     while(acc>=1/60-1e-9&&s.d<total&&!(rule.duel&&r.done)){
       step(steer,brake)
       acc-=1/60;delay-=1/60
     }
   }
   const mood=kindAt(s.d),since=s.d-stage*stageLength
   const from=looks[course[max(0,stage-1)]],to=looks[mood],w=stage?smooth(since,0,110):1
   const mix=key=>from[key]+(to[key]-from[key])*w
   scene.fog.color.copy(tintA.setHex(from.fog).lerp(tintB.setHex(to.fog),w))
   scene.fog.density=mix('density')
   hemi.intensity=mix('hemi');sun.intensity=mix('sun')
   const night=weather.night.value=mix('night'),wet=weather.rain.value=mix('rain')
   // The painted sunset must not lie on wet steel and asphalt as brown: the storm takes most of it away.
   if(scene.environment)scene.environmentIntensity=1.32*(1-.72*night)*(1-.78*wet)
   headlight.intensity=night*150
   const vis=anim.vis+=dt,tick=min(dt,.05)
   // Sheet lightning: two quick pulses every few seconds of the rain stage, skipped for reduced motion.
   const strike=(clock*.21+.35)%1,bolt=weather.bolt.value=calm?0:wet*(max(0,1-strike*26)+.7*max(0,1-abs(strike-.075)*40))
   weather.clock.value=vis
   // Ambient follows the sky: peach over violet at sunset, steel over ink in the storm, moon-blue at night.
   hemi.color.copy(skyDay).lerp(skyNight,night*night).lerp(skyStorm,wet)
   hemi.groundColor.copy(groundDay).lerp(groundNight,night*night).lerp(groundStorm,wet)
   hemi.intensity+=.9*bolt
   // Behind the storm the sun is a dull ember: it must not lay a grey glare on the wet lanes.
   sun.intensity*=1-.62*wet
   sun.color.copy(sunDay).lerp(sunStorm,max(wet,smooth(night,.8,1)))
   rim.color.copy(rimDay).lerp(rimNight,night).lerp(rimStorm,wet);rim.intensity=1.9+.6*wet+2*bolt+1.2*smooth(abs(s.u),6.5,8.5)
   for(const gate of gates)gate.frame.visible=gate.guide.visible=gate.sector<gateCount&&gate.d-s.d<195&&gate.d>s.d-7
   let hazard=Infinity
   for(const [i,o] of traffic.entries()){
     const gap=o.at-s.d
     if(!o.past&&gap>0&&abs(o.lane-s.u)<2.2)hazard=min(hazard,gap/max(1,s.speed-o.v))
     o.obj.visible=gap> -12&&gap<215
     pose(o.obj,o.at,o.lane)
     if(o.v<0)o.obj.rotateY(Math.PI)
     // Traffic rides on soft springs, rocks in the wash of a close pass and is knocked askew by a hit.
     o.rock=max(0,o.rock-dt*1.8);o.hit=max(0,o.hit-dt*1.1)
     o.obj.rotateY(.7*o.hit*o.hit*sin(o.hit*7))
     o.obj.rotateZ(.012*sin(vis*6.3+i*2.1)+.2*o.rock*sin(vis*21)+.16*o.hit*sin(vis*27))
     o.obj.rotateX(.009*sin(vis*8.1+i*1.3)-.07*o.hit)
     weather.beams[i+1].set(o.lane,o.at+(o.v<0?-1.3:1.3)*-1,o.obj.visible?1:0,o.v<0?1:0)
     if(wet>.3&&o.obj.visible&&gap<90&&active)spray.emit(o.obj.position,0x2b4660,1,1.5,1.6,.5)
     o.rear.material.opacity=.5+.4*max(night,wet)
     // Far traffic is read by its lamps: they swell with distance so a car a long way up the road is a red pair, not a speck.
     const far=o.lampSize*(1+max(0,gap-12)*.016)
     o.rear.scale.setScalar(far);o.rear2.scale.setScalar(far)
     o.front.material.opacity=o.v<0?.95:.12+.5*night
   }
   const old=replaySample(best,clock)
   ghost.visible=!!(active&&old&&ghost.userData.ready&&abs(s.d-old[0])<80&&abs(old[0]-s.d)+abs(s.u-old[1])>2)
   if(ghost.visible)pose(ghost,...old)
   rival.visible=r.on&&abs(r.d-s.d)<230
   if(rival.visible){
     pose(rival,r.d,r.u)
     // The rival leans out of its lane changes and shudders when it is touched or passed.
     anim.rivalLean+=(clamp((r.u-anim.rivalU)/max(dt,.001)*.05,-.14,.14)-anim.rivalLean)*min(1,dt*7);anim.rivalU=r.u
     anim.rivalRock=max(0,anim.rivalRock-dt*1.7)
     rival.rotateZ(anim.rivalLean+.2*anim.rivalRock*sin(vis*23)+.01*sin(vis*7))
     rival.rotateX(.008*sin(vis*9))
     badge.rotation.y=clock*3;badge.position.y=2.1+.12*sin(clock*5)
     rivalTail.material.opacity=.45+.4*max(night,wet)+.3*anim.rivalRock
     if(wet>.3&&active)spray.emit(rival.position,0x2b4660,1,1.6,1.8,.5)
   }
   weather.beams[7].set(r.u,r.d-1.6,rival.visible?1.1:0,2)
   waterTime.value=clock
   sea.position.z=-s.d
   for(const g of track.children)g.visible=g.userData.d>s.d-140&&g.userData.d<s.d+260
   for(const [i,hub] of turbines.entries())hub.rotation.x=clock*(.9+i*.07)+i
   beacon.rotation.y=clock*.9
   plume.color.setScalar(1-.62*night-.25*wet)
   for(const lamp of weather.lamps)lamp.color.copy(lamp.userData.base).multiplyScalar(1+.9*wet)
   for(const [k,flock] of gulls.entries()){
     const n=Math.ceil((s.d+32-k*47)/141),at=n*141+k*47,side=(n+k)%2?1:-1
     flock.position.set(11*sin(at*.011)+side*(17+6*sin(n*1.3+k))+1.2*sin(clock*.5+k),12.5+3*sin(n*2.1+k*1.4)+.5*sin(clock*1.1+k),-at)
     flock.rotation.set(0,.5*sin(n+k),side*-.12)
     flock.scale.set(.4,.4*(.3+.9*sin(clock*(5.2+k*.7)+k)),.4)
   }
   pose(car,s.d,s.u)
   car.rotateY(s.yaw)
   // Body on springs: it rolls out of a turn a beat late and settles past level, squats under turbo,
   // dives on the brakes, and a knock sets it rocking. The wheels' line on the road never moves.
   const accel=clamp((s.speed-anim.was)/max(dt,.001),-60,40);anim.was=s.speed
   anim.leanV+=((clamp(s.lateral*.0085,-.13,.13)-anim.lean)*95-anim.leanV*8)*tick;anim.lean+=anim.leanV*tick
   anim.squatV+=((clamp(accel*.0022,-.075,.06)-.03*s.brake-anim.squat)*80-anim.squatV*7.5)*tick;anim.squat+=anim.squatV*tick
   anim.jolt=max(0,anim.jolt-dt*2.2);anim.launch=max(0,anim.launch-dt*2.4);anim.mist=max(0,anim.mist-dt*2.5)
   const idle=active?0:.006*sin(vis*33)
   car.rotateZ(anim.lean+idle+.14*anim.jolt*sin(vis*26));car.rotateX(anim.squat+.03*anim.launch-.05*anim.jolt*abs(sin(vis*19)))
   car.rotateY(.16*anim.jolt*sin(vis*17))
   car.scale.set(1+.05*anim.jolt-.03*anim.launch,1-.07*anim.jolt+.02*anim.launch+.006*sin(vis*2.6),1+.07*anim.launch)
   weather.beams[0].set(s.u,s.d-2.1,1+2.2*s.brake,0)
   rim.position.copy(car.position).addScaledVector(ahead,-16).addScaledVector(up,9).add(V(11,0,0));rim.target.position.copy(car.position)
   shadow.position.copy(surface(s.d,s.u)).addScaledVector(normal,.012)
   shadow.quaternion.copy(car.quaternion);shadow.rotateX(-Math.PI/2)
   const brake=active&&h.has('down')
   s.brake+=(Number(brake)-s.brake)*(1-Math.exp(-dt*12))
   spoiler.rotation.x=-.12-.43*s.brake
   tail.intensity=1.13+3.8*s.brake
   heroLamp.color.copy(heroLampBase).multiplyScalar(1+1.5*s.brake)
   heroGlow.rear.material.opacity=.35+.3*max(night,wet)+.35*s.brake
   heroGlow.front.material.opacity=.15+.6*night
   const flow=exhaust.update(active?dt:0,s,brake,normal)
   for(const fl of flames){
     // The core stretches with the throttle and flutters; the diamonds slide down the jet.
     const lick=flow*(1+.1*sin(vis*47+fl.side))
     // Off the throttle there is no burn to draw: a lone core and halo read as two discs on sticks.
     const lit=smooth(flow,.22,.5)
     fl.f.visible=lit>.01
     // At a cruise the shared jet is drawn out, so the car always trails a flame and never two bright dots.
     // Seen from the chase seat a long fat jet is looked down end on and reads as a disc: off the throttle it is kept slim and short.
     fl.jet.scale.set(.95+.55*flow,.95+.55*flow,1.5*(1+.7*(1-flow)))
     const len=.5+.6*lick
     const flick=.8+.2*sin(vis*61+fl.side*2)*sin(vis*23)
     fl.core.scale.set((.7+.5*flow)*flick,(.7+.5*flow)*flick,len)
     fl.halo.scale.setScalar(.08+.2*flow);fl.halo.material.opacity=.14*lit;fl.core.material.opacity=.26*lit*(.75+.25*sin(vis*83))
     for(const [k,dm] of fl.diamonds.entries()){
       const z=((k/3+vis*1.7)%1)
       dm.position.z=(.12+1.1*z)*len;dm.scale.setScalar((.34-.2*z)*(.5+flow));dm.material.opacity=(.35+.55*flow)*(1-z)*lit
     }
   }
   const portrait=camera.aspect<1
   // A low seat looking far ahead keeps the horizon near the middle of the frame, so sea and sky share it with the road.
   const eye=car.position.clone().addScaledVector(ahead,portrait?-7.6:-5.9).addScaledVector(normal,portrait?1.75:1.5).addScaledVector(up,portrait?2.3:1.2)
   if(!active&&!finished)eye.add(portrait?V(0,1,0):V(-4.4,.4,-1))
   shake=max(0,shake-dt*2.6);kick=max(0,kick-dt*2.2)
   if(shake)eye.add(V(.17*shake*sin(clock*71),.11*shake*cos(clock*93),0))
   camera.position.copy(eye)
   sun.position.copy(car.position).add(V(-19,23,-16));sun.target.position.copy(car.position)
   camera.up.copy(up).lerp(normal,.07).normalize()
   camera.fov=(portrait?74:61)+7*smooth(flow,.17,1)+2.4*kick;camera.updateProjectionMatrix()
   camera.lookAt(surface(s.d+(portrait?24:27),portrait?s.u:s.u*.7).add(V(0,portrait?-1.2:1.1,0)))
   if(!active&&portrait)camera.lookAt(car.position.clone().add(V(0,-2.4,-1)))
   fx.update(active?dt:0)
   // Wet road: both rear wheels throw a fan of spray that grows with speed and hangs in the air behind.
   if(wet>.3&&active&&s.speed>12){
     for(const side of [-1,1]){
       scratch.set(side*.92,.12,1.7).applyQuaternion(car.quaternion).add(car.position)
       spray.emit(scratch,0x4a7aa8,2,1.4+s.speed*.03,1.2+s.speed*.035,.55)
     }
   }
   spray.update(active||finished?dt:0)
   for(const h of hoops)if(h.life>0){
     h.life-=dt
     const k=1-max(0,h.life)/h.span
     h.m.scale.setScalar(h.from+(h.to-h.from)*(1-(1-k)*(1-k)));h.m.material.opacity=h.peak*(1-k*k)
     if(h.life<=0)h.m.visible=false
   }
   // Speed lines: drawn in the car's frame, streaming back past the lens while the turbo burns.
   const haste=max(smooth(s.boost,0,.5),anim.mist*.6)
   rush.visible=haste>.02
   if(rush.visible){
     const onWall=abs(s.u)>7.4
     rush.material.opacity=(onWall?.32:.55)*haste
     rush.position.copy(car.position);rush.quaternion.copy(car.quaternion)
     for(let i=0;i<RUSH;i++){
       const j=i*3,k=i*6,z=-34+((rushSeed[j+2]+vis*(2.2+rushSeed[j+2]))%1)*42
       rushAt[k]=rushAt[k+3]=rushSeed[j];rushAt[k+1]=rushAt[k+4]=rushSeed[j+1]
       rushAt[k+2]=z;rushAt[k+5]=onWall&&i%2?z:z+2.5+4*rushSeed[j+2]
     }
     rushGeometry.attributes.position.needsUpdate=true
   }
   // The ring the car is steering for lights the lanes in front of it, and flares as the car goes through.
   const lit=cleared<gateCount?gates[cleared*2+Number(s.u>0)]:burst?.gate
   if(lit&&lit.frame.visible){
     gateLight.position.copy(lit.frame.position);gateLight.color.setHex(lit.high?0xffa52d:0x36fff4)
     gateLight.intensity=(burst?140*(1-burst.time/.55):46)*smooth(lit.d-s.d,150,60)
   }else gateLight.intensity=0
   for(const gate of gates)if(gate.guide.visible){
     // Chevrons pulse in turn toward the ring.
     for(const [j,mark] of gate.guide.children.entries())mark.scale.setScalar(1+.3*max(0,sin(vis*7+j*1.05))**3)
   }
   for(const [k,sheet] of sheets.entries()){
     sheet.m.visible=wet>.02
     if(!sheet.m.visible)continue
     sheet.m.material.opacity=sheet.opacity*wet*(1+1.5*bolt)
     sheet.m.position.copy(camera.position).addScaledVector(scratch.copy(car.position).sub(camera.position).normalize(),sheet.far).addScaledVector(up,sheet.far*.12+2)
     sheet.m.quaternion.copy(camera.quaternion);sheet.m.rotateZ(-wind*.16-.05)
     sheet.map.offset.y=(vis*sheet.speed+k*.37)%1;sheet.map.offset.x=(k*.23+vis*wind*.05)%1
   }
   if(burst){
     burst.time+=active?dt:0
     const k=burst.time/.55
     flash.visible=k<1
     if(flash.visible){
       flash.position.copy(burst.gate.frame.position);flash.quaternion.copy(burst.gate.frame.quaternion)
       flash.scale.setScalar(1+1.5*k)
       flash.material.color.setHex(burst.gate.high?0xffb23a:0x4dfff2);flash.material.opacity=.24*(1-k)
     }else burst=null
   }
   rainfall.visible=wet>.02
   if(rainfall.visible){
     rainfall.material.opacity=.72*wet
     rainfall.position.copy(camera.position)
     const fall=(active?dt:0)*34,lean=wind*.5
     for(let i=0;i<streaks;i++){
       const j=i*3,k=i*6
       drops[j+1]-=fall;drops[j]+=lean*fall*.5
       if(drops[j+1]< -5)drops[j+1]+=22
       if(abs(drops[j])>18)drops[j]-=36*Math.sign(drops[j])
       rain[k]=drops[j];rain[k+1]=drops[j+1];rain[k+2]=drops[j+2]
       const long=.55+1.1*(1-(6-drops[j+2])/52)
       rain[k+3]=drops[j]-lean*.45*long;rain[k+4]=drops[j+1]+1.25*long;rain[k+5]=drops[j+2]+.7*long
     }
     rainGeometry.attributes.position.needsUpdate=true
   }
   if(!active)return
   const time=rule.start-clock+bonus,sprint=mood==='harbor'
   api.stats('門 '+passed+'/'+rule.need+'　電量 '+Math.floor(battery)+'　連段 ×'+chain+'　'+Math.max(0,Math.ceil(time))+'s')
   const next=cleared<gateCount?gates[cleared*2+Number(s.u>0)]:null,remaining=next?next.d-s.d:Infinity
   const hint=remaining<150?(next.high?'金環':'青環')+' · '+lineHint(next.u-s.u)+' '+Math.ceil(remaining)+' m':
     wind?'陣風向'+(wind>0?'右':'左')+'吹 · 往'+(wind>0?'左':'右')+'修':
     s.draft?'尾流充電 · 抓時機超車':
     remaining<280?'左青環 +4 秒　右金環 +350 分':
     sprint?(r.on&&!r.done?(r.gap>0?'對手領先 '+Math.ceil(r.gap)+' m · 渦輪追上':'領先 '+Math.ceil(-r.gap)+' m · 守到終點'):'終點前衝刺'):
     mood==='night'?'對向車燈靠兩側 · 走中線':
     radio?'FM 02 · MIRAGE':'FM 01 · CITRUS'
   api.suggest?.(hazard>=1.5&&battery>=30&&s.boost<=0&&!brake&&(sprint||remaining>175)?'action':'')
   api.cue(delay>0?notice:hazard<1.25?'前方有車，變線':hint,hazard<1.25||delay>0)
   const eliminated=passed+gateCount-cleared<rule.need,beaten=rule.duel&&r.done
   if(time<=0||s.d>=total||eliminated||beaten){
     finished=true
     const beatRival=r.on&&!r.done
     const won=s.d>=total&&passed>=rule.need&&time>=0&&!beaten
     if(won&&(!best.length||best.length>tape.length)){
       best=tape;try{localStorage.setItem(save,JSON.stringify(best))}catch{}
     }
     const duel=won&&beatRival?1200:0
     const score=Math.floor(gatePoints+s.d+s.high*90+flowPoints+duel+max(0,time)*60*Number(won))
     if(won){
       fx.emit(car.position,0xffd27a,40,12,6,1)
       // The closing frame: harbour rockets in three colours over the arch and gold rings off the car.
       const sky=car.position.clone().addScaledVector(ahead,26).addScaledVector(up,13)
       spray.gravity=3
       spray.emit(sky,0xff6fb0,34,9,2,1.6);spray.emit(sky.addScaledVector(up,-3).add(V(-9,0,0)),0x7bf7ff,30,8,2,1.6);spray.emit(sky.add(V(18,2,0)),0xffd27a,30,8,2,1.6)
       hoop(car.position,0xffd27a,2.2,6.5,.9);hoop(car.position,0xffffff,1.4,4,.7);hoop(car.position,0xff6fb0,1.6,9,.9,true)
       anim.launch=1
     }else{
       // Out of road or out of time: the car sags and one grey ring spreads on the asphalt.
       hoop(car.position,0x8fa3b8,.8,5,.8,true);anim.jolt=.5
     }
     api.finish(won?'抵達日落港':beaten?'對手先抵港':eliminated?'過門數不足':'錯過末班車',
       '通過 '+passed+' 道門 · '+(beaten?'留一格電量給最後的直線':eliminated?'沿地面箭頭提早回正':
         ('擦身 '+pass+' 次 · 最高連段 ×'+maxChain+(duel?' · 領先對手 +1200':''))),
       score,won,
       {acts:course.length,stage:stage+1,gates:passed,gold,cyan,perfect,pass,oncoming,maxChain,crashes,bumps,overtakes,
        beatRival,boosts,high:+s.high.toFixed(1),draft:+drafting.toFixed(1),time:+clock.toFixed(1),left:+max(0,time).toFixed(1)})
   }
 }
 return {portraits:[photoAnchor(car,.88,1.36)],reset,press,update,get intensity(){return radio},
  get ambience(){return {speed:s.speed/50,brake:s.brake>.25}},
  // Read-only snapshot for tests and replays.
  get state(){return {stage,kind:course[stage],total,chain,maxChain,battery,passed,cleared,d:s.d,u:s.u,speed:s.speed,grip:s.grip,gust:s.gust,draft:s.draft,
   rival:r.on,gap:r.on?r.gap:null,rivalDone:r.done,oncoming:traffic.filter(o=>o.v<0).length,time:rule.start-clock+bonus,crashes,bumps,pass}}}
}),{medals,feats})
