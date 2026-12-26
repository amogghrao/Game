import {fieldProgress} from './physics.mjs'
// Rigid skinning: each mesh is local to a joint. All targets are in metres.
const T=await import(typeof window==='undefined' ? 'three' : './three.js')
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=V(0,1,0)
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
const blend=(a,b,t)=>a.clone().lerp(b,t)
const materials=new Map()
const box=new T.BoxGeometry()
const ball=new T.SphereGeometry(1,14,10)
const cylinder=new T.CylinderGeometry(1,1,1,12)
const navy=0x101f39, cream=0xf5f2de, white=0xf2f5ff, skin=0x985531
const blue=0x1055bc, gold=0xf7ad12, orange=0xff7123, pine=0x134438

function part(parent,shape,color,x,y,z,w,h,d){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.71}))
  const mesh=new T.Mesh(shape,materials.get(color))
  mesh.position.set(x,y,z)
  mesh.scale.set(w,h,d)
  parent.add(mesh)
  return mesh
}
// Tailored cross sections along a bone, from its base to its tip.
function profile(rings){
  const points=rings.map(([y,r])=>new T.Vector2(r,y))
  return new T.LatheGeometry(points,16)
}
const shirt=profile([[0,0],[0,.16],[.09,.176],[.19,.16],[.33,.192],[.414,.222],[.466,.19],[.506,.094],[.51,0]])
const thigh=profile([[-.05,0],[-.02,.094],[.1,.112],[.29,.097],[.43,.084],[.46,0]])
const trouser=profile([[-.04,0],[0,.084],[.17,.087],[.32,.066],[.42,.077],[.44,0]])
const sleeve=profile([[-.085,0],[-.057,.069],[.016,.099],[.175,.085],[.18,0]])
const arm=profile([[.1,0],[.13,.069],[.24,.064],[.32,.052],[.35,0]])
const forearm=profile([[-.05,0],[0,.055],[.091,.062],[.27,.04],[.32,.042],[.34,0]])
const shell=profile([[-.065,0],[-.062,.123],[.01,.135],[.079,.116],[.121,.074],[.135,0]])
const pad=profile([[-.04,0],[0,.093],[.09,.105],[.38,.086],[.42,.08],[.43,0]])
const blade=profile([[.16,0],[.22,.054],[.65,.061],[.715,.056],[.72,0]])
function joint(parent,name){
  const bone=new T.Bone()
  bone.name=name
  parent.add(bone)
  return bone
}
// Solve the elbow or knee in the plane defined by a preferred bend direction.
function hinge(base,end,pole,a,b){
  const axis=end.clone().sub(base)
  const d=Math.max(.001,axis.length())
  axis.divideScalar(d)
  const along=(a*a-b*b+d*d)/(2*d)
  const bend=pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  return base.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)))
}
// Place a joint in model space while retaining its parent-relative rotation.
function orient(bone,start,end,forward){
  const parent=bone.parent
  const inv=parent.getWorldQuaternion(new T.Quaternion()).invert()
  bone.position.copy(parent.worldToLocal(start.clone()))
  const y=end.clone().sub(start).normalize()
  const x=V().crossVectors(y,forward).normalize()
  const z=V().crossVectors(x,y).normalize()
  bone.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).premultiply(inv)
}
function segment(bone,start,end,length,forward){
  orient(bone,start,end,forward)
  for(const mesh of bone.children){
    if(!mesh.isMesh)continue
    const rest=mesh.userData.rest??={y:mesh.position.y,h:mesh.scale.y}
    const ratio=start.distanceTo(end)/length
    mesh.position.y=rest.y*ratio
    mesh.scale.y=rest.h*ratio
  }
}
function makeBat(hand){
  const bat=joint(hand,'bat')
  part(bat,cylinder,navy,0,.026,0,.019,.36,.019)
  part(bat,blade,0xf3d197,0,0,0,1,1,.46)
  part(bat,box,0xbe351f,0,.334,.025,.097,.157,.007)
  for(let i=0;i<3;i++)part(bat,box,white,0,.298+i*.035,.03,.069,.014,.004).rotation.z=.24
  part(bat,box,navy,0,.67,.026,.095,.018,.004)
  return bat
}
function helmet(head){
  part(head,shell,navy,0,.023,0,1,1,1.13)
  part(head,ball,navy,0,.027,.128,.124,.014,.089)
  for(const side of [-1,1]){
    part(head,ball,navy,side*.113,-.038,.009,.025,.075,.06)
    part(head,cylinder,0x475369,side*.119,-.055,.088,.006,.172,.006).rotation.x=-.88
  }
  for(const y of [-.069,-.111]){
    const bar=new T.TorusGeometry(.129,.005,6,18,Math.PI)
    part(head,bar,0x475369,0,y,.049,1,1.06,1).rotation.x=Math.PI/2
  }
}

