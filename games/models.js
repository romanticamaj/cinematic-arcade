import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {weld} from './cinema.js'

// Keep the lightweight procedural meshes until the complete kit is ready.
let kit
const prototypes = new Map()
export function fit(parent, name) {
  if(typeof window==='undefined')return
  const fallback=parent.children.filter(child=>child.isMesh)
  kit ??= new GLTFLoader().loadAsync('arcade.glb')
  kit.then(({scene})=>{
    if(!prototypes.has(name)){
      const model=scene.getObjectByName(name).clone()
      model.position.setScalar(0)
      weld(model)
      prototypes.set(name,model)
    }
    if(fallback.length)parent.remove(...fallback)
    parent.add(prototypes.get(name).clone())
    document.body.dataset.meshes='ready'
  }).catch(error=>console.warn('Procedural model active',error))
}
