import * as T from 'three'

// A tile of dry brush strokes. Mipmaps soften marks on distant objects.
function makePaper(){
 const side=256,data=new Uint8Array(side*side)
 let seed=8109
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 data.fill(128)
 for(let i=0;i<3600;i++){
   const x=rand()*side,y=rand()*side,w=3+rand()*35,h=1+rand()*4
   const ink=(rand()-.5)*135
   for(let j=0;j<w;j++)for(let k=0;k<h;k++){
     const index=((Math.floor(y+k+j*.28+Math.sin(j*.14))&255)<<8)+(Math.floor(x+j)&255)
     const a=Math.sin(j/w*Math.PI)*(.31+rand()*.64)
     data[index]=data[index]*(1-a)+(128+ink)*a
   }
 }
 const paper=new T.DataTexture(data,side,side,T.RedFormat)
 paper.wrapS=paper.wrapT=T.RepeatWrapping
 paper.generateMipmaps=true
 paper.minFilter=T.LinearMipmapLinearFilter
 paper.magFilter=T.LinearFilter
 paper.needsUpdate=true
 return paper
}
const paper=makePaper(),painted=new WeakSet()
function paint(material){
 if(!material?.isMeshStandardMaterial||painted.has(material))return
 painted.add(material)
 const original=material.onBeforeCompile
 const key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-gouache'
 material.roughness=Math.max(.58,material.roughness)
 material.metalness=Math.min(.34,material.metalness)
 material.onBeforeCompile=function(program,renderer){
   original.call(this,program,renderer)
   program.uniforms.fibres={value:paper}
   program.vertexShader='varying vec3 localPaper;\n'+program.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nlocalPaper=position;')
   program.fragmentShader='uniform sampler2D fibres;varying vec3 localPaper;\n'+program.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 brushUV=vec2(localPaper.x+.47*localPaper.z,localPaper.y-.68*localPaper.z);
     float scuff=texture2D(fibres,brushUV*.88).r-.5;
     float wash=texture2D(fibres,brushUV.yx*.19).r-.5;
     float inkLight=dot(outgoingLight,vec3(.21,.72,.07));
     float bands=sqrt(max(inkLight,0.))*5.+wash*.55+scuff*.34;
     float stepped=floor(bands)+smoothstep(.36,.68,fract(bands));
     float pigment=max(.0,stepped*.2);
     outgoingLight*=mix(1.,(pigment*pigment+.024)/(inkLight+.024),.57);
     outgoingLight*=1.+scuff*.40+wash*.23;
     float facing=abs(dot(normal,normalize(vViewPosition)));
     outgoingLight=mix(vec3(.012,.022,.046),outgoingLight,.28+.72*smoothstep(.02,.29,facing+scuff*.11));
     #include <opaque_fragment>`)
 }
 material.needsUpdate=true
}
export function brush(world){
 world.traverseVisible(obj=>{
   if(!obj.isMesh)return
   if(Array.isArray(obj.material))obj.material.forEach(paint)
   else paint(obj.material)
 })
}
