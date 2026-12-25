import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {weld} from '../games/cinema.js'
import * as T from 'three'

import {tug} from '../games/models/tug.js'
import {car} from '../games/models/car.js'

let kit
const prototypes=new Map()
// Models built in code instead of read from terminal.glb. They are ready at once, with or without a browser,
// because the games that fly them move their parts from the first frame. 'Winch' and 'Vector' are built per
// call (a game drives their parts and materials through userData); 'Comet' is built once and cloned.
const built={Winch:{make:tug},Vector:{make:()=>car('Vector')},Comet:{make:()=>car('Comet'),shared:true}}
export function artifact(parent,name,x=0,y=0,z=0,scale=1){
  const root=new T.Group()
  parent.add(root)
  root.name=name
  root.position.set(x,y,z)
  root.scale.setScalar(scale)
  const code=built[name]
  if(code){
    if(code.shared&&!prototypes.has(name))prototypes.set(name,code.make())
    root.add(code.shared?prototypes.get(name).clone():code.make())
    root.userData.ready=true
    if(typeof document!=='undefined')document.body.dataset.terminal='ready'
    return root
  }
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
