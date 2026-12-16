import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {brush} from './games/brush.js'
import * as T from 'three'

test('No pictographic emoji in authored interface strings or character references',()=>{
 for(const folder of ['games','arcade','public']){
  for(const name of readdirSync(folder)){
   if(!/\.(js|html|css)$/.test(name)||name==='flight.js')continue
   const input=readFileSync(folder+'/'+name,'utf8').replace(/&#(x[\da-f]+|\d+);/gi,(_,n)=>String.fromCodePoint(Number(n.startsWith('x')?'0'+n:n)))
   assert.doesNotMatch(input,/[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u20E3]/u,folder+'/'+name)
  }
 }
})

test('The brush covers late-loaded models once, preserving existing shader hooks',()=>{
 const world=new T.Scene()
 brush(world)
 let called=0
 const mat=new T.MeshStandardMaterial({metalness:1,roughness:0})
 mat.onBeforeCompile=()=>{called++}
 world.add(new T.Mesh(new T.BoxGeometry(),mat))
 brush(world)
 const version=mat.version
 brush(world)
 assert.equal(version,mat.version)
 const program={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader}
 mat.onBeforeCompile(program)
 assert.equal(called,1)
 assert.ok(program.uniforms.fibres.value.isDataTexture)
 assert.match(program.fragmentShader,/inkLight/)
 assert.match(program.vertexShader,/localPaper=position/)
})
