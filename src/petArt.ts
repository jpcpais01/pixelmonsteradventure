import {prepareMesh,rasterMesh} from './actors/software'
import {Rig,motion,type Bone,type Motion} from './actors/rig'
import {canvas} from './pixels'

const {sin,cos,PI,round}=Math
const ruby='4c1440 8e1c4a c81f40 f43636 ff7252 ffb278'
const sky='18133c 2b277e 1b51b8 1386ce 27deef b9fff3'
const shell='483552 935d52 db9866 f7cf8b fff0cd fffff4'
const peach='7b2040 ba3551 ed5d58 ff9166 f6c372 fff6ca'
const jade='*123442 0c6070 159997 45dee2 78ffe6 e2fff6'
const violet='332053 514397 7369cb 969afa ddbdff fef4ff'
const mint='+016d87 09a59a 24dcb9 42ffd3 a3fff1 ffffff'
const nut='351629 5f232d 8a3834 b75735 df8436 ffc459'
const chestnut='291326 451a29 682430 923938 bd5441 ff9061'
const sides=[-1,1]

function eyes(head:Bone,x:number,y:number,z:number,r:number,light:string){
  const pair=sides.map(s=>{
    const joint=head.joint(s*x,y,z)
    joint.ball('ink',0,0,0,r,r*1.22,r*.89,9)
    joint.ball(light,s*r*.33,-r*.22,r*.45,r*.69,r*.75,r*.46,8)
    joint.ball('ink',s*r*.36,r*.12,r*.56,r*.56,r*.83,r*.51,8)
    joint.ball('shine',s*r*.6,r*.57,r*.91,r*.31,r*.37,r*.32,7)
    return joint
  })
  return (m:Motion)=>{for(const p of pair)p.sy=1-.91*m.blink}
}

// A scarlet macaw. The primaries fold flat against the flanks as the
// shoulders tuck in. Alternating blue and gold tips track the wrist.
function pipwing(r:Rig){
  const body=r.root.joint(0,10,0)
  body.loft(ruby,'y',[[0,-8,-2,0,0],[0,-5,-1,5,6],[0,0,0,6.6,7.2],
    [0,5,1,6.2,6.4],[0,9,1,3,4]],10)
  body.ball('flame',0,-2.5,2.4,5.3,5.7,4.7)
  const head=body.joint(0,8,2.4)
  head.ball(ruby,0,0,0,7.2,7.7,7.4,14)
  const blink=eyes(head,4.83,.48,5.38,1.86,'gold')
  for(const s of sides){
    head.ball(shell,4.72*s,-.86,4.17,2.32,3.59,2.49)
    head.tube(ruby,[s,5,-2],[s*3,9,-7],2.96,0)
  }
  head.loft('ink','z',[[0,-1.7,5,3.4,3.5],[0,-2,8,3,3.1],[0,-3.6,10.05,1.9,1.8],[0,-5.7,10,0,0]],9)
  head.loft('gold','z',[[0,0,5,3.3,2.7],[0,-.17,8,3,2.53],
    [0,-1.3,10.1,2.1,1.8],[0,-3.4,10.56,0,0]],10)
  const tail=body.joint(0,-2,-4)
  for(let i=-1;i<=1;i++){
    tail.loft(i?'sky':ruby,'z',[[i*1.4,0,0,1.4,1.23],[i*2.7,-2,-8,2.22,1.3,i?sky:'gold'],
      [i*3.2,-4,-15+3*Math.abs(i),1.38,.8],[i*3.4,-5,-20+4*Math.abs(i),0,0]],7)
  }
  const wings=sides.map(s=>{
    const wing=body.joint(s*5,3,.4)
    wing.loft(ruby,'x',[[0,0,0,3.6,6],[s*5,0,0,3.2,5.7,'gold'],[s*10,.3,-1,1.1,4.7]],9)
    for(let i=0;i<5;i++){
      const z=4-i*2.2,len=16.7-1.42*i
      wing.loft(i%2?sky:'sky','x',[[s*6,0,z,1.84,1.86],[s*11,0,z-1,1.33,1.83,sky],[s*len,-.3,z-3,0,0]],7)
    }
    const foot=body.joint(s*2.67,-4,-.45)
    foot.tube('gold',[0,0,0],[0,-5,.43],.92,.8)
    for(let j=-1;j<=1;j++)foot.tube('gold',[0,-5,.45],[j*1.15,-5.54,2.5],.74,.44)
    return (q:number,aloft:boolean)=>{
      wing.ry=s*(aloft?.16+.095*sin(q-.5):1.24)
      wing.rz=s*(aloft?.92*sin(q)-.04:-.59+.046*sin(q))
      foot.rx=aloft?1.14:0
    }
  })
  return (m:Motion)=>{
    const q=m.phase,aloft=m.state!=='idle'
    body.dy=sin(q)*(aloft?.92:.43)
    body.rx=aloft?.85+.084*cos(q):.075
    head.rx=-body.rx*.87-.099*sin(q)
    head.ry=aloft?.063*sin(q):.31*sin(q+.4)
    tail.rx=aloft?-.12:.12+.093*sin(q)
    for(const beat of wings)beat(q,aloft)
    blink(m)
  }
}

