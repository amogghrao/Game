import {start,delivery,resolve,score,lead,windowSeconds} from './match.mjs'
import {draw,cycleView} from './ground.mjs'
const el=id=>document.getElementById(id)
let m, aim=0, phase, ball, shot, release, outcome, frame, audio, muted=false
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
  el('label').textContent=m.test?'DAY 5  /  FINAL SESSION':'TARGET 281  /  VS AUS'
  el('need').textContent=m.test?'Survive '+m.left+' balls':Math.max(0,281-m.runs)+' off '+m.left+' balls'
  el('rate').textContent=m.end || (m.test?(10-m.wickets)+' wickets left  ·  Hold for a draw':'Required rate  '+((281-m.runs)*6/m.left).toFixed(2))+(m.dots>1?'  ·  '+m.dots+' dots':'')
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
  el('play').hidden=false
  el('meter').hidden=true
  el('play').innerHTML=(m.end?'Play again':m.history.length?'Next ball':'Face ball')+' <kbd>Space</kbd>'
  el('hint').textContent=m.end?'':m.test?'Leave wide balls. Defend the stumps.':'Tap S early for a single or time it for four'
  draw({test:m.test,run:0,aim})
}
function reset(test){
  cancelAnimationFrame(frame)
  document.querySelectorAll('[data-shot]').forEach(b=>b.classList.remove('selected'))
  m=start(test)
  el('test').classList.toggle('on',test)
  el('odi').classList.toggle('on',!test)
  el('message').textContent=''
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
  phase='run'
  shot=null
  outcome=null
  ball=delivery(m)
  release=performance.now()+1150
  el('message').textContent=''
  el('play').hidden=true
  el('meter').hidden=false
  el('hint').textContent='Choose a shot now or wait for green'
  el('tick').style.left='0%'
  el('zone').style.left=100*(1-(lead+windowSeconds)/ball.duration)+'%'
  el('zone').style.width=100*(lead+windowSeconds)/ball.duration+'%'
  el('zone').style.setProperty('--sweet',100*windowSeconds/(lead+windowSeconds)+'%')
  frame=requestAnimationFrame(animate)
}
function choose(n){
  aim=n
  if(shot && (phase==='run'||phase==='flight'))shot.aim=aim
  el('direction').textContent=['Leg side','Straight','Off side'][aim+1]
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
  const run=Math.min(1,Math.max(0,1+t/1.15))
  let position=null
  if(t>=0 && phase==='run'){
    phase='flight'
    if(!shot)el('hint').textContent=ball.speed+' km/h  ·  '+(Math.abs(ball.x)<.14?'On the stumps':ball.x>0?'Outside off':'Down leg')
  }
  el('tick').style.left=Math.min(99,Math.max(0,p*100))+'%'
  if(!shot && after>=-lead-windowSeconds && !outcome){
    el('hint').textContent='Play now  ·  S drive  /  D defend'
  }
  if(p>=0){
    const bounce=1-ball.bounce/17.78
    const progress=Math.min(1,p)
    const u=(progress-bounce)/(1-bounce)
    const y=p<bounce?2.03*(1-(p/bounce)**1.5):Math.max(.04,ball.height*u*(1.32-.32*u))
    position=[.68*(1-progress)+ball.x*progress+ball.swing*4*progress*(1-progress),y,-19+17.78*progress]
    if(p>=bounce && !ball.bounced){tone(128,.09);ball.bounced=true}
  }
  if(after>=(shot ? 0 : .12) && !outcome){
    outcome=resolve(ball,shot)
    phase='result'
    const [runs,reason]=outcome
    document.querySelectorAll('[data-shot]').forEach(b=>b.classList.remove('selected'))
    score(m,runs)
    update()
    el('meter').hidden=true
    el('message').textContent=m.end || (runs==='W'?'Wicket':runs===0?'Dot ball':runs===1?'1 run':runs+' runs')+'  ·  '+reason
    if(m.end)el('hint').textContent=reason
    else if(shot?.queued)el('hint').textContent='Early selection'
    else if(shot && shot.type!=='Leave'){
      el('hint').textContent=Math.round(Math.abs(shot.offset)*1000)+' ms '+(shot.offset<0?'early':'late')
    }else el('hint').textContent=''
    tone(runs==='W'?82:runs?430:170,.19)
  }
  if(outcome && after>=0){
    const runs=outcome[0]
    if(runs>0 || outcome[1].startsWith('Caught')){
      const flight=after
      position=[ball.x+shot.aim*flight*13,Math.max(.08,ball.height+flight*(shot.type==='Loft'?10:2)-5*flight*flight),-1.22-flight*29]
    }else if(outcome[1]==='Solid defence')position=[ball.x,.08,-1.22-after*1.5]
    else if(after>.34)position=null
    else position[2]+=after*11
  }
  draw({test:m.test,run,after,elapsed:t,shot,delivery:ball,aim:shot?.aim??aim,
    ball:position,mark:p<.7?ball:null})
  if(after<1.1)frame=requestAnimationFrame(animate)
  else ready()
}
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
  const direction={ArrowLeft:-1,ArrowUp:0,ArrowRight:1}[e.code]
  const type={KeyS:'Drive',KeyW:'Loft',KeyD:'Defend',KeyL:'Leave'}[e.code]
  if(e.code==='KeyC')changeView()
  if(e.code==='Space'){e.preventDefault();play()}
  if(direction!==undefined)choose(direction)
  if(type)swing(type)
})
reset(false)
