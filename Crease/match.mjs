export function testScenario(previous, random=Math.random) {
  // Sample uniformly while skipping the previous starting value.
  function pick(min,max,skip) {
    const exclude=skip>=min && skip<=max
    const value=min+Math.floor(random()*(max-min+1-Number(exclude)))
    return exclude && value>=skip ? value+1 : value
  }
  const overs=pick(2,6,previous?.overs)
  const wickets=pick(6,9,previous?.wickets)
  const runs=186
  const target=pick(runs+5*overs,runs+10*overs,previous?.target)
  return {overs,wickets,runs,target}
}

export function start(test, scenario=test ? testScenario() : {overs:3,wickets:6,runs:254,target:281}) {
  const {overs,wickets,runs,target}=scenario
  return {test, target, pitch:makePitch(test), runs, wickets, left:overs*6, nextBatter:2,
    striker:0, partner:1, players:['R. Mehra','A. Nair','K. Dev','V. Shah','J. Rai'].map((name,i) =>
      ({name, runs:[42,13,0,0,0][i], balls:[test ? 113 : 36,test ? 57 : 11,0,0,0][i]})),
    guard:1, history:[], dots:0, end:''}
}

const seam = {name:'M. Hale', style:'Seam', spin:0}
const off = {name:'N. Roy', style:'Off spin', spin:-1}
const leg = {name:'Z. Khan', style:'Leg spin', spin:1}
const quick = {name:'J. Reed', style:'Fast', spin:0}

export function bowler(match) {
  const rotation=match.test ? [off,seam,leg,quick] : [seam,leg,quick]
  return rotation[Math.floor(match.history.length/6)%rotation.length]
}

// A right-hander sees off spin turn left and leg spin turn right.
// Each patch keeps its own wear so repeated good-length balls change the surface.
export function makePitch(test) {
  return [-.36,0,.36].flatMap(x=>[2.8,4.6,6.4].map(length=>({
    x,length,wear:test ? (x===0 ? .34 : .68)+(length===4.6 ? .14 : 0) : .09
  })))
}

export function delivery(match, random = Math.random) {
  const {spin,style}=bowler(match)
  const attacking=match.dots>=2 || match.left<=6
  const variation=random()<.25
  const speed=spin ? 76+Math.floor(random()*17) :
    (variation ? 110 : style==='Fast' ? 136 : 125)+Math.floor(random()*10)
  const bounce=spin ? 3.3+random()*2.7 : 2+random()*5
  const side=spin ? -spin : random()<.5 ? -1 : 1
  const attackingLine=random()<(attacking ? .68 : .38)
  const landing=side*((attackingLine ? (spin ? .27 : .055) : .43)+(random()-.5)*.16)
  const distance=p=>Math.hypot((landing-p.x)/.36,(bounce-p.length)/1.8)
  const patch=match.pitch.reduce((a,b)=>distance(a)<distance(b)?a:b)
  const grip=patch.wear
  const turn=spin ? spin*(variation ? .035 : .105+grip*.23)*(bounce/4.6) :
    (random()-.5)*(.12+grip*.32)*(variation ? 1.35 : 1)
  const irregular=random()<grip*.53
  const deviation=irregular ? (random()<.55 ? -.25 : .26) : 0
  const height=Math.max(.09,.19+(bounce-2)*.14+deviation)
  const duration=1.39+(138-speed)*.008+grip*(spin ? .12 : .04)
  const kind=spin ? (variation ? 'Slider' : style) : (variation ? 'Cutter' : style)
  return {x:landing+turn,landing,turn,spin,kind,patch,grip,deviation,bounce,height,
    speed,duration,swing:spin ? -spin*.09 : (random()-.5)*.4}
}

export function trajectory(ball,progress) {
  const p=Math.min(1,Math.max(0,progress))
  const bounce=1-ball.bounce/17.78
  const flight=Math.min(1,p/bounce)
  const u=Math.max(0,(p-bounce)/(1-bounce))
  const x=.68*(1-flight)+ball.landing*flight+ball.swing*4*flight*(1-flight)+ball.turn*u
  const y=p<bounce ? .04+1.99*(1-flight**1.5) : .04+(ball.height-.04)*u*(1.32-.32*u)
  return [x,y,-19+17.78*p]
}

export function readBounce(ball) {
  if(ball.deviation<0)return 'Keeps low'
  if(ball.deviation>0)return 'Extra bounce'
  if(Math.abs(ball.turn)<.055)return 'Skids on'
  return ball.turn<0 ? 'Breaks left' : 'Breaks right'
}

// Input is timed against the start of the downswing, before physical contact.
export const lead = .26
export const windowSeconds = .35

