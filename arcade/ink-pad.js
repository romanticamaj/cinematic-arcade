import * as T from 'three'

// Paint only the control strip, on demand. HTML remains the touch and
// accessibility layer so pointer capture survives resize and simultaneous input.
export function inkPad(root){
 if(!root)return
 const scene=new T.Scene(),cam=new T.OrthographicCamera(0,1,1,0,0,2)
 cam.position.z=1
 const quad=new T.PlaneGeometry(1,1)
 let renderer,frame=0,width=0,height=0
 const pads=new Map()
 function make(){
   const mat=new T.ShaderMaterial({
     transparent:true,depthWrite:false,depthTest:false,
     uniforms:{extent:{value:new T.Vector2()},styleId:{value:0},held:{value:0},guided:{value:0},vertical:{value:0},angle:{value:0}},
     vertexShader:`varying vec2 p;
     void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     fragmentShader:`varying vec2 p;
     uniform vec2 extent;
     uniform float styleId,held,guided,vertical,angle;
     float line(float d,float w){return 1.-smoothstep(w,w+.85,abs(d));}
     void main(){
       vec2 x=p*extent;
       float grain=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))))-.5;
       float tooth=.49*sin(x.y*.67+x.x*.47)+grain*.85;
       float r=min(extent.x,extent.y)*.5;
       float d=length(x)-r+2.;
       if(styleId==3.||styleId==4.){
         vec2 q=abs(x)-extent*.5+vec2(10.);
         d=length(max(q,0.))+min(max(q.x,q.y),0.)-8.;
       }
       d+=tooth*.61;
       vec3 cream=vec3(1.,.89,.67),navy=vec3(.074,.16,.213);
       vec3 tone=styleId==2.?vec3(.12,.46,.48):styleId==5.?vec3(.75,.277,.165):navy;
       vec3 c=mix(tone,vec3(.86,.48,.17),held*.85);
       c+=.087*grain+.063*tooth+.083*p.y;
       c=mix(c,cream,line(d+1.,.48)*.84);
       c=mix(c,cream,line(d+4.,.25)*.32);
       if(styleId==1.){
         float a=atan(x.y,x.x);
         float tick=step(.93,cos(a*32.))*step(-14.,d);
         vec2 arrow=vec2(abs(x.x)-r*.69,x.y);
         float mark=line(arrow.x+abs(arrow.y)-3.,1.)*step(abs(arrow.y),6.);
         if(vertical>.5){
           vec2 lift=vec2(abs(x.y)-r*.69,x.x);
           mark=max(mark,line(lift.x+abs(lift.y)-3.,1.)*step(abs(lift.y),6.));
         }
         c=mix(c,cream,max(tick*.64,mark));
         c=mix(c,cream,.25*line(d+r*.41,.46));
       }
       if(styleId==2.)c=mix(c,cream,.48*line(d+7.,.6)*step(.1,p.y-p.x));
       if(styleId==3.){
         vec2 u=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*x;
         c=mix(c,cream,line(u.x+abs(u.y)*.84-3.,1.45)*step(abs(u.y),7.));
       }
       if(guided>.5&&held<.5){
         vec3 mint=vec3(.51,1.,.90);
         c=mix(c,vec3(.012,.30,.32),.72);
         c=mix(c,mint,max(line(d+1.5,1.35),line(d+5.,.58)));
       }
       gl_FragColor=vec4(c,(1.-smoothstep(-.65,.3,d))*(styleId==1.?.75:.92));
     }`
   })
   const panel=new T.Mesh(quad,mat)
   scene.add(panel)
   return panel
 }
 function redraw(){
   frame=0
   const rect=root.getBoundingClientRect()
   if(!rect.width||!rect.height)return
   if(!renderer){
     renderer=new T.WebGLRenderer({alpha:true,antialias:false})
     renderer.setPixelRatio(Math.min(2,devicePixelRatio))
     const canvas=renderer.domElement
     canvas.className='inkpad'
     canvas.setAttribute('aria-hidden','true')
     root.prepend(canvas)
     root.classList.add('printed')
   }
   if(rect.width!==width||rect.height!==height){
     width=rect.width;height=rect.height
     renderer.setSize(width,height,false)
     cam.right=width;cam.top=height;cam.updateProjectionMatrix()
   }
   for(const panel of pads.values())panel.visible=false
   for(const el of root.querySelectorAll('#controls .stick,#controls .stick span,#joystick,.stick-thumb,button')){
     const b=el.getBoundingClientRect()
     if(!b.width)continue
     if(!pads.has(el))pads.set(el,make())
     const obj=pads.get(el),u=obj.material.uniforms
     obj.visible=true
     obj.position.set(b.left-rect.left+b.width/2,rect.bottom-b.bottom+b.height/2,0)
     obj.scale.set(b.width,b.height,1)
     u.extent.value.set(b.width,b.height)
     u.styleId.value=el.matches('.stick,#joystick')?1:el.matches('span')?2:el.closest('.cross')?3:el.closest('.rhythm')?4:el.matches('[data-letter=A],#touch-fire')?5:0
     u.held.value=el.matches('[data-held],[aria-pressed=true]')?1:0
     u.vertical.value=el.matches('#joystick,[data-vertical]')?1:0
     u.guided.value=el.hasAttribute('data-guide')?1:0
     u.angle.value=({left:Math.PI,up:Math.PI/2,down:-Math.PI/2})[el.dataset.key]||0
     obj.renderOrder=u.styleId.value===2?1:0
   }
   renderer.render(scene,cam)
 }
 function invalidate(){if(!frame)frame=requestAnimationFrame(redraw)}
 // Repaint on the resize notification itself. Waiting for another RAF can leave
 // the previous orientation's buttons underneath already-moved touch targets.
 new ResizeObserver(()=>{
   if(frame)cancelAnimationFrame(frame)
   redraw()
 }).observe(root)
 new MutationObserver(invalidate).observe(root,{subtree:true,attributes:true,attributeFilter:['style','data-held','data-guide','aria-pressed','hidden','data-active','data-hand','data-size']})
 window.addEventListener('resize',invalidate)
 invalidate()
}
