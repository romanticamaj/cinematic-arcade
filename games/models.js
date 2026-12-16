import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {weld} from './cinema.js'

// Keep the lightweight procedural meshes until the complete kit is ready.
const kits=new Map()
const prototypes = new Map()
export function fit(parent, name) {
  if(typeof window==='undefined')return
  const fallback=parent.children.filter(child=>child.isMesh)
  const source=['Fenn','BrushTail','River','Beacon','LyraRun'].includes(name)?'silks.glb':'arcade.glb'
  if(!kits.has(source))kits.set(source,new GLTFLoader().loadAsync(source))
  kits.get(source).then(({scene})=>{
    if(!prototypes.has(name)){
      const model=scene.getObjectByName(name).clone()
      model.position.setScalar(0)
      weld(model)
      prototypes.set(name,model)
    }
    if(fallback.length)parent.remove(...fallback)
    parent.add(prototypes.get(name).clone())
    if(source==='silks.glb')document.body.dataset.silks='ready'
    document.body.dataset.meshes='ready'
  }).catch(error=>console.warn('Procedural model active',error))
}
