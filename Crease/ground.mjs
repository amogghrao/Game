import {fieldPositions} from './match.mjs'
import {createTeam} from './players.mjs'
import {PerspectiveCamera,Vector3} from '/three.js'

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
  sky.addColorStop(0,'#071533')
  sky.addColorStop(.55,'#334881')
  sky.addColorStop(.81,'#a67890')
  sky.addColorStop(1,'#ffa36d')
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  function box(x,y,a,b,color){
    c.fillStyle=color;c.fillRect(x,y,a,b)
  }
  function glow(x,y,r,color){
    const light=c.createRadialGradient(x,y,0,x,y,r)
    light.addColorStop(0,color);light.addColorStop(1,'transparent')
    box(x-r,y-r,2*r,2*r,light)
  }
  for(let i=0;i<220;i++){
    const x=rand()*w
    oval(c,x,horizon*(.54+rand()*.25+.04*Math.sin(x/61)),rand()*95,rand()*3,'#edbdcb0b')
  }
  for(let x=0;x<w;){
    const a=6+rand()*20,y=horizon*(.55+.23*rand())
    box(x,y,a,horizon-y,'#242e50')
    for(let j=y+3;j<horizon;j+=5)for(let k=x+2;k<x+a-2;k+=4)
      if(rand()<.32)box(k,j,2,1,'#ffc38f99')
    x+=a
  }
  const rise=x=>horizon*(.32+.31*(2*x/w-1)**2)
  const roof=x=>horizon-rise(x)
  const colors=['#9dc5f3','#e1e6eb','#7485a7','#304674','#fcc17b','#25427b','#557ac4','#f7faff']
  box(0,roof(w/2),w,rise(w/2),'#0b1228')
  for(let x=0;x<w;x+=2){
    const y=roof(x),height=rise(x)
    box(x,y,2,height,'#101e35')
    for(const [a,b] of [[.12,.44],[.61,.92]]){
      for(let j=y+a*height;j<y+b*height;j+=3.3){
        if(x%92<6){box(x,j,2,1,'#92a7bc');continue}
        if(rand()<.23)continue
        const top=j+rand()*1.6
        box(x,top,1.6,2,colors[Math.floor(rand()*colors.length)])
        box(x+.4,top-1,1,1,'#c69779')
      }
      box(x,y+a*height,2,3,'#06122588')
      box(x,y+b*height,2,1,'#afcbd7')
    }
    box(x,y+height*.47,2,height*.085,'#09112a')
    box(x,y+height*.48,1,height*.045,x%10<7?'#ffcd8988':'#3966a6')
    box(x,y+height*.56,2,2,'#539aff')
    box(x,y,2,5,'#060e24')
    box(x,y-1,2,1,'#d2ebff')
  }
  const bay=w/16
  for(let i=0;i<16;i++){
    const x=i*bay,y=roof(x),end=roof(x+bay)
    const mast=[x+bay*.31,y-h*.036]
    polygon(c,[[x,y],mast,[x+bay,end]],'#91a4c2')
    polygon(c,[[x,y],mast,[x+bay*.45,roof(x+bay*.45)]],'#e1edff')
    box(mast[0],mast[1]-7,1,9,'#131b30')
    for(let j=0;j<10;j++)box(x+j*bay/10,roof(x+j*bay/10)+4,2,1.4,'#fff6cb')
  }
  for(const u of [.16,.84]){
    const x=w*u,y=horizon*.4,a=Math.min(h*.13,w*.16)
    box(x-4,y,8,roof(x)-y,'#102143')
    box(x-4,y,1,roof(x)-y,'#bacee7')
    box(x-a*.53,y-a*.2,a*1.06,a*.42,'#1b2e49')
    c.save()
    c.globalCompositeOperation='lighter'
    glow(x,y,a*1.85,'#5097ff88')
    glow(x,y,a*.89,'#c6ecff9a')
    c.restore()
    c.shadowBlur=8;c.shadowColor='#fff'
    for(let i=0;i<14;i++)for(let j=0;j<5;j++)
      box(x+a*(i-6.9)/14,y+a*(j-2.35)/14,a*.052,a*.051,'#fff')
    c.shadowBlur=0
  }
  for(let x=0;x<w;x+=106){
    box(x,horizon-13,106,13,x%212?'#184fb2':'#081637')
    c.font='italic 900 10px Arial';c.fillStyle='#fff'
    c.fillText('C R E A S E',x+22,horizon-3)
  }
  box(0,horizon,w,h,'#42783d')
  c.save()
  c.beginPath();c.rect(0,horizon,w,h-horizon);c.clip()
  for(let i=-72;i<6;i+=4){
    const width=(camera.position.z-i)*Math.max(1,w/h)
    field(c,-width,i,2*width,4,i%8?'#488446':'#558f49')
  }
  for(let x=-80;x<80;x+=8)field(c,x,-72,4,78,'#aade7815')
  const light=c.createLinearGradient(0,horizon,0,h)
  light.addColorStop(0,'#061a39ad');light.addColorStop(.16,'#a7fa700d')
  light.addColorStop(.6,'#062a2424');light.addColorStop(1,'#061f27aa')
  box(0,horizon,w,h,light)
  c.restore()
  box(0,horizon+4,w,1.4,'#fffbd0')
  field(c,-1.66,-21.5,3.32,24,'#9b895c')
  field(c,-1.53,-21.5,3.06,24,'#c7ad80')
  for(let i=0;i<7400;i++){
    const x=(rand()-.5)*3.32,z=rand()*23-21
    field(c,x,z,.012+rand()*.038,.018+rand()*.18,rand()<.6?'#64432820':'#fff5b92b')
  }
  for(let i=0;i<900;i++){
    const x=(rand()-.5)*2.6,z=-1+rand()*1.6
    field(c,x,z,.014+rand()*.06,.01+rand()*.075,'#53362330')
  }
  // Add correlated grass grain once, in device pixels, before the crease paint.
  const top=Math.floor(horizon*scale)
  const pixels=c.getImageData(0,top,backdrop.width,backdrop.height-top)
  const data=pixels.data
  for(let i=0;i<data.length;i+=4){
    const n=(rand()-.5)*(15+27*i/data.length)
    data[i]+=n*.88;data[i+1]+=n;data[i+2]+=n*.68
  }
  c.putImageData(pixels,0,top)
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
  {name:'Broadcast',x:1.04,y:2.97,z:7.25,tilt:.16,fov:36},
  {name:'High end',x:0,y:5.2,z:10.6,tilt:.20,fov:41},
  {name:'Close',x:-.84,y:2.54,z:6.9,tilt:.143,fov:37}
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

