import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {createPlayer,posePlayer,bowlingTravel} from './players.mjs'
import {trajectory} from './match.mjs'
const world=bone=>bone.getWorldPosition(new Vector3())
for(const spin of [0,1,-1]){
  const rig=createPlayer('bowl',true)
  const delivery={spin,landing:0,swing:0,bounce:4,height:.4,turn:0}
  const duration=spin?.85:1.15
  for(let i=-115;i<=90;i++){
    const elapsed=i/100
    const state={delivery,elapsed,run:Math.min(1,Math.max(0,1+elapsed/duration))}
    posePlayer(rig,state,.49,-19+bowlingTravel(state))
    for(const leg of rig.legs){
      assert.ok(leg.lower.position.length()<.47,[spin,i,leg.lower.position.length()].join(","))
      assert.ok(world(leg.shoe).y>=.0889)
    }
    if(i===0)assert.ok(world(rig.arms[1].hand).distanceTo(new Vector3(...trajectory(delivery,0)))<1e-6)
    if(i>=-5 && i<=20)assert.ok(Math.abs(world(rig.legs[0].shoe).z+18.61)<1e-6)
  }
}
const batter=createPlayer('bat',false)
for(const bounce of [3,6]){
  const delivery={bounce,x:.23,height:.52}
  posePlayer(batter,{delivery,shot:{type:'Drive',offset:0},after:0},-.4,-1.17)
  const hit=batter.bat.localToWorld(new Vector3(0,.49,0))
  assert.ok(hit.distanceTo(new Vector3(.23,.52,-1.22))<1e-6)
  if(bounce===3)assert.ok(world(batter.legs[0].shoe).z<-1.7)
  else assert.ok(world(batter.legs[1].shoe).z>-.7)
}
