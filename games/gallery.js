import {wrapIndex} from '../arcade/inputs.js'
import {artifact} from '../arcade/artifact.js'
import {T} from './stage.js'
import {android} from './android.js'
import {fit} from './models.js'

const cast=[
  ['Mica','鈴狐','夜班信差','mica',0xff7831,.09,.23],
  ['Vex','紅眼蜂','封鎖區截擊者','mica',0xff3348,.06,.39],
  ['Tide','藍隼','以速度破防','tide',0x477aff,1.03,.13],
  ['Kiln','赤角','靠重擊壓制','tide',0xf44529,1.03,.12],
  ['Lyra','星羽','循節拍飛行','lyra',0xde54ff,.41,.75],
  ['Baton','音叉','球場共振器','echo',0x42ffcf,.22,.48],
  ['Winch','螳螂','慣性採礦艇','drift',0x6797ff,.26,.68],
  ['Pip','小潮','送燈水獺','tideway',0x3ff9a9,.66,.24],
  ['Vector','彗星','母帶運輸車','sunward',0xff5815,.34,.44],
  ['Sage','苔芽','晶簇園丁','bloom',0xdf9bff,.59,.24]
]

export function gallery(renderer,gameScene,theme){
  const panel=document.getElementById('gallery')
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.03,48)
  const byId=id=>document.getElementById(id)
  const surface=renderer.domElement
  const models=new Map()
  const key=new T.DirectionalLight(0xffead3,2.6),rim=new T.DirectionalLight(0xffffff,5)
  key.position.set(-3,4,4);rim.position.set(3,2,-4)
  scene.add(key,rim,new T.HemisphereLight(0xd4e6ff,0x594b67,1.6))
  let current={courier:0,orbit:2,rhythm:4,echo:5,prism:5,drift:6,tideway:7,sunward:8,bloom:9}[theme]??0,subject,yaw,tilt,zoom
  const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{accent:{value:rim.color},aspect:{value:1}},
    vertexShader:`varying vec2 v;
      void main(){v=position.xy;gl_Position=vec4(v,1.,1.);}`,
    fragmentShader:`varying vec2 v;
      uniform float aspect;
      uniform vec3 accent;
      void main(){
        vec2 p=v*vec2(aspect,1.);
        float r=length(p);
        float arc=1.-smoothstep(.0003,.0035,abs(r-.61));
        float halo=.18*exp(-4.*r*r)+.04*arc;
        vec3 bg=vec3(.002,.005,.013)+halo*(.26*accent+vec3(.048,.084,.14));
        gl_FragColor=vec4(bg,1.);
        #include <colorspace_fragment>
      }`
  }))
  backdrop.frustumCulled=false
  backdrop.renderOrder=-100
  scene.add(backdrop)
  function select(index){
    current=wrapIndex(index,cast.length)
    const [name,alias,role,reference,color,,pitch]=cast[current]
    if(subject)subject.visible=false
    if(!models.has(name)){
      let body
      if(name==='Tide'||name==='Kiln')body=android(scene,name==='Kiln')
      else if(current>=5)body=artifact(scene,name)
      else{
        body=new T.Group()
        scene.add(body)
        const parts={Mica:['Mica','MicaLeft','MicaRight'],Vex:['Vex'],Lyra:['Lyra','LyraPort','LyraStarboard','LyraCrown']}[name]
        for(const part of parts){
          const joint=new T.Group()
          body.add(joint);fit(joint,part)
        }
      }
      models.set(name,body)
    }
    subject=models.get(name)
    subject.visible=true
    yaw=name==='Lyra' ? .21 : -.48
    tilt=pitch;zoom=1
    rim.color.setHex(color)
    panel.style.setProperty('--glow','#'+rim.color.getHexString())
    byId('callsign').textContent=name.toUpperCase()
    byId('identity').textContent=String(current+1).padStart(2,'0')+' / 10　'+alias+'　·　'+role
    byId('sheet').href=reference+(current>=5?'.jpg':'.png')
    byId('sheet').textContent=current>=5?'查看遊戲實景':'查看角色設定圖'
  }
  byId('prevCast').onclick=()=>select(current-1)
  byId('nextCast').onclick=()=>select(current+1)
  const fingers=new Map()
  function gap(){
    const [a,b]=fingers.values()
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
  }
  surface.addEventListener('pointerdown',e=>{
    if(panel.hidden||fingers.size>=2)return
    surface.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  })
  surface.addEventListener('pointermove',e=>{
    const drag=fingers.get(e.pointerId)
    if(panel.hidden||!drag)return
    if(fingers.size===2){
      const before=gap()
      drag.x=e.clientX;drag.y=e.clientY
      zoom=T.MathUtils.clamp(zoom*before/gap(),.42,1.5)
      return
    }
    yaw-=(e.clientX-drag.x)*.01
    tilt=T.MathUtils.clamp(tilt+(e.clientY-drag.y)*.007,-1.2,1.45)
    drag.x=e.clientX;drag.y=e.clientY
  })
  surface.addEventListener('lostpointercapture',e=>fingers.delete(e.pointerId))
  surface.addEventListener('wheel',e=>{
    if(!panel.hidden)zoom=T.MathUtils.clamp(zoom+e.deltaY*.001,.42,1.5)
  })
  return {
    open(){panel.hidden=false;select(current);byId('closeCast').focus()},
    close(){panel.hidden=true;fingers.clear()},
    get visible(){return !panel.hidden},
    render(t){
      const [name,,,,,height]=cast[current]
      scene.environment=gameScene.environment
      scene.environmentIntensity=.84
      subject.userData.pose?.(t,0,-.82+.16*Math.sin(t*2),0)
      if(name==='Lyra'){
        subject.children[1].rotation.z=-.12*Math.sin(t*3)
        subject.children[2].rotation.z=.12*Math.sin(t*3)
        subject.children[3].rotation.y=t*.94
      }
      if(name==='Mica'||name==='Vex')subject.position.y=.025*Math.sin(t*3)
      camera.aspect=surface.clientWidth/surface.clientHeight
      backdrop.material.uniforms.aspect.value=camera.aspect
      const portrait=camera.aspect<1
      const radius=[.71,.74,1.25,1.22,1.94,1.25,.96,.86,1.45,.81][current]
      const width=[.59,.72,.79,.79,1.65,1.26,1.7,.64,2.1,.59][current]
      const distance=Math.max(radius*(portrait?5.1:4.2),width*3.5/camera.aspect)*zoom
      camera.position.setFromSphericalCoords(distance,Math.PI/2-tilt,yaw)
      camera.position.y+=height
      camera.lookAt(0,height,0)
      camera.updateProjectionMatrix()
      renderer.render(scene,camera)
    }
  }
}
