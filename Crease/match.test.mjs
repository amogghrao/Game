import assert from 'node:assert/strict'
import {runningPlay,runningResult,callRun,holdRun,start,testScenario,score,resolve,fieldShot,delivery,trajectory,bowler} from './match.mjs'

const chase=start(false)
score(chase,0)
assert.equal(chase.left,17)
assert.equal(chase.dots,1)
score(chase,1)
assert.equal(chase.striker,1)
for(const runs of [4,4,4,1]) score(chase,runs)
assert.equal(chase.striker,1)
for(const runs of [6,6,1]) score(chase,runs)
assert.equal(chase.end,'Chase complete')
score(chase,6)
assert.equal(chase.runs,281)
const tie=start(false)
for(const runs of [6,6,6,6,2,...Array(13).fill(0)])score(tie,runs)
assert.equal(tie.end,'Match tied')
const dayFive={runs:186,target:217,wickets:8,overs:4}
const hold=start(true,dayFive)
for(let i=0;i<24;i++)score(hold,0)
assert.equal(hold.end,'Stumps · Test drawn')
const collapse=start(true,dayFive)
score(collapse,'W')
assert.equal(collapse.players[collapse.striker].balls,0)
score(collapse,'W')
assert.equal(collapse.end,'All out · Test lost')
const yorker={x:0,height:.18}
assert.equal(resolve(yorker,null)[0],'W')
assert.equal(resolve(yorker,{type:'Defend',offset:-.1})[0],0)
assert.equal(resolve({...yorker,x:.45},null)[0],0)
assert.equal(resolve(yorker,{type:'Loft',offset:0,aim:0})[0],6)

// An early drive cannot guarantee a single.
for (const x of [-.42,0,.52]) {
  const ball={x,height:.45}
  assert.equal(resolve(ball,{type:'Drive',offset:-1.3,queued:true,aim:0})[0],x<0 ? 0 : "W")
  assert.equal(resolve(ball,{type:'Drive',offset:-.08,aim:0})[0],4)
  assert.equal(resolve(ball,{type:'Drive',offset:.12,aim:Math.sign(x)})[0],4)
  assert.equal(resolve(ball,{type:'Loft',offset:-.45,aim:0})[0],'W')
}

const drive={type:'Drive',aim:1,offset:0}
const stopped=fieldShot(yorker,drive,1)
assert.equal(stopped.runs,0)
assert.equal(stopped.stop.deep,false)
const gap=fieldShot(yorker,drive,-1)
assert.equal(gap.runs,4)
const chased=fieldShot(yorker,{...drive,offset:-.19},-1)
assert.equal(chased.runs,2)
assert.equal(chased.stop.deep,true)
const shifting=start(false)
score(shifting,2,-1)
assert.equal(shifting.guard,-1)
assert.equal(fieldShot(yorker,{...drive,aim:0},1).runs,4)

const lateTest=start(true,dayFive)
const turner=delivery(lateTest,()=>.5)
const landing=trajectory(turner,1-turner.bounce/17.78)
assert.ok(Math.abs(landing[0]-turner.landing)<1e-8)
assert.ok(turner.x<turner.landing)
assert.equal(trajectory(turner,1)[0],turner.x)
const initialWear=turner.patch.wear
score(lateTest,0,0,turner)
assert.ok(turner.patch.wear>initialWear)
for(let i=0;i<5;i++)score(lateTest,0)
assert.equal(bowler(lateTest).style,'Seam')
for(let i=0;i<6;i++)score(lateTest,0)
assert.ok(delivery(lateTest,()=>.5).turn>0)
const low={x:.02,height:.19,turn:-.28,deviation:-.25}
const block={type:'Defend',aim:0,offset:0}
assert.equal(resolve(low,{...block,offset:-.7})[0],'W')
assert.equal(resolve(low,block)[0],0)
const tempting={x:.55,height:.55,turn:.16}
assert.equal(resolve(tempting,block)[0],'W')
assert.equal(resolve(tempting,null)[0],0)
assert.equal(resolve(low,null)[0],'W')

function finishTest(results) {
  const match=start(true,dayFive)
  assert.equal(match.target-match.runs,31)
  for(const result of results) score(match,result)
  return match
}
const level=[6,6,6,6,6]
const lastBall=[...level,'W',...Array(17).fill(0)]
assert.equal(finishTest([...lastBall,1]).end,'Test won')
assert.equal(finishTest([...lastBall,0]).end,'Stumps · Test drawn')
assert.equal(finishTest([...lastBall,'W']).end,'Test tied')
const earlyWin=finishTest([...level,4,'W'])
assert.equal(earlyWin.end,'Test won')
assert.equal(earlyWin.left,18)
assert.equal(earlyWin.wickets,8)

let previous
for(const roll of [0,0,.999999,.999999,.5,.25,.75]){
  const scenario=testScenario(previous,()=>roll)
  for(const key of ['overs','wickets','target']) assert.notEqual(scenario[key],previous?.[key])
  const test=start(true,scenario)
  const rate=(test.target-test.runs)/scenario.overs
  assert.ok(rate>=5 && rate<=10)
  assert.ok(test.left>=12 && test.left<=36 && test.left%6===0)
  assert.ok(test.wickets>=6 && test.wickets<=9)
  for(let i=0;i<test.left/6;i++){
    const innings=start(true,scenario)
    for(let j=0;j<i*6;j++)score(innings,0)
    assert.equal(bowler(innings).style,['Off spin','Seam','Leg spin','Fast'][i%4])
  }
  while(!test.end){
    assert.ok(test.players[test.striker])
    score(test,'W')
  }
  assert.equal(test.history.length,10-scenario.wickets)
  assert.equal(test.end,'All out · Test lost')
  previous=scenario
}

const edgeBall={x:.55,turn:.23,height:.8}
const slip=fieldShot(edgeBall,block,1,true)
assert.equal(slip.stop.name,'Second slip')
assert.equal(slip.runs,'W')
assert.equal(fieldShot(edgeBall,block,1,false).runs,2)
assert.equal(fieldShot({...edgeBall,height:.09},block,1,true).runs,2)
assert.equal(fieldShot(yorker,{...drive,aim:2},1).runs,4)
assert.equal(fieldShot(yorker,{...drive,aim:2},-1).runs,0)
assert.equal(fieldShot({...yorker,x:-.35},{...drive,aim:0,offset:.16},1).stop.name,'Bowler')
assert.equal(fieldShot(yorker,{type:'Loft',aim:1,offset:-1.5},1).runs,'W')

const play=runningPlay(chased)
assert.equal(runningResult(play).completed,0)
callRun(play,.1)
callRun(play,.2)
holdRun(play,.3)
assert.deepEqual(runningResult(play),{completed:1,out:false})
const late=runningPlay(chased)
callRun(late,late.deadline-2)
callRun(late,late.deadline-1.9)
assert.deepEqual(runningResult(late),{completed:1,out:true})
const runOut=start(false)
score(runOut,'W',0,null,runningResult(late))
assert.equal(runOut.runs,255)
assert.equal(runOut.wickets,7)
assert.equal(runOut.striker,2)
assert.equal(runOut.partner,1)
assert.equal(runOut.players[0].runs,43)
const first=start(false)
score(first,'W',0,null,{completed:0})
assert.equal(first.partner,0)
assert.equal(first.striker,2)
