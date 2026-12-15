import {T, box, ring, mesh, material, illuminate, random} from './stage.js'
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
  scene.background=new T.Color(0x392453)
  scene.fog=new T.FogExp2(0x392453,.038)
  illuminate(scene,0xc272ff)
  const road=material(0x201532),rim=material(0x8b61b3,.4),line=material(0xffdfa5,1.7)
  const surfaces=colors.map(color=>material(color,1.1))
  box(scene,road,0,-.21,-16,7.05,.36,47)
  for(const x of [-3.5,-1.08,1.08,3.5]) box(scene,rim,x,.025,-16,.085,.045,47)
  box(scene,line,0,.03,hitZ,6.95,.055,.13)
  const strips=Array.from({length:28},(_,i)=>box(scene,rim,0,.012,-36+i*1.55,6.98,.022,.035))
  const portals=Array.from({length:6},(_,i)=>ring(scene,material(i%2?0xfd7dd4:0x8677ed,.55),5.5,.047,0,.05,-8-i*7))
  const rng=random(2780)
  const vapor=material(0xb78cd5,.15)
  for(let i=0;i<48;i++){
    const geometry=new T.SphereGeometry(1,9,6)
    const cloud=mesh(scene,geometry,vapor,(i%2?1:-1)*(5+rng()*20),-2-rng()*5,-40+rng()*45)
    cloud.scale.set(2+rng()*6,.45+rng(),1+rng()*5)
  }
  const runner=new T.Group()
  scene.add(runner)
  const jet=mesh(runner,new T.ConeGeometry(.38,1.34,4),material(0xefffff,.3),0,.24,0)
  jet.rotation.x=-Math.PI/2
  for (const side of [-1,1]){
    const wing=box(runner,material(0xe8b4fb,.38),side*.28,.2,.14,.43,.11,.35)
    wing.rotation.y=side*.47
    box(runner,line,side*.26,.18,.47,.13,.09,.42)
  }
  box(runner,line,0,.18,.55,.55,.05,.08)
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
    camera.position.set(runner.position.x*.29, camera.aspect<1?6.15:4.75+bob, camera.aspect<1?13:10)
    camera.lookAt(runner.position.x*.08,.14,-4.1)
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
        note.object.scale.y=.26+Math.max(0,.15-Math.abs(remaining))*.9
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
  return {reset,press,update}
 }
}
