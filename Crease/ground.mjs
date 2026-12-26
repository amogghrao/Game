import {PerspectiveCamera,Vector3,Color} from '/three.js'

const canvas=document.querySelector('canvas')
const ctx=canvas.getContext('2d')
const backdrop=document.createElement('canvas')
const camera=new PerspectiveCamera(40,1,.1,300)
let w,h,scale,lastFrame
function project(x,y,z){
  const v=new Vector3(x,y,z).project(camera)
  return [(v.x+1)*w/2,(1-v.y)*h/2]
}
function polygon(c,points,color){
  c.fillStyle=color
  c.beginPath()
  for(const p of points)c.lineTo(...p)
  c.closePath()
  c.fill()
}
function oval(c,x,y,a,b,color){
  c.fillStyle=color
  c.beginPath()
  c.ellipse(x,y,a,b,0,0,Math.PI*2)
  c.fill()
}
function field(c,x,z,width,length,color){
  polygon(c,[[x,z],[x+width,z],[x+width,z+length],[x,z+length]].map(([a,b])=>project(a,0,b)),color)
}
function scenery(){
  const c=backdrop.getContext('2d')
  c.setTransform(scale,0,0,scale,0,0)
  let seed=730
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  const horizon=project(0,0,-72)[1]
  const sky=c.createLinearGradient(0,0,0,horizon)
  sky.addColorStop(0,'#669ada')
  sky.addColorStop(.66,'#ffbca4')
  sky.addColorStop(1,'#ffde97')
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  for(let i=0;i<65;i++){
    const x=rand()*w,y=rand()*horizon*.66
    oval(c,x,y,rand()*w*.11,rand()*h*.009,'#ffe3ce40')
  }
  oval(c,w*.69,horizon*.51,h*.047,h*.047,'#fff4c7')
  for(let i=0;i<2;i++){
    const pts=[[0,horizon]]
    for(let x=0;x<=w+20;x+=12)pts.push([x,horizon-h*(.125+Math.sin(x/85+i*4)*.027+rand()*.017-i*.04)])
    polygon(c,[...pts,[w,horizon]],['#927c93','#5f657b'][i])
  }
  for(const u of [.2,.8,.36,.64]){
    const x=u*w,y=horizon-h*(u===.2||u===.8?.27:.215)
    c.fillStyle='#39465b';c.fillRect(x-2,y,4,horizon-y)
    c.fillRect(x-28,y-4,56,24)
    for(let i=0;i<24;i++){
      c.shadowBlur=9;c.shadowColor='#fffad6'
      oval(c,x-24+(i%8)*6.9,y+Math.floor(i/8)*7,2.8,2.6,'#fffde7')
    }
    c.shadowBlur=0
  }
  const curve=x=>horizon-h*(.108+.08*Math.pow(2*x/w-1,2))
  for(let x=0;x<w;x+=2){
    const y=curve(x)
    c.fillStyle='#29394c';c.fillRect(x,y,2,horizon-y)
    c.fillStyle='#dde1dc';c.fillRect(x,y-3,2,4)
    c.fillStyle='#102439';c.fillRect(x,y+2,2,6)
    for(let j=y+10;j<horizon-10;j+=4){
      c.fillStyle=['#48698a','#d4d8ca','#293754','#d68852','#8aaeb8','#3e5b82'][Math.floor(rand()*6)]
      c.fillRect(x,j+rand()*2,2,2.7)
    }
    c.fillStyle='#bcc4c4';c.fillRect(x,(horizon+y)/2,2,2)
  }
  for(let x=0;x<w;x+=65){
    c.fillStyle='#122033';c.fillRect(x,curve(x),3,horizon-curve(x))
    c.fillStyle=x%130?'#fff1d5':'#ffc981'
    c.beginPath();c.moveTo(x,curve(x)-2);c.lineTo(x+54,curve(x+54)-2);c.lineTo(x+32,curve(x+32)-14);c.fill()
  }
  c.fillStyle='#132f4e';c.fillRect(0,horizon-12,w,12)
  c.fillStyle='#edf5ec';c.font='italic bold 9px Arial'
  for(let x=10;x<w;x+=92)c.fillText('CREASE  ///',x,horizon-3)
  c.fillStyle='#489358';c.fillRect(0,horizon,w,h)
  c.save()
  c.beginPath()
  c.rect(0,horizon,w,h-horizon)
  c.clip()
  for(let i=-72;i<6;i+=4){
    const halfWidth=(camera.position.z-i)*Math.max(1,w/h)
    field(c,-halfWidth,i,2*halfWidth,4,i%8?'#519c50':'#60a952')
  }
  c.restore()
  for(let i=0;i<32000;i++){
    c.fillStyle=i%2?'#17381d22':'#f6ffb422'
    c.fillRect(rand()*w,horizon+rand()*(h-horizon),1,1.6)
  }
  field(c,-1.65,-21.5,3.3,24,'#bc995f')
  field(c,-1.52,-21.5,3.04,24,'#ddb878')
  for(let i=0;i<5400;i++){
    const x=(rand()-.5)*3,z=rand()*23-21
    field(c,x,z,.012+rand()*.038,.018+rand()*.1,rand()<.6?'#845d3024':'#fff5b940')
  }
  for(const z of [0,-20.12]){
    field(c,-1.38,z,2.76,.055,'white')
    field(c,-2,z+(z?1.22:-1.22),4,.055,'white')
    for(const x of [-1.32,1.32])field(c,x,z-1.22,.05,2.5,'white')
  }
  const shade=c.createLinearGradient(0,h*.65,0,h)
  shade.addColorStop(0,'#071d2900');shade.addColorStop(1,'#071d2977')
  c.fillStyle=shade;c.fillRect(0,0,w,h)
}
const views=[
  {name:'Broadcast',x:1.22,y:3.35,z:8.5,tilt:.15,fov:39},
  {name:'High end',x:0,y:5.2,z:10.6,tilt:.235,fov:41},
  {name:'Close',x:-.84,y:2.54,z:6.9,tilt:.104,fov:37}
]
let view=0
export function cycleView(){
  view=(view+1)%views.length
  resize()
  return views[view].name
}
function resize(){
  w=canvas.clientWidth
  h=canvas.clientHeight
  scale=Math.min(devicePixelRatio,2)
  canvas.width=backdrop.width=w*scale
  canvas.height=backdrop.height=h*scale
  ctx.setTransform(scale,0,0,scale,0,0)
  const lens=views[view]
  camera.aspect=w/h
  camera.fov=lens.fov
  camera.position.set(lens.x,lens.y,lens.z)
  camera.rotation.set(-lens.tilt,Math.atan2(lens.x,lens.z+6),0,'YXZ')
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  scenery()
  if(lastFrame)draw(lastFrame)
}
new ResizeObserver(resize).observe(canvas)
resize()