export function createPlayer(role,test){
  const batting=role==='bat', padded=batting || role==='partner' || role==='keeper'
  const india=batting || role==='partner'
  const kit=test?cream:india?blue:gold
  const trim=india?orange:pine
  const root=new T.Group()
  const hip=joint(root,'pelvis'), spine=joint(hip,'spine'), head=joint(spine,'head')
  part(hip,ball,kit,0,.011,0,.187,.114,.127)
  part(spine,shirt,kit,0,0,0,1,1,.685)
  part(spine,cylinder,india?navy:pine,0,.038,0,.173,.034,.12)
  part(spine,cylinder,trim,0,.494,0,.102,.03,.088)
  part(spine,cylinder,skin,0,.535,0,.074,.092,.072)
  part(head,ball,skin,0,0,0,.103,.139,.115)
  part(head,ball,skin,0,-.049,.036,.091,.096,.089)
  part(head,ball,skin,0,-.028,.113,.021,.029,.022)
  if(padded)helmet(head)
  else {
    part(head,shell,trim,0,.034,0,.87,.71,.9)
    part(head,ball,trim,0,.01,.115,.097,.012,.079)
  }
  const legs=[],arms=[]
  for(const side of [-1,1]){
    const upper=joint(hip,'thigh'+side), lower=joint(upper,'shin'+side), shoe=joint(lower,'foot'+side)
    part(upper,thigh,kit,0,0,0,1,1,1)
    part(lower,trouser,kit,0,0,0,1,1,1)
    part(shoe,ball,white,0,-.019,.054,.079,.068,.149)
    part(shoe,ball,navy,0,-.066,.055,.08,.023,.15)
    for(let i=0;i<3;i++)part(shoe,box,trim,0,.008,.043+i*.025,.132,.012,.011)
    if(padded){
      const leather=test?white:india?0x2874cf:white
      part(lower,pad,leather,0,0,.078,1,1,.53)
      for(let i=-2;i<=2;i++)part(lower,cylinder,leather,i*.031,.24,.127-i*i*.004,.015,.29,.016)
      for(const y of [.1,.32])part(lower,cylinder,white,0,y,.024,.094,.029,.125)
      part(lower,box,navy,0,.049,.135,.064,.03,.009)
    }
    legs.push({side,upper,lower,shoe})
    const humerus=joint(spine,'shoulder'+side), radius=joint(humerus,'elbow'+side), hand=joint(radius,'hand'+side)
    part(humerus,sleeve,kit,0,0,0,1,1,1)
    part(humerus,cylinder,trim,0,.165,0,.086,.023,.086)
    part(humerus,arm,skin,0,0,0,1,1,1)
    part(radius,forearm,skin,0,0,0,1,1,1)
    part(hand,ball,padded?white:skin,0,0,0,.057,.074,.058)
    if(padded){
      part(radius,cylinder,white,0,.252,0,.056,.057,.056)
      part(radius,cylinder,trim,0,.252,0,.057,.014,.057)
      for(let i=-1;i<=1;i++)part(hand,ball,white,0,i*.033,.045,.058,.018,.023)
    }
    arms.push({side,humerus,radius,hand})
  }
  const bat=india?makeBat(arms[1].hand):null
  const held=role==='bowl'?part(arms[1].hand,ball,test?0xb62235:white,0,0,0,.049,.049,.049):null
  return {role,root,hip,spine,head,arms,legs,bat,held}
}

