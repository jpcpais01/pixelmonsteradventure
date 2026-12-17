import {canvas,round,sin,cos} from './pixels'
import {stepAngle} from './direction'

export type Move=0|1|2
const {abs,min,max,PI,hypot}=Math
const TAU=2*PI
// First seven stops describe the silhouette through to the hot core.
// Three accent colors are used for secondary materials such as thorns,
// opalescent shells, feather tips and rose petals.
export const inks=[
  '74152b bc2225 f43b1d ff7620 ffba32 fff575 ffffe5 ff4767 ffa779 fff2b0',
  '0c3935 12633d 35a14a 88d638 c7f243 eeff92 ffffdb d32e76 ff76aa ffd5b0 69312b b16736 ffbe5e',
  '131e69 1645b0 0d7bda 12bdfe 50efff b9fcff ffffff 8762fa fca1ed 6322a1',
  '55334c 99613d e3a43a ffe179 fff19a fff9da ffffff 61bcc1 8cf3df e9ffff',
  '280b55 59158c 9a32d4 dd51f7 ff99f9 ffdbff ffffff 6757db c09aff ffea95',
  '121c35 26415c 096f90 13bcdc 58ede9 acfff6 f1ffff 424659 757b8c c6cbcc',
  '362260 773e2d d9770b ffb121 ffe941 fffda3 fefeff 2157da 56caff cbfcff',
  '092748 065d75 028a97 07c7ba 64f4d8 bdfbe5 ffffee a72932 f35735 ffa061 ffe7a8',
  '1b1552 4132a3 7054ef 9381ff c4bfff ede0ff ffffff e69a39 ffe897 29bfcb 92fff5',
  '572635 99402c c36526 fba735 ffda62 fff5a6 fffff0 188878 56fbc7 beffe3',
  '291955 503081 9f419f f1569f ff91ad ffd8d4 ffffff 1c9add 67ebff a4fdfc f0fffb',
  '29182d 591f33 ab3022 f55821 ffaa2d ffe26e fffce3 473545 86625a d1a785',
  '721a3c a12532 d54b19 fe8823 ffc74f fff794 ffffff e72d47 ff6964 ffb7a8',
  '06304b 065d73 00988e 1de6b5 7afadb cdfff6 ffffff 3948ac 889bff d4cdff ffffff',
  '0f2448 185395 227cbb 3daedf 95eaff cff7ff ffffff 5d5c7c 9296b7 c4c9dc efffff',
  '321e2d 723534 ae5728 ed912f ffca53 ffe898 fffadc 5a373d 91653e e1a660',
  '341923 6f2420 bc381c ff7427 ffb130 ffe87d fffff1 724032 ce8932 f8d093',
  '271832 453051 7854ad ae74e1 d9a4ff f1e5ff fff8ec ba5932 fb9b43 fff1a0 ffffff',
  '202f24 2d6133 49a231 81cf38 b9ea61 e7fc98 fffdea 684229 a87536 f7bf74',
  '362058 673981 b87c42 e8be5b ffe57d fff1b6 fffff6 8667e8 b695ff f6cfff ffffff',
  '2d1f48 804126 d47e18 ffbd1a ffea49 fffba0 fffff9 207cad 48ddff c5fffa',
  '132155 0e4b7f 187fc4 37bbe1 7deaff cbfcff ffffff b03f52 f97b72 ffc8a5 fff9ed'
].map(p=>p.split(' ').map(c=>'#'+c))

const packed=inks.map(p=>p.map(c=>{
  const n=parseInt(c.slice(1),16)
  return ((n&255)<<16|(n&0xff00)|n>>>16|0xff000000)>>>0
}))

/** Position each stroke in the attack's tangent/normal frame before
 * rasterization. There is no texture rotation or subpixel filtering. */
