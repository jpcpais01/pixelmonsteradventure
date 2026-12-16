import {canvas,line,oval,rect} from './pixels'

/** Rigid pixel edges at two device pixels per drawing unit. */
const ink='#111525',gold=['#552d31','#914822','#ce782f','#ffbe55','#ffe594','#fff6cb']
const steel=['#232639','#384266','#526990','#8daaca','#c7e3ed','#f6fff8']
const wood=['#391e2c','#713929','#a9542e','#d37b38','#f5b966','#ffe398']
const accents=[
  ['#36172b','#6f1934','#ac2937','#e4413b','#ff7750','#ffd982'],
  ['#231746','#472974','#7542b6','#a974fa','#dab8ff','#ffefff'],
  ['#0e2931','#0d544c','#008261','#35bc75','#8ce589','#e6ffbd']
]
const azure=['#172b4e','#194679','#257eba','#4dc4fc','#aaeaff','#fbffff']
const dawn=['#3c2342','#8a3666','#d86475','#ff9073','#ffd990','#fff8ca']
const plated=[wood,steel,azure,gold,gold]
const cache=new Map<number,HTMLCanvasElement>()
export function gearIcon(job:number,slot=0,tier=0){
  const id=slot+10*job+100*tier
  let source=cache.get(id)
  if(!source){
    source=paint(job,slot,tier)
    cache.set(id,source)
  }
  const q=canvas(64,64)
  q.drawImage(source,0,0)
  return q.canvas
}
export function scrollIcon(){return gearIcon(0,8)}
export function marketIcon(){return gearIcon(0,9)}