// The bat's local +Y runs from the two-hand grip toward the toe.
function battingPose(state){
  const {delivery:d,after:t=-3,shot,aim=0}=state
  const short=d?.bounce>5.2, block=shot?.type==='Defend', loft=shot?.type==='Loft'
  const leave=shot?.type==='Leave', playing=shot && !leave
  const line=d?.x??0, height=d?.height??.4
  const load=smooth((t+.89)/.49)*(1-smooth((t-.07)/.46))
  const start=Math.max(-.49,Math.min(-.13,(shot?.offset??0)-.26))
  const step=d && !leave?smooth((t+.53)/.49)*(1-smooth((t-.55)/.55)):0
  const swing=playing?smooth((t-start)/-start):0
  const finish=playing?smooth(t/(block?.28:.46)):0
  const pull=leave?smooth((t+.48)/.37):0
  const turn=.31+step*(short?.44:.21)+finish*(block?.08:.65)
  const facing=V(Math.cos(turn),0,-Math.sin(turn))
  const across=V(-facing.z,0,facing.x)
  const move=Math.max(-.24,Math.min(.36,line+.05))*step
  const hip=V(.06*step+move*.72,.875-.046*load-.058*step+.062*finish,(short?.21:-.19)*step)
  const neck=hip.clone().add(V(.125+.035*load-.095*pull,.497+.03*finish,-.104-(short?.01:.088)*step))
  const feet=[V(-.046+move,.089+.107*Math.sin(Math.PI*step),-.231-(short?-.075:.39)*step),
    V(.018+(short?move*.66:0),.089+(short?.087*Math.sin(Math.PI*step):.05*finish),.227+(short?.31:.03)*step)]
  const ready=V(.345,.764,.036), raised=V(.381,1.012,.203)
  const grip=blend(ready,raised,load)
  grip.add(V(-.17,.19,.08).multiplyScalar(pull))
  const axis=blend(V(.2,-.94,.29),V(.33,.33,.89),load).normalize()
  // The blade's sweet spot crosses the trajectory at z=-1.22.
  const contact=V(line+.4,height,-.05)
  const strike=V(Math.max(-.65,Math.min(.65,line*.69)), -1, .12+height*.54).normalize()
  const depth=Math.min(.675,.49+Math.max(0,.31-height))
  const hands=contact.clone().addScaledVector(strike,-depth)
  grip.lerp(hands,swing).lerp(block?hands.clone().add(V(0,.04,-.07)):V(.26+aim*.26,loft?1.67:1.39,-.36),finish)
  axis.lerp(strike,swing).normalize()
  // Intermediate forward arc avoids flipping the bat through the wrists.
  axis.lerp(V(aim*.4,-.22,-1).normalize(),smooth(finish*2)).normalize()
  axis.lerp(V(aim*.6-.54,loft?1:.68,-.45).normalize(),smooth(finish*2-1)).normalize()
  if(block)axis.lerp(strike,swing).lerp(V(.08,-1,-.08),finish).normalize()
  if(leave)axis.lerp(V(.09,1,.21),pull).normalize()
  return {hip,neck,feet,facing,across,grip,axis,step,finish}
}

export function bowlingTravel({delivery,run=0,elapsed=-2}){
  const distance=delivery?.spin?2:6
  if(elapsed<0)return -distance*(1-run)**1.4
  return (delivery?.spin?.93:2.15)*smooth(elapsed/.79)
}