function luma(r:Rig){
  const b=r.root.joint(0,15,0)
  b.loft(jade,'y',[[0,-7,-3,1,1],[0,-4,0,6,6],[0,0,0,8.35,8.35],
    [0,5,0,7.7,7.42],[0,9,0,5.53,5.9],[0,12,-2,2.27,3],[0,16,-4,0,0]],12)
  b.ball('13264b',0,1.4,3.24,6.69,5.74,5.91,12)
  b.gem('*gold',0,6.5,6.82,2.61,3.84,1.51)
  b.gem(mint,0,6.5,7.8,1.38,2.62,1.14)
  b.gem(violet,0,2,-7,4.68,6.28,1.84)
  b.gem('gold',0,2,-8.6,2.15,3.65,1.03)
  const crown=b.joint(0,12,-2)
  crown.hoop('gold',0,0,0,4.41,.84,12)
  crown.gem(mint,0,4.16,0,1.94,3.21,1.25)
  const fins=sides.map(s=>{
    const eye=b.joint(s*2.91,1.39,8.46)
    eye.gem(mint,0,0,0,1.23,2.39,1)
    b.ball('gold',s*6.92,1,0,2.36,2.4,2.4)
    const wing=b.joint(s*7,1,-1)
    for(let j=0;j<3;j++){
      wing.loft(j===0?violet:jade,'x',[[0,0,0,1.78,1.76],
        [s*(4+j*.4),-2+3*j,-2-j*.62,2.39,1.31,j===2?mint:violet],
        [s*(7+j*1.3),-3+5*j,-5-j,0,0]],7)
    }
    return (m:Motion)=>{
      eye.sy=1-.91*m.blink
      wing.rz=s*(.25+.49*sin(m.phase))
      wing.ry=s*(.32+.25*cos(m.phase))
    }
  })
  let parent=b
  const trail=Array.from({length:5},(_,i)=>{
    const segment=parent.joint(0,i?-2.13:-5,i?-3.2:-1.6)
    const w=4.4-i*.79
    segment.loft(i===4?mint:i===3?violet:jade,'z',[[0,0,.4,w,w],[0,-1.4,-2,w*.93,w*.9],
      [0,-2.46,-4.76,w*.3,w*.28]],8)
    parent=segment
    return segment
  })
  return (m:Motion)=>{
    const q=m.phase
    b.rx=.11*sin(q)+.19*Number(m.state==='walk')
    b.rz=.1*cos(q)
    crown.ry=.52*sin(q-.51)
    for(const flutter of fins)flutter(m)
    trail.forEach((v,i)=>{
      v.rx=.13+.22*sin(q-i*.62)
      v.ry=.34*sin(q-i*.63)
    })
  }
}

