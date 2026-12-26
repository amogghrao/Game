// Metres, seconds and radians. Positive X is off side, negative Z is downfield.
const gravity=9.81, radius=.04, drag=.095, braking=3.05
export const rope=57.5
const clamp=x=>Math.max(0,Math.min(1,x))
export const lead=.26
const paceFactor=speed=>.68+.32*speed/125
export const sweetWindow=speed=>.085/paceFactor(speed)
export function timingLabel(speed,offset){
  if(Math.abs(offset)<=sweetWindow(speed))return 'Well timed'
  return Math.round(Math.abs(offset)*1000)+' ms '+(offset<0?'early':'late')
}
export function shotSlope(aim){
  return Math.sign(aim)*(Math.abs(aim)===2?.72:.4)
}

// Estimate contact on the bat face. No scoring or fielder information enters here.
export function contact(ball,shot){
  const {x,height,bounce,turn,swing,speed,deviation}=ball
  const origin=[x,height,-1.22]
  const leave=!shot || shot.type==='Leave' || shot.offset>=lead
  const miss={kind:leave?'leave':'miss',origin,vx:0,vy:0,vz:speed/3.6*.73}
  if(leave)return miss
  const block=shot.type==='Defend', loft=shot.type==='Loft'
  const pace=speed/125
  // Small errors still find the middle. Later strokes open the face.
  const raw=shot.offset*paceFactor(speed)
  const timing=block?raw:raw*(.69+.31*clamp(Math.abs(raw)/.26))
  const error=Math.abs(timing)
  const movement=Math.abs(turn)+Math.abs(swing)*.48+Math.abs(deviation)*.54
  const wrongSide=Math.max(0,-x*Math.sign(shot.aim))
  const reach=Math.max(0,Math.abs(x)-.21)
  const across=loft && Math.abs(shot.aim)===2 ? .10*clamp(1-Math.abs(x)/.4) : 0
  const mismatch=across+wrongSide*.39+reach*(shot.aim===0?.48:.17)
  const limit=(block?.34:.32)-movement*.17
  if(error>limit || wrongSide>.57)return miss

  // Glancing blows retain forward momentum into the keeper or cordon.
  const stretched=x>.48 && movement>.09
  const edge=block ? (stretched && (error>.08 || movement>.2)) || (x>.29 && error>.18) :
    error+mismatch*.86+movement*.15>.316
  if(edge){
    const vz=block?10:(15-4*clamp(error/.3))*pace
    const angle=x>.29?.15+Math.abs(turn)*1.55+Math.min(.27,error*.62):turn*.58
    const cause=block && x>.29?'Reached outside off':wrongSide>.18?'Across the line':
      reach>.15?'Stretched wide':movement>.28?'Late movement':timing<0?'Early swing':'Late swing'
    return {kind:'edge',cause,origin,vx:vz*angle,vy:block?2.64:2.45-3*timing,vz}
  }
  if(block)return {kind:'block',origin,vx:turn,vy:-1.5,vz:-1.8}

  // Low full balls restrict elevation. Steep bounce crowds a vertical swing.
  const room=clamp((bounce-2.15)/1.42)*clamp((6.35-bounce)/1.72)*clamp((height-.12)/.25)
  const penalty=loft?.42*(1-room):.19*clamp((bounce-4.8)/2)+.17*clamp(3-bounce)
  const quality=clamp(1-penalty-error*(loft?2.45:2.15)-mismatch-movement*.33)
  // A middled stroke transfers more speed, without powering up wild swings.
  const middle=clamp(1-Math.abs(raw)/.115)*clamp(1-mismatch*4)
  const speedOut=(5+26*quality+middle*(loft?3*room:4))*(.88+.12*pace)
  const lift=room*clamp(1-1.55*error-mismatch)
  const elevation=loft?.045+.665*lift-timing*.52:-.05-timing*.3
  const direction=Math.atan(shotSlope(shot.aim))+timing*1.02+turn*.41-swing*.31+x*.11
  const horizontal=speedOut*Math.cos(elevation)
  return {kind:loft?'loft':'drive',origin,quality,vx:horizontal*Math.sin(direction),
    vy:speedOut*Math.sin(elevation),vz:-horizontal*Math.cos(direction)}
}

// Analytic flight with horizontal drag, one damped bounce, then rolling friction.
export function flight(hit){
  const {origin:[x,y,z],vx,vy,vz}=hit
  const speed=Math.hypot(vx,vz)
  const impact=Math.sqrt(vy*vy+2*gravity*(y-radius))
  const ground=(vy+impact)/gravity
  const carry=speed*(-Math.expm1(-drag*ground))/drag
  const rebound=impact*.31
  const hop=2*rebound/gravity
  const skid=speed*Math.exp(-drag*ground)*.82
  const roll=skid*.91
  function at(t){
    let distance,height
    if(t<ground){
      distance=speed*(-Math.expm1(-drag*t))/drag
      height=y+vy*t-gravity*t*t/2
    }else{
      const b=Math.min(hop,t-ground)
      const r=Math.min(roll/braking,Math.max(0,t-ground-hop))
      distance=carry+skid*b+roll*r-braking*r*r/2
      height=radius+rebound*b-gravity*b*b/2
    }
    return [x+vx*distance/speed,height,z+vz*distance/speed]
  }
  return {hit,at,ground,carry}
}

// Sample interceptions independently of rendering. Refine the exact rope crossing.
export function intercept(path,field){
  const {hit,at,ground}=path
  const step=1/60
  for(let frame=1;frame<=1200;frame++){
    const t=frame*step
    const [x,y,z]=at(t)
    if(x*x+(z+10)**2>=rope**2){
      let lo=t-step,hi=t
      for(let i=0;i<16;i++){
        const mid=(lo+hi)/2,[a,,b]=at(mid)
        if(a*a+(b+10)**2>=rope**2)hi=mid
        else lo=mid
      }
      return {path,time:hi,runs:hi<ground?6:4,reason:hi<ground?'Over the rope':'Boundary'}
    }
    if(y>2.23)continue
    for(const f of field){
      const reaction=f.cordon?.22:f.bowler?.58:.31
      if(t<reaction)continue
      // Start from rest. A catch requires balance, especially above shoulder height.
      const moving=t-reaction
      const airborne=t<ground
      const sprint=f.bowler?2.6:5.65
      const acceleration=.85
      const distance=sprint*(moving<acceleration?moving*moving/(2*acceleration):moving-acceleration/2)
      const reach=f.cordon ? .42+1.48*moving+4.1*Math.max(0,t-.85) :
        airborne ? .43+distance*.8-.22*Math.abs(y-1.15) : .71+distance
      if((x-f.x)**2+(z-f.z)**2>reach*reach)continue
      const stop={...f,target:x,targetZ:z,time:t,reaction}
      if(t<ground && y<.11)continue
      if(t<ground)return {path,time:t,runs:'W',reason:(hit.kind==='edge'?'Edge · ':'Caught · ')+f.name,stop}
      return {path,time:t,runs:0,live:true,reason:'Fielded by '+f.name,stop}
    }
  }
  throw new Error('Ball was neither intercepted nor over the rope')
}

// Interpolate only after the fielder reacts. Both views finish at the intercept.
export function fieldProgress(stop,t){
  const span=stop.time-stop.reaction
  if(span<=0)return Number(t>=stop.time)
  const elapsed=clamp((t-stop.reaction)/span)*span
  const ramp=Math.min(.85,span)
  const travelled=elapsed<ramp?elapsed*elapsed/(2*ramp):elapsed-ramp/2
  return travelled/(span-ramp/2)
}
