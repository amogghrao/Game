import {fieldPositions,cordon,shotSlope,runningPlay,holdRun,callRun,runningResult,crossing,start,testScenario,bowler,delivery,trajectory,readBounce,fieldShot,score,lead,windowSeconds} from './match.mjs'
import {draw,cycleView} from './ground.mjs'
const el=id=>document.getElementById(id)
let running,resultTime,previousTest, m, aim=0, phase, ball, shot, release, outcome, frame, audio, muted=false
const lanes=['Wide leg','Leg side','Straight','Off side','Wide off']
const map=el('map').getContext('2d')
function fieldMap(pos=null,after=0){
  const guard=outcome?ball.guard:m.guard
  const X=x=>210+3.48*x,Y=z=>210+3.48*(z+10)
  function dot(x,z,r,color){
    map.fillStyle=color
    map.beginPath()
    map.arc(X(x),Y(z),r,0,Math.PI*2)
    map.fill()
  }
  function path(x,z,a,b,color,width=3){
    map.strokeStyle=color
    map.lineWidth=width
    map.beginPath()
    map.moveTo(X(x),Y(z))
    map.lineTo(X(a),Y(b))
    map.stroke()
  }
  map.clearRect(0,0,420,420)
  dot(0,-10,203,'#a5c6b4')
  dot(0,-10,200,'#092537ee')
  dot(0,-10,116,'#184338')
  path(0,-19,0,-1,'#c5ad82',12)
  map.font='bold 20px Arial'
  map.textAlign='center'
  map.fillStyle='#c0d5df'
  map.fillText('LEG',57,211)
  map.fillText('OFF',361,211)
  const slope=shotSlope(aim)
  if(!outcome){
    map.setLineDash([10,6])
    path(0,-1.22,slope*46,-47.22,'#9cf1d6',4)
    map.setLineDash([])
    dot(slope*46,-47.22,6,'#9cf1d6')
  }
  const field=[...fieldPositions(guard),...cordon(m.test),{x:.1,z:-16.85,name:'Bowler'}]
  for(const f of field){
    const stop=outcome?.stop
    const active=stop?.name===f.name
    const progress=active?Math.max(0,Math.min(1,(after-.18)/(stop.time-.18))):0
    const x=active?f.x+(stop.target-f.x)*progress:f.x
    const z=active?f.z+((stop.targetZ??stop.z)-f.z)*progress:f.z
    dot(x,z,7,'#00192b')
    dot(x,z,5.3,active?'#ff743e':'#ffc859')
  }
  const travel=runningDistance(after)
  const progress=1-Math.abs(travel%2-1)
  dot(-2,-1.22-progress*17.78,5,'#50c3ff')
  dot(2,-19+progress*17.78,5,'#50c3ff')
  if(pos){
    const [x,,z]=pos
    if(outcome){
      const end=running && after>running.pickup?shotPosition(running.pickup):pos
      path(ball.x,-1.22,end[0],end[2],'#ffffffaa')
      path(end[0],end[2],x,z,'#ff9457',4)
    }
    dot(x,z,6,'white')
  }
  el('plan').textContent=outcome?outcome.reason:lanes[aim+2]+' · '+(aim===0?'Bowler':(Math.sign(aim)===guard)===(Math.abs(aim)===1)?'Guarded':'Gap')
}
function runningDistance(now){
  return running?.starts.reduce((n,start)=>n+Math.max(0,Math.min(1,(now-start)/crossing)),0)??0
}
function requestRun(){
  if(!running || running.hold || phase!=='running')return
  const now=(performance.now()-release)/1000-ball.duration
  if(running.starts.length<m.target-m.runs)callRun(running,now)
}
function hold(){
  if(phase!=='running')return
  const now=(performance.now()-release)/1000-ball.duration
  holdRun(running,now)
}
function shotPosition(after){
  const {runs,stop,slope=0,edge,catchHeight,lob}=outcome
  const end=running?.pickup??stop?.time??(runs===6?1.93:runs===4?1.86:.31)
  const p=Math.min(1,after/(stop?.flight??end))
  let x=ball.x,z=-1.22,y=ball.height
  if(stop){
    x+=(stop.target-x)*p
    z+=((stop.targetZ??stop.z)-z)*p
  }else if(runs===4 || runs===6){
    const distance=56/Math.sqrt(1+slope*slope)
    x+=distance*slope*p
    z+=(edge?1:-1)*distance*p
  }else z+=(outcome.reason==='Solid defence'?-1:6)*p
  const peak=catchHeight?4.9*end*end/4:runs===6?8:lob?5:edge?.55:0
  y=y*(1-p)+(catchHeight??(runs===6?3:.08))*p+4*peak*p*(1-p)
  if(!peak && !edge && runs!=='W' && shot && shot.type!=='Leave')y=Math.max(.075,ball.height-after*3)
  if(running && after>end){
    const u=Math.min(1,(after-end)/(running.deadline-end))
    x*=1-u
    z*=1-u
    y=.2+4*1.5*u*(1-u)
  }
  return [x,y,z]
}
function finishBall(result,reason,runOut=null){
  phase='result'
  el('calls').hidden=true
  score(m,result,shot?.aim,ball,runOut)
  update()
  const label=result==='W'?'Wicket':result===0?'Dot ball':result===1?'1 run':result+' runs'
  el('message').textContent=m.end || label+' · '+reason
  el('hint').textContent=m.end?reason:''
  tone(result==='W'?82:result?430:170,.19)
}
function tone(freq,duration){
  if (!audio || muted)return
  const osc=audio.createOscillator(), gain=audio.createGain()
  osc.type='triangle'
  osc.frequency.value=freq
  osc.connect(gain).connect(audio.destination)
  gain.gain.setValueAtTime(.15,audio.currentTime)
  gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration)
  osc.start()
  osc.stop(audio.currentTime+duration)
}
function update(){
  el('total').textContent=m.runs+'/'+m.wickets
  const played=(m.test?90:50)*6-m.left
  el('overs').textContent=Math.floor(played/6)+'.'+played%6+' ov'
  const player=m.players[m.striker]
  el('bats').textContent=player.name+'  •  '+player.runs+'* ('+player.balls+')'
  const needed=m.target-m.runs
  const wickets=m.wickets===9?'Last wicket':(10-m.wickets)+' wickets left'
  el('label').textContent=(m.test?'DAY 5  /  ':'')+'TARGET '+m.target+(m.test?'':'  /  VS AUS')
  const time=m.test && m.left%6===0 ? m.left/6+(m.left===6?' over':' overs') : m.left+(m.left===1?' ball':' balls')
  el('need').textContent=m.end || needed+' off '+time
  el('rate').textContent=m.end ? m.left+(m.left===1?' ball left':' balls left')
    : m.test ? wickets+'  ·  '+(needed===1?'Scores level':'Hold for a draw')
    : 'Required rate  '+(needed*6/m.left).toFixed(2)+(m.dots>1?'  ·  '+m.dots+' dots':'')
  const over=m.history.slice(-((m.history.length%6)||6))
  el('over').replaceChildren()
  for(let i=0;i<6;i++){
    const node=document.createElement('span')
    node.textContent=over[i]===0?'•':over[i]??''
    node.className=over[i]==='W'?'out':over[i]?'hit':''
    el('over').append(node)
  }
}
function ready(){
  phase='ready'
  running=outcome=null
  el('calls').hidden=true
  fieldMap()
  const next=bowler(m)
  el('bowler').textContent=m.end?'':next.name+'  ·  '+next.style
  const wear=Math.max(...m.pitch.map(p=>p.wear))
  el('surface').textContent=m.end?'':(wear>.9?'Cracked':wear>.55?'Worn':wear>.15?'Scuffed':'Firm')+' pitch'
  el('play').hidden=false
  el('meter').hidden=true
  el('play').innerHTML=(m.end?'Play again':m.history.length?'Next ball':'Face ball')+' <kbd>Space</kbd>'
  el('hint').textContent=m.end?'':m.test?'S to chase · D or L to save the Test':'Watch the bounce. Play S in the green.'
  el('field').textContent=m.end?'':m.test?'Keeper + 2 slips':'Keeper + 1 slip'
  draw({test:m.test,pitch:m.pitch,run:0,aim,guard:m.guard})
}
function reset(test){
  cancelAnimationFrame(frame)
  document.querySelectorAll('[data-shot]').forEach(b=>b.classList.remove('selected'))
  if(test) previousTest=testScenario(previousTest)
  m=start(test,test ? previousTest : undefined)
  el('reset').title=el('reset').ariaLabel=test?'New Test scenario':'Restart scenario'
  el('test').classList.toggle('on',test)
  el('odi').classList.toggle('on',!test)
  el('message').textContent=''
  phase='ready'
  running=outcome=null
  choose(0)
  update()
  ready()
}
function play(){
  if(phase!=='ready')return
  if(m.end){reset(m.test);return}
  if(!muted && window.AudioContext)audio??=new AudioContext()
  audio?.resume()
  if(m.history.length%6===0)el('over').querySelectorAll('span').forEach(s=>{s.textContent='';s.className=''})
  resultTime=Infinity
  phase='run'
  shot=null
  outcome=null
  ball=delivery(m)
  ball.guard=m.guard
  release=performance.now()+(ball.spin ? 850 : 1150)
  el('message').textContent=''
  el('play').hidden=true
  el('meter').hidden=false
  el('hint').textContent='Wait for the bounce'
  el('tick').style.left='0%'
  el('zone').style.left=100*(1-(lead+windowSeconds)/ball.duration)+'%'
  el('zone').style.width=100*(lead+windowSeconds)/ball.duration+'%'
  el('zone').style.setProperty('--sweet',100*windowSeconds/(lead+windowSeconds)+'%')
  frame=requestAnimationFrame(animate)
}
function choose(n){
  if(phase==='running'||phase==='fielding'||phase==='result')return
  aim=n
  if(shot && (phase==='run'||phase==='flight'))shot.aim=aim
  el('direction').textContent=lanes[aim+2]
  fieldMap()
  document.querySelectorAll('[data-aim]').forEach(b=>b.classList.toggle('chosen',Number(b.dataset.aim)===aim))
}
function swing(type){
  if(phase!=='flight' && phase!=='run')return
  const offset=(performance.now()-release)/1000-ball.duration+lead
  if(offset>lead+.12)return
  shot={type,aim,offset,queued:offset < -windowSeconds}
  el('hint').textContent=type+'  ·  '+el('direction').textContent
  for(const button of document.querySelectorAll('[data-shot]')){
    button.classList.toggle('selected',button.dataset.shot===type)
  }
}
function changeView(){
  el('view').textContent=cycleView()
}
el('view').onclick=changeView
function animate(now){
  const t=(now-release)/1000
  const p=t/ball.duration
  const after=t-ball.duration
  const run=Math.min(1,Math.max(0,1+t/(ball.spin ? .85 : 1.15)))
  let position=null
  if(t>=0 && phase==='run'){
    phase='flight'
    el('bowler').textContent=ball.kind+'  ·  '+ball.speed+' km/h'
    el('surface').textContent=ball.grip>.6?'Landing in rough':'Firm landing'
    if(!shot)el('hint').textContent='Read the line after it pitches'
  }
  el('tick').style.left=Math.min(99,Math.max(0,p*100))+'%'
  if(!shot && after>=-lead-windowSeconds && !outcome){
    el('hint').textContent=m.test?'S drive  /  D defend  /  L leave':'S drive  /  W loft'
  }
  if(p>=0){
    if(p<1-ball.bounce/17.78)el('surface').textContent=(ball.bounce<3.6?'Full':ball.bounce>5.2?'Short':'Good length')+' · '+(ball.landing>.18?'Outside off':ball.landing<-.18?'Leg side':'On line')
    const bounce=1-ball.bounce/17.78
    position=trajectory(ball,p)
    if(p>=bounce && !ball.bounced){
      tone(128,.09)
      ball.bounced=true
      const line=Math.abs(ball.x)<.14?'On line':ball.x>0?'Outside off':'Down leg'
      el('surface').textContent=readBounce(ball)+' · '+line
    }
  }
  if(after>=(shot ? 0 : .12) && !outcome){
    outcome=fieldShot(ball,shot,ball.guard,m.test)
    running=runningPlay(outcome)
    phase=running?'running':'fielding'
    el('meter').hidden=true
    el('calls').hidden=!running
    el('hint').textContent=''
    el('field').textContent=''
    document.querySelectorAll('[data-shot]').forEach(b=>b.classList.remove('selected'))
    if(shot && shot.type!=='Leave')tone(410,.05)
  }
  if(outcome){
    position=shotPosition(after)
    if(phase==='running'){
      const distance=runningDistance(Math.min(after,running.deadline))
      const queued=running.starts.at(-1)>after
      const waiting=running.deadline-after
      el('run').disabled=queued || running.hold || running.starts.length>=Math.min(3,m.target-m.runs)
      el('hint').textContent=(queued?'Next run queued':Math.floor(distance)+' home')+' · Return in '+Math.max(0,waiting).toFixed(1)+'s'
      el('message').textContent=after>=running.pickup?'Throw to keeper':outcome.reason
      if(waiting<=0 || (running.hold && distance>=running.starts.length) || distance>=m.target-m.runs){
        const {completed,out}=runningResult(running)
        finishBall(out?'W':completed,out?'Run out'+(completed?' after '+completed:''):outcome.reason,out?{completed}:null)
        resultTime=Math.min(after,running.deadline)
      }
    }else if(phase==='fielding'){
      const end=outcome.stop?.time??(outcome.runs===6?1.93:outcome.runs===4?1.86:.31)
      if(after>=end){
        finishBall(outcome.runs,outcome.reason)
        resultTime=after
      }
    }
    if(phase==='result' && after>resultTime+.18)position=null
  }
  const trail=[]
  if(p>=0 && position){
    for(let i=7;i>=0;i--){
      const time=after-i*.022
      if(t-i*.022>=0)trail.push(time>=0 && outcome?shotPosition(time):trajectory(ball,1+time/ball.duration))
    }
  }
  fieldMap(position,Math.max(0,Math.min(after,resultTime)))
  draw({test:m.test,pitch:m.pitch,guard:ball.guard,stop:outcome?.stop,run,after,elapsed:t,shot,delivery:ball,aim:Math.sign(shot?.aim??aim),
    trail,travel:runningDistance(Math.min(after,resultTime)),ball:position,mark:p<.7?ball:null})
  if(phase!=='result' || after<resultTime+.71)frame=requestAnimationFrame(animate)
  else ready()
}
el('run').onclick=requestRun
el('hold').onclick=hold
el('play').onclick=play
el('reset').onclick=()=>reset(m.test)
el('odi').onclick=()=>{if(m.test)reset(false)}
el('test').onclick=()=>{if(!m.test)reset(true)}
el('sound').onclick=()=>{
  muted=!muted
  el('sound').classList.toggle('muted',muted)
  el('sound').ariaLabel=muted?'Enable sound':'Mute sound'
}
for(const b of document.querySelectorAll('[data-aim]'))b.onclick=()=>choose(Number(b.dataset.aim))
for(const b of document.querySelectorAll('[data-shot]')){
  b.onpointerdown=()=>swing(b.dataset.shot)
  b.onclick=e=>{if(!e.detail)swing(b.dataset.shot)}
}
window.addEventListener('keydown',e=>{
  if(e.repeat || e.metaKey || e.ctrlKey || e.altKey)return
  if(e.code==='KeyR')requestRun()
  if(e.code==='KeyX')hold()
  const direction={KeyQ:-2,KeyE:2,ArrowLeft:-1,ArrowUp:0,ArrowRight:1}[e.code]
  const type={KeyS:'Drive',KeyW:'Loft',KeyD:'Defend',KeyL:'Leave'}[e.code]
  if(e.code==='KeyC')changeView()
  if(e.code==='Space'){e.preventDefault();play()}
  if(direction!==undefined)choose(direction)
  if(type)swing(type)
})
reset(false)
