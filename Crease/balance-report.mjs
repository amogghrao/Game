import {sample,survival} from './balance.mjs'
const count=Number(process.argv[2]??1000)
const spread=Number(process.argv[3]??150)
if(!Number.isSafeInteger(count)||count<1||!Number.isFinite(spread)||spread<0)throw new Error('Expected innings and timing spread in ms')
const strategies=['noRun','loft','drive','read','watch']
for(const type of ['loft','drive']){
  for(const lane of [-2,-1,0,1,2])strategies.push(type+':'+lane)
}
console.log('Strategy  Win%   Catch% Edge%  Dot%   4/6%   3%')
for(const strategy of strategies){
  const rates=sample(strategy,count,spread/1000)
  console.log(strategy.padEnd(9),Object.values(rates).map(n=>(100*n).toFixed(2).padEnd(6)).join(' '))
}
for(const selective of [false,true]){
  console.log(selective?'Selective leaves':'Block all',(100*survival(selective,count,spread/1000)).toFixed(2)+'% Tests saved')
}
