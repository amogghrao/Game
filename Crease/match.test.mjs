import assert from 'node:assert/strict'
import {start,score,resolve} from './match.mjs'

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
const hold=start(true)
for(let i=0;i<24;i++)score(hold,0)
assert.equal(hold.end,'Stumps · Test drawn')
const collapse=start(true)
score(collapse,'W')
assert.equal(collapse.players[collapse.striker].balls,0)
score(collapse,'W')
assert.equal(collapse.end,'All out · Test lost')
const yorker={x:0,height:.18}
assert.equal(resolve(yorker,null)[0],'W')
assert.equal(resolve(yorker,{type:'Defend',offset:-.1})[0],0)
assert.equal(resolve({...yorker,x:.45},null)[0],0)
assert.equal(resolve(yorker,{type:'Loft',offset:0,aim:0})[0],6)

// Early straight drives remain playable even against wide lines.
for (const x of [-.42,0,.52]) {
  const ball={x,height:.45}
  assert.equal(resolve(ball,{type:'Drive',offset:-1.3,queued:true,aim:0})[0],1)
  assert.equal(resolve(ball,{type:'Drive',offset:-.08,aim:0})[0],4)
  assert.equal(resolve(ball,{type:'Drive',offset:.12,aim:Math.sign(x)})[0],4)
  assert.equal(resolve(ball,{type:'Loft',offset:-.45,aim:0})[0],'W')
}
