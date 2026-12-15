import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {weld} from './cinema.js'

// Keep the lightweight procedural meshes until the complete kit is ready.
let kit
const prototypes = new Map()
export function fit(parent, name, red=false) {
  if(typeof window==='undefined')return
  const fallback=parent.children.filter(child=>child.isMesh)
  kit ??= new GLTFLoader().loadAsync('arcade.glb')
  kit.then(({scene})=>{
    const key=name+red
    if(!prototypes.has(key)){
      const model=scene.getObjectByName(name).clone()
      model.position.setScalar(0)
      const variants=new Map()
      if(red)for(const child of model.children){
        const m=child.material
        if(!['Ceramic','Plasma'].includes(m.name))continue
        if(!variants.has(m)){
          const variant=m.clone()
          variant.color.setHex(0xd81812)
          if(m.name==='Plasma')variant.emissive.setHex(0xff1806)
          variants.set(m,variant)
        }
        child.material=variants.get(m)
      }
      weld(model)
      prototypes.set(key,model)
    }
    parent.remove(...fallback)
    parent.add(prototypes.get(key).clone())
    document.body.dataset.meshes='ready'
  }).catch(error=>console.warn('Procedural model active',error))
}
