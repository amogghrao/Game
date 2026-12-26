import {start,delivery,fieldShot} from './match.mjs'
// Replay identical deliveries for each shot. Sample all three ODI bowling styles.
for(const type of ['Drive','Loft','Defend']){
  for(const lane of type==='Defend'?['straight']:['straight','gap','line']){
    let seed=714
    const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
    const totals={edges:0,caughtEdges:0,fours:0,sixes:0}
    const m=start(false)
    for(let i=0;i<10000;i++){
      m.history.length=i%18
      m.left=18-m.history.length
      m.guard=i%2?1:-1
      const b=delivery(m,random)
      const aim=lane==='straight'?0:lane==='gap'?-m.guard:b.landing*m.guard>.15?2*m.guard:-m.guard
      const offset=.15*Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random())
      const result=fieldShot(b,{type,aim,offset},m.guard)
      if(result.path.hit.kind==='edge'){
        totals.edges++
        if(result.runs==='W')totals.caughtEdges++
      }
      if(result.runs===4)totals.fours++
      if(result.runs===6)totals.sixes++
    }
    console.log(type,lane,totals)
  }
}
