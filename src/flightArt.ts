import type {Pens} from './eastCreatures'

type Plumes={ink:number,white:number,cream:number[],brown:number[],gold:number[],crystal:number[],tide:number[]}
type V=[number,number]
const {sin,cos,abs,max}=Math

// Joint offsets are shared with the streaming trails, including the
// delayed sweep of each wingtip on the return stroke.
export function wingJoints(phase:number){
  const flex=sin(phase-.48),recover=max(0,-cos(phase))
  const reach=1-.19*flex*flex-.14*recover
  return {flex,recover,reach}
}

// The travel form of Gale. Project a jointed wing in the bird's local
// frame before rasterising, so a side view reveals the fan edge-on.
export function airframe(dx:number,dy:number,phase:number,evo:boolean,
  {move,line,poly,oval,box,gem}:Pens,{ink,white,cream,brown,gold,crystal,tide}:Plumes){
  const g=1/Math.sqrt(1+dy*dy),ux=dx*g,uy=dy*g
  const map=(out:number,forward:number,lift:number):V=>
    [uy*Math.SQRT2*out+ux*forward,uy*forward-ux*Math.SQRT1_2*out-lift]
  move(0,-19)
  function feather([x,y]:V,[u,v]:V,w:number,p:number[],bar:boolean){
    const len=Math.max(1,Math.hypot(u-x,v-y))
    const b=(v-y)*w/len,c=(x-u)*w/len
    const a=x*.36+u*.64,h=y*.36+v*.64
    poly(p[0],x-b*.7,y-c*.7,a-b,h-c,u,v,a+b,h+c,x+b*.7,y+c*.7)
    poly(p[2],x-b*.5,y-c*.5,a-b*.78,h-c*.78,u,v,a+b*.76,h+c*.76,x+b*.6,y+c*.6)
    poly(p[3],x,y,a-b*.7,h-c*.7,u,v,a+b*.28,h+c*.28)
    if(bar){
      line(p[1],a-b*.77,h-c*.77,a+b*.77,h+c*.77,.5)
      line(p[4],a-b*.67,h-c*.67,(a+u)*.5,(h+v)*.5,.5)
    }
    line(p[4],x,y,u,v,.5)
    line(p[5],a,h,u,v,.5)
  }
  const {flex,recover,reach}=wingJoints(phase)
  function wing(s:number){
    const at=(out:number,forward:number,lift:number)=>map(out*s,forward,lift)
    const wrist=at(24*reach,7-recover*5,5-9*sin(phase))
    const root=at(5,3,2)
    const tip=(i:number)=>at((48-i*.85-i*i*.21)*reach,
      3-i*3.16-7*recover,-1-18*flex-i*.23+4*cos(phase-.3)+sin(i*.54)*1.5)
    // The wrist turns before the long primaries. Shorter secondaries
    // close the gap to the flank as the wrist folds on the upstroke.
    poly(brown[0],...root,...wrist,...tip(0),...tip(3),...tip(6),...at(11,-12,0),...at(5,-9,0))
    for(let i=0;i<8;i++){
      const n=7-i
      const end=at((10+n*3.4)*reach,-14-n*.44,-1-2*n*flex)
      feather(at((6+n*2)*reach,2,2-n*sin(phase)),end,3.8,cream,true)
    }
    for(let i=7;i>=0;i--){
      const base=at((24-i*1.4)*reach,5-i,3-9*sin(phase))
      const [x,y]=tip(i)
      feather(base,[x,y],3.2,gold,true)
      const u=x*.84+base[0]*.16,v=y*.84+base[1]*.16
      line(cream[4],u,v,x,y,.5)
      box(white,u,v,1,.5)
    }
    // Rows of pale coverts conceal the feather roots.
    for(let i=7;i>=0;i--){
      const end=at((38-3.4*i)*reach,3-i*2.35,1-(14-i)*sin(phase-.27))
      feather(at((21-i*2)*reach,7-i*.56,5-(9-i)*sin(phase)),end,3,cream,false)
    }
    poly(cream[2],...root,...wrist,...at(23*reach,0,3-9*sin(phase)),...at(7,-4,-1))
    line(cream[4],...root,...wrist,2)
    line(white,...root,...wrist,.5)
    for(let i=0;i<5;i++){
      const k=5+i*3.35
      feather(at(k*reach,4,3-i*1.65*sin(phase)),at((k+9)*reach,-3+i,1-(4+i*1.6)*sin(phase)),2.3,cream,false)
    }
    // A brass cuff holds the same cut stone as Zephyr's diadem.
    const [a,b]=wrist
    line(brown[1],a-1,b,a+1,b+4,1.5)
    line(gold[4],a,b,a+1,b+4,.5)
    gem(evo?crystal:gold,a,b,2.4,3.1)
    if(evo){
      for(let j=0;j<2;j++){
        const point=at((49-3*j)*reach,9-2*j,-16*flex+5-3*j)
        feather(wrist,point,1.6,j?gold:crystal,false)
      }
    }
  }
  function tail(){
    for(const i of [-4,4,-3,3,-2,2,-1,1,0]){
      const length=36-abs(i)*2+(evo?5:0)
      feather(map(i*.9,-7,0),map(i*3.1,-length,-4+sin(phase+.3)*2),3.35,i%2?cream:evo&&abs(i)===4?crystal:gold,true)
    }
  }
  if(dy>=0)tail()
  wing(1)
  if(dx<.3)wing(-1)
  for(const s of [-1,1]){
    const [x,y]=map(s*4,-9,-8)
    for(let j=-1;j<2;j++){
      line(brown[0],x,y,x+j*2-ux*4,y-uy*4+4,1.5)
      line(gold[3],x,y,x+j*2-ux*4,y-uy*4+3,.5)
    }
  }
  for(let i=-8;i<=9;i+=2){
    const [x,y]=map(0,i,i*.17)
    oval(cream[0],x,y,9,10)
    oval(cream[2],x,y,8.5,9)
    oval(cream[3],x-.5,y-1,8,7.5)
    oval(cream[4],x-.5,y-3,7.5,5)
    for(const s of [-1,1]){
      const [u,v]=map(s*7,i-2,1)
      line(cream[2],u,v,u-s*1.5,v+2,.5)
      box(cream[5],u-.5,v-1,1,.5)
    }
  }
  for(const s of [-1,1])for(let i=0;i<3;i++){
    const [u,v]=map(s*(7-i),6+i,-1-i*2.5)
    feather([u-s*2,v-5],[u-s,v+2],2.7,cream,false)
  }
  if(dy<0)tail()
  if(dx>=.3)wing(-1)
  // Quilted indigo saddle blanket and brass stirrup rings.
  oval(ink,0,-4,10,7)
  oval(gold[3],0,-4.5,9.5,6.5)
  oval(tide[1],0,-5,9,6)
  oval(tide[3],0,-6,8.5,4.5)
  for(const i of [-8,-5,5,8])box(gold[4],i,-4,1,1)
  oval(brown[0],0,-7,7,4)
  oval(brown[3],0,-8,6,2.5)
  line(gold[4],-4,-9,4,-9,.5)
  for(const i of [-1,1])gem(evo?crystal:gold,i*8,-4,1.5,2)
}
