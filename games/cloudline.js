import {atmosphere, wetFloor, neon, alloy, glow, weld} from './cinema.js'
import {T, box, ring, mesh, random} from './stage.js'
const beat=60/112
const lead=2.25
const opening=3
const length=64
const hitZ=2.7
const velocity=11.5
const lanes=[-2.15,0,2.15]
const colors=[0x68eeff,0xff9cdf,0xffd98c]
const melody=[0,7,3,10,0,12,7,15,2,9,5,12,2,14,9,17]
const phrases=[
 [0,1,2,1,0,2,1,2],[1,0,1,2,1,2,0,2],[0,2,1,0,2,1,2,0],[2,1,0,1,2,0,1,2]
]
const chart=Array.from({length},(_,i)=>{
 const primary={lane:phrases[Math.floor(i/8)%4][i%8],time:opening+i*beat}
 return i>=16&&i%8===6 ? [primary,{lane:(primary.lane+1)%3,time:primary.time+beat/2}] : [primary]
}).flat()

export const rhythm={
 title:'Cloudline',era:'2000 · 音樂節奏',theme:'#ffd59a',art:'rhythm',
 description:'滑過雲層之上的三軌光道。音符接觸發光的判定線時切入對應滑道，串起整首原創電子曲。',
 guide:'用 D／F／J 或點左／中／右滑道。跟著光塊和音樂打拍，累積連擊。整首約 39 秒。',
 keys:'D 左　F 中　J 右　 在音符抵達發光線時按下',
 buttons:[['lane0','左 · D'],['lane1','中 · F'],['lane2','右 · J']],
 create({scene,camera,api}){
  atmosphere(scene,'rhythm')
  scene.fog=new T.FogExp2(0xf8aabb,.026)
  const pivot=new T.Vector3()
  const rim=alloy(0x9581b4),line=neon(0xffdfa5),pearl=alloy(0xfff6ed,.56,.2),carbon=alloy(0x16152e)
  const surfaces=colors.map(color=>neon(color,1.6))
  wetFloor(scene,new T.PlaneGeometry(7.1,58),0x241932,0,-18)
  const city=new T.Group()
  scene.add(city)
  for(const x of [-3.5,-1.08,1.08,3.5]){
    box(city,rim,x,.025,-16,.085,.045,47)
    box(city,line,x,.052,-16,.018,.012,47)
  }
  box(city,line,0,.03,hitZ,6.95,.055,.13)
  const strips=Array.from({length:28},(_,i)=>box(scene,rim,0,.012,-36+i*1.55,6.98,.022,.035))
  const portals=Array.from({length:6},(_,i)=>{
    const hoop=new T.Group()
    scene.add(hoop)
    ring(hoop,pearl,5.45,.148,0,0,0)
    ring(hoop,surfaces[i%3],5.28,.042,0,0,0)
    for(let j=0;j<25;j++){
      const a=j*Math.PI/24
      box(hoop,carbon,5.45*Math.cos(a),5.45*Math.sin(a),0,.42,.09,.41).rotation.z=a
    }
    weld(hoop)
    for(const side of [-1,1])glow(hoop,colors[i%3],3,side*5,1.74,.2)
    return hoop
  })
  const rng=random(2780)
  for(let i=0;i<36;i++){
    const x=(i%2?1:-1)*(7+rng()*23),z=-46+rng()*55,y=rng()*9-9,r=.3+rng()
    mesh(city,new T.CylinderGeometry(r*.25,r,18,12),rim,x,y-9,z)
    ring(city,line,r*.33,.035,x,y-1,z).rotation.x=Math.PI/2
    box(city,line,x,y,z,.029,1.8,.029)
  }
  weld(city)
  const runner=new T.Group()
  scene.add(runner)
  mesh(runner,new T.SphereGeometry(1,40,20),pearl,0,.27,0).scale.set(.52,.17,1.14)
  mesh(runner,new T.SphereGeometry(1,32,20),carbon,0,.38,-.18).scale.set(.27,.16,.61)
  for(const side of [-1,1]){
    const x=side*.47
    mesh(runner,new T.SphereGeometry(1,32,16),pearl,x,.27,.22).scale.set(.14,.145,.68)
    mesh(runner,new T.CylinderGeometry(.107,.152,.39,32),carbon,x,.26,.78).rotation.x=Math.PI/2
    ring(runner,line,.094,.025,x,.26,.98)
    glow(runner,0xff8833,1.7,x,.26,1.12,1)
    box(runner,rim,x,.42,.48,.045,.28,.39).rotation.z=-side*.54
  }
  weld(runner)
  const cues=chart.map(note=>({...note,object:box(scene,surfaces[note.lane],lanes[note.lane],.14,0,1.69,.27,.51),done:false}))
  let time,lane,combo,best,score,hits,message,until,nextBeat
  function reset(){
    time=0;lane=1;combo=best=score=hits=nextBeat=0;message='';until=0
    cues.forEach(note=>{note.done=false;note.object.visible=false})
    runner.position.set(0,0,hitZ+.58)
  }
  reset()
  function press(action){
    if(!action.startsWith('lane'))return
    lane=Number(action.at(-1))
    let closest
    for(const note of cues){
      if(note.lane===lane&&!note.done&&Math.abs(note.time-time)<=.165&&
        (!closest||Math.abs(note.time-time)<Math.abs(closest.time-time)))closest=note
    }
    if(!closest) return
    const perfect=Math.abs(closest.time-time)<.076
    closest.done=true;combo++;hits++;best=Math.max(best,combo);score+=perfect?100:65
    message=perfect?'PERFECT':'GOOD';until=time+.41
    api.tone([440,550,660][lane],.09,'sine',0,.035)
  }
  function update(dt,active,held,clock){
    const bob=Math.sin(time*3)*.08
    runner.position.x+=(lanes[lane]-runner.position.x)*Math.min(1,dt*14)
    runner.rotation.z=(runner.position.x-lanes[lane])*.14
    runner.position.y=bob
    pivot.set(runner.position.x*.08,.34,-3)
    camera.position.set(runner.position.x*.32, camera.aspect<1?5.4:3.1+bob, camera.aspect<1?13:9)
    camera.lookAt(pivot)
    camera.rotateZ(runner.position.x*.022)
    if(!active)return
    time=clock
    while(nextBeat<length&&opening+nextBeat*beat<time+.1){
      const n=nextBeat++
      const delay=Math.max(0,opening+n*beat-time)
      api.tone(130.81*2**(melody[n%16]/12),.21,'triangle',delay,.055)
      api.tone(n%4===0?65:98,.115,'sine',delay,.095)
      if(n%2===1)api.tone(2750,.027,'triangle',delay+beat/2,.017)
    }
    for(const note of cues){
      const remaining=note.time-time
      if(!note.done&&remaining<-.165){
        note.done=true;combo=0;message='MISS';until=time+.31
      }
      note.object.visible=!note.done&&remaining<=lead
      if(note.object.visible){
        note.object.position.z=hitZ-remaining*velocity
        note.object.scale.y=.86+Math.max(0,.15-Math.abs(remaining))*.9
      }
    }
    strips.forEach((strip,i)=>strip.position.z=-36+(i*1.55+time*velocity)%43)
    portals.forEach((portal,i)=>portal.position.z=-41+(i*7+time*velocity)%42)
    api.stats('分數 '+score+'　連擊 '+combo+'　'+Math.max(0,Math.ceil(opening+length*beat-time))+'s')
    api.cue(time<opening-beat ? '準備 · '+Math.ceil(opening-time) : until>time ? message : '')
    if(time>opening+length*beat+.55){
      api.finish('滑道完成','命中 '+hits+'/'+cues.length+' · 最長連擊 '+best+' · '+score+' 分')
    }
  }
  return {reset,press,update,pivot,get bank(){return runner.position.x*.022}}
 }
}
