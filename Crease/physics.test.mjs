import assert from 'node:assert/strict'
import {test} from 'node:test'
import {contact,flight,intercept,lead,rope,fieldProgress,sweetWindow,timingLabel} from './physics.mjs'
import {fieldShot} from './match.mjs'
import {simulate,sample,survival} from './balance.mjs'

const ball={x:0,height:.47,bounce:4,speed:125,turn:0,swing:0,deviation:0}
const loft={type:'Loft',aim:0,offset:0}
const path=(change={},shot={})=>flight(contact({...ball,...change},{...loft,...shot}))

test('incoming pace, swing, length and timing influence launch',()=>{
  const ideal=path()
  assert.ok(ideal.carry>path({speed:87}).carry)
  assert.ok(path({swing:.18}).hit.vx<0)
  assert.ok(path({bounce:2,height:.19}).carry<ideal.carry/3)
  assert.ok(path({bounce:6.7,height:.94}).carry<ideal.carry/3)
  const early=path({},{offset:-.09}),late=path({},{offset:.09})
  assert.ok(early.hit.vx<0 && late.hit.vx>0)
  assert.ok(early.hit.vy>late.hit.vy)
  assert.equal(contact(ball,{...loft,offset:lead}).kind,'leave')
})

test('one trajectory through bounce, roll and the boundary',()=>{
  const p=path()
  assert.deepEqual(p.at(0),[0,ball.height,-1.22])
  assert.equal(p.at(p.ground)[1],.04)
  assert.ok(p.at(p.ground+.02)[1]>.04)
  assert.deepEqual(p.at(12),p.at(15))
  for(const type of ['Drive','Loft']){
    const outcome=intercept(path({},{type}),[])
    const [x,,z]=outcome.path.at(outcome.time)
    assert.ok(Math.abs(Math.hypot(x,z+10)-rope)<.001)
    assert.equal(outcome.runs,type==='Drive'?4:6)
  }
})

test('deep cover can catch a mis-hit before it touches the grass',()=>{
  assert.equal(fieldShot({...ball,bounce:5.2},loft,1).runs,4)
  const o=fieldShot({...ball,bounce:5.2},{...loft,offset:.04},1)
  assert.equal(o.runs,'W')
  assert.ok(o.time<o.path.ground)
  assert.equal(o.stop.name,'Straight boundary')
  assert.equal(o.path.at(o.time)[2],o.stop.targetZ)
})

test('seeded ODI strategies reward line and length over fixed lanes',()=>{
  const adaptive=simulate('read')
  assert.ok(adaptive>.25 && adaptive<.85)
  assert.ok(simulate('noRun')<.25)
  for(const type of ['Loft','Drive']){
    for(const aim of [-2,-1,0,1,2]){
      const fixed=simulate(type.toLowerCase()+':'+aim)
      assert.ok(adaptive>fixed+.1,[type,aim,fixed,adaptive].join(' '))
    }
  }
})

test('pace-adjusted feedback and the contact deadline agree',()=>{
  assert.ok(sweetWindow(85)>sweetWindow(145))
  assert.equal(timingLabel(85,.09),'Well timed')
  assert.equal(timingLabel(145,.09),'90 ms late')
  assert.equal(timingLabel(145,-.09),'90 ms early')
  assert.equal(contact(ball,{...loft,offset:lead}).kind,'leave')
})

test('a hard low chance can fall short of a moving fielder',()=>{
  const p=flight({kind:'drive',origin:[0,.75,-1.22],vx:0,vy:1,vz:-22})
  const close={x:0,z:p.at(.4)[2],name:'Mid-off'}
  assert.equal(intercept(p,[close]).runs,'W')
  const result=intercept(p,[{...close,x:1.1}])
  assert.ok(result.live && result.time>=p.ground)
  assert.equal(fieldProgress(result.stop,.1),0)
  assert.equal(fieldProgress(result.stop,result.time),1)
})

test('gap drives can reach the rope and selective play avoids excessive catches',()=>{
  const gap=sample('drive')
  const read=sample('watch')
  assert.ok(gap.boundaries>.01 && gap.catches<.15)
  assert.ok(read.catches<.09 && read.triples<.06)
  assert.ok(read.dots>.1 && read.dots<.35)
  assert.ok(sample('loft').catches>read.catches)
  assert.ok(survival(true)>survival(false)+.1)
})

test('aiming across a wide ball risks an edge, but timing can save it',()=>{
  const wide={...ball,x:.46,turn:.1}
  const drive={type:'Drive',aim:-1,offset:.19}
  assert.equal(contact(wide,drive).cause,'Across the line')
  assert.equal(contact(wide,{...drive,aim:1}).kind,'drive')
  assert.equal(contact(wide,{...drive,offset:0}).kind,'drive')
  const block={type:'Defend',offset:0,aim:0}
  assert.equal(contact({...wide,x:.51},block).kind,'block')
  assert.equal(contact({...wide,x:.51},{...block,offset:.12}).cause,'Reached outside off')
})