// A striped red squirrel. Four alternating paws, a curled pennant tail,
// and a little spring in the shoulders with each push-off.
function nib(r:Rig){
  const b=r.root.joint(0,7,0)
  b.ball(nut,0,1,-1.23,6.45,7.53,8.7,11)
  b.ball(shell,0,-.17,2,5.23,6.42,6.56)
  const head=b.joint(0,7,5)
  head.ball(nut,0,0,0,7.24,6.64,6.77,12)
  head.ball(shell,0,-2.62,3.98,5.3,3.74,4.1)
  head.ball('ink',0,-1.79,7.82,1.42,.97,1.25,8)
  const blink=eyes(head,4.31,.1,4.83,1.83,'gold')
  for(const s of sides){
    head.ball(shell,4.57*s,-2.08,3.82,3.01,2.52,2.67,9)
    head.tube(shell,[2.65*s,2.46,5.71],[6.76*s,2.1,.24],.85,1.16)
    head.loft(chestnut,'y',[[s*4,2,-1,2.21,2.79],[s*5,6,-1,2.62,2.32,nut],
      [s*6,10,-1,1.18,1.04],[s*6.37,12,-2,0,0]],8)
    head.ball(peach,5.06*s,6,.62,1.33,2.28,1.01,8)
    b.tube(chestnut,[2.46*s,7.64,-2.47],[2.43*s,5.42,-7.12],1.22,1.09)
    b.tube(shell,[3.64*s,6.68,-3.11],[3.32*s,4.41,-7.24],.69,.55)
  }
  b.ball('teal',0,4.12,4,6.14,2.25,5.24)
  b.gem('gold',0,3.64,9.12,1.72,2.32,1.12)
  const feet=sides.flatMap(s=>sides.map(f=>{
    const foot=b.joint(s*3.93,-1.3,4.33*f)
    foot.ball(nut,0,.33,0,2.29,3.52,2.71,8)
    foot.tube(chestnut,[0,0,0],[0,-4,1],1.36,1.18)
    foot.ball(chestnut,0,-4.41,1.5,1.96,1.32,2.76,8)
    return (q:number,run:number)=>{
      const t=q+(s===f?PI:0)
      foot.dz=run*3.68*cos(t)
      foot.dy=run*3.46*Math.max(0,-sin(t))-b.dy
      foot.rx=-.16*run*sin(t)
    }
  }))
  const tail=b.joint(0,1,-6),tip=tail.joint(0,10,-8)
  tail.loft(chestnut,'y',[[0,-2,0,2.5,2.6],[0,2,-4.63,3.7,4.33,nut],
    [0,6,-7.66,5.12,5.3],[0,12,-8.84,5.66,5.32]],10)
  tip.loft(nut,'y',[[0,-3,0,5.39,5.56],[0,2,-1,5.85,5.45,chestnut],
    [0,5,-.87,5.92,5.79,shell],[0,8,-.52,5.66,5.51],
    [0,11,1.31,4.32,4.83],[0,12.41,4,2.8,3.21],[0,13.3,6,1.42,2.34],[0,13.8,8,0,0]],10)
  return (m:Motion)=>{
    const q=m.phase,run=Number(m.state==='walk')
    b.dy=.81*run*cos(2*q)+.28*sin(q)
    b.rz=.07*sin(q)*run
    head.ry=.17*sin(q)*(1-run)
    head.rx=.09*sin(q-.5)+.1*run
    tail.rx=-.44*run+.12*cos(q)
    tip.rx=.24*sin(q-.78)
    tail.rz=.21*sin(q-.49)
    for(const step of feet)step(q,run)
    blink(m)
  }
}

// Bake only seen poses. Keeping the last 128 cropped frames bounds memory
// even after every motion and direction has been visited on a long walk.
type Frame={image:HTMLCanvasElement,ox:number,oy:number}
const models=new Map<number,ReturnType<typeof prepareMesh>>()
const frames=new Map<number,Frame>()
const icons=new Map<number,HTMLCanvasElement>()
const size=132,ox=66,oy=82
const samples=new Uint32Array(size*size)
export function petFrame(id:number,heading:number,cycle:number,moving:boolean){
  const d=(4-round(heading*8/PI))&15,step=round(cycle*12)%12
  const key=((id*2+Number(moving))*16+d)*12+step
  const cached=frames.get(key)
  if(cached)return cached
  let model=models.get(id)
  if(!model){
    const rig=new Rig()
    rig.pose=[pipwing,luma,nib][id](rig)
    model=prepareMesh(rig)
    models.set(id,model)
  }
  const pose=motion(-1,false,moving?'walk':'idle',step*(moving?1:2)/12,0)
  samples.fill(0)
  const {left,right,top,bottom}=rasterMesh(model,pose,d,samples,size,ox,oy)
  const w=right-left+1,h=bottom-top+1
  const p=canvas(w,h),pixels=p.createImageData(w,h)
  const data=new Uint32Array(pixels.data.buffer)
  for(let i=0;i<h;i++){
    const offset=(top+i)*size+left
    data.set(samples.subarray(offset,offset+w),i*w)
  }
  p.putImageData(pixels,0,0)
  const frame={image:p.canvas,ox:ox-left,oy:oy-top}
  if(frames.size>=128)frames.delete(frames.keys().next().value!)
  frames.set(key,frame)
  return frame
}

export function petIcon(id:number){
  const cached=icons.get(id)
  if(cached)return cached
  const {image}=petFrame(id,id===1?1.26:id===0?1.03:1.16,id===0?.12:.26,false)
  const p=canvas(96,96),s=90/Math.max(image.width,image.height)
  const w=round(image.width*s),h=round(image.height*s)
  p.drawImage(image,round((96-w)*.5),round((96-h)*.5),w,h)
  icons.set(id,p.canvas)
  return p.canvas
}