export function resolve(ball, shot) {
  const straight = Math.abs(ball.x) < .14
  if (!shot || shot.type === 'Leave') {
    return straight && ball.height < .73 ? ['W','Bowled'] : [0,'Left alone']
  }
  const error = Math.abs(shot.offset)
  const wrongSide = ball.x * shot.aim < -.18
  const movement=Math.abs(ball.turn??0)
  const uneven=Math.abs(ball.deviation??0)
  const threatening=straight && ball.height<.73
  const outside=ball.x>.29
  if (shot.type === 'Defend') {
    // A fixed early bat leaves a gap if the ball moves. Soft hands buy time.
    if (ball.x>.48 && movement>.09) return ['W','Reached wide · edged to slip']
    if (outside && error>.14) return ['W','Outside edge to slip']
    if (threatening && error>.32-movement*.32-uneven*.4) {
      return ['W',uneven && ball.deviation<0 ? 'Kept low · bowled' : 'Through the gate']
    }
    if (error>.27 && (movement>.21 || ball.deviation>0)) return ['W','Gloved to keeper']
    return [0,'Solid defence']
  }
  if (ball.x>.48 && movement>.09 && shot.aim<=0) return ['W','Flashed to slip']
  if (shot.type !== 'Loft' && error>.36) {
    if (threatening) return ['W','Through the gate']
    if (outside || movement>.23) return ['W','Caught behind']
    return [0,'Beaten']
  }
  const loft = shot.type === 'Loft'
  const quality = error + movement*.16 + uneven*.18 + (wrongSide ? .17 : 0) +
    (shot.aim === 0 && !straight ? .05 : 0)
  if (loft && quality > .29) return ['W','Caught in the deep']
  if (wrongSide && quality > .52) return ['W','Caught behind']
  if (quality <= .135) return [loft ? 6 : 4,'Perfect timing']
  if (quality <= .235) return [2,'In the gap']
  if (quality <= .41 || (!wrongSide && !loft)) return [1,shot.queued ? 'Guided single' : 'Quick single']
  return [0,'Straight to cover']
}

// Positive x is off side. The tactical map and interception tests share these positions.
export function fieldPositions(guard) {
  return [-1,1].flatMap(side => [
    {side, deep:true, x:side*8.3, z:-36,name:side>0?'Long-off':'Long-on'},
    {side, deep:false, x:side*(side===guard ? 5.7 : 9.8), z:-15,name:side>0?'Mid-off':'Mid-on'}
  ])
}

export function cordon(test){
  return [{x:0,z:6,name:'Keeper'},{x:2.35,z:5.7,name:'First slip'},
    ...(test?[{x:4.1,z:5.1,name:'Second slip'}]:[])]
}

export function shotSlope(aim){
  return Math.sign(aim)*(Math.abs(aim)===2?.72:.4)
}

function edge(ball,shot,test){
  const slope=shot.type==='Defend' || ball.x>.29
    ? .15+Math.abs(ball.turn??0)*1.55+Math.min(.27,Math.abs(shot.offset)*.62)
    : (ball.turn??0)*.58
  const speed=shot.type==='Defend'?10:15
  for(const f of cordon(test)){
    const time=(f.z+1.22)/speed
    const target=ball.x+slope*(f.z+1.22)
    const height=ball.height+2.64*time-4.9*time*time
    if(height>.09 && height<2 && Math.abs(target-f.x)<.48+Math.max(0,time-.22)*1.68){
      return {runs:'W',reason:'Edge · '+f.name,stop:{...f,target,time},slope,edge:true,catchHeight:height}
    }
  }
  return {runs:2,reason:'Edge past the cordon',edge:true,slope,speed}
}

// Once the ball slows, the closest available fielder runs to the pickup.
function chase(ball,outcome,guard,test){
  const distance=outcome.edge?14:outcome.runs===1?19:34
  const x=ball.x+distance*outcome.slope
  const z=-1.22+(outcome.edge?distance:-distance)
  const candidates=outcome.edge?cordon(test):fieldPositions(guard)
  const gap=f=>Math.hypot(f.x-x,f.z-z)
  const f=candidates.sort((a,b)=>gap(a)-gap(b))[0]
  const flight=outcome.lob?2.24:outcome.runs===1?1.04:1.62
  const time=Math.max(flight,.23+gap(f)/6.4)
  return {...outcome,stop:{...f,target:x,targetZ:z,time,flight}}
}

