import {PerspectiveCamera,Vector3,BoxGeometry,SphereGeometry,Matrix4,Euler,Color} from '/three.js'

const canvas=document.querySelector('canvas')
const ctx=canvas.getContext('2d')
const backdrop=document.createElement('canvas')
const camera=new PerspectiveCamera(40,1,.1,300)
const cube=new BoxGeometry()
const sphere=new SphereGeometry(.5,10,7)
const sun=new Vector3(-.6,.9,.35).normalize()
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
  for(let i=-72;i<7;i+=4)field(c,-100,i,200,4,i%8?'#519c50':'#60a952')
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
function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight;scale=Math.min(devicePixelRatio,2)
  canvas.width=backdrop.width=w*scale;canvas.height=backdrop.height=h*scale
  ctx.setTransform(scale,0,0,scale,0,0)
  camera.aspect=w/h
  camera.position.set(0,3.55,9.25)
  camera.rotation.x=-.157
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  scenery()
  if(lastFrame)draw(lastFrame)
}
new ResizeObserver(resize).observe(canvas)
resize()

// Project the mesh faces through a perspective camera, with a shared depth sort per player.
function player(x,z,kit,pose,phase=0,aim=0){
  const faces=[]
  const navy='#162c50',white='#f3f4e9',skin='#ab6040'
  const [sx,sy]=project(x,0,z)
  const size=sy-project(x,1,z)[1]
  oval(ctx,sx+size*.19,sy,size*.56,size*.085,'#27351f55')
  function part(a,b,d,width,height,depth,color,angle=0,pitch=0,geo=cube){
    const matrix=new Matrix4().makeRotationFromEuler(new Euler(pitch,0,angle))
    matrix.scale(new Vector3(width,height,depth))
    matrix.setPosition(x+a,b,z+d)
    const vertices=[]
    const pos=geo.attributes.position
    for(let i=0;i<pos.count;i++)vertices.push(new Vector3().fromBufferAttribute(pos,i).applyMatrix4(matrix))
    const idx=geo.index.array
    for(let i=0;i<idx.length;i+=3){
      const p=vertices[idx[i]],q=vertices[idx[i+1]],r=vertices[idx[i+2]]
      const normal=q.clone().sub(p).cross(r.clone().sub(p)).normalize()
      if(normal.dot(camera.position.clone().sub(p))<=0)continue
      const tint=new Color(color).multiplyScalar(.62+.55*Math.max(0,normal.dot(sun)))
      faces.push({points:[p,q,r].map(v=>project(v.x,v.y,v.z)),depth:(p.z+q.z+r.z)/3+(p.y+q.y+r.y)*.05,color:tint.getStyle()})
    }
  }
  const bat=pose==='bat', crouch=pose==='keep'?.31:bat?.09:0
  for(const sign of [-1,1]){
    const leg=sign*(bat ? .17+.085*phase : pose==='keep' ? .24 : .13)
    const stride=pose==='bowl'?Math.sin(phase*16)*sign*.4:0
    part(leg*.72,.67-crouch*.75,stride*.25,.215,.53-crouch*.25,.23,kit,sign*(crouch+.16),stride,sphere)
    part(leg,.31,stride*.4,.17,.51,.18,kit,sign*.04,stride,sphere)
    part(leg,.08,stride*.45,.22,.15,.37,white)
    if(bat || pose==='keep')part(leg,.37,.115,.19,.51,.09,white,sign*.1)
  }
  part(0,1.15-crouch,0,.51,.76,.37,kit,bat?-.13:0,0,sphere)
  part(0,.9-crouch,0,.39,.26,.29,kit)
  part(0,.89-crouch,0,.395,.038,.3,bat?'#fc9337':navy)
  part(0,1.48-crouch,0,.18,.19,.2,skin)
  part(0,1.39-crouch,0,.44,.04,.28,bat?'#ff9031':navy)
  part(0,1.64-crouch,0,.32,.38,.33,skin,0,0,sphere)
  part(0,1.74-crouch,0,.39,.29,.39,bat?navy:kit,0,0,sphere)
  part(0,1.71-crouch,bat||pose==='keep'?-.15:.13,.36,.042,.28,bat?navy:kit)
  if(bat){
    const swing=phase
    const hand=.34-.4*swing+aim*.23*swing
    const level=.89+.45*swing
    for(const sign of [-1,1]){
      part(sign*.255,1.19,.04,.2,.37,.24,kit,sign*.16,0,sphere)
      part((sign*.26+hand)/2,(1.07+level)/2,-.14,.14,Math.hypot(hand-sign*.26,level-1.07)+.08,.14,skin,Math.atan2(sign*.26-hand,level-1.07))
    }
    const angle=.39+swing*3.4
    part(hand,level,.26,.22,.18,.19,white)
    part(hand+.17*Math.sin(angle),level-.17*Math.cos(angle),.31,.055,.36,.065,navy,angle)
    part(hand+.53*Math.sin(angle),level-.53*Math.cos(angle),.31,.128,.59,.08,'#ffdc94',angle)
    part(hand+.45*Math.sin(angle),level-.45*Math.cos(angle),.36,.114,.13,.02,'#da5934',angle)
  }else{
    for(const sign of [-1,1]){
      const angle=pose==='bowl' && sign===1 ? phase*3.2 : sign*(pose==='keep' ? .60 : .28)
      part(sign*.28+Math.sin(angle)*.28,1.34-crouch-Math.cos(angle)*.28,0,.16,.65,.18,kit,angle,0,sphere)
      part(sign*.28+Math.sin(angle)*.6,1.34-crouch-Math.cos(angle)*.6,0,.15,.16,.16,pose==='keep'?white:skin)
    }
  }
  faces.sort((a,b)=>a.depth-b.depth)
  for(const f of faces)polygon(ctx,f.points,f.color)
  if(bat){
    ctx.fillStyle=white;ctx.textAlign='center';ctx.font='bold '+size*.19+'px Arial'
    ctx.fillText('18',sx,sy-size*1.05)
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
  const {test,run,swing,aim,ball,mark}=state
  ctx.drawImage(backdrop,0,0,w,h)
  const kit=test?'#fff6dc':'#f9ba24'
  for(const [x,z] of [[-11,-34],[12,-38],[-6,-15],[7,-14]])player(x,z,kit,'field')
  wicket(-20.12)
  player(.68,-25+run*6,kit,'bowl',run)
  player(-1.98,-19,test?'#fff6dc':'#1268db','field')
  if(mark){
    const [x,y]=project(mark.x,0,-mark.bounce-1.22)
    oval(ctx,x,y,19,6,'#ffffff66');oval(ctx,x,y,10,3,'#dfff59')
  }
  player(-.4,-1.17,test?'#fff6dc':'#1268db','bat',swing,aim)
  wicket(0)
  player(1.18,1.88,kit,'keep')
  if(ball){
    const [x,y]=project(...ball),r=Math.max(4,Math.abs(project(ball[0]+.065,ball[1],ball[2])[0]-x))
    oval(ctx,x,project(ball[0],0,ball[2])[1],r,.35*r,'#1117')
    ctx.shadowBlur=6;ctx.shadowColor='#320f04'
    oval(ctx,x,y,r,r,test?'#bd1934':'white')
    ctx.shadowBlur=0
    oval(ctx,x-r*.22,y-r*.23,r*.3,r*.25,'#ffffff99')
  }
}
