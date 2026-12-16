import * as T from 'three'
import {brush} from './brush.js'

// Linear light until the very last pass. A small mip pyramid carries highlights
// over a much wider area than the source, without ten full-screen blur passes.
export function lens(renderer){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const type=hdr?T.HalfFloatType:T.UnsignedByteType
 const gl=renderer.getContext()
 const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)
 const mobile=matchMedia('(pointer:coarse)').matches
 const target=new T.WebGLRenderTarget(4,4,{type,samples:mobile||!hdr||!samples?.length?0:Math.min(2,samples[0])})
 const flare=new T.WebGLRenderTarget(4,4,{type,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const scene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const size=new T.Vector2()
 function shader(code){return new T.ShaderMaterial({
  depthTest:false,depthWrite:false,uniforms:{frame:{value:target.texture},bloom:{value:flare.texture},pixel:{value:new T.Vector2()}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform sampler2D frame,bloom;uniform vec2 pixel;varying vec2 v;\n'+code
 })}
 const extract=shader(`
 vec3 hot(vec2 uv){
   vec3 c=texture2D(frame,uv).rgb;
   return min(c,vec3(6.))*smoothstep(.72,1.65,max(c.r,max(c.g,c.b)));
 }
 void main(){
   vec2 p=pixel;
   gl_FragColor=vec4((hot(v+p)+hot(v-p)+hot(v+vec2(p.x,-p.y))+hot(v+vec2(-p.x,p.y)))*.25,1.);
 }`)
 const finish=shader(`
 vec3 blur(float level){
   vec2 d=pixel*exp2(level)*2.;
   return .25*(textureLod(bloom,v+d,level).rgb+textureLod(bloom,v-d,level).rgb+
     textureLod(bloom,v+vec2(d.x,-d.y),level).rgb+textureLod(bloom,v+vec2(-d.x,d.y),level).rgb);
 }
 void main(){
   vec3 c=texture2D(frame,v).rgb;
   vec3 halo=.044*blur(.5)+.061*blur(2.)+.085*blur(3.6);
   vec2 center=v-.5;
   c=(c+halo)*(1.04-.64*dot(center,center));
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   // A light keyline and a two-scale ink grain. Compute luminance in
   // linear light so the etched edge survives both night and bright skies.
   vec3 weights=vec3(.2126,.7152,.0722);
   float l=dot(c,weights);
   float sx=dot(texture2D(frame,v+vec2(pixel.x,0.)).rgb-texture2D(frame,v-vec2(pixel.x,0.)).rgb,weights);
   float sy=dot(texture2D(frame,v+vec2(0.,pixel.y)).rgb-texture2D(frame,v-vec2(0.,pixel.y)).rgb,weights);
   float rim=smoothstep(.14,.85,length(vec2(sx,sy))/(l+.19));
   vec3 pigment=gl_FragColor.rgb;
   float value=dot(pigment,weights);
   pigment=mix(vec3(value),pigment,1.13);
   vec3 shadow=vec3(.064,.105,.177);
   pigment=mix(shadow,pigment,.78+.22*smoothstep(.07,.56,value));
   pigment*=mix(vec3(.94,1.,1.04),vec3(1.055,1.,.92),smoothstep(.23,.86,value));
   float dry=fract(52.982*fract(dot(floor(vec2(gl_FragCoord.x*.24,gl_FragCoord.y-gl_FragCoord.x*.32)),vec2(.06711,.005837))));
   pigment=mix(pigment,shadow,(.57+.23*dry)*rim*(1.-smoothstep(.32,.94,value)));
   pigment=mix(pigment,vec3(.99,.91,.74),.047+value*.035);
   pigment+=.056*(dry-.5);
   float block=fract(52.982*fract(dot(floor(gl_FragCoord.xy/2.),vec2(.06711,.005837))));
   float n=fract(52.982*fract(dot(gl_FragCoord.xy, vec2(.06711,.005837))));
   gl_FragColor.rgb=clamp((pigment-.42)*1.03+.42+(n-.5)*.042+(block-.5)*.026,0.,1.);
 }`)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),extract)
 quad.frustumCulled=false;scene.add(quad)
 return (world,camera)=>{
   brush(world)
   renderer.getDrawingBufferSize(size)
   if(!size.x||!size.y)return
   const factor=Math.min(1,Math.sqrt((mobile?1050000:2400000)/(size.x*size.y)))
   const w=Math.ceil(size.x*factor),h=Math.ceil(size.y*factor)
   target.setSize(w,h);flare.setSize(Math.ceil(w/4),Math.ceil(h/4))
   for(const m of [extract,finish])m.uniforms.pixel.value.set(1/w,1/h)
   renderer.setRenderTarget(target);renderer.render(world,camera)
   quad.material=extract;renderer.setRenderTarget(flare);renderer.render(scene,ortho)
   quad.material=finish;renderer.setRenderTarget(null);renderer.render(scene,ortho)
 }
}
