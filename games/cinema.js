import {T, mesh} from './stage.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Batch rigid pieces once, keeping animated joints and lights independent.
export function weld(group) {
  const groups = new Map()
  for (const piece of [...group.children]) {
    if (!piece.isMesh || piece.isReflector) continue
    const geometry = piece.geometry.index ? piece.geometry.toNonIndexed() : piece.geometry.clone()
    piece.updateMatrix()
    geometry.applyMatrix4(piece.matrix)
    if (!groups.has(piece.material)) groups.set(piece.material, [])
    groups.get(piece.material).push(geometry)
    group.remove(piece)
  }
  for (const [surface, shapes] of groups) {
    const combined = mesh(group, mergeGeometries(shapes), surface, 0,0,0)
    combined.castShadow = combined.receiveShadow = true
    for(const shape of shapes) shape.dispose()
  }
}

export function alloy(color,metalness=.82,roughness=.26) {
  return new T.MeshStandardMaterial({color, metalness, roughness})
}
export function neon(color, intensity=2) {
  return new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(intensity)})
}
let radial
export function glow(parent,color,size,x,y,z,opacity=.65){
  if(!radial){
    const pixels = new Uint8Array(64*64*4)
    for(let i=0;i<4096;i++){
      const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
      pixels.set([255,255,255,Math.round(255*Math.max(0,1-r)**3)],4*i)
    }
    radial=new T.DataTexture(pixels,64,64)
    radial.magFilter=T.LinearFilter
    radial.needsUpdate=true
  }
  const sprite=new T.Sprite(new T.SpriteMaterial({map:radial,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false}))
  sprite.scale.setScalar(size)
  sprite.position.set(x,y,z)
  parent.add(sprite)
  return sprite
}
export function wetFloor(scene,geometry,tint,y,z=0){
  // The reflection camera is browser-only. Headless rule tests use the same plane.
  if(typeof window==='undefined') return
  const shader=Reflector.ReflectorShader
  const floor=new Reflector(geometry,{
    textureWidth:innerWidth<800?448:768,textureHeight:448,multisample:0,clipBias:.002,color:tint,
    shader:{...shader, fragmentShader:shader.fragmentShader
      .replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
        vec2 p=vUv.xy/vUv.w;
        float grain=fract(sin(dot(floor(p*vec2(480.,1024.)),vec2(12.9898,78.233)))*43758.5453);
        p.y+=.0018*(grain-.5);
        vec4 base=texture2D(tDiffuse,p);
      `).replace('blendOverlay( base.rgb, color )','color*(.75+.3*grain)+base.rgb*(.135+.075*grain)')}
  })
  floor.rotation.x=-Math.PI/2
  floor.position.set(0,y,z)
  scene.add(floor)
}

export function atmosphere(scene,theme,plate){
  const night=theme==='courier', red=theme==='orbit'
  // The three horizons share one atlas. Mirror each end behind the player.
  const atlas=typeof window==='undefined'?null:new T.TextureLoader().load(plate?'gouache/'+plate+'.webp':'horizons.png')
  if(atlas){
    atlas.colorSpace=T.SRGBColorSpace
    atlas.minFilter=T.LinearFilter
    atlas.generateMipmaps=false
  }
  const sky=new T.Mesh(new T.SphereGeometry(88,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{atlas:{value:atlas},skyGain:{value:plate==='drift' ? .63 : plate ? .91 : 1},row:{value:night?2:red?1:0},offset:{value:plate?({bloom:.94,tideway:.91,prism:.59,echo:.5,drift:.56,cloudline:.68,'night-shift':.93,'redline-orbit':.64}[plate]):0}},
    vertexShader:`varying vec3 ray;
      void main(){ ray=position; gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.); }`,
    fragmentShader:`varying vec3 ray;
      uniform sampler2D atlas;
      uniform float row,offset,skyGain;
      void main(){
        vec3 d=normalize(ray);
        float yaw=atan(d.x,-d.z)/3.14159265;
        float u=1.-abs(mod(.61+yaw,2.)-1.);
        float h=asin(clamp(d.y,-1.,1.));
        float v=row>1.5?.78+.76*h:row<.5?.57+.68*h:.53+.85*h;
        vec3 col=texture2D(atlas,vec2(u,(row+clamp(v,.012,.988))/3.)).rgb;
        if(offset>0.)col=texture2D(atlas,vec2(1.-abs(mod(.5+yaw*1.57,2.)-1.),1.-abs(mod(offset+h*.72,2.)-1.))).rgb;else col*=smoothstep(-.49,.11,v)*(1.-.72*smoothstep(.9,1.63,v));
        gl_FragColor=vec4(col*skyGain,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.frustumCulled=false
  sky.renderOrder=-100
  scene.add(sky)
  if(typeof window!=='undefined'){
    new T.TextureLoader().load(plate?'gouache/'+plate+'.webp':theme+'.png',texture=>{
      texture.colorSpace=T.SRGBColorSpace
      texture.mapping=T.EquirectangularReflectionMapping
      scene.environment=texture
      scene.environmentIntensity=1.55
    })
  }
  const key=new T.DirectionalLight(night?0xbbecff:0xffdab5,3.8)
  key.position.set(-5,8,4)
  key.castShadow=true
  Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.1,far:30})
  key.shadow.mapSize.set(1024,1024)
  key.shadow.normalBias=.016
  scene.add(key,new T.HemisphereLight(0xbddcff,night?0x286277:red?0xfa5535:0xffafa1,1.15))
  const back=new T.DirectionalLight(night?0xb2fcff:red?0xffcf76:0xffeca5,4)
  back.position.set(4,2,-6)
  scene.add(back)
}

// A shallow wind-driven cloud bank. Integrate density and its change along
// the sunlight direction separately so the same field can catch a warm rim.
export function cloudBank(scene, warm=false){
 if(typeof window==='undefined')return
 const n=48, voxels=new Uint8Array(n*n*n)
 let seed=268
 for(let i=0;i<voxels.length;i++){
   seed=(16807*seed)%2147483647
   voxels[i]=seed%256
 }
 const field=new T.Data3DTexture(voxels,n,n,n)
 field.format=T.RedFormat
 field.wrapS=field.wrapT=field.wrapR=T.RepeatWrapping
 field.minFilter=field.magFilter=T.LinearFilter;field.needsUpdate=true
 const time={value:0}
 const clouds=mesh(scene,new T.PlaneGeometry(1.5,.53),new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{field:{value:field},time,warm:{value:warm}},
   vertexShader:`varying vec2 q;
     void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 q;
    uniform highp sampler3D field;
    uniform float time;uniform bool warm;
    float f(vec3 p){
      return texture(field,p).r*.64+texture(field,p*2.73).r*.25+texture(field,p*6.71).r*.11;
    }
    void main(){
      vec3 p=vec3(q.x*.45+.002*time,q.y*.66,time*.0007);
      vec3 light=normalize(vec3(.58,.42,-.5));
      float trans=1.;vec3 color=vec3(0.);
      vec3 tint=warm?vec3(1.8,.69,.31):vec3(1.38,.71,.63);
      float envelope=1.-smoothstep(.02,.25,abs(q.y));
      for(int i=0;i<7;i++){
        p.z+=.008;
        float a=f(p),density=max(0.,a-.49)*envelope;
        float rim=max(0.,a-f(p+light*.012));
        float fog=1.-exp(-density*2.);
        color+=trans*fog*(vec3(.15,.13,.24)+tint*(.22+rim*3.));
        trans*=1.-fog;
      }
      gl_FragColor=vec4(color/max(.001,1.-trans),(1.-trans)*(warm?.115:.32));
      #include <colorspace_fragment>
    }`
 }),0,0,0)
 clouds.frustumCulled=false
 clouds.renderOrder=-90
 clouds.onBeforeRender=(renderer,s,camera)=>{
   time.value=performance.now()*.001
   const d=warm?172:60
   clouds.scale.set(d*2.5,d,1)
   clouds.position.copy(camera.position)
   clouds.position.y+=(warm?.31:-.13)*d
   clouds.position.z-=d
   clouds.updateMatrixWorld()
 }
}