const renderTeam=createTeam()
function wicket(z){
  const [x,y]=project(0,0,z)
  const height=y-project(0,.71,z)[1]
  for(const i of [-1,0,1]){
    const left=x+height*i*.16
    const wood=ctx.createLinearGradient(left,0,left+height*.05,0)
    wood.addColorStop(0,'#ab763f');wood.addColorStop(.48,'#fff9dc');wood.addColorStop(1,'#dbb16f')
    ctx.fillStyle=wood
    ctx.fillRect(left,y-height,height*.05,height)
    ctx.fillStyle='#143378'
    ctx.fillRect(left,y-height*.82,height*.05,height*.29)
  }
  ctx.fillStyle='#fff1c4'
  ctx.fillRect(x-height*.17,y-height,height*.4,height*.04)
}
export function draw(state){
  lastFrame=state
  const {test,run,ball,mark}=state
  ctx.drawImage(backdrop,0,0,w,h)
  for(const patch of state.pitch){
    const {x,length,wear}=patch
    const [px,py]=project(x,0,-1.22-length)
    const radius=Math.abs(project(x+.24,0,-1.22-length)[0]-px)
    for(let i=0;i<wear*42;i++){
      const angle=i*2.4
      const distance=radius*Math.sqrt(i/42)
      oval(ctx,px+Math.cos(angle)*distance,py+.39*Math.sin(angle)*distance,
        radius*.16,radius*.053,'rgba(100,50,18,'+wear*.32+')')
    }
    if(wear>.72){
      ctx.strokeStyle='#6e442a99'
      ctx.lineWidth=1.2
      ctx.beginPath()
      for(let i=-3;i<=3;i++)ctx.lineTo(px+radius*Math.sin(i*4)*.28,py+i*radius*.12)
      ctx.stroke()
    }
  }
  wicket(-20.12)
  if(mark){
    const [x,y]=project(mark.landing,0,-mark.bounce-1.22)
    oval(ctx,x,y,19,6,'#ffffff66');oval(ctx,x,y,10,3,'#dfff59')
  }
  renderTeam(ctx,camera,state,fieldPositions(state.guard),w,h,scale,view===1)
  wicket(0)
  if(ball && ball[2]<camera.position.z-1){
    ctx.save()
    ctx.lineCap='round'
    for(let i=1;i<state.trail.length;i++){
      if(state.trail[i][2]>=camera.position.z-1 || state.trail[i-1][2]>=camera.position.z-1)continue
      ctx.beginPath()
      ctx.moveTo(...project(...state.trail[i-1]))
      ctx.lineTo(...project(...state.trail[i]))
      ctx.lineWidth=1+i*.56
      ctx.strokeStyle='rgba(255,246,175,'+i*.095+')'
      ctx.stroke()
    }
    ctx.restore()
    const [x,y]=project(...ball),r=Math.max(5,Math.abs(project(ball[0]+.065,ball[1],ball[2])[0]-x))
    oval(ctx,x,project(ball[0],0,ball[2])[1],r,.35*r,'#1117')
    ctx.shadowBlur=6;ctx.shadowColor='#320f04'
    oval(ctx,x,y,r,r,test?'#bd1934':'white')
    ctx.shadowBlur=0
    oval(ctx,x-r*.22,y-r*.23,r*.3,r*.25,'#ffffff99')
  }
}