const clamp=n=>Math.min(1,Math.max(0,n))
function ease(value){
  const t=clamp(value)
  return t*t*(3-2*t)
}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const shades=new Map()
function palette(color){
  if(!shades.has(color)){
    shades.set(color,[.48,.92,1.22,.64].map(light=>new Color(color).multiplyScalar(light).getStyle()))
  }
  return shades.get(color)
}

// Each limb joins two world-space joints. Project its tapered profile and shade across it.
function player(x,z,kit,pose,state){
  const bat=pose==='bat', keeper=pose==='keep', bowler=pose==='bowl'
  const {run,elapsed=-2,after=-2,shot,delivery,aim}=state
  const playing=bat && shot && shot.type!=='Leave'
  const block=shot?.type==='Defend'
  const short=delivery?.bounce>5.2
  const load=bat ? ease((after+.94)/.54)*(playing ? 1 : 1-ease(after/.45)) : 0
  const step=playing ? ease((after+.54)/.48) : 0
  const impact=playing ? ease((after+.27)/.27) : 0
  const finish=playing ? ease(after/.42) : 0
  const line=delivery?.x??0
  const approach=bowler ? Math.sin(run*23)*Math.sin(Math.PI*run) : 0
  const gather=bowler ? ease((run-.72)/.28) : 0
  const follow=bowler ? ease(elapsed/.55) : 0
  const jump=bowler ? .155*Math.sin(gather*Math.PI) : 0
  const hipY=keeper?.56:bat?.85-.075*step:.91+.055*Math.abs(approach)+jump-.12*follow
  const shift=bat ? (.15+line*.38)*step : 0
  const reach=short?.13:-.23
  const hip=[shift,hipY,step*reach]
  const neck=[shift+(bat?.1:0),hipY+(keeper?.4:.54),hip[2]+(keeper?-.27:bat?-.1-.1*step:.09+.21*follow)]
  const navy='#132c51',white='#f1f4fa',skin='#a86340'
  const accent=bat?'#ff8d39':'#255647'
  const size=project(x,0,z)[1]-project(x,1,z)[1]
  const point=p=>project(x+p[0],p[1],z+p[2])
  function link(a,b,r,s,color,round=true){
    const [ax,ay]=point(a),[bx,by]=point(b)
    const dx=bx-ax,dy=by-ay
    const length=Math.hypot(dx,dy)
    const start=r*size,end=s*size
    const width=Math.max(start,end)
    ctx.save()
    ctx.translate(ax,ay)
    ctx.rotate(Math.atan2(dy,dx))
    const grad=ctx.createLinearGradient(0,-width,0,width)
    palette(color).forEach((c,i)=>grad.addColorStop([0,.32,.6,1][i],c))
    ctx.fillStyle=grad
    ctx.beginPath()
    ctx.moveTo(0,-start)
    ctx.lineTo(length,-end)
    if(round)ctx.arc(length,0,end,-Math.PI/2,Math.PI/2)
    else ctx.lineTo(length,end)
    ctx.lineTo(0,start)
    if(round)ctx.arc(0,0,start,Math.PI/2,Math.PI*1.5)
    ctx.fill()
    ctx.restore()
  }
  const [sx,sy]=point([0,0,0])
  oval(ctx,sx+size*.09,sy,size*.47,size*.082,'#192d2259')
  polygon(ctx,[point([-.13,0,.08]),point([.77,0,.75]),point([1.05,0,.56]),point([.13,0,-.08])],'#192d222a')
  for(const side of [-1,1]){
    const front=side===1
    const stride=front && !short ? -.44*step : !front && short ? .3*step : 0
    const foot=[side*(keeper?.36:bat?.125:.145)+(front?shift*1.55:0),
      .086+jump+Math.max(0,side*approach)*.32+(front?.08*Math.sin(Math.PI*step):0),
      bat?-.22*side+stride:side*(approach*.45+gather*.33-follow*.46)]
    const thigh=[hip[0]+side*.09,hipY,hip[2]]
    const knee=mix(thigh,foot,.49)
    knee[0]+=bat?.094:keeper?side*.085:0
    knee[2]+=bat?-.075:keeper?-.22:.08+Math.max(0,side*approach)*.25
    const toe=[foot[0]+(bat?.15:side*.045),foot[1]-.02,foot[2]+(bat?-.13:keeper?-.18:.19)]
    link(thigh,knee,.108,.081,kit)
    link(knee,foot,.085,.062,kit)
    link(foot,toe,.079,.066,white)
    link(mix(foot,toe,.36),mix(foot,toe,.51),.078,.074,navy,false)
    if(bat || keeper){
      const top=[knee[0]+.025,knee[1]+.04,knee[2]+.046]
      const low=mix(foot,top,.11)
      link(low,top,.081,.099,white)
      for(const t of [.27,.72])link(mix(low,top,t),mix(low,top,t+.05),.09,.09,'#c3ceda',false)
      link(mix(low,top,.91),top,.049,.049,navy,false)
    }
  }
  const shoulder=mix(hip,neck,.82)
  link(hip,shoulder,.165,bat?.195:.214,kit)
  link(mix(hip,neck,.04),mix(hip,neck,.09),.168,.169,navy,false)
  link(shoulder,neck,.085,.074,skin)
  link(mix(hip,neck,.87),mix(hip,neck,.92),.117,.112,accent,false)
  const head=[neck[0],neck[1]+.135,neck[2]]
  link(neck,head,.092,.126,skin)
  const helmet=bat?navy:kit
  link(head,[head[0],head[1]+.075,head[2]],.146,.128,helmet)
  link([head[0]-.105,head[1]+.014,head[2]],[head[0]+.14,head[1]+.014,head[2]],.017,.024,helmet)
  if(bat){
    const [tx,ty]=point(mix(hip,neck,.59))
    ctx.fillStyle=state.test?navy:white
    ctx.textAlign='center'
    ctx.font='bold '+size*.142+'px Arial'
    ctx.fillText('18',tx,ty+size*.06)
  }
  const readyHand=[.32,.87,.025]
  const raised=[.34,1.06,.18]
  const contact=[.4+line*.8,Math.min(1.2,(delivery?.height??.39)+.51),-.18]
  const high=[.13+aim*.42,block?.89:shot?.type==='Loft'?1.78:1.49,-.36]
  const grip=mix(mix(mix(readyHand,raised,load),contact,impact),high,finish)
  for(const side of [-1,1]){
    const root=[shoulder[0]+side*(bat?.135:.192),shoulder[1],shoulder[2]-(bat?side*.125:0)]
    let wrist,elbow
    if(bat){
      wrist=[grip[0]+side*.026,grip[1]+side*.045,grip[2]]
      elbow=mix(root,wrist,.54)
      elbow[0]+=side*.105
      elbow[1]-=.095
      elbow[2]+=.11
    }else if(bowler){
      const angle=side===1 ? approach*.92+gather*Math.PI+follow*2.9 : -approach*.8-2.4*Math.sin(gather*Math.PI)
      elbow=[root[0]+side*.05,root[1]-.325*Math.cos(angle),root[2]-.325*Math.sin(angle)]
      wrist=[elbow[0],elbow[1]-.31*Math.cos(angle+.88*(1-gather)),elbow[2]-.31*Math.sin(angle+.88*(1-gather))]
    }else{
      wrist=[side*(keeper?.16:.33),keeper?.44:.73,keeper?-.51:.15]
      elbow=[side*(keeper?.38:.31),root[1]-.31,0]
    }
    link(root,mix(root,elbow,.62),.094,.083,kit)
    link(mix(root,elbow,.58),mix(root,elbow,.68),.085,.082,accent,false)
    link(mix(root,elbow,.69),elbow,.064,.057,skin)
    link(elbow,wrist,.061,.043,skin)
    link(wrist,[wrist[0],wrist[1]-.043,wrist[2]],keeper?.097:bat?.069:.05,keeper?.089:bat?.064:.046,bat||keeper?white:skin)
  }
  if(bat){
    const toe=mix(mix(mix([.56,.075,.32],[.82,1.53,.68],load),
      [.4+line,(delivery?.height??.5)-.12,-.06],impact),
      block?[.46+line,.19,-.53]:[aim*.65-.36,high[1]+.57,-.18],finish)
    link(grip,mix(grip,toe,.36),.026,.023,navy)
    link(mix(grip,toe,.32),toe,.049,.064,'#f7d398',false)
    link(mix(grip,toe,.39),mix(grip,toe,.57),.052,.054,'#bf442a',false)
    link(mix(grip,toe,.43),mix(grip,toe,.47),.053,.053,white,false)
  }
}
function wicket(z){
  const [x,y]=project(0,0,z)
  const height=y-project(0,.71,z)[1]
  ctx.fillStyle='#fff1c4'
  for(const i of [-1,0,1])ctx.fillRect(x+height*i*.16,y-height,height*.05,height)
  ctx.fillRect(x-height*.17,y-height,height*.4,height*.04)
}
export function draw(state){
  lastFrame=state
  const {test,run,ball,mark}=state
  ctx.drawImage(backdrop,0,0,w,h)
  const kit=test?'#fff6dc':'#f9ba24'
  for(const [x,z] of [[-11,-34],[12,-38],[-6,-15],[7,-14]])player(x,z,kit,'field',state)
  wicket(-20.12)
  player(.49,-25+run*6+ease((state.elapsed??-1)/.7)*1.7,kit,'bowl',state)
  player(-1.98,-19,test?'#fff6dc':'#1268db','field',state)
  if(mark){
    const [x,y]=project(mark.x,0,-mark.bounce-1.22)
    oval(ctx,x,y,19,6,'#ffffff66');oval(ctx,x,y,10,3,'#dfff59')
  }
  player(-.4,-1.17,test?'#fff6dc':'#1268db','bat',state)
  wicket(0)
  if(view===1)player(1.48,1.7,kit,'keep',state)
  if(ball){
    const [x,y]=project(...ball),r=Math.max(5,Math.abs(project(ball[0]+.065,ball[1],ball[2])[0]-x))
    oval(ctx,x,project(ball[0],0,ball[2])[1],r,.35*r,'#1117')
    ctx.shadowBlur=6;ctx.shadowColor='#320f04'
    oval(ctx,x,y,r,r,test?'#bd1934':'white')
    ctx.shadowBlur=0
    oval(ctx,x-r*.22,y-r*.23,r*.3,r*.25,'#ffffff99')
  }
}
