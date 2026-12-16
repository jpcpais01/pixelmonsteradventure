import type {Pens} from './eastCreatures'

type Ramp=number[]
type Colors={ink:number,white:number,black:number,cream:Ramp,fur:Ramp,green:Ramp,mint:Ramp,
  aqua:Ramp,blue:Ramp,crystal:Ramp,brown:Ramp,gold:Ramp,pink:Ramp,tide:Ramp}
type Look={d:number,phase:number,evo:boolean,blink:boolean,jaw:number,charge:number}
const {sin,round}=Math
const sides=[-1,1]

// Faces share the field's half-unit grid. Each turn has its own near and
// far socket, nasal bridge and cheek width. Hide the far eye in profile.
export function companionHead(id:number,{d,phase,evo,blink,jaw,charge}:Look,
  {box,line,oval,poly,gem}:Pens,
  {ink,white,black,cream,fur,green,mint,aqua,blue,crystal,brown,gold,pink,tide}:Colors){
  const fox=id===0,stag=id===1,sea=id===2,E=+evo
  const side=Math.min(d,8-d),back=d>4
  const p=fox?fur:stag?mint:aqua
  const iris=fox?evo?crystal:gold:stag?evo?mint:brown:evo?fur:crystal
  const width=(stag?7:8)+E
  const mid=[0,1.5,3,4.5,5.5][side]
  const near=[-4,-2.5,-1,.5,2][side]-E*.5
  const far=[4,5.5,6.5][side]+E*.5
  const thin=(c:number,x:number,y:number,u:number,v:number)=>line(c,x,y,u,v,.5)
  const dot=(c:number,x:number,y:number)=>box(c,x,y,.5,.5)

  function ear(s:number){
    const distant=s===1&&side>1
    const base=s*(5+E)-side*.4+(distant?side*.65:0)
    const tilt=round(sin(phase+.8*s)*1.1)
    if(fox){
      const x=base+s*(4.5+E)-side*(distant?1.2:.5)+tilt
      const y=-13-E*2-(distant?1.5:0)+jaw*2
      poly(ink,base-s*4,-3,x-3*s,y+1,x,y,x-.5*s,y+5,base+3*s,0)
      poly(fur[1],base-s*3,-3,x-2*s,y+2,x-s,y+1,base+2.5*s,-1)
      poly(fur[3],base-s*3,-3,x-2*s,y+2,base+2*s,-2)
      if(!back){
        poly(brown[0],base-2*s,-3,x-2*s,y+3,x-1.6*s,y+6,base+1.5*s,-1)
        poly(brown[3],base-s,-3,x-2*s,y+5,base+1.5*s,-2)
        poly(cream[4],base-s,-2,base-s,-6,base,-4,base+1.6*s,-6,base+s,-2)
      }
      thin(fur[4],base-3*s,-4,x-2*s,y+2)
      if(evo)thin(gold[5],x-2*s,y+2,x,y)
    }else if(stag){
      const x=base+s*(distant?6:9)-side*.45
      const y=-6+tilt-(distant?2:0)
      poly(mint[0],base-s,-4,x-5*s,y-1,x,y,x-2*s,y+4,base+s,1,base-s,0)
      poly(green[3],base,-3,x-5*s,y-.5,x-.5*s,y,x-3*s,y+3,base+s,0)
      poly(mint[1],base,-2,x-1.5*s,y+.5,x-4*s,y+3,base+s,-.5)
      thin(green[5],base,-3,x-4*s,y-.5)
      if(!back){
        poly(cream[3],base,-2,x-3*s,y+1,base+3*s,-1,base,-.5)
        thin(cream[5],base,-2,x-4*s,y+1.5)
      }
    }else{
      // Fleshy gills, with a folded indigo underside and translucent rays.
      for(let j=2;j>=0;j--){
        const x=base+s*((distant?6:10)-j*1.25)-side*.8
        const y=-10+j*6+tilt+(distant?-2:0)-E
        const v=-3+j*2
        poly(blue[0],base,v-1,x-4*s,y,x,y-1,x-2*s,y+3,base+3*s,v+3,base,v+2)
        poly(tide[3],base,v,x-4*s,y+.5,x-s,y,x-2*s,y+2,base+2*s,v+2)
        poly(aqua[4],base+s,v,x-3*s,y+.5,x-s,y,x-4*s,y+2)
        thin(aqua[5],base+3*s,v,x-s,y)
      }
    }
  }
  function antler(s:number){
    const x=s*3-side*.58+(s===1&&side>=2?2:0),far=s===1&&side>=2
    const reach=far?2:6+E*2
    const u=x+s*reach,v=-14-3*E-(far?2:0)+.5*sin(phase)
    for(let i=0;i<3;i++){
      const c=[brown[0],gold[2],gold[5]][i],w=[2,1.3,.5][i],o=(2-i)*-.5
      line(c,x+o,-4,u+o,v+6,w)
      line(c,u+o,v+6,u-1.5*s+o,v,w)
      line(c,u+o,v+6,u+4*s+o,v+4,w)
      line(c,u+4*s+o,v+4,u+5*s+o,v+1,w)
      if(evo)line(c,u+o,v+3,u-4*s+o,v+1,w)
    }
    const a=u+4*s,h=v+2
    poly(mint[1],a,h,a+s,h-3,a+5*s,h-4,a+4*s,h-1)
    poly(green[4],a,h,a+s,h-2.5,a+4*s,h-3)
    thin(cream[4],a,h,a+3*s,h-2)
    if(evo||charge>.2){
      for(const [b,c] of [[-1.5,0],[0,-1.5],[1.5,0],[0,1.5]]){
        oval(pink[2],u+b,v+5+c,1.5,1.5)
        oval(pink[4],u+b,v+4.5+c,1.25,1)
      }
      oval(gold[5],u,v+4.5,1,1)
      gem(green,u-1.5*s,v,1.5,2.5)
    }
  }
  if(stag)for(const s of sides)antler(s)
  ear(1);ear(-1)
  if(sea){
    const h=-12-E*2
    if(d===8){
      poly(blue[0],-4,-3,-2,h+3,0,h-2,2,h+3,4,-3)
      poly(tide[3],-3,-3,0,h,3,-3)
      thin(aqua[5],0,h,0,-6)
      if(evo)for(const s of sides){
        poly(tide[2],s,-5,5*s,h+1,4*s,-5)
        thin(aqua[4],s,-5,5*s,h+1)
      }
    }else{
      poly(blue[0],-5,-3,-10,h+2,-5,h+4,-6,h-2,-1,h,2,h+4,3,-4)
      poly(tide[3],-4,-4,-8,h+3,-2,h+6,-5,h,1,h+3,2,-4)
      poly(aqua[4],-3,h,1,h+3,1,-5)
      thin(white,-4,h,0,h+3)
      if(evo){
        poly(tide[2],-5,-5,-11,-9,-14,-13,-10,-12,-4,-9,0,-6)
        thin(aqua[4],-12,-12,-5,-9)
        thin(white,-10,-10,-6,-8)
      }
    }
  }

  // A rounded cranium with a cool reflected underside. Preserve a clear
  // patch of midtone behind each dark eye at small display sizes.
  oval(p[0],0,0,width,7+E)
  oval(p[2],0,-.5,width-.5,6.5+E)
  oval(p[3],-.5,-1,width-1.25,6+E)
  oval(p[4],-1,-3,width-3,3+E)
  thin(p[5],-4,-5.5-E,-1,-6.5-E)
  if(fox){
    for(const s of sides){
      if(side>=3&&s===1)continue
      const u=s*width
      poly(fur[1],u-s*3,-2,u+s*2,-2,u,0,u+s*3,2,u,3,u+s,4,u-s*4,5)
      poly(fur[3],u-s*3,-2,u+s,-1.5,u-s,0,u+2*s,2,u-3*s,3)
      thin(fur[4],u-3*s,-1,u+s,-1.5)
    }
    const u=back?0:mid*.68,v=-7-E*1.5
    poly(fur[2],u-3,-5,u-6,v-3,u-2,v-2,u-3,v-5,u+2,v-1,u+4,v-2,u+2,-5)
    poly(fur[4],u-2,-5,u-5,v-2,u-1,v-.5,u-2,v-3,u+2,v,u+1,-4)
    thin(fur[5],u-2,v-3,u+1,v)
  }
  if(back){
    const n=-side
    // A ridge of fur, leaf veins or scales follows the skull around the
    // turn. The cheek narrows with the projected width of the muzzle.
    for(const s of sides){
      const u=n+4*s
      thin(p[2],n,-3,u,-5)
      thin(p[4],n,-4,u,-5.5)
      if(fox){
        poly(fur[2],n,-2,u,-5,u-s,-2,n,1)
        thin(fur[4],n,-2,u,-4)
      }else if(sea){
        thin(tide[4],n,-3,u,-5)
        thin(aqua[5],n,-3.5,u-s,-5)
      }
    }
    // Feather the nape into the shoulder mantle. The visible cheek
    // stays in front of the ear for one step beyond a true profile.
    for(const s of sides){
      const x=n*.5+5*s
      poly(p[2],x,-1,x+s,2,n+2*s,6,n,8,n-2*s,4)
      poly(p[3],x,-2,x,1,n+1.5*s,4,n,6,n-s,3)
      thin(p[4],n+s,2,x,0)
      thin(p[5],n+s,1,x-s,-1)
      if(stag){
        poly(mint[1],n,-3,x,-7,x,-4,n,1)
        poly(green[3],n,-3,x,-6,x-s,-3,n,0)
        thin(green[5],n,-2,x-s,-5)
      }
      if(sea){
        poly(tide[2],n,-3,x,-5,x-1.5*s,-1,n,2)
        thin(aqua[5],n,1,x,-4)
      }
      if(fox){
        poly(fur[2],x,-2,x+s,1,n+s,4,x-s,1)
        thin(fur[4],x,-1,n+2*s,1.5)
      }
    }
    if(evo)gem(fox?crystal:stag?gold:aqua,n,2,1.5,2.25)
    if(d===5){
      const coat=sea?aqua:cream
      poly(coat[2],0,1,6,.5,10,1,9,3,5,4,0,5,2,3)
      poly(coat[4],0,1,6,.5,10,1,8,2.5,3,3,4,2)
      thin(coat[5],2,1,5,1.5)
      if(sea){
        oval(tide[3],9,.5,2.25,1.25)
        thin(aqua[5],8,-.25,10,0)
        dot(blue[1],10,0)
      }else{
        oval(ink,9.5,1,1.25,1)
        dot(cream[3],9,.5)
      }
      const u=5+E*.5
      thin(p[1],u-1.5,-2,u+1,-3)
      if(!blink){
        oval(ink,u,-1,1.25,1.75)
        thin(iris[4],u-.5,.25,u+.5,0)
        dot(white,u-.5,-2)
      }else thin(ink,u-1,-1,u+1,-.5)
    }else if(d===6){
      const u=width-1
      if(sea){
        thin(aqua[4],u-2,2,u,0)
        thin(tide[2],u-1,2.5,u+.5,1)
      }else{
        poly(cream[3],u-3,3,u+.5,0,u,2,u-2,4)
        thin(cream[5],u-2,3,u,1)
      }
    }
    return
  }
  const muzzleX=[0,3.5,6,8.5,10][d]+E*d*.2
  const muzzleY=(stag?6:4.5)-[0,.25,.75,1.5,2][d]
  const chin=muzzleY+1+2*jaw
  // The markings follow the jaw line all the way to the nose in profile.
  const creamCoat=sea?[blue[1],tide[2],aqua[3],aqua[4],tide[5],white]:cream
  for(const s of sides){
    if(d>2&&s===1)continue
    const x=(width+(fox?1:0))*s
    poly(creamCoat[2],x,1,x-s*3,2,mid,2,muzzleX,chin+2,mid,7,x-s*4,6,x,4,x-s,3)
    poly(creamCoat[4],x,.5,x-s*4,2,mid,2,muzzleX,chin+1,mid,6,x-s*3,5,x-s,4,x-s*3,3)
    thin(creamCoat[5],x-s,1,x-s*3,2)
  }
  const bridgeY=stag?-.5:0
  poly(p[3],mid-2,bridgeY,mid+1,-2,muzzleX+1,muzzleY-.5,muzzleX-2,muzzleY,mid-3,1)
  poly(p[4],mid-.5,-1,mid+1,-1,muzzleX,muzzleY-1,muzzleX-1,muzzleY-1)
  if(sea||stag){
    gem(sea?crystal:evo?gold:green,mid,-4-E,1.6+E*.5,2.5+E*.5)
    for(let i=0;i<3;i++)box(p[5],near-3.5+i*1.5,-2.5-i*.6,.75,.75)
  }
  function eye(x:number,s:number){
    const far=s===1&&d>0,y=(stag?-.5:.25)-(far?.5:0)
    const w=far&&d===2?1.35:2+E*.25
    const edge=x+s*(w+.75)
    poly(p[2],x-s*2,y,x-s,y-2.25,edge,y-2.5,edge-.5*s,y+1,x,y+2.5)
    thin(p[5],x-1,y-2.5,x+1,y-3)
    if(blink){
      thin(ink,x-w,y,x,y+.5);thin(ink,x,y+.5,x+w,y)
      return
    }
    oval(black,x,y,w,stag?1.75:2.05)
    if(!sea)thin(ink,x,y-1,edge,y-1.5)
    oval(iris[3],x,y+.35,w-.5,1.4)
    oval(iris[4],x,y+1,w-.65,.85)
    oval(black,x+.25,y-.25,stag?w-.4:w-1,stag?.8:1.22)
    if(evo&&fox)thin(fur[1],x-s*2,y-1,edge,y-2.5)
    box(white,x-1,y-1.25,1,1)
    dot(iris[5],x+.5,y+1)
    thin(creamCoat[5],x-w+.5,y+2,x+.5,y+2.5)
  }
  if(fox){
    thin(fur[5],mid-1,-3,mid+.5,-1)
    thin(cream[5],mid-.5,-3,mid+.5,-2)
    if(evo)gem(crystal,mid,-4,1.35,2.25)
  }
  if(d<3)eye(far,1)
  eye(near,-1)
  const w=sea?4:stag?2.45:3
  oval(creamCoat[0],muzzleX-.5,chin,w,1.7)
  oval(creamCoat[3],muzzleX-.5,chin,w-.5,1.25)
  if(jaw>.2)oval(brown[0],muzzleX-.5,muzzleY+1.4,w-.3,jaw*1.6)
  oval(creamCoat[4],muzzleX-.5,muzzleY,w,1.65)
  thin(creamCoat[5],muzzleX-w,muzzleY,muzzleX-.5,muzzleY-1)
  if(sea){
    oval(aqua[3],muzzleX,muzzleY-1,w,1.8)
    oval(aqua[4],muzzleX-.5,muzzleY-1.5,w-1,.9)
    for(const s of sides)box(blue[1],muzzleX+side*.4+s*1.5,muzzleY-1,1,.5)
    thin(aqua[5],muzzleX-2,muzzleY-2,muzzleX-.5,muzzleY-2)
  }else{
    const x=muzzleX+side*.38
    oval(ink,x,muzzleY-.5,1.65,1.1)
    thin(black,x,muzzleY,x,muzzleY+1)
    thin(cream[3],x-1,muzzleY-1,x,muzzleY-1)
  }
}
