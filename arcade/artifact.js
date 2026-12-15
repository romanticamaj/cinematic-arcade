import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {weld} from '../games/cinema.js'
import * as T from 'three'

let kit
const prototypes=new Map()
export function artifact(parent,name,x=0,y=0,z=0,scale=1){
  const root=new T.Group()
  parent.add(root)
  root.name=name
  root.position.set(x,y,z)
  root.scale.setScalar(scale)
  if(typeof window==='undefined')return root
  kit??=new GLTFLoader().loadAsync('terminal.glb')
  kit.then(({scene})=>{
    if(!prototypes.has(name)){
      const model=scene.getObjectByName(name).clone()
      model.position.setScalar(0)
      weld(model)
      prototypes.set(name,model)
    }
    root.add(prototypes.get(name).clone())
    root.userData.ready=true
    document.body.dataset.terminal='ready'
  }).catch(e=>console.error('Terminal model',name,e))
  return root
}