export function paintAttack(id:number,turn:number,frame:number,move:Move){
  const p=canvas(72,72),image=p.createImageData(72,72)
  const data=new Uint32Array(image.data.buffer)
  const pal=packed[id],theta=turn*stepAngle,dx=cos(theta),dy=sin(theta)
  const X=(x:number,y:number)=>round(36+x*dx-y*dy)
  const Y=(x:number,y:number)=>round(36+x*dy+y*dx)
  const a=frame/7,beat=sin(a*PI),phase=a*5.2
  function spot(c:number,u:number,v:number,r=0){
    if(r<=0){if(u>=0&&u<72&&v>=0&&v<72)data[u+72*v]=pal[c];return}
    const rad=round(r)
    for(let j=-rad;j<=rad;j++){
      const y=v+j
      if(y<0||y>=72)continue
      const w=round(Math.sqrt((rad+.15)**2-j*j))
      if(u+w<0||u-w>71)continue
      data.fill(pal[c],y*72+max(0,u-w),y*72+min(72,u+w+1))
    }
  }
  function dot(c:number,x:number,y:number,r=0){spot(c,X(x,y),Y(x,y),r)}
  function segment(c:number,x:number,y:number,u:number,v:number,r=0,end=r){
    const steps=max(abs(u-x),abs(v-y),1)
    for(let i=0;i<=steps;i++){
      const t=i/steps
      spot(c,round(x+(u-x)*t),round(y+(v-y)*t),round(r+t*(end-r)))
    }
  }
  function ray(c:number,x:number,y:number,u:number,v:number,r=0,end=r){
    segment(c,X(x,y),Y(x,y),X(u,v),Y(u,v),r,end)
  }
  function poly(c:number,...ps:number[]){
    let lo=72,hi=0
    for(let i=0;i<ps.length;i+=2){
      const x=ps[i],y=ps[i+1]
      ps[i]=X(x,y);ps[i+1]=Y(x,y)
      lo=min(lo,ps[i+1]);hi=max(hi,ps[i+1])
    }
    const cut:number[]=[]
    for(let v=max(0,lo);v<=min(71,hi);v++){
      cut.length=0
      for(let i=0,j=ps.length-2;i<ps.length;j=i,i+=2){
        if((ps[i+1]>v)!==(ps[j+1]>v))
          cut.push(round(ps[i]+(v-ps[i+1])*(ps[j]-ps[i])/(ps[j+1]-ps[i+1])))
      }
      cut.sort((l,r)=>l-r)
      for(let i=1;i<cut.length;i+=2){
        if(cut[i]>=0&&cut[i-1]<72)data.fill(pal[c],v*72+max(0,cut[i-1]),v*72+min(72,cut[i]+1))
      }
    }
    for(let i=0,j=ps.length-2;i<ps.length;j=i,i+=2)
      segment(c,ps[j],ps[j+1],ps[i],ps[i+1])
  }
  function sparkle(x:number,y:number,r=2,tint=4){
    const u=X(x,y),v=Y(x,y)
    segment(tint,u-r,v,u+r,v)
    segment(tint,u,v-r-1,u,v+r+1)
    spot(6,u,v,r>=3?1:0)
  }
  function crescent(x:number,y:number,w:number,r:number,c:number,bend=.78){
    let u=x-w*bend,v=y-w
    for(let j=1;j<=24;j++){
      const t=(j-12)/12,l=x-t*t*w*bend,m=y+t*w
      ray(c,u,v,l,m,max(0,round(r*(1-t*t))))
      u=l;v=m
    }
  }
  function sparks(n:number,extent:number,glints=false){
    for(let k=0;k<n;k++){
      const f=(a*.82+k*.618)%1
      const x=extent*(.5-f),y=sin(k*4+phase*.18)*(6+f*extent*.7)
      if(glints && k%4===0)sparkle(x,y,f<.65?2:1)
      else ray(k%3===0?5:3,x,y,x-.5-f*4,y+.6*sin(phase+k),k%3===1?1:0,0)
    }
  }
  function leaf(x:number,y:number,angle:number,h:number,w:number,c:number){
    const u=cos(angle),v=sin(angle)
    const tx=x+u*h,ty=y+v*h,l=x+u*h*.56,m=y+v*h*.56
    poly(c,x,y,l-v*w,m+u*w,tx,ty,l+v*w,m-u*w)
    poly(c+1,x,y,l+v*w,m-u*w,tx,ty)
    ray(c+2,l,m,tx,ty)
  }
  function flame(x:number,y:number,r:number,t:number){
    for(let j=0;j<4;j++){
      const h=r*(1-j*.2),k=x+j*.43
      dot(1+j,k,y,h)
      for(let i=-1;i<=1;i++){
        const w=i*h*.63,f=sin(t+i*1.6)
        ray(1+j,k,y+w,k-h*(i?1.9:3)+f*r*.32,y+w*1.4+f*h*.45,h*.46,0)
      }
    }
    dot(5,x+r*.23,y-r*.21,r*.47)
    ray(6,x+r*.58,y-r*.25,x-r*.8,y-r*.15,1,0)
  }
  function bubble(x:number,y:number,r:number){
    dot(1,x,y,r);dot(3,x,y,r-1)
    dot(2,x,y+1,r-2)
    if(r>=6){
      dot(3,x-1,y-2,r-4)
      dot(4,x-2,y-3,r-6)
      ray(5,x-r*.74,y+r*.48,x+r*.35,y+r*.76,0,1)
      ray(8,x+r*.1,y+r*.84,x+r*.66,y+r*.52)
      ray(4,x+r*.8,y-r*.28,x+r*.63,y+r*.4)
    }
    dot(6,x-r*.37,y-r*.43,round(r*.2))
    dot(5,x+r*.4,y+r*.33,r>=7?1:0)
  }
  function shard(x:number,y:number,u:number,v:number,w:number){
    const norm=w/hypot(u-x,v-y),nx=(v-y)*norm,ny=(x-u)*norm
    const l=x+(u-x)*.37,m=y+(v-y)*.37
    poly(0,x,y,l+nx,m+ny,u,v,l-nx,m-ny)
    poly(2,x,y,l-nx*.8,m-ny*.8,u,v)
    poly(4,x,y,l+nx*.8,m+ny*.8,u,v)
    poly(3,x,y,l+nx*.8,m+ny*.8,l,m)
    ray(6,l+nx*.8,m+ny*.8,u,v)
    ray(5,l+nx*.8,m+ny*.8,l-nx*.6,m-ny*.6)
  }

  switch(id*3+move){
    case 0:{
      // Flame Fang. The tips of the upper and lower fangs interlock.
      const jaw=5+9*sin(PI*(.18+.82*a))
      for(const s of [-1,1]){
        const v=jaw*s
        poly(0,-17,s*2,-9,v-3*s,4,v+4*s,17,v,11,v-6*s,-4,v-5*s)
        ray(1,-16,s*2,-1,v,2,4);ray(1,0,v,16,v,4,0)
        ray(3,-16,s*2,0,v,0,3);ray(3,0,v,17,v,3,0)
        for(let i=0;i<3;i++){
          const x=12-6*i+(s<0?2:0),d=6+(i===0?4:0)
          poly(2,x+2,v,x-3,v,x-5,v-d*s)
          poly(5,x+1,v,x-3,v,x-4,v-d*s)
          ray(6,x,v,x-4,v-d*s)
        }
        ray(5,-16,s*2,0,v+s,1);ray(4,0,v,15,v+s,1,0)
        for(let k=0;k<4;k++){
          const x=k*6-8
          ray(2,x,v+2*s,x-7,v+s*(6+4*sin(phase+k)),1,0)
        }
      }
      flame(-14,0,4,phase);sparks(8,27)
      break
    }
    case 1:{
      // Ember Pounce. Three cutting claws over a rolling mantle of flame.
      for(let i=-3;i<=3;i++){
        const y=i*4
        flame(3-abs(y)*.59,y,5+sin(i+phase),phase+i)
      }
      for(let i=-1;i<=1;i++){
        const x=12-abs(i)*5,y=i*11
        poly(1,x-17,y+6,x-4,y-4,x+7,y-6,x-3,y+1)
        ray(4,x-18,y+5,x-3,y-2,0,3)
        ray(4,x-3,y-2,x+8,y-7,3,0)
        ray(6,x-14,y+3,x+8,y-7,1,0)
      }
      crescent(14,0,18+3*beat,1,5)
      sparks(14,32)
      break
    }
    case 2:{
      const spread=11+10*a
      for(const k of [-2,2,-1,1,0]){
        const x=17-abs(k)*5+3*cos(phase+k),y=spread*k*.5
        for(let l=0;l<3;l++){
          const d=9-l*3
          const u=x-d-3*sin(k+phase),v=y*(.65+l*.12)
          poly(1+l,-20,0,u-8,v+d*.42,x-2,v+d*.53,x+4,v-1,u,v-d*.64)
          ray(3+l,-18,0,x-3,v,0,2)
          ray(3+l,x-3,v,x+6*sin(phase+k+l),y,2,0)
        }
        ray(5,-9,y*.35,x,y,0,1)
        dot(6,x-1,y,1)
      }
      sparks(18,33)
      break
    }
    case 3:{
      // Vine Lash. A recurved hook, alternating thorns and moving foliage.
      for(let i=28;i>=0;i--){
        const x=6-i,y=sin(i*.18+phase)*i*.25
        const v=sin((i+1)*.18+phase)*(i+1)*.25
        ray(0,x,y,x-1,v,3);ray(2,x,y-1,x-1,v-1,2)
        dot(4,x,y-2)
        if(i%5===3){
          const s=i%2?1:-1
          leaf(x,y,s*2.35,8+cos(phase+i)*2,2,2)
          ray(5,x,y,x+2,y+s*4)
        }
      }
      poly(0,3,-3,19,-7,15,3,8,7,10,2,4,3)
      poly(2,3,-2,18,-6,14,2,9,6,11,0,4,2)
      poly(4,3,-2,18,-6,10,-1,3,0)
      ray(6,-4,0,18,-6);sparkle(16,-5)
      break
    }
    case 4:{
      // Briar Bloom. Outer leaf blades open before the inner petals.
      for(let i=0;i<7;i++){
        const t=i*TAU/7+phase*.14
        leaf(0,0,t,13+12*a,4,1)
        leaf(0,0,t+.21,10+11*a,2,3)
      }
      for(let i=0;i<5;i++){
        const t=i*TAU/5-.47*a
        leaf(0,0,t,9+8*beat,4+beat*2,7)
      }
      dot(7,0,0,7);dot(3,0,0,5);dot(5,0,0,4);dot(6,-1,-1,2)
      sparks(11,28,true)
      break
    }
    case 5:{
      // Root Snare. Bark coils tighten around a hollow center.
      for(let s=0;s<3;s++){
        const root=s*TAU/3+.74*a
        for(let layer=0;layer<=4;layer++)for(let i=0;i<=36;i++){
          const t=root+i*.079,r=26-i*(.28+.17*a),x=r*cos(t),y=r*sin(t)
          if(layer===0)dot(0,x,y,4)
          if(layer===1)dot(10,x,y,3)
          if(layer===2)dot(11,x,y-1,2)
          if(layer===3)dot(12,x,y-2)
          if(layer===4){
            if(i%9===1)leaf(x,y,t-1.08,9,3,2)
            if(i%9===6)ray(4,x,y,x*.6,y*.6,2,0)
          }
        }
      }
      sparks(9,24,true)
      break
    }
    case 6:{
      for(let k=0;k<5;k++){
        const t=(a+k*.31)%1,x=-7-18*t,y=(k%2?1:-1)*(3+8*sin(t*PI))
        bubble(x,y,round(4-t*2))
      }
      bubble(2,0,round(9+2*beat))
      sparkle(-3,-7,3);sparkle(10,4,1)
      break
    }
    case 7:{
      // Skip Tide. Churning blue sheets and a white curling edge.
      for(let i=-18;i<18;i++){
        const reach=9-.048*i*i,tail=reach-11-7*sin(i*.44+phase)
        ray(1,tail,i,reach,i,2)
        ray(3,tail+3,i,reach,i,1)
        if(i%3===0)ray(4,tail-4,i+1,reach,i,0,1)
      }
      crescent(9,0,18,3,3);crescent(10,0,18,2,4);crescent(11,0,17,1,6)
      for(let k=0;k<15;k++){
        const t=(a*.92+k*.31)%1,y=20*sin(k*2.4),x=11-y*y*.04-t*14
        dot(k%2===0?6:4,x,y,1);dot(3,x-3,y+3)
      }
      break
    }
    case 8:{
      // Undertow. The streamers spiral inward at different orbital radii.
      dot(0,0,0,13);dot(1,0,0,11)
      for(let k=0;k<3;k++){
        for(let layer=0;layer<=4;layer++)for(let i=0;i<52;i++){
          const t=k*TAU/3+i*.069+phase*.84,r=26-.42*i
          const x=r*cos(t),y=r*sin(t)
          if(layer===0)dot(1,x,y,4)
          if(layer===1)dot(2,x,y,3)
          if(layer===2)dot(3,x*1.04,y*1.04,2)
          if(layer===3)dot(4,x*1.09,y*1.09,1)
          if(layer===4){
            if(i%7!==0)dot(6,x*1.12,y*1.12)
            if(i%12===2)dot(5,x*1.27,y*1.27,1)
          }
        }
      }
      break
    }
    case 9:{
      // Feather Dart. Notches split each vane at the quill.
      const bend=3*sin(phase)
      poly(0,-17,bend,-9,-7+bend,3,-8,18,0,1,7,-9,7+bend)
      poly(2,-15,bend,-9,-6+bend,3,-7,17,0,1,6,-9,6+bend)
      for(let i=0;i<9;i++){
        const x=i*2.7-7,y=bend*(16-x)/31
        const h=7*sin(.39+i*.31)
        const u=x-h*1.35
        poly(i%2===0?5:3,x,y,u,y-h,u-3,y-h+1,x-5,y)
        poly(i%2===0?7:4,x,y,u,y+h,u-3,y+h-1,x-5,y)
        if(i%3===0)ray(6,x,y,u,y-h)
      }
      ray(1,-22,bend,17,0,1);ray(6,-22,bend,17,0);sparks(5,21)
      break
    }
    case 10:{
      // Wind Shear. Thin consecutive scythes rimmed in ivory.
      for(let i=-1;i<=1;i++){
        const x=i*9+2+3*sin(phase+i),y=i*2
        const reach=21+i*3+2*cos(phase+i)
        crescent(x,y,reach,2,7,.6)
        crescent(x+1,y,reach-1,2,3,.6)
        crescent(x+2,y,reach-3,1,6,.6)
        ray(6,x-12,y*5+1,x+6,y*4)
      }
      sparks(12,28)
      break
    }
    case 11:{
      const flare=sin(.2+a*2.35)
      // Sky Dive. Down-swept pinions close around the diving bird.
      for(const s of [-1,1]){
        poly(7,14,0,1,s*19,-15,s*(8+flare*10),-6,0)
        for(let i=0;i<6;i++){
          const y=s*(4+i*2.7),v=s*(7+3.4*i*flare)
          const u=-18+i*2-4*flare
          ray(1,9-i*2,y,u,v,4,0)
          ray(3,10-i*2,y-1,u,v,3,0)
          ray(6,10-i*2,y-s,u,v,1,0)
        }
        ray(5,14,0,-1,s*19,3,0)
      }
      leaf(-16,0,0,35,6,7)
      ray(6,-16,0,20,0,2,0)
      sparkle(13,0,3);sparks(11,28)
      break
    }
    case 12:{
      // Dust Spark. A glittering spindle sheds luminous motes.
      for(let i=0;i<27;i++){
        const f=(i*.618+a*.48)%1
        const x=-27*f,y=sin(i*11.7+phase*.22)*(3+f*10)
        dot(i%4===0?9:i%3===1?8:3,x,y,i%3===0?1:0)
        if(i%6===0)sparkle(x,y,1,3)
      }
      dot(1,0,0,7);dot(2,0,0,6)
      for(let i=0;i<4;i++)leaf(0,0,i*PI*.5+phase*.23,10+beat*2,4,3)
      sparkle(0,0,4);sparkle(8,-7,2,9)
      break
    }
    case 13:{
      // Dream Drain. A spectral moth carries light back up the tether.
      for(let i=0;i<26;i++){
        const v=sin(i*.28-phase)*5
        dot(7,-i,v,1);dot(4,-i,-v,1)
      }
      for(const s of [-1,1]){
        const v=s*(16+5*cos(phase*1.7))
        poly(0,1,0,11,v*.66,8,v,-2,v*.8,-6,v*.46,-12,v*.75,-13,v*.25)
        poly(2,1,0,10,v*.66,8,v*.95,-2,v*.75,-6,v*.4,-12,v*.65,-12,v*.29)
        poly(3,2,0,9,v*.65,7,v*.87,2,v*.65)
        leaf(-10,v*.51,-s*.55,10,3,3)
        dot(1,5,v*.66,3);dot(5,5,v*.66,2);dot(9,5,v*.67)
        ray(5,10,v*.66,8,v,1,0)
      }
      dot(3,1,0,6);dot(5,1,0,4);sparkle(1,0,4,6)
      break
    }
    case 14:{
      // Moon Haze. A hollow crescent with drifting powder and a guiding star.
      for(let i=0;i<46;i++){
        const t=i*2.4+phase*.23,r=11+13*((a*.7+i*.618)%1)
        const x=r*cos(t),y=r*sin(t)
        dot(i%3===1?2:7,x,y,i%4===0?2:1)
        dot(i%4===0?5:8,x-.6,y-.9)
      }
      const spread=13+beat*3
      crescent(10,0,spread,6,1,1.05)
      crescent(10,0,spread-1,5,3,1.05)
      crescent(9,0,spread-2,4,5,1.05)
      crescent(7,0,spread-3,2,6,1.05)
      for(let k=0;k<4;k++)leaf(-5,0,k*PI*.5+phase*.1,8,2,3)
      sparkle(-5,0,4,9);sparkle(9,-15,2,9)
      break
    }
    case 15:{
      // Stone Fist. Segmented granite knuckles over a blue crystal core.
      for(let i=0;i<8;i++){
        const t=(i*.37+a)%1
        dot(0,-6-t*15,sin(i*7)*(7+t*9),2)
        dot(8,-7-t*15,sin(i*7)*(7+t*9)-1,1)
      }
      poly(0,-11,-6,-2,-10,8,-9,12,8,-3,10,-11,6)
      poly(7,-10,-6,2,-9,8,7,-9,5)
      for(let i=0;i<4;i++){
        const y=i*5-8,x=5+3*sin(i*.9)
        ray(0,-1,y,x,y,3)
        ray(8,-1,y,x,y,2)
        ray(7,-2,y+1,x,y+1,1)
        ray(9,1,y-2,x,y-2)
        dot(4,x+2,y)
      }
      ray(0,-5,6,5,9,4);ray(8,-5,6,5,9,3);ray(9,-5,4,5,7)
      shard(-15,0,3,0,5)
      crescent(13+beat*3,0,13,1,3)
      break
    }
    case 16:{
      // Fault Line. Fracture runs between stones as crystals burst upward.
      for(let i=0;i<8;i++){
        const x=14-5*i,y=sin(i*7.9)*9
        ray(0,x,y,x-5,sin((i+1)*7.9)*9,3)
        ray(3,x,y,x-5,sin((i+1)*7.9)*9,1)
        dot(5,x,y)
      }
      for(let k=0;k<6;k++){
        const x=12-k*5,s=k%2?-1:1,h=11+8*sin(k*.7+phase*.43)
        shard(x,0,x+6,s*h,5)
        dot(7,x-5,s*(h+2),2);dot(9,x-6,s*(h+1),1)
      }
      break
    }
    case 17:{
      // Crystal Guard. A volley of offset, prismatic spears.
      for(const i of [-2,2,-1,1,0]){
        const y=i*(5+3*beat),u=20-abs(i)*10+cos(i+phase)*3
        ray(2,-24,y*.65,u,y,0,2)
        shard(u-20,y*.75,u,y,i===0?6:4)
        if(i%2!==0)sparkle(u,y)
      }
      sparks(10,26,true)
      break
    }
    case 18:{
      // Static Kick. A thin hot arc above a jagged, ionized blue edge.
      const sweep=13+beat*8
      crescent(8,0,sweep,3,7,.87)
      crescent(10,0,sweep-1,2,3,.87)
      crescent(12,0,sweep-2,1,6,.87)
      for(let j=-2;j<=2;j++){
        const w=j*6,u=9-w*w*.042
        ray(8,u,w,u-11,w-5*sin(j+phase),1,0)
        ray(9,u-11,w-5*sin(j+phase),u-7,w)
        ray(4,u-7,w,u-22,w+7*cos(j+phase))
      }
      sparkle(10,beat*9-6,4,5);sparks(7,25)
      break
    }
    case 19:{
      // Thunderstep. Branching streaks sweep back behind a fast gold lance.
      for(let j=-2;j<=2;j++){
        const y=j*6,hot=abs(j)<2,u=22-abs(j)*11
        const d=sin(j*3+phase)*6
        poly(hot?2:7,u,y,u-18,y+5,u-14,y+1,u-26,y+d,u-7,y-4)
        ray(hot?4:8,u-24,y+d,u-9,y-2,0,2)
        ray(hot?5:9,u-13,y+1,u,y,2,0)
        ray(6,u-21,y+d,u,y)
      }
      ray(6,-18,0,22,0,2,0);sparkle(14,0,3);sparks(9,24)
      break
    }
    case 20:{
      // Storm Crown. Forks branch away from the contact point.
      for(let j=0;j<7;j++){
        const th=TAU*j/7+.48*a,d=20+6*sin(phase+j*7.7)
        const x=cos(th)*d,y=sin(th)*d,u=x*.48-y*.24,v=y*.48+x*.24
        for(let l=0;l<2;l++){
          const c=l?(j%2?9:5):(j%2?7:2)
          ray(c,0,0,u,v,3-l*2,2-l)
          ray(c,u,v,x*.45,y*.45,2-l)
          ray(c,x*.45,y*.45,x,y,2-l,0)
          ray(c,u,v,x*.62-y*.54,y*.62+x*.54)
        }
        if(j%2===0)sparkle(x,y,2,8)
      }
      dot(4,0,0,6);sparkle(0,0,6,6)
      break
    }
    case 21:{
      // Pincer Chop. A segmented claw shears the crest off a wave.
      const edge=14+beat*4
      crescent(8,0,edge,5,7)
      crescent(10,0,edge,4,8)
      crescent(11,0,edge-2,3,9)
      crescent(13,0,edge-3,1,6)
      for(let j=-2;j<=2;j++){
        const v=j*5,u=6-.04*v*v
        poly(7,u+1,v-3,u,v+3,u-9,v+2*sin(phase+j))
        ray(10,u+1,v-3,u-7,v)
      }
      crescent(17,0,edge+3,1,4)
      sparks(12,32)
      break
    }
    case 22:{
      const gap=(1-a)*13+4
      for(const sign of [-1,1]){
        const v=gap*sign
        // Sawtooth mandibles fold together into a foaming clamp.
        poly(7,-22,0,-13,v+sign*7,-1,v+sign*9,13,v+sign*3,20,v*.33,3,v-3*sign,-5,v-4*sign)
        ray(8,-21,0,-4,v+4*sign,1,5)
        ray(8,-3,v+4*sign,18,v*.33,5,0)
        ray(9,-15,v+sign*4,-3,v+7*sign,1,2)
        ray(10,-5,v+sign*7,16,v*.6,1,0)
        for(let j=0;j<4;j++){
          const x=j*5-7,m=v*(1-j*.11)
          poly(10,x,m-5*sign,x+1,m+sign,x-3,m)
        }
        for(let j=0;j<13;j++){
          const x=-19+j*2,y=v+sign*(8+5*sin(j*.36+phase))
          dot(j%2?4:3,x,y,1);dot(6,x,y-sign)
        }
      }
      sparks(10,23)
      break
    }
    case 23:{
      // Coral Bastion. Sea fans grow in tiers along the foaming tide line.
      for(let j=-2;j<=2;j++){
        const v=j*5,h=18+7*a-abs(j)*3
        const x=h-8,u=v*(1.4+.42*a)
        for(let layer=0;layer<3;layer++){
          const c=7+layer
          ray(c,-23,0,-7,v,5-layer,3-layer)
          ray(c,-7,v,x,u,4-layer,2-layer)
          ray(c,x*.58,v*1.35,x+2,u+6,3-layer,2-layer)
          ray(c,x,u,h,u-2,3-layer,2-layer)
        }
        dot(10,h,u-3,1);dot(10,x+2,u+5,1)
      }
      crescent(-8,0,17,3,2,.56);crescent(-6,0,17,2,4,.56);crescent(-5,0,16,1,6,.56)
      sparks(16,30,true)
      break
    }
    case 24:{
      // Star Quill. A trailing eye of turquoise and gold, with split barbs.
      const bend=4*cos(phase)
      for(let i=0;i<11;i++){
        const x=14-2*i,y=bend*i/10
        const w=2+7*sin(i*.27)
        ray(1,x,y,x-9,y-w,3,0);ray(2,x,y,x-9,y+w,3,0)
        ray(i%2?9:10,x,y,x-9,y-w,1,0)
        ray(i%2?3:4,x,y,x-9,y+w,1,0)
      }
      ray(7,-23,bend,19,0,2,0);ray(8,-22,bend,19,0,1,0)
      dot(9,-13,bend,7);dot(8,-13,bend,5);dot(0,-13,bend,4)
      sparkle(-13,bend,2,10);sparkle(15,0,3,8)
      break
    }
    case 25:{
      // Comet Veil. Flowing bi-colour tails spiral into a radiant core.
      for(let j=-2;j<=2;j++){
        for(let i=0;i<28;i++){
          const f=i/28,v=(1-f)*(j*8+9*sin(f*6+phase+j)),x=i-22
          dot(j%2?1:9,x,v,2);dot(j%2?4:10,x,v-1,1)
        }
      }
      dot(1,4,0,11);dot(8,4,0,9);dot(3,4,0,8)
      for(let i=0;i<4;i++)leaf(4,0,phase*.24+i*PI*.5,14+4*beat,5,4)
      sparkle(4,0,5,8);sparks(8,30,true)
      break
    }
    case 26:{
      // Celestial Choir. Slender gilded star with a shifting orbital halo.
      for(let i=0;i<65;i++){
        const t=i*.098+phase,r=17+beat*2
        const x=r*cos(t),y=r*sin(t)
        if(i%16<11)dot(i%2?9:10,x,y)
        if(i%16===6)sparkle(x,y,2,8)
      }
      for(let i=0;i<8;i++){
        const theta=i*PI/4+phase*.14
        leaf(0,0,theta,(i%2?11:20)+beat*5,5,i%2?2:7)
      }
      dot(1,0,0,7);dot(4,0,0,5);sparkle(0,0,6,6)
      sparks(10,27,true)
      break
    }
    case 27:{
      for(let j=0;j<3;j++)crescent(16-7*j,3*sin(phase+j),21-3*j,3-j,3+j)
      sparks(12,28)
      break
    }
    case 28:{
      for(const s of [-1,1]){
        for(let i=0;i<4;i++){
          const x=-16+7*i,y=s*(14-i*3)
          ray(3,x,y,x+8,y-s*4,3,2)
          ray(8,x,y,x+4+5*beat,y+s*(5+i*2),2,0)
          ray(5,x,y,x+6,y-s*4)
        }
      }
      shard(-7,0,24,0,5);sparks(9,24,true)
      break
    }
    case 29:{
      for(let i=0;i<9;i++){
        const w=i*TAU/9+a*.6,k=7+6*beat
        leaf(cos(w)*k,sin(w)*k,w+.54,11,4,i%2?7:3)
      }
      crescent(10,0,12,2,6);sparks(10,32,true)
      break
    }
    case 30:case 31:case 32:{
      const count=move*2+1
      for(let i=0;i<count;i++){
        const y=(i-move)*8,w=5*sin(phase+i*1.9)
        const x=18-4*abs(i-move)
        for(let k=0;k<3;k++)ray(7+k,-22,y+w,x,y*.65,0,3-k)
        shard(-7,y+w,x+2,y*.64,5)
        sparkle(x,y*.64,3,8)
      }
      if(move===1)for(const s of [-1,1])crescent(-2,s*5,19+3*beat,1,5)
      sparks(11,24,true)
      break
    }
    case 33: case 34:{
      // The molten underside of a pair of curving horns opens on the charge.
      for(const s of [-1,1]){
        const v=s*(move?14:7+6*beat)
        poly(0,-20,v,-9,v*1.52,6,v*1.33,21,v*.32,7,v*.7,-8,v*.64)
        poly(7,-17,v,-7,v*1.39,7,v*1.17,20,v*.38,5,v*.81)
        ray(3,-15,v,5,v*1.1,3,1)
        ray(5,5,v*1.1,21,v*.32,2,0)
        sparkle(15,v*.65,2)
      }
      if(move)flame(5,0,7+beat,phase)
      sparks(12,26)
      break
    }
    case 35:{
      // Fresh basalt rising from a cooling pool.
      for(let j=0;j<7;j++){
        const w=j*TAU/7+phase*.14,r=12+7*beat
        shard(2*cos(w),2*sin(w),r*cos(w),r*sin(w),6)
      }
      flame(4,0,8,phase)
      sparks(17,30)
      break
    }
    case 36: case 37: case 38:{
      const n=move===0?0:move===1?2:1
      for(let j=-n;j<=n;j++){
        const y=j*8+sin(phase+j)*2,x=19-abs(j)*5
        for(let i=0;i<8;i++){
          const u=x-i*4,v=y*(1-.055*i)
          const b=(8-i)*1.12
          for(const d of [-1,1]){
            ray(i%2?7:2,u,v,u-10,v+d*b,2,0)
            ray(i%2?3:8,u,v,u-8,v+d*b,1,0)
          }
        }
        ray(5,-16,y*.5,x+3,y,1,0)
        sparkle(x,y,3)
      }
      if(move===2)flame(11,0,9,phase)
      sparks(10,26,true)
      break
    }
    case 39: case 40: case 41:{
      if(move===0)for(const d of [-1,1])shard(-16,d*(7+4*beat),19,d*2,5)
      else if(move===1){
        for(let j=0;j<72;j++){
          const w=j*TAU/72,r=18+3*beat+3*sin(w*3-phase)
          dot(j%12<6?7:2,r*cos(w),r*sin(w),2)
          dot(5,r*cos(w),r*sin(w),1)
          if(j%12===0)sparkle(r*cos(w),r*sin(w),3,9)
        }
        shard(-7,1,10,1,6)
      }else for(let i=0;i<10;i++){
        const w=i*TAU/10+phase*.18,r=12+12*beat,h=5+beat*6
        shard((r-h)*cos(w),(r-h)*sin(w),r*cos(w),r*sin(w),4)
      }
      sparks(12,30,true)
      break
    }
    case 42:{
      for(const s of [-1,1]){
        const d=s*(10-7*a)
        poly(0,-13,d,-17,d+s*9,2,d+s*12,18,d,-4,d-s*2)
        poly(2,-11,d,-14,d+s*8,2,d+s*10,17,d)
        ray(5,0,d+s*9,17,d,1,0)
      }
      sparks(11,25)
      break
    }
    case 43: case 44:{
      // Coils of charged mist expand into a fan of bubbles.
      for(let i=0;i<9;i++){
        const w=i*2.4+phase*.45,k=6+i*1.75
        const x=move===1?16-i*4:k*cos(w),y=sin(w)*k*.87
        bubble(x,y,4+beat*3-i*.24)
      }
      crescent(12,0,19+3*beat,2,5)
      if(move===2)sparkle(0,0,7)
      sparks(12,32,true)
      break
    }
    case 45:{
      for(let i=-1;i<=1;i++){
        const x=13-i*4
        crescent(x,i*8,15,3,1,.97)
        crescent(x+1,i*8,15,2,3,.97)
        crescent(x+1,i*8,15,1,5,.97)
      }
      sparks(10,30)
      break
    }
    case 46: case 47:{
      // Overlapping amber scale plates fan out from the curled form.
      const count=move===1?11:7
      for(let j=0;j<count;j++){
        const ray=move===1?TAU*j/count+phase:((j-3)*.35)
        const r=move===1?12:6+beat*4
        const x=r*cos(ray)-(move===1?0:11),y=r*sin(ray)
        leaf(x,y,ray+(move===1?.83:0),15,5,move===1?7:2)
        sparkle(x,y,2,5)
      }
      if(move===1)dot(4,0,0,7+2*beat)
      sparks(12,28,true)
      break
    }
    case 48: case 49:{
      // Bands and bevels along the piston shaft, with superheated knuckles.
      const k=move?2:1
      for(let j=0;j<k;j++){
        const d=(j*2-1)*(move?9:0),x=11+4*sin(phase+j*PI)
        ray(0,-18,d,x,d,4,8);ray(7,-17,d,x,d,3,7)
        for(let i=0;i<4;i++)ray(8,x-i*7,d-5,x-i*7,d+5,1)
        for(let i=-1;i<=1;i++){
          const v=d+i*5,u=x-abs(i)*2
          ray(1,u-5,v,u+4,v,3,3);ray(3,u-4,v,u+4,v,2,2)
          ray(5,u,v-1,u+4,v-1,0,1)
        }
        sparkle(x+3,d,3)
      }
      sparks(12,28)
      break
    }
    case 50:{
      for(let i=-1;i<=1;i++){
        const d=i*(11+beat*4)
        ray(2,-24,d,17,d*.25,1,6)
        ray(5,-23,d,16,d*.25,0,3)
      }
      flame(10,0,11,phase)
      crescent(23,0,21,2,5)
      sparks(13,28,true)
      break
    }
    case 51: case 52: case 53:{
      const n=move===0?2:move===1?4:6
      for(let i=0;i<n;i++){
        const t=i*TAU/n+phase
        let x=0,y=0
        for(let j=0;j<12;j++){
          const a=t+j*.19,r=3+j*(move?1.9:1.04)
          const u=move?r*cos(a):16-j*3,v=r*sin(a)
          if(j)ray(i%2?7:2,x,y,u,v,3-j*.17,2-j*.15)
          ray(i%2?9:5,x,y,u,v)
          x=u;y=v
        }
        sparkle(x,y,2,8)
      }
      if(move===2)shard(-9,0,14,0,7)
      sparks(13,26)
      break
    }
    case 54: case 55: case 56:{
      const count=move?9:5
      for(let j=0;j<count;j++){
        const a=move?TAU*j/count+phase*.21:(j-2)*.49
        const u=(move?0:-7)+cos(a)*6,v=sin(a)*6
        const r=12+beat*7
        ray(7,u,v,u+cos(a)*r,v+sin(a)*r,3,1)
        leaf(u,v,a+(move===2?.8:.2),r,5,j%3?2:7)
      }
      if(move===1)shard(-4,0,16,0,8)
      else crescent(15,0,19,2,5)
      sparks(11,28)
      break
    }
    case 57: case 58: case 59:{
      const count=move+1
      for(let j=0;j<count;j++){
        const x=16-12*j,w=14+4*j+beat*4
        crescent(x,0,w,2,j%2?7:2,.36)
        crescent(x+1,0,w,1,j%2?9:5,.36)
        for(const d of [-1,1])sparkle(x-w*.36,d*w,3,8)
      }
      for(let j=0;j<4;j++)leaf(0,0,j*PI*.5+phase*.3,j%2?7:12,3,3)
      sparkle(0,0,4)
      sparks(10,24,true)
      break
    }
    case 60: case 61: case 62:{
      // Energised gear teeth and a rotating blue winding.
      const r=9+move*3+beat*2
      for(let j=0;j<10;j++){
        const w=TAU*j/10+phase,u=cos(w),v=sin(w)
        ray(1,0,0,(r+5)*u,(r+5)*v,2,3)
        ray(4,0,0,(r+5)*u,(r+5)*v,1,2)
        if(move===2&&j%2)ray(9,r*u,r*v,27*cos(w+.28),27*sin(w+.28),2,0)
      }
      dot(3,0,0,r);dot(1,0,0,r-2);dot(7,0,0,r-4)
      for(let i=-1;i<=1;i++)ray(8,-r,i*3,r,i*3+sin(phase)*4)
      sparkle(2,0,5,5)
      sparks(15,30,true)
      break
    }
    case 63: case 64: case 65:{
      for(let j=-2;j<=2;j++){
        const a=move===2?j*TAU/5+phase*.21:j*.42
        const u=cos(a),v=sin(a)
        const r=22+beat*4-abs(j)*2
        shard((move?-5:-9)+2*u,2*v,u*r,v*r,move===1?7:5)
        if(j%2)leaf(0,0,a+.31,r*.72,3,7)
      }
      if(move===2)bubble(0,0,9)
      else crescent(16,0,18,1,5)
      sparks(12,27,true)
      break
    }
  }
  p.putImageData(image,0,0)
  return p.canvas
}
