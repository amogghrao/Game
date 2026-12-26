import {start,testScenario,delivery,fieldShot,score,runningPlay,lead,crossing} from './match.mjs'

export function sample(strategy,innings=1000,spread=.15){
  let balls=0,catches=0,edges=0,dots=0,boundaries=0,triples=0
  let seed=714,wins=0
  const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
  for(let i=0;i<innings;i++){
    const m=start(false)
    while(!m.end){
      const ball=delivery(m,random)
      const offset=spread*Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random())
      const gap=-m.guard
      const line=strategy==="watch"?ball.landing:ball.x
      const lane=line*m.guard>.15?2*m.guard:gap
      const slot=ball.bounce>=3.45 && ball.bounce<=4.7 && Math.abs(line)<.32
      const type=strategy.startsWith('drive') || (['read','watch'].includes(strategy) && !slot)?'Drive':'Loft'
      const aim=strategy.includes(':')?Number(strategy.split(':')[1]):['read','watch'].includes(strategy)?lane:strategy==='drive'?gap:0
      const shot=offset>=lead?null:{type,aim,offset}
      const outcome=fieldShot(ball,shot,m.guard)
      const play=runningPlay(outcome)
      const runs=play && strategy!=='noRun'?Math.min(3,Math.floor((play.deadline-.35)/crossing)):outcome.runs
      balls++
      if(runs==='W' && outcome.stop)catches++
      if(outcome.path.hit.kind==='edge')edges++
      if(runs===0)dots++
      if(runs>=4)boundaries++
      if(runs===3)triples++
      score(m,runs,aim,ball)
    }
    wins+=Number(m.runs>=m.target)
  }
  return {wins:wins/innings,catches:catches/balls,edges:edges/balls,dots:dots/balls,
    boundaries:boundaries/balls,triples:triples/balls}
}

export function simulate(...args){
  return sample(...args).wins
}

// Shared scenarios and timing errors for the two defensive approaches.
export function survival(selective,innings=1000,spread=.15){
  let saved=0
  for(let i=0;i<innings;i++){
    let seed=714+i*1009
    const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
    const m=start(true,testScenario(null,random))
    while(!m.end){
      const ball=delivery(m,random)
      const offset=spread*Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random())
      const leave=selective && Math.abs(ball.x)>.18
      const shot=leave?null:{type:'Defend',aim:0,offset}
      score(m,fieldShot(ball,shot,m.guard,true).runs,0,ball)
    }
    saved+=Number(m.wickets<10)
  }
  return saved/innings
}