function bowlingPose(state){
  const {elapsed:t=-2,run=0,delivery}=state
  const spin=!!delivery?.spin, sign=delivery?.spin||1
  const gather=smooth((t+.4)/.26), release=smooth((t+.16)/.16)
  const follow=smooth(t/(spin?.46:.32)), recover=smooth((t-.23)/.49)
  const stride=spin?.31:.52
  const phase=(bowlingTravel(state)+(spin?2:6))*Math.PI/(spin?.57:.816)
  const pump=Math.sin(phase)*(1-gather)
  const jump=Math.sin(gather*Math.PI)*(spin?.009:.07)
  const twist=(spin?.84:1)*(.95*gather-.86*release-.62*follow)+pump*.19
  const facing=V(Math.sin(twist),0,Math.cos(twist))
  const across=V(facing.z,0,-facing.x)
  const hip=V(-.08*follow,.907+.039*Math.abs(pump)+jump-.103*follow+.085*recover,.106*release)
  const neck=hip.clone().add(V(-.045*release,.515-.132*follow+.107*recover,.085+.245*follow-.151*recover))
  // Feet interpolate between fixed pitch marks only during the swing phase.
  const travel=bowlingTravel(state)
  const distance=spin?2:6
  const steps=spin?3:7
  const travelPerStep=(distance-.29)/steps
  const feet=[-1,1].map(side=>{
    let planted=-distance, lift=0
    const marks=[]
    for(let i=side===1?1:2;i<=steps;i+=2){
      const target=-distance+i*travelPerStep
      const start=Math.max(-distance,target-travelPerStep*1.72)
      const p=clamp((travel-start)/(target-travelPerStep*.29-start))
      planted+=(target-planted)*smooth(p)
      lift+=stride*.54*Math.sin(Math.PI*p)
    }
    const time=t+(spin?.85:1.15)
    const zero=spin?.85:1.15
    if(side<0){
      const p=clamp((travel+travelPerStep+.27)/(travelPerStep+.17))
      planted+=(.39-planted)*smooth(p)
      lift+=.15*Math.sin(Math.PI*p)
      marks.push([zero+.24,zero+.73,spin?1.13:2.32,.22])
    }
    else marks.push([zero+.015,zero+.4,spin?.77:1.28,.29],[zero+.49,zero+.88,spin?.89:2.07,.14])
    for(const [from,to,target,height] of marks){
      const p=clamp((time-from)/(to-from))
      planted+=(target-planted)*smooth(p)
      lift+=height*Math.sin(Math.PI*p)
    }
    return V(side*.118+.39*smooth(t/.75)-.39*smooth((t-(side<0?.27:0))/.41),.089+lift,planted-travel)
  })
  const angle=.8*pump-1.28*gather-(Math.PI-1.28)*release-2.96*follow+.54*recover
  return {hip,neck,feet,facing,across,pump,gather,release,follow,recover,angle,spin,sign}
}

export function posePlayer(rig,state,x,z,collecting=false){
  const {role,root,hip,spine,head,legs,arms,bat,held}=rig
  const runner=state.travel>0 && (role==='bat'||role==='partner')
  const fraction=(state.travel||0)%1
  const turn=smooth((fraction-.88)/.12)
  const stride=runner?Math.sin(state.travel*12*Math.PI)*(1-turn):0
  const heading=(role==='bat'?Math.PI:0)+(Math.floor(state.travel||0)+turn)*Math.PI
  const direction=Math.cos(heading),lateral=Math.sin(heading)
  const batting=!runner && role==='bat',bowling=role==='bowl',keeper=role==='keeper'
  const crouch=keeper || collecting
  const y=crouch?.54:role==='field'?.754:.89
  const pose=runner?{
    hip:V(0,.855+.044*Math.abs(stride),0),neck:V(0,1.34,direction*.15),
    facing:V(lateral,0,direction),across:V(direction,0,-lateral),
    feet:[-1,1].map(side=>V(side*direction*.115,.089+.26*Math.max(0,-side*stride),side*direction*stride*.35))
  }:batting?battingPose(state):bowling?bowlingPose(state):{
    hip:V(0,y,0),neck:V(0,y+.45,(keeper?-1:1)*(y<.8?.28:.07)),
    facing:V(0,0,keeper?-1:1),across:V(keeper?-1:1,0,0),
    feet:[-1,1].map(side=>V(side*(crouch?.41:y<.8?.3:.16),.089,0))
  }
  const {hip:base,neck,facing,across,feet}=pose
  root.position.set(0,0,0)
  orient(hip,base,base.clone().add(up),facing)
  orient(spine,base,neck,facing)
  const skull=neck.clone().add(V(0,.146,0))
  const gaze=batting?V(.28,-.08,-1):facing
  orient(head,skull,skull.clone().add(V(0,1,batting?-.16:0)),gaze)
  for(const [i,{upper,lower,shoe,side}] of legs.entries()){
    const joint=base.clone().addScaledVector(across,.094*side)
    const foot=feet[i]
    const forward=facing.clone().addScaledVector(across,side*.19).normalize()
    const knee=hinge(joint,foot,forward.clone(),.438,.438)
    segment(upper,joint,knee,.43,forward)
    segment(lower,knee,foot,.43,forward)
    const toe=batting?V(1,0,side<0?-.46-pose.step:-.1):forward
    orient(shoe,foot,foot.clone().add(up),toe)
  }
  for(const {humerus,radius,hand,side} of arms){
    const shoulder=blend(base,neck,.81).addScaledVector(across,side*.197)
    let wrist,pole
    if(runner){
      wrist=V(direction*side*.32,.92+side*.096*stride,direction*(.16-side*.33*stride))
      if(side===1)pose.grip=wrist
      pose.axis=V(direction*.25,-.68,-direction*.69)
      pole=V(side,-1,-direction)
    }else if(batting){
      wrist=pose.grip.clone().addScaledVector(pose.axis,side*.06)
      pole=V(side*.55,-1,side*.92)
    }else if(bowling){
      const {angle,pump,gather,release,follow,recover,spin,sign}=pose
      const a=side===1?angle:-pump*.78+2.74*gather-1.18*release-2.24*follow+.84*recover
      const extension=side===1?.48+.15*release-.13*recover:.46+.1*gather
      const lateral=side===1 && spin?sign*.28*Math.sin(a):side*.04
      wrist=shoulder.clone().add(V(lateral,-Math.cos(a)*extension,Math.sin(a)*extension))
      if(side===1){
        const lock=release*(1-follow)
        wrist.lerp(V(.19,2.03,0),lock)
        wrist.x-=.39*follow*(1-recover)
      }
      pole=V(side*.31,-.38,-1)
    }else{
      wrist=role==='partner'?V(side*.32,.74,.11):V(side*.135,crouch?.37:.58,keeper?-.53:.48)
      pole=V(side,-1,0)
    }
    const elbow=hinge(shoulder,wrist,pole,.327,.334)
    segment(humerus,shoulder,elbow,.32,facing)
    segment(radius,elbow,wrist,.32,facing)
    orient(hand,wrist,wrist.clone().add(up),facing)
  }
  if(bat){
    const grip=pose.grip??V(.32,.74,.11)
    const axis=pose.axis??V(.17,-.98,0)
    orient(bat,grip,grip.clone().add(axis),V(0,0,1))
  }
  if(held)held.visible=(state.elapsed??-1)<0
  root.position.set(x,0,z)
  root.updateMatrixWorld(true)
}

