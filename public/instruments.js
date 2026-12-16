import * as T from 'three'
import canopy from './cockpit.png'

// The cockpit art sits between the world and the instruments. Draw all
// gauge strokes, markers and translucent plates in one orthographic pass.
export function instruments(glass){
  const renderer=new T.WebGLRenderer({canvas:glass,alpha:true,antialias:true,depth:false})
  renderer.setClearColor(0,0)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(0,1,0,1,.1,4)
  camera.position.z=1
  const geo=new T.BufferGeometry(),color=new T.Color()
  const position=new T.BufferAttribute(new Float32Array(1024*3),3).setUsage(T.DynamicDrawUsage)
  const pigment=new T.BufferAttribute(new Float32Array(1024*4),4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',position)
  geo.setAttribute('color',pigment)
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({
    vertexColors:true,depthTest:false,depthWrite:false,transparent:true,side:T.DoubleSide
  }))
  mesh.material.forceSinglePass=true
  mesh.frustumCulled=false
  scene.add(mesh)
  // Keep the cockpit anchored to the lower edge in either orientation.
  const seat=document.querySelector('#seat')
  const viewport=new T.Vector2(1,1)
  const panel=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms:{plate:{value:new T.TextureLoader().load(canopy)},viewport:{value:viewport}},
    transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`,
    fragmentShader:`varying vec2 v;
      uniform sampler2D plate;
      uniform vec2 viewport;
      void main(){
        vec2 size=vec2(textureSize(plate,0));
        vec2 ratio=viewport/size;
        vec2 uv=(v-vec2(.5,0.))*ratio/max(ratio.x,ratio.y)+vec2(.5,0.);
        vec4 sampleInk=texture2D(plate,uv);
        if(sampleInk.a<.015)discard;
        vec3 c=sampleInk.rgb;
        float value=dot(c,vec3(.21,.72,.07));
        float dry=fract(52.982*fract(dot(floor(vec2(gl_FragCoord.x*.21,gl_FragCoord.y-gl_FragCoord.x*.32)),vec2(.06711,.005837))))-.5;
        vec3 wash=mix(vec3(.052,.109,.174),vec3(.99,.84,.63),value);
        vec3 pigment=mix(c,wash,.44);
        pigment=mix(pigment,floor(pigment*9.+.5+dry*.4)/9.,.45);
        pigment+=.068*dry;
        gl_FragColor=vec4(pigment,sampleInk.a);
      }`
  }))
  panel.frustumCulled=false
  panel.renderOrder=-1
  scene.add(panel)
  const labels=[]
  let count=0,used=0
  function resize(w,h){
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
    renderer.setSize(w,h,false)
    viewport.set(w,h)
    camera.right=w;camera.bottom=h;camera.updateProjectionMatrix()
  }
  function vertex(x,y,alpha){
    position.setXYZ(count,x,y,0)
    pigment.setXYZW(count++,color.r,color.g,color.b,alpha)
  }
  function line(x,y,a,b,c,width,alpha=1){
    const dx=a-x,dy=b-y,length=Math.hypot(dx,dy)
    if(length<.01)return
    color.set(c)
    const u=-dy*width/(2*length),v=dx*width/(2*length)
    vertex(x-u,y-v,alpha);vertex(x+u,y+v,alpha);vertex(a+u,b+v,alpha)
    vertex(x-u,y-v,alpha);vertex(a+u,b+v,alpha);vertex(a-u,b-v,alpha)
  }
  function rect(x,y,w,h,c,alpha=1){
    line(x,y+h/2,x+w,y+h/2,c,h,alpha)
  }
  function text(value,x,y,tint,size){
    if(!labels[used]){
      const label=document.createElement('span')
      label.className='flight-reading'
      glass.after(label)
      labels.push(label)
    }
    const label=labels[used++]
    label.hidden=false
    if(label.textContent!==value)label.textContent=value
    label.style.color=tint
    label.style.fontSize=size+'px'
    label.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-88%)'
  }
  function flush(){
    for(let i=used;i<labels.length;i++)labels[i].hidden=true
    panel.visible=!seat.hidden
    geo.setDrawRange(0,count)
    position.needsUpdate=pigment.needsUpdate=true
    renderer.render(scene,camera)
    count=used=0
  }
  return {resize,line,rect,text,flush}
}
