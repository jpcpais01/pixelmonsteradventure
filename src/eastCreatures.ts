import type {choreography} from './poses'

type Ramp=number[]
export type Pens={
  line:(c:number,x:number,y:number,u:number,v:number,w?:number)=>void
  poly:(c:number,...v:number[])=>void
  oval:(c:number,x:number,y:number,w:number,h:number)=>void
  box:(c:number,x:number,y:number,w?:number,h?:number)=>void
  move:(x:number,y:number)=>void
  gem:(p:Ramp,x:number,y:number,w:number,h:number)=>void
}
type State={
  x:number,y:number,d:number,dx:number,dy:number,evo:boolean,phase:number,frame:number,
  walking:boolean,idle:boolean,blink:boolean,hit:boolean,attack?:ReturnType<typeof choreography>
}
type Pigments={
  white:number,ink:number,black:number,cream:Ramp,gold:Ramp,crystal:Ramp,
  plum:Ramp,blue:Ramp,tide:Ramp,fur:Ramp,red:Ramp
}
const both=[1,-1]
const {sin,cos,abs}=Math

/** Sunspire wildlife uses the field renderer's native half-unit pixel grid.
 * Coordinates are joint positions, projected with a separate height axis. */
export function eastCreature(id:number,
  {x,y,d,dx,dy,evo,phase,frame,walking,idle,blink,hit,attack:a}:State,
  {line,poly,oval,box,move,gem}:Pens,
  {white,ink,black,cream,gold,crystal,plum,blue,tide,fur,red}:Pigments
){
  const E=+evo, rear=d>4, turn=Math.min(d,8-d)
  const wave=sin(phase),charge=a?.charge??0
  const thin=(c:number,x:number,y:number,u:number,v:number)=>line(c,x,y,u,v,.5)
  const dot=(c:number,x:number,y:number)=>box(c,x,y,.5,.5)
  // Two-pointed tufts, lit from their upper left edge.
  function tuft(p:Ramp,x:number,y:number,u:number,v:number,w:number){
    const l=Math.max(1,Math.hypot(u-x,v-y))
    const b=w*(v-y)/l,h=w*(x-u)/l
    const m=(x+u)/2,n=(y+v)/2
    poly(p[1],x-b,y-h,m-b,n-h,u,v,m+b*.5,n+h*.5,u+b,v+h,x+b,y+h)
    poly(p[3],x-b*.85,y-h*.85,m-b*.75,n-h*.75,u,v,m,n,m+b,n+h,x,y)
    thin(p[4],m-b*.65,n-h*.65,u,v)
  }
  if(id===9){
    const run=walking?1:0
    move(x,y-18+(a?.bow??0)*.24)
    for(const s of both)for(const fore of both){
      const t=phase+(fore===s?0:Math.PI),u=fore*8*dx+s*dy*3
      const v=fore*dy*4-s*dx*2,foot=u+dx*run*6*cos(t)
      const h=17+v-run*Math.max(0,5*sin(t))-(fore>0?a?.raise??0:0)
      line(blue[1],u,v,u+fore*2,v+9,4)
      line(fur[2],u,v,u+fore*2,v+8,2)
      line(blue[0],u+fore*2,v+8,foot,h,2)
      line(cream[3],u+fore*2,v+9,foot,h-1,1)
      oval(ink,foot,h,2,1.3)
    }
    const bx=dx*10,by=dy*5-6
    const head=()=>{
      const u=dx*14+dy*wave*1.6,v=dy*7-13+(a?.bow??0)+1.4*cos(phase-.48)
      line(blue[1],bx,by,u,v,10);line(fur[3],bx,by,u,v,7)
      for(const s of both){
        const horn=u+s*(9-6*dx)-dx*4
        line(gold[2],u,v,horn,v-11,2)
        line(evo?crystal[5]:gold[4],horn,v-11,horn+s*1.5,v-16-3*E,1)
        line(gold[4],horn,v-11,horn-4*s,v-14,1)
        tuft(fur,u,v,horn+3*s,v-5+2*sin(phase+s*.76),3)
      }
      oval(fur[3],u,v,6,5)
      if(!rear||dx>.8){
        oval(cream[3],u+dx*5,v+dy*3+1,3,3)
        oval(black,u+dx*7,v+dy*4+1,2,1)
        for(const s of both)if(s<0||d<3){
          const ex=u+dx*3+s*3*dy
          oval(ink,ex,v-1,1.4,blink?.5:2)
          if(!blink)dot(white,ex,v-2)
        }
      }
    }
    if(rear)head()
    line(fur[2],-dx*10,-dy*5,bx,by,13)
    line(fur[4],-dx*10,-dy*5-3,bx,by-3,7)
    for(let i=0;i<4;i++)tuft(tide,bx,by-i*2,bx-dx*9-1,by-i*2-dy*4+2,3)
    tuft(cream,-dx*9,-dy*4,-dx*19+3*wave,-dy*9+4+3*cos(phase-.24),3)
    if(!rear)head()
    return
  }
  if(id===10){
    move(x,y-22+wave*2)
    for(let i=-E;i<=E;i++){
      let u=0,v=0
      for(let j=1;j<=12;j++){
        const q=3*sin(phase-j*.48)+i*j*.82
        const l=-dx*j*2.7+dy*q,h=-dy*j*1.45-dx*q+2*sin(phase-j*.5)
        line(plum[2],u,v,l,h,2);thin(crystal[4],u,v,l,h)
        u=l;v=h
      }
      gem(red,u,v,2,2)
    }
    for(const s of both){
      const u=dy*s*(28+4*E)+dx*3,v=-dx*s*16-7*wave+(a?.wing??0)
      poly(plum[2],dx*10,dy*6,u,v,-dx*11,-dy*7,0,2)
      poly(red[3],u,v,u*.62-dx*8,v*.62-dy*5,dx*7,dy*4)
      line(crystal[4],dx*8,dy*5,u,v,1.5)
    }
    oval(blue[2],0,0,10,6);oval(plum[4],0,-2,8,3)
    gem(crystal,0,-5,2,3)
    if(!rear)for(const s of both){
      const u=dx*6+s*dy*5,v=dy*3-s*dx*3
      oval(ink,u,v,2,blink?.5:2)
      if(!blink)dot(white,u,v-1)
    }
    return
  }
  if(id===6){
    // A jackrabbit lands on the front feet, gathers both hocks, then
    // springs into a single long suspension phase with its ears streaming.
    const tuck=walking?cos(phase-.65):0
    const fly=walking?Math.max(0,-tuck):0
    const bounce=walking?1.5*tuck-4.5*fly:y
    const shift=walking?sin(phase-.3)*2.5:0
    const spine=5+E*1.5+(walking?2.5-tuck*3:0)
    const hip=x-dx*spine, hy=bounce-9-E*2-dy*3+shift
    const neck=x+dx*spine, ny=bounce-13-E*3+dy*2-shift*.55-(a?.chest??0)
    const reach=spine+3+E+(walking?2:0)+(a?.reach??0)
    const head=x+dx*reach+dy*(idle?.65*wave:0)
    const top=bounce*.76-20-3*E+dy*3+(walking?3-shift*.45:0)+(a?.bow??0)-(a?.chest??0)
    const pace=[10,6.5,3,-.5,-4,-7.5,-9,-9.5,-8.5,-6,-2,2,6,9,11,11.5]
    const lift=[0,0,0,0,0,1,3,5,6,6.5,6,6,5,4,3,1.5]
    function paw(s:number,hind:boolean){
      const offset=s*(hind?4.7:3.1)
      const q=(frame-(hind?4:0)+(s===1?1:0)+16)&15
      const f=walking?pace[q]*(1+.1*E):0
      const kick=hind&&s===-1?(a?.kick??0):0
      const stride=(hind?-4:5)+f+(hind?(a?.trail??0)+kick:0)
      const foot=x+stride*dx+dy*offset
      const sole=(stride*dy-dx*offset)*.53-(walking?lift[q]:a?Math.max(0,a.height)+(hind?a.hind:a.fore):0)
      const b=(hind?hip:neck)+dy*offset*.8,h=(hind?hy:ny)-dx*offset*.4
      const bend=hind?-4:1
      const kx=(foot+b)*.5+dx*bend,ky=(h+sole)*.5+dy*bend*.45
      const w=hind?4.5:3.5
      const p=hind?gold:cream
      line(p[0],b-w*.55,h-w*.5,kx-w*.5,ky-w*.5,w+1)
      line(p[2],b-w*.5,h-w*.5,kx-w*.5,ky-w*.5,w)
      line(p[0],kx-2,ky-2,foot-2,sole-3,4)
      line(p[3],kx-1.5,ky-1.5,foot-1.5,sole-3,3)
      thin(p[4],kx-1,ky,foot-1,sole-2)
      if(hind){
        oval(gold[0],b,h+1,5.25+E,5.75+E)
        oval(gold[2],b,h+.5,4.75+E,5.25+E)
        oval(gold[3],b,h,4.5+E,4.5+E)
        oval(gold[4],b-1,h-1,3+E,2+E)
        thin(gold[5],b-3,h-2,b,h-3)
        poly(blue[1],b-2,h,b+3,h-1,b,h+1,b+2,h+1,b-2,h+4,b,h+2,b-2,h+2)
        thin(crystal[4],b-1,h+.5,b+2,h-.5)
        thin(crystal[3],b-1,h+1.5,b+1,h+1.5)
      }
      const toe=foot+dx*(hind?3:1.75)
      oval(ink,toe,sole-1,2.25+dx*(hind?2:1),2)
      oval(cream[3],toe,sole-1.25,1.9+dx*(hind?1.75:.75),1.5)
      oval(cream[5],toe-.5,sole-2,1.25+dx,.75)
      thin(cream[2],toe-.5,sole-.5,toe-.5,sole-1.5)
      dot(cream[1],toe+.5,sole-.5)
    }
    function tail(){
      const u=hip-dx*(7+E)+wave*1.25,v=hy-dy*4-3+cos(phase-.6)*1.75
      line(cream[1],hip-2,hy-2,u-2,v-2,4)
      oval(cream[1],u,v,4+E,3.5+E)
      oval(cream[3],u,v-.5,3.5+E,3+E)
      oval(cream[5],u-.5,v-1,2.5+E,2+E)
      tuft(cream,u,v,u-dx*(5+E),v-4,2)
      thin(white,u-2,v-2,u,v-3)
      if(evo)tuft(crystal,u-1,v+2,u-5,v-2,1.5)
    }
    function ear(s:number){
      const u=s*(2.5*abs(dy)+1.2)-dx*2
      const tilt=(walking?7+fly*3:0)+(a?.tail??0)+sin(phase+.65*s)*2.2
      // Each ear pivots independently at rest, including head-on where
      // the forward component of its sweep is fully foreshortened.
      const twitch=idle?sin(phase*2+s*.8)*.8:0
      const t=u-dx*(6+tilt+E*2)+s*(3+abs(dy)*(3+E)+tilt*.3+twitch)
      const h=-20-E*3+tilt*.5+s*dx*2+cos(phase-.6*s)
      const m=(u+t)/2,n=(h-4)/2
      poly(ink,u-2,-2,m-3.5,n+1,m-3,n-3,t,h,t+2,h+3,m+3,n,u+2,-2)
      poly(gold[3],u-1.5,-3,m-3,n+1,m-2,n-3,t,h+1,m+2.5,n,u+1,-2)
      poly(gold[5],u-1,-3,m-2.5,n,m-1,n-3,t,h+1,m+1,n)
      poly(rear?gold[2]:fur[1],u,-3,m-1.5,n,t,h+2,m+1.75,n)
      thin(rear?gold[4]:fur[4],m,n-2,u,-4)
      poly(black,m-3,n-1,m-2.5,n-3,t,h,t+1.5,h+2,m+2,n-2,m,n-3,m-1,n)
      thin(blue[2],t,h+1,m-2,n-2)
      thin(crystal[4],m-2.5,n-.5,m+1,n-2)
      thin(crystal[3],m-1,n+1,m+2,n-.5)
      if(evo)tuft(gold,u,-4,m-3,n-3,1.5)
    }
    function face(){
      move(head,top)
      ear(1);ear(-1)
      // Broad cheeks below a swept, lightning-shaped forelock.
      oval(gold[0],0,0,8+E,7+E)
      oval(gold[2],0,-.5,7.5+E,6.5+E)
      oval(gold[3],0,-1,7+E,6+E)
      oval(gold[4],-1,-2,5.5+E,4.75+E)
      const m=dx*(6+E)
      const crest=m*.5
      const t=crest-dx*7-1.5, h=-9-E*2-charge*3
      poly(gold[1],crest-3,-4,t-1,h,t+4,h+2,t+3,h-1,crest+3,-5,crest,-2)
      poly(gold[4],crest-2,-4,t,h+1,t+5,h+3,t+4,h+.5,crest+2,-5,crest,-2)
      thin(cream[5],t,h,t+4,h+2)
      thin(gold[5],t+4,h,crest+2,-5)
      if(rear){
        // The pale throat is on the other side of the neck. Continue
        // the crown into the nape, showing a sliver of muzzle as it turns.
        const n=-dx*3
        for(const s of both){
          const u=n+4*s
          tuft(gold,u,0,n+s*1.5,6.5,2.4)
          thin(gold[5],u,-2,n+s*1.5,1.5)
          if(turn<3||s<0)tuft(cream,s*5,2,s*9-dx*2,4,1.6)
        }
        tuft(gold,n,1,n,7.5,2)
        thin(gold[5],n-1,-1,n,2)
        if(d===5){
          const edge=7+E
          oval(cream[2],edge,2,3,2)
          oval(cream[4],edge,1.5,3,1.5)
          oval(fur[0],edge+2.5,1,1,.75)
          if(!blink){
            oval(ink,edge-2,-1,1.25,2)
            thin(crystal[3],edge-2.5,0,edge-2,0)
            dot(white,edge-2.5,-2)
          }else thin(ink,edge-3,-1,edge-1,-.5)
        }
        if(evo)gem(crystal,n,1,1.25,2)
        return
      }
      for(const s of both){
        if(turn>=3&&s===1)continue
        const u=(m*.25+s*(5+E))
        tuft(cream,u,2,u+s*5-dx,3,2.25)
        tuft(cream,u,3,u+s*3-dx,5,1.7)
        poly(cream[4],u-3*s,5,u+2*s,2,u+4*s,3,u,5.5,m,6)
      }
      oval(cream[2],m,3.25,4.5,3.25)
      oval(cream[4],m,3,4.25,2.75)
      oval(cream[5],m-1,2.5,3,2)
      const nose=m+dx*2.5
      poly(fur[0],nose-1.5,2,nose+1.5,2,nose+.5,3.5,nose-.5,3.5)
      dot(fur[4],nose-.5,2)
      thin(fur[1],nose,3.5,nose-.5,4)
      thin(cream[2],nose-1,4.5,nose-2.5,4)
      for(const s of both){
        if(turn>=3&&s===1)continue
        const u=s===-1?[-4,-3,-1.5,.5,2][d]:[4,5.5,6.5][d]
        const w=s>0&&turn===2?1.25:2.25
        oval(cream[5],u,0,w+.75,3)
        poly(gold[1],u-s,-2,u+3*s,-4,u+2*s,-1,u,0)
        thin(cream[5],u-s,-2.5,u+2*s,-4)
        if(blink){thin(ink,u-1.5,.5,u+1,0);continue}
        oval(ink,u,0,w,2.5)
        oval(blue[2],u,.25,w-.5,2)
        oval(black,u+dx*.5,-.5,w-.5,1.5)
        thin(crystal[4],u-.5,1.5,u+.5,1.5)
        box(white,u-1,-1.75,1,1.25)
        dot(white,u+.5,.5)
      }
      if(evo||charge>.2){
        for(const s of both){
          const tip=crest+4*s-dx*5
          poly(blue[0],crest,-3,tip,-5,tip-s,-6,tip+2*s,h,crest,-6)
          thin(crystal[4],crest,-4,tip-s,-5.5)
          thin(crystal[3],tip-s,-6,tip+2*s,h)
        }
      }
      gem(crystal,crest,-4,1.5+charge,2.25+E)
    }
    if(!rear)tail()
    if(!rear||turn>=2)paw(1,true)
    paw(1,false)
    if(rear){
      paw(-1,false)
      line(gold[1],neck-4,ny-4,head-4,top-4,8)
    }
    const w=6.5+E
    // Rounded rib cage. A square-ended thick stroke leaves a vertical
    // cut below the cheek in a rear three-quarter view.
    for(let layer=0;layer<3;layer++){
      const c=[gold[0],gold[2],gold[3]][layer]
      for(let j=0;j<=6;j++){
        const t=j/6,u=hip+(neck-hip)*t,v=hy+(ny-hy)*t
        const r=w+.45-t*.65-layer*.65
        oval(c,u,v-layer*.45,r,r)
      }
    }
    const flank=hip+(neck-hip)*.6,mid=hy+(ny-hy)*.6
    oval(gold[4],flank-1,mid-3,4+E,2.25)
    thin(gold[5],flank-3,mid-4,flank,mid-5)
    thin(gold[2],flank+1,mid+3,flank+3,mid+2)
    thin(gold[4],flank+1,mid+2,flank+2,mid+1)
    oval(gold[3],hip,hy,7+E,6+E)
    oval(gold[4],hip-1,hy-3,5+E,3+E)
    thin(gold[5],hip-5,hy-4,hip,hy-6)
    if(rear){
      // A folded collar follows the shoulders instead of obscuring the skull.
      face()
      move(0,0)
      const u=neck-dx*3,v=ny-3
      for(const s of both){
        tuft(cream,u,v-1,u+s*(6+E)-dx*2,v+2,2.5)
        tuft(cream,u,v,u+s*3-dx*2,v+3,1.75)
        thin(cream[5],u,v,u+4*s,v+.5)
        if(evo)tuft(crystal,u+3*s,v+1,u+8*s-dx*3,v-2,1.5)
      }
      if(turn<2)paw(1,true)
      paw(-1,true)
      tail()
      return
    }
    paw(-1,true)
    paw(-1,false)
    line(cream[2],neck-4,ny-4,head-4,top-4,8)
    oval(cream[2],neck,ny-1,6.5+E,7+E)
    oval(cream[4],neck-.5,ny-2,6+E,6.5+E)
    for(const s of both){
      tuft(cream,neck+s*4,ny-3,neck+s*(8+E)-dx*2,ny,2)
      tuft(cream,neck+s*3,ny,neck+s*(5+E)-dx,ny+4,2)
      if(evo)tuft(crystal,neck+s*5,ny-2,neck+s*10-dx*4,ny-6,1.75)
    }
    tuft(cream,neck,ny-1,neck,ny+7,2.5)
    thin(white,neck-3,ny,neck,ny+4)
    face()
    return
  }
  if(id===7){
    const roll=walking?wave*1.6:wave*.6
    const bob=walking?-1-cos(phase*2):y
    const bx=x+dy*roll,by=bob-9-E*3
    const cx=bx+dx*(6+E),cy=by+dy*3+(a?.bow??0)
    const sx=bx-dx*(5+E)-roll*.6,sy=by-dy*3-10-E*2+sin(phase-.85)*.8
    function leg(s:number,i:number){
      const offset=s*(14+E*3-abs(i)*2),f=i*7
      const t=(frame+(i===0?8:0)+(s===1?8:0))&15
      const step=walking?(t<8?6.75-t*1.6875:-6.75*cos(Math.PI*(t-8)/8)):0
      const lift=walking?sin(Math.max(0,t-8)*Math.PI/8)*4:0
      const ax=bx+dx*f+dy*offset*.4,h=by+(dy*f-dx*offset*.4)*.5
      const foot=x+dy*offset+dx*(f+step)
      const bottom=(dy*(f+step)-dx*offset)*.5-lift
      const kx=foot+dy*s*1.75-step*.5*dx,ky=bottom-7-E*2+roll
      line(fur[0],ax-2,h-2,kx-2,ky-2,4.5)
      line(fur[2],ax-1.5,h-2,kx-1.5,ky-2,3.5)
      line(fur[3],ax-1,h-2,kx-1,ky-2,2)
      thin(fur[5],ax,h-2,kx,ky-2)
      poly(ink,kx-2,ky,kx+2,ky,foot+.75,bottom,foot,bottom+.5,foot-.75,bottom)
      poly(fur[2],kx-1.5,ky,kx+1.5,ky,foot,bottom-1)
      thin(fur[4],kx-1,ky,foot-.5,bottom-2)
      oval(red[0],kx,ky,2.25,2)
      oval(fur[3],kx,ky-.25,1.75,1.5)
      thin(fur[5],kx-1,ky,kx,ky-1)
    }
    function coral(u:number,v:number,s:number,length:number){
      const t=u+s*2,h=v-length
      const branch=(x:number,y:number,r:number,q:number,w:number)=>{
        line(red[0],x-w*.5,y-w*.5,r-w*.5,q-w*.5,w)
        line(red[2],x-w*.4,y-w*.4,r-w*.4,q-w*.4,w*.8)
        line(red[4],x-w*.35,y-w*.35,r-w*.35,q-w*.35,w*.4)
        thin(cream[4],r-.5,q-1,r+.5,q-1)
      }
      branch(u,v,t,h+3,3.5)
      branch(t,h+4,t+4*s,h+2,2.5)
      branch(t+4*s,h+2,t+4*s,h-2,2)
      branch(t,h+3,t-s,h-2,2.5)
      branch(t-s,h-2,t,h-4,2)
      if(evo){
        branch(t,h+6,t-5*s,h+4,2.5)
        branch(t-5*s,h+4,t-5*s,h+1,2)
        branch(t+4*s,h+1,t+7*s,h-1,2)
      }
      if(charge>.35)gem(crystal,t,h-4,1,1.75)
    }
    function shell(){
      move(sx,sy)
      const r=11+E*3
      const rise=E*2+(a?.spread??0)
      coral(-5,-r+3,-1,6+rise)
      coral(4,-r+4,1,5+rise)
      for(const s of both){
        tuft(crystal,s*4,-r+4,s*9,-r-1,2.5)
        tuft(tide,s*2,-r+3,s*4,-r-3,1.75)
      }
      oval(ink,0,0,r+1,r+.5)
      oval(tide[1],0,-.5,r+.5,r)
      oval(tide[2],-.5,-1,r,r-1)
      oval(crystal[2],-1,-1.5,r-.5,r-2)
      oval(crystal[3],-2,-3,r-2,r-3)
      oval(tide[4],-3,-5,r-4,r-5)
      // Follow both turns of the nautilus, with nacre on the top lip
      // and the thicker, dark chambers underneath it.
      const offset=-1-dx*(rear?-1:1)
      const factor=.8+.1*dx
      let l=offset,h=-1
      for(let j=1;j<=42;j++){
        const a=j*.32+.5, reach=j/42*r*.89
        const u=offset+factor*reach*cos(a),v=-1+reach*sin(a)
        if(j>19&&j%2===0){
          const outer=Math.min(reach+r*.32,r-.75)
          const b=outer*cos(a+.33),c=outer*sin(a+.33)
          const x=(u+b)*.5+cos(a),y=(v+c)*.5+sin(a)
          thin(v>1?tide[1]:crystal[2],u,v,x,y)
          thin(v>1?tide[1]:crystal[2],x,y,b,c)
          thin(v>1?crystal[3]:crystal[4],x-.5,y-.5,b-.5,c-.5)
        }
        line(tide[1],l-1,h-1,u-1,v-1,2)
        thin(blue[0],l,h,u,v)
        thin(crystal[4],l,h-1,u,v-1)
        if(j>19&&j%3===0)thin(tide[5],u,v-1,u+1,v-1.5)
        l=u;h=v
      }
      oval(tide[1],offset,-1,1.5,1.5)
      oval(crystal[3],offset-.5,-1.5,.75,.75)
      dot(white,offset-1,-2)
      thin(white,-7,-r+3,-2,-r+1)
      thin(crystal[4],-r+1,-4,-r+3,-7)
      for(const s of both){
        const x=s*(r-3),y=-r*.67
        oval(tide[1],x,y,2,2)
        oval(red[3],x,y,1.5,1.5)
        oval(cream[4],x-.25,y-.5,1,1)
        dot(white,x-.75,y-1)
      }
      for(const s of both){
        const u=s*(r-2)
        for(let j=0;j<3;j++){
          const v=1+j*2
          oval(cream[2],u-j*s,v,1.5,1.25)
          oval(cream[4],u-j*s-.25,v-.25,1,1)
          dot(white,u-j*s-.5,v-.5)
        }
      }
      if(evo)coral(-r+1,-3,-1,3+rise*.6)
    }
    function body(){
      move(cx,cy)
      oval(red[0],0,0,10+E*2,7+E)
      oval(fur[2],0,-.5,9.5+E*2,6+E)
      oval(fur[3],-.5,-2,9+E*2,4+E)
      oval(fur[4],-1,-4,6+E,2)
      if(rear){
        for(let i=0;i<3;i++){
          const u=dx*(4-i),v=2*i
          thin(fur[1],u-4,v+2,u+4,v)
          thin(fur[4],u-4,v+1.5,u+3,v-.5)
        }
        return
      }
      const mid=dx*6
      oval(red[0],mid,0,5,2)
      oval(fur[2],mid,0,4,.9)
      for(let j=0;j<3;j++){
        const u=dx*3,v=1+j*1.5,w=5-j
        poly(cream[1],u-w,v,u+w,v,u+w-1,v+1.5,u,v+2,u-w+1,v+1)
        thin(cream[4],u-w+.5,v,u+w-.5,v)
      }
    }
    function eyes(){
      move(cx,cy)
      for(const s of both){
        if(turn>=3&&s===1||d>5)continue
        const u=dx*7+s*(1+abs(dy)*2.75)*(rear?-1:1),v=-7-s*dx*1.25+sin(phase+s)*.9
        const b=u+s*1.25*(rear?-1:1)
        thin(fur[4],u,-2,b+dx*3+s*3,v-4)
        thin(fur[5],b+dx*3+s*3,v-4,b+dx*4+s*5,v-5)
        line(red[0],u-1.75,-3,b-1.75,v-1,3.5)
        line(fur[3],u-1,-3,b-1,v-1,2)
        oval(red[0],b,v,3.75,4)
        oval(fur[4],b,v-.5,3.25,3.25)
        thin(cream[4],b-2.5,v-2,b,v-3.5)
        const eye=b+(rear?1.5:.5)*dx
        if(blink)line(ink,eye-2,v,eye+1.5,v)
        else{
          oval(ink,eye,v,2.75,3)
          oval(blue[1],eye,v,2.25,2.5)
          oval(black,eye,v-.25,2,2)
          thin(gold[3],eye-1,v+1,eye+.5,v+1.5)
          box(white,eye-1.5,v-2,1.5,1.5)
          dot(white,eye+.5,v-.5)
        }
      }
    }
    function claw(s:number){
      // Arms start in world space, even after a claw or the face was
      // drawn relative to its own pivot.
      move(0,0)
      const heavy=s===-1
      const open=1.5+cos(phase+s*.7)*.8+(a?.jaw??0)*2.5
      const f=12+E*2+(a?.punch??0)*(heavy?1:.6)
      const span=13+E*2-(a?.guard??0)
      const u=cx+dy*s*6,v=cy-dx*s*3
      const ax=bx+dx*f+dy*span*s
      const h=by+(dy*f-dx*span*s)*.45-2+sin(phase+.8*s)*1.5-(a?.raise??0)*(heavy?1:.7)
      const elbowX=(u+ax)*.5+s*dy*2,elbowY=(h+v)*.5+3
      for(const [color,w] of [[red[0],5],[fur[2],4],[fur[3],2]]){
        const r=w/2
        line(color,u-r,v-r,elbowX-r,elbowY-r,w)
        line(color,elbowX-r,elbowY-r,ax-r,h-r,w)
      }
      thin(fur[4],elbowX-1,elbowY-1,ax,h-1)
      move(ax,h)
      const sign=turn>=3?1:rear?-s:s
      const w=(heavy?6:5)+E
      const tip=sign*(w+4+E)
      poly(red[0],0,2,tip,2+open*.5,tip-sign*2,5,0,6)
      poly(fur[3],0,2,tip-sign,2+open*.5,tip-sign*2.5,4,0,5)
      thin(cream[4],tip-sign*3,3,tip-sign,2+open*.5)
      oval(red[0],0,0,w,w+.5)
      oval(fur[2],0,-.5,w-.5,w-.5)
      oval(fur[3],-.5,-1,w-1,w-1.5)
      oval(fur[4],-1,-3,w-2,2)
      poly(red[0],0,-w,sign*w,-w-1-open,tip-sign*2,-w-open,tip,-1-open,sign*w,-2,0,1)
      poly(fur[2],0,-w+.5,sign*w,-w-open,tip-sign*2.5,-w-open+.5,tip-sign,-2-open,sign*w,-2.5,0,0)
      poly(fur[3],0,-w+.5,sign*w,-w-open,tip-sign*2,-w-open+1,sign*4,-4,0,-1)
      thin(fur[5],0,-w+.5,sign*w,-w-open)
      thin(cream[4],tip-sign*2.5,-w-open+1,tip-sign,-2-open)
      thin(cream[5],-w+2,-3,-1,-w+1)
      poly(red[1],0,-1,sign*4,-3,tip,-1-open,sign*5,-1,sign*3,1)
      poly(cream[3],tip,-1-open,tip-3*sign,-2-open,tip-1.5*sign,-4-open)
      thin(red[1],-sign*3,1,-sign,4)
      thin(fur[4],-sign*2,1,0,4)
      for(let j=0;j<3;j++)dot(cream[4],-3+j*1.5,1+j*.75)
      if(evo){
        for(let j=0;j<3;j++)tuft(fur,-sign*(2+j),-3+j,-sign*(w+j),-w+j*2,1.25)
        gem(crystal,-sign*2,0,2,2.5)
      }
    }
    if(turn>=2||rear)claw(1)
    if(d>=7)claw(-1)
    move(0,0)
    for(const s of both)for(let i=-1;i<=1;i++)leg(s,i)
    if(!rear)shell()
    body()
    if(!rear&&turn<2)claw(1)
    if(d<7)claw(-1)
    eyes()
    if(rear)shell()
    return
  }
  // Aster keeps the head almost still through the wing stroke. Each vane
  // in the train trails the turn with a different delay and arc.
  const air=idle||walking
  const bob=air?sin(phase-.9)*2.1:0
  const bank=a?.bank??(walking?wave*2.5:wave)
  const bx=x+dy*bank*.65,by=(air?0:y)-23-3*E+bob
  const hx=bx+dx*(10+E*2)+dy*wave*.8
  const hy=by-11-E*2+dy*2-bob*.6+(a?.bow??0)
  function star(u:number,v:number,p:Ramp,n:number){
    thin(p[4],u-n,v,u+n,v)
    thin(p[5],u,v-n-.5,u,v+n+.5)
    dot(white,u,v)
  }
  function eyeSpot(u:number,v:number,w:number){
    oval(blue[0],u,v,w+.5,w+1)
    oval(gold[4],u,v,w,w+.5)
    oval(tide[1],u,v,w-.5,w)
    oval(crystal[3],u,v-.25,w-1,w-.5)
    oval(blue[1],u,v-.5,w-1.5,w-1)
    star(u,v-.5,crystal,Math.max(.5,w-2.5))
  }
  function train(){
    move(bx,by)
    const n=2+E
    const fan=a?.tail??0
    const drift=sin(phase-1.3)*(walking?3.5:2)+bank*.35
    // The foreshortened fan sweeps up behind the bird, and trails farther
    // outward in profile. The outer vanes unfurl before the center plume.
    for(let i=n;i>=-n;i--){
      const k=i/n
      const curl=sin(phase-1.5+k*1.1)
      const length=32+E*5-abs(k)*7+(walking?2:0)
      const u=-dx*length+k*(19+E*5+fan*.65)*abs(dy)+drift*dy
      const v=-dy*(18+E*3)+8+k*dx*13-abs(k)*6-fan*.8+3*curl
      const mid=u*.52-dy*curl*4,h=v*.44+dx*7-3
      const r=3+E*.5
      const l=Math.max(1,Math.hypot(u-mid,v-h))
      const qx=r*(v-h)/l,qy=r*(mid-u)/l
      const tip=u+(u-mid)/l*(5+E),end=v+(v-h)/l*(5+E)
      poly(blue[0],-dx*4,1,mid-qx,h-qy,u-qx*1.25,v-qy*1.25,tip,end,u+qx*1.25,v+qy*1.25,mid+qx,h+qy)
      poly(plum[1],-dx*4,1,mid-qx*.8,h-qy*.8,u-qx,v-qy,tip,end,u+qx,v+qy,mid+qx*.8,h+qy*.8)
      poly(plum[2],-dx*4,1,mid-qx*.7,h-qy*.7,u-qx,v-qy,tip,end,u,v,mid,h)
      thin(plum[4],mid-qx*.75,h-qy*.75,u-qx,v-qy)
      thin(crystal[3],u-qx,v-qy,tip,end)
      thin(crystal[4],mid,h,u,v)
      thin(gold[4],-dx*4,1,mid,h)
      thin(blue[3],mid+qx*.65,h+qy*.65,u+qx,v+qy)
      for(let j=1;j<=3;j++){
        const t=j/5
        const b=mid+(u-mid)*t,c=h+(v-h)*t
        thin(plum[3],b,c,b+.25*(u-mid)+qx,c+.25*(v-h)+qy)
        thin(blue[3],b,c,b+.25*(u-mid)-qx,c+.25*(v-h)-qy)
      }
      poly(crystal[3],u-qx,v-qy,tip,end,u+qx,v+qy,mid*.4+u*.6,h*.4+v*.6)
      thin(tide[5],u-qx,v-qy,tip,end)
      eyeSpot(u,v,r)
      if(evo)star(mid,h,gold,.75)
    }
  }
  function wing(s:number){
    const far=s===1
    const flap=a?a.wing-4:hit?sin(phase)*5:cos(phase-.5)*12
    const root=bx+s*(4*abs(dy)+1)
    const base=by-3-s*dx*3+s*bank*.45
    move(root,base)
    const reach=24+E*5+(a?.spread??0)-abs(flap)*.35
    const span=far?reach*(1-dx*.72):reach*(1-dx*.23)
    const end=s*span-dx*(far?10:13)
    const lift=-10+flap+s*bank*.45-(far?dx*6:0)
    const wrist=end*.52,arch=lift*.55-3-3*wave
    // Each primary narrows to a swept tip. The longest feathers are
    // just inside the leading edge and slide past the next one in a bank.
    poly(blue[0],0,-2,wrist,arch-1,end,lift,end*.75,lift+8,wrist,8,0,5)
    const fan=far&&turn>=3?-1:s
    for(let j=7;j>=0;j--){
      const k=j/7
      const u=end*(1-k*.8)+fan*sin(2*Math.PI*k)*3-dx*6*k
      const v=lift*(1-k*.65)+sin(k*1.8)*(15+E*2)-wave*k*3
      const b=wrist*(1-k*.85),h=arch*(1-k*.75)+j*.6
      const m=(b+u)*.5+fan*2,n=(h+v)*.5+3
      const p=j<3?blue:plum
      poly(blue[0],b,h-1,u+fan*1.5,v-1,u,v+2,m-3*fan,n+3,b-3*fan,h+4)
      poly(p[2],b,h,u+fan,v,u,v+1,m-2.5*fan,n+2,b-2*fan,h+3)
      poly(p[3],b,h,u,v,m-1.5*fan,n+1,b,h+2)
      thin(p[4],b,h,u,v)
      thin(tide[4],u,v,u-fan*2,v+2)
      if(j<3)thin(crystal[3],m-fan,n,u,v)
      if(evo&&j%2)star(m,n,crystal,1)
    }
    for(let i=4;i>=0;i--){
      const k=i/5
      const u=end*(.78-k*.6)-dx*2
      const v=lift*(.82-k*.7)+k*10-wave*k*2
      const b=wrist*(1-k),h=arch*(1-k)
      poly(plum[0],0,0,b,h,u+s,v,u-2*s,v+3,b,h+4)
      poly(plum[2],0,0,b,h,u,v,u-2*s,v+2,b,h+3)
      thin(plum[4],b,h,u,v)
      thin(crystal[4],u,v,u-2*s,v+1.5)
      if(i===1&&(!far||turn<3))eyeSpot(u,v,2.5)
    }
    poly(gold[1],0,-2,wrist,arch-2,end,lift,wrist,arch+2,0,2)
    poly(gold[4],0,-1,wrist,arch-1.5,end,lift,wrist,arch+.5)
    thin(cream[5],0,-1,wrist,arch-2)
    thin(white,wrist,arch-2,end,lift)
    gem(crystal,wrist,arch,1.5+E,2+E)
    if(charge>.35)star(wrist,arch,gold,2+charge)
  }
  function trunk(){
    move(bx,by)
    oval(blue[0],0,0,6.5+E,9+E)
    oval(blue[2],0,-1,6+E,8.5+E)
    oval(plum[2],-1,-1,5+E,8+E)
    for(let i=0;i<3;i++){
      const v=i*2-6
      for(const s of both){
        thin(blue[1],s*4,v,s,v+2.5)
        thin(plum[4],s*4,v-.5,s,v+2)
        dot(blue[4],s*3,v+.5)
      }
    }
    for(let i=0;i<4;i++){
      const v=i*2
      thin(plum[4],-4,v,0,v+2)
      thin(blue[4],0,v+2,4,v)
    }
    for(const s of both){
      const u=3*s-dx*2,v=7+dy
      oval(blue[1],u,5,2.5,3.5)
      tuft(blue,u,4,u-dx*4,v+2,2)
      thin(gold[2],u,v,u-dx*2,v+1.5)
      thin(cream[4],u-dx*2,v+1.5,u+s-dx*2,v+1)
    }
  }
  function neck(){
    const a=bx+dx*4,h=by-6
    move(0,0)
    line(blue[0],bx-4,by-5,a-4,h-4,8)
    line(blue[0],a-4,h-4,hx-4,hy-4,8)
    line(plum[2],a-3.5,h-3.5,hx-3.5,hy-3.5,7)
    line(blue[3],bx-3,by-3,a-3,h-3,6)
    line(cream[2],a-2,h-2,hx-2,hy-2,5)
    line(cream[4],a-1,h-2,hx-1,hy-2,3)
    for(let i=0;i<3;i++){
      const u=a-i*dx,v=h+2*i
      thin(gold[4],u-4,v,u,v+2)
      thin(gold[3],u,v+2,u+4,v)
    }
    gem(crystal,a,h+3,2,3)
    move(hx,hy)
    for(const s of both){
      const u=s*(5+abs(dy)*3)-dx*(5+E*4)
      const v=-9-E*2+wave*1.5+s*2*dx
      poly(gold[1],s,-2,u,v,u-2*s,v+5,s*3,1)
      poly(gold[4],s,-2,u,v,u-2*s,v+4,s*3,0)
      thin(white,s,-2,u,v)
      thin(gold[3],u-2*s,v+4,u+3*s,v+1)
      if(evo)tuft(cream,s*3,-1,u-dx*4,v+6,2)
    }
    const tip=-dx*(5+E*2)+wave*1.5
    line(blue[1],-1,-3,tip-1,-12-E*2,2)
    thin(gold[4],0,-3,tip,-12-E*2)
    eyeSpot(tip,-12-E*2,2.5)
    oval(cream[1],0,0,7.5+E,7+E)
    oval(cream[3],0,-.5,7+E,6.5+E)
    oval(cream[5],-.5,-1.25,6.5+E,5.25+E)
    for(const s of both){
      if(turn>2&&s===1)continue
      const u=4*s-dx*2
      tuft(cream,u,1,u+5*s-dx*3,3,2.5)
      tuft(cream,u,2,u+3*s-dx*2,6,2)
      thin(cream[5],u,2,u+3*s-dx*2,4)
    }
    if(rear){
      const n=-dx*2.5
      for(const s of both){
        const u=n+4*s
        tuft(cream,u,-.5,n+3*s,5,2)
        thin(cream[5],u,-1,n+s,3)
        thin(gold[3],u,-4,n,1)
        thin(gold[4],u,-4.5,n,-.5)
      }
      tuft(cream,n,.5,n,6.5,2.75)
      thin(white,n-1,1,n,4)
      gem(plum,n,0,1.5,2)
      if(d===5){
        const tip=11+E
        poly(fur[0],5,0,tip,1,tip-1,3.5,6,3)
        poly(gold[3],5.5,.5,tip-.5,1,tip-1,2.5,6,2)
        thin(cream[5],6,.5,tip-1,1)
        poly(plum[1],.5,-3,6,-1.5,6,1,4,2)
        thin(gold[3],0,-3.5,6,-2)
        if(!blink){
          oval(blue[0],4.5,-.5,1.5,1.5)
          dot(crystal[4],4.5,.5);dot(white,4,-1)
        }
      }
      return
    }
    const bill=dx*(6+E)
    for(const s of both){
      if(turn>=3&&s===1)continue
      const u=s<0?[-3.5,-2.5,-1,0,1.5][d]:[3.5,4.5,5.5][d]
      const w=s>0&&turn===2?1.5:2.5
      poly(plum[1],u-s*w,-1,u+5*s,-4,u+3*s,0,u+s,2,u-s,2)
      thin(gold[3],u-s*w,-1.5,u+5*s,-4.5)
      thin(gold[4],u+s,2,u+4*s,0)
      if(!blink){
        oval(blue[0],u,.25,w,2)
        oval(blue[2],u,.5,w-.5,1.5)
        oval(black,u,0,w-1,1.5)
        thin(crystal[4],u-s*.5,1.5,u+s,1)
        box(white,u-1,-1,1,1)
        dot(white,u+.5,.5)
      }else thin(ink,u-1,1,u+1,0)
    }
    const end=bill+dx*4
    poly(fur[0],bill-2.5,2,bill,0,end+2,2,end,5.5)
    poly(gold[3],bill-2,2,bill,.5,end+1,2,end,4.5)
    thin(cream[5],bill-1,2,bill,.5)
    thin(fur[2],bill,3,end+1,2)
    gem(crystal,bill*.55,-4,2,3)
  }
  if(!rear)train()
  wing(1)
  if(rear)neck()
  trunk()
  wing(-1)
  if(!rear)neck()
  else train()
}
