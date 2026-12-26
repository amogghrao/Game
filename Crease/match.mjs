import {contact,flight,intercept} from './physics.mjs'
export {lead,shotSlope} from './physics.mjs'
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

// Positive x is off side. The tactical map and interception tests share these positions.
export function fieldPositions(guard) {
  return [-1,1].flatMap(side => [
    {side, deep:true, x:side*(side===guard?17:10), z:-49,name:side>0?'Long-off':'Long-on'},
    {side, deep:false, x:side*(side===guard ? 5.7 : 9.8), z:-15,name:side>0?'Mid-off':'Mid-on'},
    {side,deep:false,x:side*30,z:-28,name:side>0?'Cover':'Midwicket'}
  ]).concat(guard===-1 ? {x:-48,z:-22,deep:true,name:'Deep square leg'} : {x:0,z:-52,deep:true,name:'Straight boundary'})
}

export function cordon(test){
  return [{x:0,z:6,name:'Keeper'},{x:2.35,z:5.7,name:'First slip'},
    ...(test?[{x:4.1,z:5.1,name:'Second slip'}]:[])]
}

export const returningBowler={x:.1,z:-16.85,name:'Bowler',bowler:true}

export function fieldShot(ball,shot,guard,test=false){
  const hit=contact(ball,shot)
  if(hit.kind==='miss'||hit.kind==='leave'){
    const bowled=Math.abs(ball.x)<.14 && ball.height<.73
    const time=(bowled?1.22:6)/hit.vz
    const at=t=>[ball.x,ball.height,-1.22+t*hit.vz]
    return {runs:bowled?'W':0,time,path:{hit,at},reason:bowled?'Bowled':hit.kind==='leave'?'Left alone':'Beaten'}
  }
  const path=flight(hit)
  if(hit.kind==='block')return {path,time:.55,runs:0,reason:'Solid defence'}
  const field=hit.kind==='edge'?cordon(test).map(f=>({...f,cordon:true})):
    [returningBowler,...fieldPositions(guard)]
  return intercept(path,field)
}

// Time is accelerated between wickets. A call starts immediately or queues one more run.
export const crossing=2.0
export function runningPlay(outcome){
  if(!outcome.live)return null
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
