import type {Gear} from './gear'

type Ramp=number[]
type Pens={
  line:(c:number,x:number,y:number,u:number,v:number,w?:number)=>void
  poly:(c:number,...v:number[])=>void
  oval:(c:number,x:number,y:number,w:number,h:number)=>void
  box:(c:number,x:number,y:number,w?:number,h?:number)=>void
  gem:(p:Ramp,x:number,y:number,w:number,h:number)=>void
}
type Colors={
  ink:number,white:number,skin:Ramp,cloth:Ramp,coat:Ramp,materials:Ramp[],jewel:Ramp
}
const snap=(v:number)=>Math.round(v*2)/2
const wornTier=(tier:number)=>Math.min(tier,3)

/** Each slot holds either nothing, or a tier and upgrade rank. Encode them
 * independently of inventory order, so replacing an item invalidates its look. */
export function outfitKey(gear:Gear){
  let key=0
  for(let i=0;i<8;i++){
    const item=gear.items[gear.equipped[i]]
    key=key*17+(item?1+4*wornTier(item.tier)+item.rank:0)
  }
  return key
}

/** All pieces use the character's local joints and the same half-pixel
 * raster as the underlying figure. The body orients the pen before each call. */
export function wornGear(
  gear:Gear,job:number,d:number,phase:number,wind:number,
  {line,poly,oval,box,gem}:Pens,
  {ink,white,skin,cloth,coat,materials,jewel}:Colors
){
  const [leather,steel,azure,gold]=materials
  const rear=d>4, side=d===4, turn=Math.min(d,8-d)
  const lean=Math.sin(d*Math.PI/8)
  const wave=Math.sin(phase)
  const both=[-1,1]
  const item=(slot:number)=>gear.items[gear.equipped[slot]]
  const tier=(slot:number)=>wornTier(item(slot)?.tier??-1)
  const trim=(slot:number)=>materials[tier(slot)]
  const hairline=(c:number,x:number,y:number,u:number,v:number)=>line(c,x,y,u,v,.5)
  const dot=(c:number,x:number,y:number)=>box(c,x,y,.5,.5)
  function rivets(slot:number,x:number,y:number,dx=1.5,dy=0){
    const t=trim(slot)
    for(let i=0;i<(item(slot)?.rank??0);i++){
      box(t[0],x+i*dx-.5,y+i*dy-.5,1.5,1.5)
      box(t[4],x+i*dx-.5,y+i*dy-.5,1,1)
      dot(white,x+i*dx-.5,y+i*dy-.5)
    }
  }

  // Outer pieces hang from the back in the same perspective as the chest.
  function weapon(){
    const n=tier(0)
    if(n<0)return
    const m=materials[n]
    const x=-[10,11,12,13,13,12,11,10,9][d]
    const y=-9+snap(wave*1.1)
    if(job===0){
      const u=x+[21,20,19,17,14,16,19,20,22][d]
      const v=20
      // The exposed grip, enamel guard and sheathed sword form a diagonal.
      const k=x+5
      poly(ink,k-3,-1,k+3,-5,u+2,v-4,u,v+3,u-4,v)
      poly(m[1],k-2,-1,k+2,-4,u+1,v-4,u,v+2,u-3,v)
      poly(steel[2],k-1,-1,k+1,-3,u,v-4,u,v+1,u-2,v-1)
      hairline(steel[5],k+1,-3,u+1,v-3)
      hairline(m[3],k-1,0,u-2,v-1)
      line(m[4],u-3,v-3,u+1,v-5)
      box(m[3],u-1,v,1.5,2)
      line(ink,x-2,y-2,k-2,-4,4)
      line(cloth[1],x-1,y-1,k-1,-3,2.5)
      for(let j=0;j<4;j++)hairline(m[4],x-1+j*1.3,y+1+j*1.6,x+1+j*1.3,y-.5+j*1.6)
      gem(m,x,y-1,2+n*.3,2.5+n*.25)
      const reach=5+n
      poly(ink,k-reach,1,k-reach+1,4,k+2,0,k+reach,-7,k+reach,-10,k+2,-5,k-1,-4)
      poly(m[2],k-reach+.5,1,k-reach+1,3,k+2,-1,k+reach-.5,-7,k+reach-.5,-9,k+1,-4,k-1,-3)
      hairline(m[5],k-reach+1,1,k,-3)
      hairline(m[4],k,-3,k+reach-1,-8)
      if(n>=2){
        poly(m[3],k-reach,2,k-reach-1,-3,k-5,-1,k-3,-4,k-3,0)
        hairline(m[5],k-reach-1,-3,k-reach+1,1)
      }
      gem(m,k,-2,3,3.5)
      gem(jewel,k,-2,1.5,2)
      rivets(0,x+.5,y-2,1,1.5)
    }else if(job===1){
      const u=x+[18,15,12,10,8,11,13,15,18][d],v=19
      line(ink,x-1.5,y-1,u-1.5,v-1,3.5)
      line(leather[2],x-1,y-.5,u-1,v-.5,2.5)
      line(n===0?leather[3]:m[3],x-1,y,u-1,v,1)
      hairline(m[5],x-.5,y,u-.5,v)
      for(const q of [.17,.23,.69,.76,.9]){
        const a=x+(u-x)*q,b=y+(v-y)*q
        line(m[1],a-2,b,a+1,b-1,1.5)
        hairline(m[4],a-2,b,a+1,b-1)
      }
      const a=x-2,b=y-4
      for(const s of both){
        poly(ink,x,y+2,a+6*s,b+2,a+6*s,b-3,a+3*s,b-5,a+4*s,b,a,b+3)
        poly(m[2],x,y+1,a+5.5*s,b+2,a+5.5*s,b-3,a+4*s,b-4,a+4.5*s,b,a,b+3)
        hairline(m[5],a+5.5*s,b-3,a+5*s,b+1.5)
        hairline(m[4],a+5*s,b+1.5,x,y+1)
        if(n>=1)line(m[3],a+5*s,b,s*6+a,b-4)
        if(n>=2){
          poly(m[3],a+5*s,b+1,a+s*8,b-4,a+8*s,b,a+6*s,b+2)
          hairline(m[5],a+6*s,b+1,a+8*s,b-3)
        }
      }
      gem(n===3?azure:jewel,a,b-1,2.5+n*.4,3.5+n*.5)
      if(n===3){
        hairline(white,a,b-7,a,b-2)
        hairline(white,a-2,b-5,a+2,b-5)
      }
      gem(m,u,v,1.5,2)
      rivets(0,x-1,y+.5,1,1.5)
    }else{
      // The curved bow sits outside the shoulder, above a little quiver.
      const arch=x-6-n*.5
      const u=x+6+snap((4-turn)*.75)
      const v=y+1
      hairline(ink,x-1,v-4,u,21)
      hairline(steel[5],x,v-4,u+.5,21)
      for(let i=0;i<3;i++){
        const a=x+i*2.5+1,b=y-(i===1?4:1)
        line(ink,a-.5,b,a+4,4,1.5)
        hairline(leather[4],a,b,a+4,4)
        poly(cloth[0],a-2,b-1,a+1,b,a+2,b+5,a-1,b+3)
        poly(cloth[3],a-1.5,b,a+.5,b+.5,a+1.5,b+4,a-.5,b+3)
        hairline(cloth[5],a-1,b,a+1,b+4)
      }
      poly(ink,x+1,-3,x+8,-5,x+13,11,x+7,15)
      poly(leather[2],x+2,-2,x+7,-4,x+12,11,x+7,13)
      line(m[4],x+1,-3,x+8,-5,1.5)
      hairline(leather[4],x+3,-1,x+7,11)
      const arc=[x,v-5,x-.5,v-2,arch+1,v+2,arch,1,arch+3,6,arch+3,11,u-4,18,u+1,19,u+2,22]
      for(let i=0;i<arc.length-2;i+=2){
        const [l,h,a,b]=arc.slice(i,i+4)
        line(ink,l-1.5,h-1.5,a-1.5,b-1.5,3.5)
        line(leather[2],l-1,h-1,a-1,b-1,2.5)
        line(m[3],l-1,h-.5,a-1,b-.5,1)
        hairline(m[5],l-1,h-1,a-1,b-1)
      }
      if(n>=1){
        poly(cloth[2],arch,1,arch-4,-4,arch-4,1,arch+1,4)
        hairline(cloth[5],arch-4,-4,arch,1)
      }
      if(n>=2){
        poly(m[2],arch,9,arch-3,6,arch-1,11,arch+6,15,arch+3,10)
        hairline(m[5],arch-3,6,arch+4,13)
      }
      if(n===3)gem(gold,x,v-3,2,3)
      gem(jewel,arch+1,2,2,2.5)
      rivets(0,arch-.5,4,1,1.5)
    }
  }

  // Separate cloth from the fitted coat so a missing cape reveals the
  // shoulder seams and the back of the tunic.
  function cape(){
    const n=tier(6)
    if(n<0)return
    const m=materials[n]
    const drift=snap(Math.cos(phase-.58)*1.5)
    const end=-3-snap(lean*(10+wind*.7))+drift
    const hem=17+n*1.5+snap(Math.sin(phase-.55)*1.5)-wind
    const span=8+n
    const peak=end-span
    const far=end+span
    poly(ink,-6,-2,5,-2,far,hem-4,end+4,hem-2,end,hem-4,end-4,hem,peak-2,hem+1,peak+1,hem-4)
    poly(cloth[1],-5.5,-1.5,4,-1,far-1,hem-5,end+4,hem-3,end,hem-5,end-5,hem-1,peak-1,hem,peak+2,hem-4)
    poly(cloth[2],-5,-1,2,0,far-4,hem-6,end+4,hem-4,end-3,hem-7,end-6,hem-2,peak+1,hem-1,peak+3,hem-4)
    poly(cloth[3],-5,1,end-4,hem-7,peak+3,hem-3,peak+5,hem-7)
    poly(cloth[0],-2,4,end+6,hem-5,end,hem-6)
    hairline(cloth[4],-5,2,peak+4,hem-5)
    hairline(cloth[1],-2,3,end-4,hem-5)
    hairline(m[4],peak,hem-1,end-5,hem-2)
    hairline(m[4],end-5,hem-2,end,hem-6)
    hairline(m[3],end,hem-6,end+4,hem-3)
    hairline(m[4],end+4,hem-3,far-1,hem-5)
    if(n>=1){
      hairline(m[3],peak+1,hem-2,end-4,hem-4)
      hairline(m[2],peak+1,hem-2,peak+4,hem-7)
      gem(m,peak+2,hem-4,1,2)
    }
    if(n>=2){
      const center=snap(end*.54),y=hem*.53
      for(const s of both){
        const x=center+5*s
        hairline(m[4],center,y+2,x,y-3)
        hairline(m[3],center,y+4,x,y)
      }
      gem(m,center,y,2,4)
      gem(jewel,center,y,1,2)
    }
    if(n===3){
      hairline(gold[5],-4,2,peak+6,hem-5)
      hairline(gold[4],-3,3,peak+7,hem-5)
      for(let i=0;i<3;i++)dot(white,peak+4+i,hem-3-i*.5)
    }
    rivets(6,peak+2,hem-2,1.5,-.5)
  }

  function helm(){
    const n=tier(1)
    if(n<0)return
    const m=materials[n]
    const axis=[0,2,4,5.5,6.5,6,5,3,0][d]
    const temple=-[6,5.5,4.5,2,.5,-2,-4,-5.5,-6][d]
    const hinge=rear?0:axis
    if(job===0){
      const shell=n>1?m:steel
      // Combed steel with a horsehair plume. Its tip lags behind the head.
      const crest=-snap(lean*3)
      const tail=crest-6-snap(4*lean+wind*.55)
      const top=-12-.75*n
      const end=top+4+snap(wave*1.35)
      poly(ink,crest+3,-8,crest+2,top,crest-2,top-1,tail,top,tail-2,end+3,tail+2,end+1,tail+1,end+4,crest-2,-7)
      poly(cloth[1],crest+2,-8,crest+1,top+.5,crest-2,top-.5,tail+.5,top+.5,tail-1,end+2,tail+3,end,tail+2,end+3,crest-2,-8)
      poly(cloth[3],crest+1,-9,crest+1,top+1,crest-2,top,tail+.5,top+1,tail-.5,end+1,tail+2,end-1,tail+1,end+2,crest-2,-10)
      hairline(cloth[4],crest,top+1,tail+1,top+1.5)
      hairline(cloth[5],tail+1,top+1.5,tail,end-1)
      hairline(cloth[1],crest-2,top+2,tail+2,end)
      line(m[2],crest-2,-10,crest+1,-10,1.5)
      hairline(m[5],crest-2,-10,crest+1,-10)
      // Dome and rolled visor rim. Keep the eyes clear at every turn.
      poly(ink,-8,1,-7,-5,-4,-9,0,-10,5,-8,7.5,-5,8,1,hinge,.5,-3,1)
      poly(shell[1],-7.5,0,-6.5,-5,-3.5,-8.5,0,-9.5,4.5,-7.5,7,-4.5,7.5,0,hinge,-.5)
      poly(shell[2],-7,-.5,-6,-5,-3,-8,0,-9,5,-6.5,6,-3,6,-1,hinge,-2)
      poly(shell[3],-7,-2,-5.5,-5.5,-3,-8,0,-8.5,hinge,-3,-3,-2)
      poly(shell[4],-6,-3,-4,-7,-1,-8,-3,-4)
      hairline(shell[5],-6,-4,-3.5,-7)
      hairline(shell[1],-5,-2,-4,-4)
      hairline(shell[4],4,-6,6,-3)
      if(!rear){
        for(const s of both){
          if(s>0&&turn>=2)continue
          const a=s<0?temple:6
          poly(ink,a-s,0,a+2*s,-2,a+2*s,4,a-s*.5,6.5,a-1.5*s,4)
          poly(shell[2],a-s,.5,a+1.5*s,-1,a+1.5*s,4,a-s*.5,5.5,a-s,4)
          hairline(shell[4],a-s,.5,a-s,4)
          hairline(m[4],a+s,4,a-s*.5,5.5)
          box(m[1],a-.5,1.5,1.5,1.5)
          dot(m[5],a,2)
        }
        line(m[1],hinge-1,-1,hinge*.5-1,-8,2)
        hairline(m[4],hinge-.5,-1,hinge*.5-.5,-8)
      }else{
        poly(ink,-8,0,8,-2,7,5,0,7,-7,5)
        for(let i=2;i>=0;i--){
          const y=i*1.75
          poly(shell[1],-7,y-2,7,y-2,7,y+1,0,y+3,-7,y+1)
          poly(shell[2],-7,y-1,5,y-1,5,y+.5,0,y+2,-7,y+.5)
          hairline(shell[3],-7,y+.5,0,y+2)
          hairline(m[3],0,y+2,6,y+1)
        }
      }
      for(const s of both){
        line(ink,hinge-.5,-1,7*s-.5,-2.5,2)
        line(m[3],hinge-.5,-1,7*s-.5,-2.5,1)
        hairline(m[5],hinge,-1,7*s,-2.5)
        if(n>=2&&!(s>0&&side)){
          const a=s*6
          poly(m[0],a,-2,a+5*s,-8,a+4*s,-3,a+6*s,-4,a+2*s,1,a,2)
          poly(m[3],a,-1,a+4.5*s,-7,a+3*s,-2,a+5*s,-3,a+1.5*s,.5)
          hairline(m[5],a,-1,a+4.5*s,-7)
          if(n===3)hairline(white,a+1.5*s,0,a+5*s,-3)
        }
      }
    }else if(job===1){
      // A folded wool cone with a turned-up brim. Its silhouette remains
      // asymmetric from the back so the bend follows the wearer's gaze.
      const x=-9-snap(lean*3+wind*.5)
      const y=-13-n*.75+snap(wave)
      const brim=11+n
      poly(ink,-8,-3,-6,-10,-3,-12,x,y+1,x+4,y-3,1,-15,5,-11,8,-4)
      poly(cloth[1],-7,-3,-5.5,-10,-2,-12,x+1,y+.5,x+4,y-2.5,1,-14.5,4.5,-10,7.5,-4)
      poly(cloth[2],-7,-3,-5,-9,-1,-11,x+1,y+.5,x+4,y-2,1,-13.5,5,-7,2,-5)
      poly(cloth[3],-6,-5,-4,-9,-1,-11,-1,-7,2,-7,1,-4)
      hairline(cloth[4],-5,-7,-3,-10)
      hairline(cloth[4],x+1,y,x+4,y-2)
      hairline(cloth[4],x+4,y-2,0,-13)
      hairline(cloth[1],-3,-12,2,-11)
      poly(m[0],-7,-7,0,-5,6,-7,7,-4,0,-2,-7,-4)
      hairline(m[4],-6,-6.5,0,-4.5)
      hairline(m[3],0,-4.5,6,-6.5)
      if(n>=1){
        hairline(m[4],x+1,y,x+1,y+3)
        gem(m,x+1,y+3,1.5,2.5)
      }
      if(n>=2){
        for(const [a,b] of [[-2,-9],[2,-10],[3,-7.5]]){
          hairline(m[4],a-1,b,a+1,b)
          hairline(white,a,b-1,a,b+1)
        }
      }
      const tilt=snap(lean*1.5)
      poly(ink,-brim-1,-3-tilt,-9,-6,-5,-5,0,-4,7,-5,brim,-4+tilt,brim+1,-1+tilt,5,0,-2,.5,-9,0)
      poly(cloth[2],-brim,-3-tilt,-9,-5,-5,-4,0,-3,7,-4,brim,-3+tilt,brim,-1+tilt,5,-.5,-2,0,-9,-1)
      poly(cloth[3],-brim,-3-tilt,-7,-4,0,-3,-4,-1,-9,-1)
      hairline(m[5],-brim,-3-tilt,-8,-1)
      hairline(m[4],-8,-1,hinge,-.5)
      hairline(m[3],hinge,-.5,brim,-1+tilt)
      hairline(cloth[4],-11,-4-tilt,-8,-4)
      if(n===3){
        poly(gold[3],-6,-6,-8,-9,-8,-5,-10,-7,-9,-4,-6,-3)
        hairline(white,-7,-5,-8,-8)
      }
    }else{
      // The hood has an overlapping cowl, a pointed crown and leaf pin.
      const top=-11-n*.5
      const x=-snap(lean*4+wave*.5)
      poly(ink,-9,4,-8,-5,x-3,top,x,top-1,5,-8,8,-4,8,2,hinge,-.5,-4,2,-6,6)
      poly(cloth[1],-8,3,-7.5,-4.5,x-3,top+.5,x,top-.5,5,-7,7.5,-4,7.5,1,hinge,-1,-4,1,-6,5)
      poly(cloth[2],-8,2,-7,-4,x-2,top+1,x,top,4,-7,6,-5,hinge,-2,-2,-3,-5,.5)
      poly(cloth[3],-7,-1,-7,-4,x-2,top+1,x,top,-1,-6,-4,-5)
      hairline(cloth[5],-7,-4,x-2,top+1)
      hairline(cloth[4],x,top+1,2,-7)
      hairline(cloth[1],-4,-6,-1,-7)
      if(rear){
        poly(cloth[0],-8,-4,8,-4,9,6,1,10,-8,6)
        poly(cloth[2],-7,-4,7,-4,7,5,1,9,-7,5)
        poly(cloth[3],-7,-3,1,-6,5,0,-1,-2,-3,2,-6,1)
        hairline(cloth[4],-7,1,-4,0)
        hairline(m[4],-7,4,1,8)
        hairline(m[3],1,8,7,5)
      }else{
        for(const s of both){
          if(s>0&&turn>=2)continue
          const a=s<0?temple-.5:6.5
          poly(cloth[0],a,-2,a+2*s,-4,a+3*s,5,a-s,8,a-s,6)
          poly(cloth[2],a,-2,a+1.5*s,-3,a+2*s,4,a-.5*s,7)
          hairline(m[4],a,-1,a-.5*s,6)
          hairline(cloth[3],a+s,4,a-.5*s,6)
        }
        hairline(m[4],temple-.5,-1,hinge,-2.5)
        hairline(m[3],hinge,-2.5,7,0)
      }
      const end=-11-n,tip=-9-n+snap(wave)
      poly(ink,-6,-1,end,-5,end-1,tip,-8,-8,-5,-3)
      poly(cloth[3],-6,-2,end+.5,-5,end,tip+1,-9,-8,-5,-3)
      hairline(m[4],-6,-2,end,tip+1)
      hairline(cloth[5],-7,-3,-10,-4)
      if(n>=1)hairline(m[5],-9,-6,-10,-8)
      if(n>=2){
        poly(m[2],-6,-2,-11,-3,-14,-6,-9,-5)
        hairline(m[5],-7,-3,-13,-5.5)
      }
    }
    const pin=job===2?-6:hinge
    const v=job===1?-3:job===2?-2:-1.5
    gem(m,pin,v,2.5,2.5+n*.25)
    gem(jewel,pin,v,1.5,1.5+n*.25)
    rivets(1,-5.5,-3.5,1.5,-.5)
  }

  function shoulder(x:number,s:number,elbow:number,y:number){
    const n=tier(2)
    if(n<0)return
    const m=materials[n]
    const b=job===0?steel:job===1?cloth:leather
    if(job===0){
      const w=3.5+n*.5
      poly(ink,x-w,3,x-w+1,-1,x,-3.5,x+w-1,-1,x+w,3,x+2,5.5,x-3,5)
      poly(b[2],x-w+.5,2,x-w+1.5,-1,x,-3,x+w-1.5,-1,x+w-.5,2,x+2,5,x-2,4.5)
      poly(b[4],x-w+1,1,x-1,-2,x+1,-2,x+2,0,x,0)
      poly(m[3],x-w+1,-.5,x,-3,x+w-1,-.5,x,-1.5)
      hairline(white,x-3,-.5,x,-2.5)
      for(let j=0;j<2;j++){
        const a=1+j*2
        hairline(m[1],x-w+.5,a,x+2.5,a+.5)
        hairline(m[4],x-w+1,a+.5,x+2.5,a+1)
        dot(m[5],x-2,a+.5)
      }
      if(n>=2){
        poly(m[1],x+s,0,x+s*(w+.5),-4,x+s*w,1,x+s,3)
        poly(m[3],x+s,0,x+s*w,-3.5,x+s*(w-1),1)
        hairline(m[5],x+s,0,x+s*w,-3.5)
      }
    }else if(job===1){
      poly(cloth[0],x-3,0,x,-2,x+3,0,elbow+3,y+3,elbow,y+6,elbow-3,y+4)
      poly(cloth[2],x-2,0,x+2,-1,elbow+2,y+2,elbow,y+5,elbow-2,y+3)
      hairline(cloth[4],x-1,0,elbow-1,y+3)
      hairline(m[4],elbow-2,y+3,elbow,y+4)
      poly(ink,x-3,2,x-3,-1,x,-2-n*.5,x+3,0,x+4*s,5,x+s,3)
      poly(coat[3],x-2,1,x-2,-.5,x,-1.5-n*.5,x+2,.5,x+3*s,4,x+s,2)
      hairline(m[4],x-3,1,x+s,3)
      hairline(m[4],x,0,x+3*s,3)
      if(n>=2)gem(m,x+s,1,1.5,2)
    }else{
      for(let i=1;i>=0;i--){
        const a=x+s*i
        const v=i*2
        poly(ink,a-3,v,a,v-3,a+3,v,a+4*s,v+4,a+s,v+3,a-2,v+2)
        poly(cloth[2],a-2.5,v,a,v-2,a+2,v,a+3.5*s,v+3.5,a+s,v+2,a-2,v+1)
        hairline(m[4],a,v-2,a+3*s,v+3)
        hairline(cloth[4],a-2,v,a,v-2)
      }
      if(n>=2){
        hairline(m[5],x-s,0,x+s,3)
        hairline(m[3],x+s,0,x+4*s,1)
      }
    }
    if(n===3)gem(jewel,x,1,1.5,2)
    rivets(2,x-1.5,2)
  }

  function cuirass(w:number,mid:number){
    const n=tier(2)
    if(n<0)return
    const m=materials[n]
    const b=job===0?steel:job===1?coat:leather
    const axis=rear?0:mid
    // Armour overlaps the marching coat, with the waist band above it.
    poly(b[0],-w,1,w,1,w-1,8,axis,10,1-w,8)
    poly(b[2],1-w,2,w-1,2,w-2,8,axis,9.5,2-w,8)
    poly(b[3],1-w,2,axis,2,axis,8,2-w,6)
    if(job===0){
      poly(b[4],1-w,2,axis,3,axis,6,2-w,5)
      hairline(b[5],2-w,4,axis,5.5)
      hairline(b[1],axis,4,w-2,3)
      for(const s of both){
        hairline(m[1],s*(w-1),6,axis,8.5)
        hairline(m[4],s*(w-1),6.5,axis,9)
        hairline(m[3],s*(w-2),8,axis,10)
      }
    }else if(job===1){
      for(const s of both){
        const u=(w-2)*s
        const end=(w+1)*s-snap(2*lean+Math.cos(phase)*1.5)
        const h=21+n
        poly(cloth[0],u,9,end+s*2,h-2,end,h,0,15,0,10)
        poly(cloth[2],u,10,end+s,h-2,end,h-1,0,15,0,10)
        poly(cloth[3],u,10,end,h-2,end-2*s,h-5)
        hairline(m[5],u,10,end+s,h-2)
        hairline(m[3],end+s,h-2,end-3*s,h-6)
        hairline(m[3],s*(w-1),2,axis,7)
        if(n>=1)hairline(m[4],s*(w-1),4,axis,9)
        if(n>=2)gem(m,end-s,h-5,1.5,2)
      }
    }else{
      for(let j=0;j<3;j++){
        const y=2+j*2
        hairline(leather[1],2-w,y,axis,y+2)
        hairline(m[4],2-w,y+.5,axis,y+2.5)
        hairline(m[3],axis,y+2.5,w-1,y+1)
      }
      hairline(cloth[4],axis,3,axis,9)
    }
    if(n>=2){
      for(const s of both){
        const x=s*(w-1)
        poly(m[1],x,11,x+s*2,16,s*2,17,s,13)
        poly(m[3],x,11,x+s,15,s*2,16,s*2,13)
        hairline(m[5],x,11,x+s,15)
        hairline(m[4],x+s,15,s*2,16)
        if(n===3)hairline(jewel[3],x-s,12,s*2,15)
      }
    }
    rivets(2,axis-1.5,8)
  }

  function glove(elbow:number,y:number,x:number,v:number){
    const n=tier(3)
    const m=materials[n]??coat
    const glove=n<0?skin:job===0?m:job===1?cloth:leather
    const cuff=n<0?coat:job===0?m:job===1?coat:leather
    line(ink,elbow-2,y-1,x-2,v-2,4)
    line(cuff[1],elbow-1.5,y-.5,x-1.5,v-2,3)
    line(cuff[2],elbow-1,y,x-1,v-2,1.5)
    hairline(cuff[4],elbow-1.5,y,x-1.5,v-2)
    if(n>=0){
      const w=n>=2?2.75:2
      poly(m[0],elbow-w,y-1,elbow+w,y-.5,x+1.5,v,x-2,v-1)
      poly(m[2],elbow-w+.5,y-.5,elbow+w-.5,y,x+1,v-.5,x-1.5,v-1)
      hairline(m[4],elbow-w+.5,y,elbow+w-.5,y+.5)
      hairline(m[5],elbow-w+.5,y,x-1.5,v-1)
      hairline(m[1],elbow,y+.5,x+.5,v-1)
      if(n>=1)hairline(m[3],elbow+1,y+1,x+1,v-.5)
      if(n===3)gem(jewel,elbow,y+.5,1.5,1.5)
      rivets(3,elbow-1.5,y)
    }
    oval(ink,x,v+.5,2,1.75)
    oval(glove[n<0?3:2],x,v+.5,1.5,1.5)
    hairline(glove[4],x-1.5,v,x-.5,v-.5)
    hairline(glove[1],x-.5,v+1,x+1,v+1)
    if(n>=0){
      hairline(m[4],x-1.5,v-1,x+1,v-1.5)
      for(let j=0;j<3;j++)dot(m[5],x-1+j,v+.5)
    }
  }

  function leg(k:number,x:number,h:number,toe:number,tip:number){
    const n=tier(5),b=materials[n]??leather
    const ankle=h-3
    if(n>=0){
      const u=snap((x+k)*.5)
      line(b[0],u-2,9,x-2,ankle,4)
      line(b[2],u-1.5,9,x-1.5,ankle,3)
      hairline(b[4],u-1.5,9,x-1.5,ankle)
      hairline(b[1],u,9,x+.5,ankle)
      line(b[1],x-2,ankle-1,x+1.5,ankle)
      hairline(b[4],x-2,ankle-1,x+1.5,ankle)
      poly(b[0],x-2,ankle,x+1,ankle,toe+1.5,tip-1,toe+1.5,tip,x-2,h)
      poly(b[2],x-1.5,ankle,x+.5,ankle,toe+1,tip-1.5,toe,tip-.5,x-1.5,h-.5)
      hairline(b[4],x-1.5,ankle,toe,tip-2)
      hairline(b[5],toe-1,tip-2,toe+1,tip-1.5)
      if(n>=2){
        poly(b[1],x-1,ankle-1,x-4,ankle-3,x-3,ankle,x-4,ankle-1,x-2,h-1)
        hairline(b[5],x-4,ankle-3,x-1,ankle-.5)
        if(n===3)dot(jewel[4],x-1,ankle)
      }
      rivets(5,x-1.5,h-1)
    }
    const guard=tier(4)
    if(guard<0)return
    const m=materials[guard]
    const a=rear?k:k+snap(lean*.75)
    const w=guard<2?2.5:3
    poly(m[0],a-w,7,a,5.5,a+w,7,a+w,9.5,a,11,a-w,9)
    poly(m[2],a-w+.5,7.5,a,6,a+w-.5,7.5,a+w-.5,9,a,10.5,a-w+.5,9)
    poly(m[4],a-w+.5,7.5,a,6,a,9,a-w+.5,8.5)
    hairline(m[5],a-w+.5,7.5,a,6)
    hairline(m[3],a,10,a+w-.5,8.5)
    if(guard>=1)hairline(m[1],a,7,a+1.5,8)
    if(guard>=2)gem(jewel,a,8.5,1,1.5)
    if(guard===3)hairline(m[5],a-1,5,a,6.5)
    rivets(4,a-1.5,8)
  }

  function amulet(){
    const n=tier(7)
    if(n<0)return
    const m=materials[n]
    const x=rear?-3.5:[0,1.5,2,3,3][turn]
    const y=rear?3.5:6.5
    for(const s of both){
      const u=rear?x+s*2:s*5
      line(m[0],u-.5,1.5,x-.5,y-.5,1)
      hairline(m[4],u,1.5,x,y-.5)
      dot(m[5],u,1.5)
    }
    const size=2.5+.25*n
    gem(m,x,y,size,size+.75)
    gem(jewel,x,y,size-1,size-.25)
    if(n>=1)dot(white,x-.5,y-.5)
    if(n>=2){
      for(const s of both)hairline(m[5],x+s*2.5,y,x+s*4,y-1.5)
    }
    if(n===3)gem(m,x,y+4,1,1.5)
    rivets(7,x-1.5,y+1)
  }

  return {weapon,helm,shoulder,cuirass,glove,leg,cape,amulet,tier}
}