function paint(job:number,slot:number,tier:number){
  const p=canvas(64,64),a=tier===4?dawn:accents[job],m=plated[tier],s=steel,g=gold,w=wood
  const body=job===0?steel:job===1?a:wood
  let mirror=false
  const X=(x:number)=>mirror?63-2*x:2*x
  function pen(c:string,d:number,...v:number[]){
    const bias=Math.floor(d/2)
    for(let i=2;i<v.length;i+=2)
      line(p,c,X(v[i-2])-bias,2*v[i-1]-bias,X(v[i])-bias,2*v[i+1]-bias,d)
  }
  function poly(c:string,...v:number[]){
    for(let y=0;y<64;y++){
      const cut:number[]=[]
      for(let i=0,j=v.length-2;i<v.length;j=i,i+=2){
        if((2*v[i+1]>y)!==(2*v[j+1]>y))cut.push(X(v[i])+(X(v[j])-X(v[i]))*(y-2*v[i+1])/(2*v[j+1]-2*v[i+1]))
      }
      cut.sort((l,r)=>l-r)
      for(let k=1;k<cut.length;k+=2)rect(p,c,Math.ceil(cut[k-1]),y,Math.floor(cut[k])-Math.ceil(cut[k-1])+1)
    }
    pen(c,1,...v,v[0],v[1])
  }
  function both(draw:()=>void){draw();mirror=true;draw();mirror=false}
  function rim(c:string,...v:number[]){pen(ink,5,...v,v[0],v[1]);poly(c,...v)}
  function gem(x:number,y:number,r:number,pal=a){
    const t=r*1.35
    rim(pal[1],x-r,y,x,y-t,x+r,y,x,y+t)
    poly(pal[3],x-r,y,x,y-t,x+r,y,x,y+t*.65)
    poly(pal[4],x-r,y,x,y-t,x+.5,y)
    pen(pal[5],2,x-r*.58,y-.5,x,y-t*.68)
  }
  function shine(x:number,y:number){
    pen('#fff7da',1,x,y-2.5,x,y+2.5)
    pen('#fff7da',1,x-1.5,y,x+1.5,y)
    poly('#ffffff',x-1,y,x,y-1.5,x+1,y,x,y+1.5)
    rect(p,'#ffecad',X(x)+4,y*2-4,2,2)
  }
  if(slot===0&&job===0){
    // Fullered blade, raised spine, flared quillons.
    rim(s[2],8,20,22,4,30,1,28,10,12,24)
    poly(s[4],8,20,22,4,30,1,10,22)
    poly(s[5],8,20,22,4,30,1,22,6)
    pen(s[3],2,12,23,27,9,29,4)
    pen(m[1],3,10,21,24,7)
    pen(m[4],2,11,21,24,8)
    pen(ink,10,4,28,11,21)
    pen(a[2],6,4,28,11,21)
    for(let i=0;i<4;i++)pen(g[4],2,4+i*1.5,26-i*1.5,5+i*1.5,27-i*1.5)
    gem(4,27.5,2,g)
    rim(g[1],3,14,9,16,11,19,15,21,18,28,14,26,10,22,5,19)
    poly(g[3],3,14,9,16,11,19,15,21,18,28,12,22,8,18)
    pen(g[5],2,4,14.5,8,16,11,19,15,21)
    gem(10.5,20.5,2.4)
    shine(22,5)
  }else if(slot===0&&job===1){
    pen(ink,10,4,28,20,12)
    pen(w[2],6,4,28,20,12)
    pen(w[4],2,3,27,19,11)
    for(const i of [3,5,12,14])pen(g[3],3,i,29-i,i+3,32-i)
    gem(4,28,2,m)
    rim(g[2],13,16,11,9,15,5,14,10,17,13,22,16,27,14,30,10,30,15,26,19,19,20,16,18)
    pen(g[4],2,15,6,13,10,16,14,22,17,27,15,30,11)
    poly(m[3],12,14,9,14,16,20,22,21,18,17)
    if(tier>1)pen(m[4],2,5,24,11,18)
    pen(g[5],2,10,14,17,19)
    gem(22,8.5,5,a)
    shine(20,6);shine(29,4)
  }else if(slot===0){
    pen(ink,4,3,7,24,29);pen(s[5],2,3,7,24,29)
    rim(w[2],2,7,6,4,12,4,18,7,22,10,26,17,28,25,24,29,24,22,21,16,16,11,10,8)
    pen(w[4],3,3,6,7,5,12,5,18,8,23,13,26,20,26,25,24,28)
    pen(a[2],4,6,7,11,7,17,10,23,16,25,22)
    pen(a[4],2,6,6,11,6,17,9,24,16)
    if(tier>0)pen(m[4],3,6,4,12,4,18,7,22,10,26,17,28,25)
    pen(ink,5,4,27,26,5);pen(g[4],2,4,27,26,5)
    rim(m[3],22,5,30,1,27,10,26,6)
    pen(m[5],2,23,5,29,2)
    poly(a[3],2,25,7,20,8,24,11,25,6,30,2,30)
    pen(a[5],2,2,30,9,23)
    gem(20,11,2.3,a)
    shine(26,3)
  }
  if(slot===1){
    if(job===0){
      rim(a[1],12,9,14,4,22,1,29,4,31,9,25,7,22,10)
      poly(a[3],12,8,15,4,22,2,28,4,23,4,20,7)
      pen(a[4],2,16,5,21,3,25,3)
      rim(s[1],5,14,8,8,15,6,23,9,26,17,25,25,17,29,8,27,6,22)
      poly(s[3],6,14,9,9,15,7,21,10,23,16,17,27,9,26,6,22)
      poly(s[4],7,14,10,9,14,8,13,16,8,19)
      rim(s[2],4,13,11,15,25,12,22,20,15,24,7,19)
      poly(ink,6,15,12,17,24,14,22,17,12,20,7,18)
      pen(m[4],3,4,13,11,15,25,12)
      pen(s[5],2,10,8,8,11)
      poly(s[4],6,19,12,21,22,18,19,23,14,26,8,24)
      for(let x=10;x<18;x+=3)pen(s[1],2,x,21,x,24)
      gem(14,13,2,a)
    }else if(job===1){
      rim(a[1],6,19,13,6,22,3,27,7,25,11,22,8,20,12,24,20)
      poly(a[3],8,17,14,7,22,4,18,8,18,12,15,17)
      pen(a[4],2,10,15,14,8,19,6)
      rim(a[1],1,21,11,16,22,16,30,21,28,25,19,28,9,27,2,25)
      poly(a[3],2,21,12,17,23,18,29,21,24,23,11,24)
      pen(a[4],2,2,21,13,24,24,23)
      poly(m[3],8,15,14,17,22,14,23,17,15,21,7,18)
      pen(m[5],2,8,15,14,17,22,14)
      gem(15,18,3,azure);shine(22,9);shine(10,12)
    }else{
      rim(a[1],3,24,7,14,6,7,16,3,23,5,27,10,26,20,30,26,21,29,15,26,8,28)
      poly(a[3],3,24,8,16,7,8,16,4,22,5,17,8,12,16,10,24)
      poly(ink,9,21,11,15,17,10,22,14,23,21,17,25)
      pen(m[4],2,6,23,10,14,17,9,23,14,25,21)
      poly(a[2],4,25,10,20,20,26,28,20,27,25,21,28,12,25)
      rim(g[3],8,16,2,9,2,3,7,6,9,11)
      pen(g[5],2,3,4,7,14)
      gem(8,16,2,m)
    }
  }
  if(slot===2){
    both(()=>{
      rim(body[1],6,8,11,4,15.5,7,15.5,28,7,26,9,18,6,14)
      poly(body[3],8,11,11,6,15.5,8,15.5,25,9,24,10,19)
      poly(body[4],9,10,15.5,12,15.5,18,10,16)
      poly(body[2],10,17,15.5,19,15.5,23,10,21)
      pen(m[4],2,10,17,15.5,19)
      if(job===0){
        rim(s[2],1,13,2,8,7,5,11,6,8,14,2,16)
        poly(s[4],2,11,3,8,7,6,11,6,8,10)
        pen(m[4],3,2,14,8,12,10,7)
        pen(s[5],2,3,9,7,6)
      }else if(job===1){
        rim(a[2],9,6,5,7,2,16,6,18,10,13)
        pen(g[4],2,2,15,6,17,9,13)
        pen(g[4],3,10,5,15.5,13)
        pen(a[4],2,8,8,6,12)
        poly(a[2],9,24,15.5,26,12,30,6,29)
      }else{
        rim(a[2],3,8,9,4,15.5,7,15,12,8,10,2,12)
        pen(a[4],2,3,9,9,5,15,8)
      }
    })
    if(job===2)pen(w[1],7,22,9,10,24)
    if(job===2)pen(g[3],2,22,8,9,24)
    pen(w[0],8,9,23,16,24,23,23)
    pen(w[3],4,9,23,16,24,23,23)
    gem(16,24,2,g);gem(16,10,2.4,job===1?azure:a)
    shine(12,13)
  }
  if(slot===3){
    // Four jointed fingers, a folded thumb and a flaring cuff.
    rim(body[1],6,13,11,8,22,11,23,20,13,26,7,23)
    for(let i=3;i>=0;i--){
      const x=5+i*4.5,y=7-Math.sin(i)*4
      rim(body[2],x,y+1,x+2,y-1,x+4,y,x+5,y+10,x+1,y+11)
      pen(body[4],3,x+1,y+1,x+2,y+7)
      pen(body[0],2,x+1,y+5,x+4,y+4)
      pen(m[4],2,x+1,y+6,x+4,y+5)
    }
    rim(body[2],19,18,24,9,28,8,28,13,24,20,20,23)
    pen(body[4],3,21,16,25,10,27,10)
    poly(body[3],7,15,20,11,21,17,17,21,9,20)
    pen(body[4],2,8,15,19,12)
    rim(a[2],6,21,21,17,24,24,9,29)
    pen(m[4],3,7,21,21,18)
    pen(m[3],2,9,28,24,24)
    gem(15,23,2,job===1?azure:m)
    shine(11,10)
  }
  if(slot===4){
    for(let i=0;i<2;i++){
      const x=4+i*12,y=8-i*5
      rim(w[1],x-2,y+3,x+11,y+2,x+11,y+16,x,y+18)
      for(const dt of [5,14])pen(w[4],3,x-2,y+dt,x+11,y+dt-1)
      rim(body[1],x,y+3,x+6,y,x+12,y+4,x+11,y+15,x+5,y+20,x,y+16)
      poly(body[3],x,y+4,x+6,y+1,x+9,y+8,x+6,y+18,x+1,y+15)
      pen(m[4],2,x+1,y+14,x+5,y+17,x+11,y+13)
      rim(m[2],x-1,y+5,x+5,y+1,x+12,y+5,x+11,y+10,x+5,y+14,x,y+11)
      poly(m[4],x,y+5,x+5,y+2,x+5,y+12,x+1,y+10)
      pen(m[5],2,x,y+5,x+5,y+2,x+10,y+5)
      gem(x+5,y+7,2,a)
    }
  }
  if(slot===5){
    rim(w[1],10,5,25,4,23,18,28,24,26,28,19,28,17,26,11,29,3,28,2,24,5,21,11,18)
    poly(body[2],11,6,24,6,21,17,25,24,19,24,12,19)
    poly(body[3],12,6,17,6,15,19,9,23,4,23,12,18)
    poly(body[3],3,23,10,20,19,22,14,25,5,26)
    pen(body[5],2,4,23,9,21,12,21)
    pen(w[4],3,3,26,11,27,19,24,26,25)
    for(const dy of [0,5]){
      pen(ink,7,11,10+dy,22,11+dy)
      pen(w[3],4,11,10+dy,22,11+dy)
      pen(g[4],3,18,10+dy,18,12+dy)
    }
    rim(a[2],8,4,27,3,25,9,9,8)
    pen(m[4],3,9,4,26,3)
    if(job===0)poly(s[4],11,8,16,8,15,18,12,20)
    if(job===2)pen(a[4],3,21,13,28,7,26,12,22,15)
    gem(19,6,2,m)
    shine(9,21)
  }
  if(slot===6){
    rim(a[1],2,24,7,16,10,6,15,3,22,5,24,9,26,19,30,25,22,28,14,26,8,29)
    poly(a[2],3,24,10,8,20,8,19,22,22,27,13,25,8,28)
    poly(a[3],4,24,11,10,14,10,9,26)
    poly(a[3],11,24,17,10,19,11,17,18,18,25)
    poly(a[2],21,9,25,18,28,25,24,22)
    pen(m[4],2,3,23,8,26,13,23,22,26,28,24)
    rim(a[2],9,8,12,3,20,2,24,6,23,11,16,14,10,12)
    poly(a[4],10,8,13,4,20,3,22,6,17,5)
    poly(a[0],12,8,17,5,21,6,19,9)
    pen(g[3],2,10,9,16,11,22,8)
    gem(16,11,2.5,job===1?azure:m)
  }
  if(slot===7){
    both(()=>{
      for(let i=0;i<6;i++){
        const x=4+i*1.7,y=3+i*2.7
        oval(p,ink,X(x),y*2,5,6)
        oval(p,g[3],X(x),y*2,3,4)
        oval(p,g[0],X(x),y*2,1,2)
        pen(g[5],2,x-1,y-1,x,y-1.5)
      }
      rim(m[2],6,17,13,15,15,13,15,26,10,25)
      pen(m[4],2,6,17,11,18,15,13)
      if(job===2)poly(a[3],15,19,3,13,7,20,12,22)
      if(job===1)gem(6,16,2,azure)
      if(job===0)pen(g[4],3,7,14,11,18,13,22)
    })
    gem(16,20,6.6,g)
    gem(16,20,4.6,a)
    shine(14,17)
  }
  if(slot<8&&tier>=2){
    shine(27,8)
    if(tier>=3){shine(5,20);shine(8,4)}
  }
  if(slot===8){
    // Curled vellum with a wax seal.
    rim(g[2],4,4,27,2,30,4,30,9,26,10,25,26,22,29,3,29,1,25,2,22,6,22)
    poly(g[4],5,5,26,3,25,6,23,25,7,23)
    poly(g[5],8,5,24,4,23,21,11,22)
    pen(g[1],3,26,9,26,5,28,5)
    pen(w[2],2,10,9,20,8)
    for(const i of [12,15,18])pen(w[3],2,10,i,i===18?15:21,i-1)
    poly(g[3],2,23,20,22,23,27,4,28)
    pen(g[5],3,3,24,18,23)
    pen(w[2],2,4,27,16,26)
    rim(accents[0][2],22,22,21,30,24,28,27,30,26,22)
    oval(p,ink,47,41,11,11);oval(p,accents[0][2],47,41,9,9)
    oval(p,accents[0][4],46,39,7,7);oval(p,accents[0][2],47,40,5,5)
    pen(g[4],2,22,20,23,21,25,18)
  }
  if(slot===9){
    rim(w[2],6,13,26,13,26,28,6,28)
    for(const x of [6,24])pen(w[4],3,x+1,13,x+1,27)
    poly(w[0],9,14,23,14,23,22,9,22)
    for(const x of [10,14,18,22]){
      oval(p,ink,x*2,39,5,5);oval(p,x%3?accents[0][3]:g[3],x*2,39,4,4)
      oval(p,accents[2][4],x*2+1,34,2,2)
    }
    rim(w[3],4,22,28,22,28,25,4,25)
    pen(g[4],2,5,22,27,22)
    for(let i=0;i<5;i++){
      const c=i%2?g:accents[0],x=6+i*4,u=2+i*5.5
      rim(c[3],x,5,x+4,5,u+5,12,u+5,14,u+4,16,u+1,16,u,14,u,12)
      poly(c[4],x,5,x+4,5,u+5,12,u,12)
      pen(c[5],2,x,6,x+3,6)
    }
  }
  return p.canvas
}
