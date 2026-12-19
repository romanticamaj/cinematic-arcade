import {anchor as photoAnchor} from '../arcade/portrait.js'
import {modeIndex,rhythmRules} from '../arcade/pace.js'
import {cloudBank,atmosphere, wetFloor, neon, alloy, glow, weld} from './cinema.js'
import {fit} from './models.js'
import {T, box, ring, mesh, random} from './stage.js'
const beat=60/112
const lead=2.25
const opening=3
const length=64
const hitZ=2.7
const velocity=11.5
const lanes=[-2.15,0,2.15]
const colors=[0x68eeff,0xff9cdf,0xffd98c]
const phrases=[
 [0,1,2,1,0,2,1,2],[1,0,1,2,1,2,0,2],[0,2,1,0,2,1,2,0],[2,1,0,1,2,0,1,2]
]
export const chart=Array.from({length},(_,i)=>{
 const primary={lane:phrases[Math.floor(i/8)%4][i%8],time:opening+i*beat}
 return i>=16&&i%8===6 ? [primary,{lane:(primary.lane+1)%3,time:primary.time+beat/2}] : [primary]
}).flat()

export const rhythm={
 title:'Cloudline',era:'2000 · 音樂節奏',theme:'#ffd59a',art:'rhythm',
 description:'讓星羽 LYRA 隨節拍展翼。等音符抵達發光線，切入對應滑道，讓王冠隨連擊加速。',
 guide:'雙環同拍只選一個。金環拼完美加 180 分，青環補護盾。中鍵切換上下軌。倒飛時左右完美命中額外加 80 分。用 D／F／J 或點左／中／右滑道。長尾音符按到尾端可得護盾，抵銷一次漏拍。每 8 連擊加一倍，最高 4 倍，誤按會斷連並扣 50 分。整首約 38 秒。準度是命中次數占所有按鍵的比例，與命中數都要達標。',
 keys:'D 左　F 中　J 右　 在音符抵達發光線時按下',
 buttons:[['lane0','左 · D'],['lane1','中 · F'],['lane2','右 · J']],
 create({scene,camera,api}){
  atmosphere(scene,'rhythm','cloudline');cloudBank(scene)
  scene.fog=new T.FogExp2(0xf8aabb,.026)
  const pivot=new T.Vector3()
  const rim=alloy(0x9581b4),line=neon(0xffdfa5),pearl=alloy(0x514568,.67,.28),carbon=alloy(0x16152e)
  const surfaces=colors.map(color=>neon(color,1.16))
  wetFloor(scene,new T.PlaneGeometry(7.1,58),0x0b0c25,0,-18)
  const city=new T.Group()
  scene.add(city)
  for(const x of [-3.5,-1.08,1.08,3.5]){
    box(city,rim,x,.025,-16,.085,.045,47)
    box(city,line,x,.052,-16,.018,.012,47)
  }
  box(city,carbon,0,.04,hitZ,6.95,.068,.59)
  const baseRail=neon(0xffdd5a,2.8)
  box(city,baseRail,0,.09,hitZ,6.95,.064,.127)
  for(const x of lanes)for(const s of [-1,1])box(city,line,x+s*.87,.11,hitZ,.082,.05,.61)
  const strips=Array.from({length:28},(_,i)=>box(scene,rim,0,.012,-36+i*1.55,6.98,.022,.035))
  const portals=Array.from({length:6},(_,i)=>{
    const hoop=new T.Group()
    scene.add(hoop)
    ring(hoop,pearl,5.45,.148,0,0,0)
    ring(hoop,rim,5.28,.034,0,0,0)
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
  const hips=new T.Group()
  hips.name='LyraPivot'
  scene.add(hips)
  hips.add(runner)
  runner.position.y=-.68
  const reverseRail=new T.Group()
  scene.add(reverseRail)
  reverseRail.name='UpperRail'
  const tick=neon(0xffdd5a,2.8)
  tick.transparent=true;tick.depthWrite=false
  for(const x of lanes)for(const side of [-1,1]){
    box(reverseRail,tick,x+side*.87,2.18,hitZ,.06,.04,.5)
    box(reverseRail,tick,x+side*.705,2.18,hitZ,.36,.031,.09)
  }
  weld(reverseRail)
  reverseRail.visible=false
  mesh(runner,new T.SphereGeometry(1,40,20),pearl,0,.27,0).scale.set(.52,.17,1.14)
  mesh(runner,new T.SphereGeometry(1,32,20),carbon,0,.38,-.18).scale.set(.27,.16,.61)
  for(const side of [-1,1]){
    const x=side*.47
    mesh(runner,new T.SphereGeometry(1,32,16),pearl,x,.27,.22).scale.set(.14,.145,.68)
    mesh(runner,new T.CylinderGeometry(.107,.152,.39,32),carbon,x,.26,.78).rotation.x=Math.PI/2
    ring(runner,line,.094,.025,x,.26,.98)
    box(runner,rim,x,.42,.48,.045,.28,.39).rotation.z=-side*.54
  }
  weld(runner)
  fit(runner,'LyraRun')
  const edgeLight=new T.PointLight(0x63eaff,1.1,2.6)
  edgeLight.position.set(-.78,.76,.44)
  runner.add(edgeLight)
  // Flowing cloth strips: the collar follows the shoulders. The free end
  // trails the turn and rises on the updraft, with a separate gold hem.
  const silk=new T.MeshStandardMaterial({vertexColors:true,emissive:0xc74100,emissiveIntensity:.055,side:T.DoubleSide,roughness:.58})
  const ribbons=[0,1].map(j=>{
    const geo=new T.PlaneGeometry(1,1,3,26)
    const colors=new Float32Array(geo.attributes.position.count*3)
    for(let k=0;k<colors.length/3;k++)new T.Color(k%4===0?0xffcd7b:0xd95804).toArray(colors,k*3)
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    const strip=mesh(runner,geo,silk,0,0,0)
    strip.frustumCulled=false
    return geo
  })
  function wind(t,drift,spin){
    for(const [j,g] of ribbons.entries()){
      for(let k=0;k<=26;k++){
        const u=k/26,phase=u*9-t*6+j
        const x=.05+u*(.63+.19*j-drift*u)+Math.sin(phase)*u*.18
        const y=1.12+(.25-.25*j)*Math.sin(u*3)+u*.12*Math.sin(phase*.81)-spin*u*u*.39
        const z=-.23+(j?1.65:2.13)*u
        for(let s=0;s<=3;s++){
          const w=[-1,-.84,.1,1][s]*(j?.065:.095)*(1+.26*Math.sin(phase))
          g.attributes.position.setXYZ(k*4+s,x+w*Math.cos(phase),y+w*Math.sin(phase),z-.28*w)
        }
      }
      g.attributes.position.needsUpdate=true;g.computeVertexNormals()
    }
  }
  // Leave a print where the note was struck until the skates arrive.
  const prints=lanes.map((x,i)=>{
    const ink=neon(colors[i],2)
    ink.transparent=true;ink.depthWrite=false;ink.side=T.DoubleSide
    const mark=mesh(scene,new T.RingGeometry(.56,.68,32),ink,x,0,hitZ)
    mark.rotation.x=-Math.PI/2;mark.name='Print'+i
    return {mark,at:-1,duration:0}
  })
  const graphite=alloy(0x090a13,.08,.72)
  const cues=chart.map(note=>({...note,object:box(scene,surfaces[note.lane],lanes[note.lane],.14,0,1.78,.27,.79),done:false}))
  for(const note of cues){
    const body=note.object
    body.name='Beat';body.material=graphite
    const radiance=surfaces[note.lane]
    note.face=box(body,radiance,0,.51,0,.78,.06,.67)
    box(body,radiance,0,0,.52,.81,.57,.09)
    for(const sign of [-1,1]){
      box(body,carbon,sign*.49,.05,0,.05,1.09,1.1)
      box(body,carbon,sign*.09,.02,.586,.21,.2,.046).rotation.z=sign*.71
    }
    note.halo=glow(body,colors[note.lane],1.31,0,.44,.41,.22)
  }
  // Each phrase closes with one choice. Both markers share a single timing window.
  for(const note of cues){
    const beatIndex=Math.round((note.time-opening)/beat)
    if(beatIndex%8!==7||Math.abs(note.time-opening-beatIndex*beat)>.01)continue
    note.alternate=note.lane===0?2:0
    note.safe=ring(scene,neon(0x54ffeb),.49,.077,0,0,0)
    note.gold=ring(scene,neon(0xffb335),.49,.077,0,0,0)
  }
  const trails=colors.map(color=>new T.MeshBasicMaterial({color,transparent:true,opacity:.68}))
  for(const note of cues){
    if(Math.round((note.time-opening)/beat)%8!==3)continue
    note.tail=box(scene,trails[note.lane],lanes[note.lane],.115,0,.69,.08,1)
    note.end=note.time+beat*.76
  }
  const exhaust=[-1,1].map(side=>{
    const flame=mesh(runner,new T.ConeGeometry(.079,1,16),new T.MeshBasicMaterial({
      color:0x77faff,transparent:true,opacity:.65,blending:T.AdditiveBlending,depthWrite:false
    }),side*.248,.111,.59)
    flame.rotation.x=-Math.PI/2
    return flame
  })
  const skates=[-1,1].map((side,i)=>{
    const foot=new T.Group()
    runner.add(foot)
    foot.position.set(side*.248,.124,side>0?.004:.476)
    foot.add(exhaust[i])
    glow(foot,0x68eaff,.85,0,.01,.15,.39)
    return foot
  })
  const limbs=[]
  function bindLimbs(){
    if(limbs.length||!runner.getObjectByName('LegL'))return
    for(const [i,suffix] of ['L','R'].entries()){
      const arm=runner.getObjectByName('Arm'+suffix),leg=runner.getObjectByName('Leg'+suffix)
      weld(arm);weld(leg)
      const foot=skates[i]
      foot.position.sub(leg.position)
      leg.add(foot)
      limbs.push({arm,leg,side:i?1:-1})
    }
  }
  // Curve the held ribbon out of the moving skate midpoint. The last
  // vertex follows the same clock and scrolling speed as the unheld tail.
  const ribbon=new T.PlaneGeometry(1,1,1,16)
  const link=mesh(scene,ribbon,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.78,depthWrite:false}),0,0,0)
  link.name='HeldRibbon';link.frustumCulled=false
  const anchor=new T.Vector3(),other=new T.Vector3()
  function drawHold(height){
    link.visible=!!hold
    if(!hold)return
    skates[0].getWorldPosition(anchor)
    anchor.lerp(skates[1].getWorldPosition(other),.5)
    link.material.color.setHex(colors[hold.lane])
    const pos=ribbon.attributes.position
    for(let i=0;i<=16;i++){
      const u=i/16,k=ease(u*1.8),width=.08+.25*k
      const x=T.MathUtils.lerp(anchor.x,lanes[hold.lane],k)
      const y=T.MathUtils.lerp(anchor.y,height,k)
      const z=T.MathUtils.lerp(anchor.z,hitZ-(hold.end-time)*velocity,u)
      pos.setXYZ(i*2,x-width,y,z);pos.setXYZ(i*2+1,x+width,y,z)
    }
    pos.needsUpdate=true
  }
  const aura=glow(runner,0x50eeff,1.1,0,.08,.25)
  let startX,startFlip,turnAt,flipAt
  const ease=v=>T.MathUtils.smootherstep(v,0,1)
  const travel=()=>ease((time-turnAt)/.17)
  const laneX=()=>T.MathUtils.lerp(startX,lanes[lane],travel())
  const inversion=()=>T.MathUtils.lerp(startFlip,Number(ceiling),ease((time-flipAt)/.24))
  let ceiling=false,altitude=0,skyHits=0
  let time,lane,combo,best,score,hits,message,until,hold,perfects,shields
  let difficulty,required,total,grace,precise,early,late,mistakes,minimum
  const accuracy=()=>Math.floor(hits*100/Math.max(1,hits+mistakes))
  function miss(text){
    api.sound?.(text==='MISS'&&shields?'absorb':'drop')
    if(text==='MISS'&&shields){shields=0;message='護盾吸收'}
    else{combo=0;message=text}
    until=time+.31
  }
  const multiplier=()=>Math.min(4,1+Math.floor(combo/8))
  function reset(){
    difficulty=modeIndex(api.mode)
    required=rhythmRules[difficulty].hits
    minimum=rhythmRules[difficulty].accuracy
    grace=[.21,.165,.117][difficulty]
    precise=[.104,.076,.055][difficulty]
    early=late=mistakes=0
    ceiling=false;altitude=skyHits=0;hold=null;perfects=shields=0;time=0;lane=1;combo=best=score=hits=0;message='';until=0
    total=0
    cues.forEach(note=>{
      const step=(note.time-opening)/beat
      note.done=difficulty===0&&Math.abs(step-Math.round(step))>.1
      if(!note.done)total++
      note.object.visible=false
      if(note.safe)note.safe.visible=note.gold.visible=false
      if(note.tail)note.tail.visible=false
    })
    startX=startFlip=0;turnAt=flipAt=-1
    hips.position.set(0,.81,hitZ-.2)
    hips.rotation.set(0,0,0)
    reverseRail.visible=link.visible=false
    for(const print of prints){print.at=-1;print.mark.visible=false}
  }
  reset()
  function press(action){
    if(!action.startsWith('lane'))return
    time=api.clock?.()??time

    const requested=Number(action.at(-1))
    let closest
    for(const note of cues){
      if((note.lane===requested||note.alternate===requested)&&!note.done&&Math.abs(note.time-time)<=grace&&
        (!closest||Math.abs(note.time-time)<Math.abs(closest.time-time)))closest=note
    }
    if(!closest){
      if(time<opening-grace)api.feedback?.('等光環到線',Math.min(.6,opening-grace-time))
      if(time>=opening-grace&&time<chart.at(-1).time+grace){
        mistakes++
        score=Math.max(0,score-50)
        miss('錯拍 −50 · 準度 '+accuracy()+'%')
      }
      return
    }
    // Retarget from the current pose, including overlapping half-beats.
    startX=laneX();turnAt=time;lane=requested
    if(lane===1){api.sound?.('flip');startFlip=inversion();flipAt=time;ceiling=!ceiling}
    const print=prints[lane]
    print.at=time;print.duration=lane===1?.24:.17
    print.mark.position.y=ceiling?2.14:.164
    const perfect=Math.abs(closest.time-time)<precise
    closest.done=true;combo++;hits++;best=Math.max(best,combo);score+=(perfect?100:65)*multiplier()
    if(combo>=3)api.learn?.()
    if(perfect)perfects++
    if(ceiling&&lane!==1&&perfect){score+=80;skyHits++}
    if(!perfect){if(time<closest.time)early++;else late++}
    message=perfect?'PERFECT':time<closest.time?'GOOD · 偏早':'GOOD · 偏晚';until=time+.41
    if(closest.safe){
      if(lane===closest.alternate){api.sound?.('protect');shields=1;message='青環 · 護盾'}
      else if(perfect){score+=180;message='金環 +180'}
    }
    if(combo%8===0)api.sound?.('combo')
    if(closest.tail){api.sound?.('hold');hold=closest;message='按住';until=hold.end}
    api.sound?.(perfect?'exact':'good',(lane-1)*.72,[1,1.25,1.5][lane])
  }
  function update(dt,active,held,clock){
    if(active)time=clock
    bindLimbs()
    const flip=inversion(),sweep=Math.sin(flip*Math.PI)
    const turn=4*travel()*(1-travel())
    const direction=(lanes[lane]-startX)/4.3
    const lean=direction*turn
    const spin=ceiling?sweep:-sweep
    const phase=(time-opening)*Math.PI/beat
    const glide=Math.sin(phase)
    const facing=Math.cos(flip*Math.PI)
    const railY=T.MathUtils.lerp(.125,2.18,flip)
    altitude=flip*1.5
    tick.opacity=ease((flip-.75)*4)
    reverseRail.visible=tick.opacity>0
    baseRail.color.setHex(0xffdd5a).multiplyScalar(2.8-2.53*flip)
    for(const {mark,at,duration} of prints){
      const age=time-at
      mark.visible=at>=0&&age<duration+.1
      if(!mark.visible)continue
      mark.scale.setScalar(1.32-.77*ease(age/duration)+.48*ease((age-duration)/.1))
      mark.material.opacity=1-ease((age-duration)/.1)
    }
    const bank=(.26*lean+.041*glide)*facing
    hips.rotation.set(0,-.17*lean-.065*glide,Math.PI*flip-bank,'YXZ')
    // The figure turns about its hips. Lift the inner skate during a cut
    // and clear the lower rail with the outside blade throughout the roll.
    const lift=.30*Math.abs(bank)+.06*turn+.11*sweep
    hips.position.set(laneX(),railY+(.676+lift)*facing+.16*sweep,hitZ-.2)
    for(const {arm,leg,side} of limbs){
      const push=Math.max(0,side*(glide*.37-lean*facing))
      arm.rotation.z=side*(.12*Math.cos(phase)+.57*sweep)-lean*facing*.52
      arm.rotation.y=side*(.33*glide+.35*turn)
      leg.rotation.z=side*(.33*push+.19*sweep)
      leg.rotation.x=-side*.14*push
    }
    wind(time,1.63*direction*facing*Math.sin(Math.PI*ease((time-turnAt)/.34)),spin)
    pivot.set(hips.position.x*.08,.34+altitude*.29,-3)
    camera.position.set(hips.position.x*.24,camera.aspect<1?5.4:4.33,Math.max(11.2,3+7.6/camera.aspect))
    camera.lookAt(pivot)
    if(!active)return
    for(const flame of exhaust){
      flame.scale.y=.19*multiplier()+(hold ? .49 : 0)+.06*Math.sin(time*45)
      flame.position.set(0,0,.12+flame.scale.y/2)
    }
    aura.material.opacity=.11*multiplier()+.09*Math.cos(phase*2)
    if(hold){
      if(time>=hold.end-.04){
        shields=1;score+=120*multiplier();message='延音 +'+120*multiplier();until=time+.25
        api.sound?.('sustain');hold=null
      }else if(!held.has('lane'+hold.lane)){hold=null;miss('太早放開')}
    }
    drawHold(railY+.18*facing)
    let choosing=false,guide=''
    for(const note of cues){
      const remaining=note.time-time
      if(!note.done&&remaining< -grace){
        note.done=true;miss('MISS')
      }
      if(!difficulty&&!note.done&&Math.abs(remaining)<=grace){
        guide='lane'+note.lane+(note.safe?' lane'+note.alternate:'')
      }
      note.object.visible=!note.done&&remaining<=lead
      const noteY=railY+.18*facing
      if(note.tail){
        note.tail.position.y=noteY
        note.tail.visible=note.object.visible
        const start=remaining
        const duration=Math.max(.001,note.end-time-start)
        note.tail.scale.z=duration*velocity
        note.tail.position.z=hitZ-(start+duration/2)*velocity
      }
      if(note.safe){
        note.safe.visible=note.gold.visible=note.object.visible
        note.object.visible=false
        const z=hitZ-remaining*velocity
        note.safe.position.set(lanes[note.alternate],railY+.57*facing,z)
        note.gold.position.set(lanes[note.lane],railY+.57*facing,z)
        if(note.safe.visible&&remaining<1.1)choosing=true
      }
      if(note.object.visible){
        note.object.position.y=noteY
        note.object.position.z=hitZ-remaining*velocity
        note.object.scale.y=.27*(.86+Math.max(0,.15-Math.abs(remaining))*.9)
        note.face.position.y=.51*facing
        note.halo.position.y=.44*facing
      }
    }
    strips.forEach((strip,i)=>strip.position.z=-36+(i*1.55+time*velocity)%43)
    portals.forEach((portal,i)=>{
      portal.position.z=-41+(i*7+time*velocity)%42
      portal.rotation.z=.15*Math.sin(time*1.4+i)
      portal.scale.setScalar(1+.045*Math.exp(-7*((time+beat-opening%beat)%beat)))
    })
    api.suggest?.(guide)
    api.stats((ceiling?'反軌 ':'正軌 ')+score+'　連擊 '+combo+'　×'+multiplier()+(shields?'　護盾':'')+'　命中 '+hits+'/'+required+'　'+Math.max(0,Math.ceil(opening+length*beat-time))+'s')
    api.cue(time<opening-beat ? '準備 · '+Math.ceil(opening-time) : until>time ? message : choosing?'青環護盾 · 金環加分':'',until>time)
    if(time>opening+length*beat+.55){
      const passed=hits>=required&&accuracy()>=minimum
      const grade=best===total&&perfects>=total*.85?'S':hits>=total*.88&&best>=24?'A':hits>=total*.7?'B':'C'
      const advice=mistakes>6?'先認滑道，再按鍵':early>late?'下一輪晚一點按':late>early?'下一輪早一點按':'看準光環抵線'
      const reason=hits<required?'再試一次，還差 '+(required-hits)+' 拍':'準度未達 '+minimum+'%'
      api.finish(passed?'滑道完成 · '+grade:reason,
        '命中 '+hits+'/'+total+' · 準度 '+accuracy()+'% · 完美 '+perfects+' · 最長連擊 '+best+' · '+(passed?'反軌完美 '+skyHits:advice),score,passed)
    }
  }
  return {portraits:[photoAnchor(hips,.66,1.05)],reset,press,update,pivot,get bank(){return hips.position.x*.022}}
 }
}