export function fieldShot(ball,shot,guard,test=false){
  const [runs,reason]=resolve(ball,shot)
  if(shot?.type==='Loft' && Math.abs(shot.offset)>.54){
    const bowled=Math.abs(ball.x)<.14 && ball.height<.73
    return {runs:bowled?'W':0,reason:bowled?'Bowled':'Swing and miss'}
  }
  if(runs==='W' && /slip|keeper|behind/i.test(reason)){
    const result=edge(ball,shot,test)
    return result.stop?result:chase(ball,result,guard,test)
  }
  const aerial=runs==='W' && reason==='Caught in the deep'
  if(!shot || (!aerial && (runs==='W'||!runs||runs===6)))return {runs,reason,slope:shotSlope(shot?.aim??0)}
  const side=Math.sign(shot.aim)
  const slope=shotSlope(shot.aim)+Math.max(-.12,Math.min(.12,shot.offset*.32))
  const speed=aerial?17:runs===4?29:runs===2?22:16
  const field=fieldPositions(guard).filter(f=>f.side===side).reverse()
  if(!side)field.push({x:.10,z:-16.85,name:'Bowler',bowler:true})
  for(const f of field){
    const distance=-f.z-1.22
    const time=distance/speed
    const target=ball.x+slope*distance
    const gap=Math.abs(target-f.x)
    const reach=f.bowler?.54:.58+Math.max(0,time-.23)*4.6
    if(gap>reach)continue
    const stop={...f,target,time}
    if(aerial){
      const height=ball.height+10.5*time-4.9*time*time
      if(height>.1 && height<2.35)return {runs:'W',reason:'Caught · '+f.name,stop,slope,catchHeight:height}
      continue
    }
    // A firm drive can beat the bowler, who is still following through.
    if(f.bowler && runs===4)continue
    if(!f.deep)return {runs:gap<.85?0:1,reason:(gap<.85?'Stopped at ':'Diving stop at ')+f.name,stop,slope}
    return {runs:Math.min(2,runs),reason:'Fielded at '+f.name,stop,slope}
  }
  if(aerial)return chase(ball,{runs:2,reason:'Loft falls safe',slope,lob:true},guard,test)
  if(runs<4)return chase(ball,{runs,reason:'Into the gap',slope},guard,test)
  return {runs,reason:runs===4?'Through the gap':reason,slope}
}

// Time is accelerated between wickets. A call starts immediately or queues one more run.
export const crossing=1.28
export function runningPlay(outcome){
  if(outcome.runs!==1 && outcome.runs!==2 && !(outcome.stop && outcome.runs===0))return null
  const pickup=outcome.stop.time
  const back=.27+Math.hypot(outcome.stop.target,outcome.stop.targetZ??outcome.stop.z)/22
  return {pickup,deadline:pickup+back,starts:[]}
}
export function callRun(play,now){
  const last=play.starts.at(-1)
  if(play.hold || now>=play.deadline || play.starts.length>=3 || last>now)return
  play.starts.push(Math.max(now,(last??-crossing)+crossing))
}
export function holdRun(play,now){
  if(play.starts.at(-1)>now)play.starts.pop()
  play.hold=true
}
export function runningResult(play){
  const completed=play.starts.filter(t=>t+crossing<=play.deadline).length
  return {completed,out:completed<play.starts.length}
}

export function score(m, result, aim=0, ball, runOut=null) {
  if (m.end) return
  if(ball?.patch)ball.patch.wear=Math.min(1,ball.patch.wear+(m.test ? .055 : .022))
  m.left--
  m.history.push(result)
  if (result>=2 && aim) m.guard=Math.sign(aim)
  else if (m.left%6===0) m.guard*=-1
  const batter = m.players[m.striker]
  batter.balls++
  m.dots = result===0 ? m.dots+1 : 0
  if (result==='W') {
    // A throw to the striker’s end dismisses the runner coming back to it.
    const completed=runOut?.completed??0
    m.runs+=completed
    batter.runs+=completed
    if(runOut && completed%2===0)[m.striker,m.partner]=[m.partner,m.striker]
    m.wickets++
    if (m.wickets<10) m.striker = m.nextBatter++
  } else {
    batter.runs+=result
    m.runs+=result
  }
  if ((result%2===1) !== (m.left%6===0)) [m.striker,m.partner]=[m.partner,m.striker]
  const margin=m.target-1-m.runs
  if (m.runs>=m.target) m.end=m.test ? 'Test won' : 'Chase complete'
  else if (m.test && m.wickets===10) m.end=margin===0 ? 'Test tied' : 'All out · Test lost'
  else if (m.test && !m.left) m.end='Stumps · Test drawn'
  else if (!m.test && (m.wickets===10 || !m.left)) {
    m.end=margin===0 ? 'Match tied' : 'Lost by '+margin+(margin===1?' run':' runs')
  }
}