export function createTeam(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene()
  scene.add(new T.HemisphereLight(0xe7f3ff,0xe0cda7,1.54))
  const key=new T.DirectionalLight(0xfff3de,2.26)
  key.position.set(-7,12,-13)
  key.target.position.set(0,0,-8)
  key.castShadow=true
  Object.assign(key.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:.1,far:55})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.mapSize.set(1024,1024)
  key.shadow.bias=-.0003
  scene.add(key,key.target)
  const fill=new T.DirectionalLight(0xcde4ff,1.52)
  fill.position.set(6,5,4)
  scene.add(fill)
  const turf=new T.Mesh(new T.PlaneGeometry(100,100),new T.ShadowMaterial({opacity:.32}))
  turf.rotation.x=-Math.PI/2
  turf.receiveShadow=true
  scene.add(turf)
  const teams=[false,true].map(test=>['bat','bowl','partner','keeper',...Array(7).fill('field')].map(role=>{
    const rig=createPlayer(role,test)
    rig.root.traverse(mesh=>{if(mesh.isMesh)mesh.castShadow=true})
    scene.add(rig.root)
    return rig
  }))
  return (ctx,camera,state,positions,w,h,scale,showKeeper)=>{
    const {test,stop}=state
    const size=renderer.domElement
    if(size.width!==Math.floor(w*scale)||size.height!==Math.floor(h*scale))renderer.setSize(w*scale,h*scale,false)
    for(const [index,team] of teams.entries())for(const player of team)player.root.visible=index===Number(test)
    const [bat,bowl,partner,keeper,...field]=teams[Number(test)]
    const progress=1-Math.abs((state.travel||0)%2-1)
    const lane=smooth((state.travel||0)*7)
    posePlayer(bat,state,-.4-.71*lane,-1.17-17.85*progress)
    const t=state.elapsed??-2
    posePlayer(bowl,state,.49-.39*smooth(t/.75),-19+bowlingTravel(state))
    posePlayer(partner,state,-1.98, -19+17.85*progress)
    keeper.root.visible=showKeeper
    if(showKeeper)posePlayer(keeper,state,1.48,1.7)
    positions.forEach((f,i)=>{
      const chasing=stop?.name===f.name
      const progress=chasing?fieldProgress(stop,state.after):0
      const x=chasing?f.x+(stop.target-f.x)*progress:f.x
      const z=chasing?f.z+((stop.targetZ??f.z)-f.z)*progress:f.z
      posePlayer(field[i],state,x,z,chasing && progress>.78)
    })
    renderer.render(scene,camera)
    ctx.drawImage(size,0,0,w,h)
  }
}
