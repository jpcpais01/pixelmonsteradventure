import {canvas,random,round,rect,oval,line,glow} from './pixels'
import {building} from './buildings'
import {tree} from './trees'

const {abs,sin,cos,min,max,sqrt,PI}=Math
const paint=(s:string)=>s.split(' ').map(a=>'#'+a)
// Each plate has its own time of day, horizon haze and local ground colours.
const plates=[
  '4796cd ffce8e fffce3 9986a0 687e91 285760 152d40 28554c 76a555 dfdf85',
  '2683bf bceee2 fffbcf 7aa7b0 4c8493 255e62 0f2c3c 276052 82b445 dddb76',
  '337fa8 e4eed9 fffced 7bb0bc 47889d 275e72 10293b 195356 4f9d79 dce785',
  '535995 ffa17c fff09c b2666d 704f70 3d415e 1b203e 3d495b 987062 f5ac6d',
  '5282db ffdbbc ffffe1 b18eae 947598 536083 271c44 385a5a 9dbd57 fff6a1',
  '236597 bcf1d0 ffffc4 82a9a0 53778e 32536b 19273d 2a6158 74af61 cddc7b',
  '51468c ffb39e fffbb9 b9728f 835780 494570 211b3f 473869 b76f8e ffc885',
  '886499 ffd384 fffad5 c3887c 915661 61374b 281c36 732d32 e06822 ffe077',
  '4666ad ffb963 fff9a4 b97775 795677 624158 261931 7b3737 da6136 ffc151',
  '39446f e9aa87 fff2b1 8f6374 604863 3b314e 171935 59283f a34a35 e69d47',
  '151837 ab3c47 ffe49b 7e3856 572946 351832 170e26 462139 803731 e77031',
  '10244b 57d3ca d8ffff 648cbd 465fa8 283a71 0c1730 17315a 397797 a7e2e2',
  '34245e e99faa e7fbff 8d72a8 565988 363d6c 121831 293767 6a72a3 f2adc6',
  '005d9e ffe38f fffdd7 858cab 57748e 354e68 1b263b 29574c 8c9951 f2ce6b',
  '101948 6b88d7 c6fcff 6a73c0 3f5792 233767 0e1630 192957 475989 83beda',
  '241043 f3a4b9 fff5cb 9371ae 60539f 46386c 181432 352a62 7465a7 f5add0'
].map(paint)
const foliage=new Map<number,HTMLCanvasElement>()

export function landscape(index:number):HTMLCanvasElement{
  const k=min(15,max(0,index|0)),p=canvas(480,200),rnd=random(73183+k*41)
  const [sky,haze,sun,far,middle,fore,ink,dark,grass,lit]=plates[k]
  const ridge=k>=11&&k!==13,lake=[2,3,4,8].includes(k),autumn=k>=7&&k<=10
  const sunX=[235,137,360,154,255,353,245,206,282,308,358,201,356,195,267,208][k]
  const sunY=[49,28,30,61,34,32,28,42,45,58,33,27,42,57,38,38][k]
  const rand=(n:number)=>rnd()*n
  const detail=random(81509+k*173)
  const b=(c:string,x:number,y:number,w=1,h=1)=>rect(p,c,x,y,w,h)
  const o=(c:string,x:number,y:number,w:number,h:number)=>oval(p,c,x,y,w,h)
  const l=(c:string,x:number,y:number,u:number,v:number,w=1)=>line(p,c,x,y,u,v,w)
  const grad=(y:number,h:number,...c:string[])=>{
    const g=p.createLinearGradient(0,y,0,y+h)
    c.forEach((v,i)=>g.addColorStop(i/(c.length-1),v))
    p.fillStyle=g;p.fillRect(0,y,480,h)
  }
  // Hard pixel edges on architecture and lit mountain planes.
  function poly(c:string,...a:number[]){
    let lo=201,hi=0
    for(let i=1;i<a.length;i+=2){lo=min(lo,a[i]);hi=max(hi,a[i])}
    const xs:number[]=[]
    for(let y=max(0,round(lo));y<=min(199,round(hi));y++){
      xs.length=0
      for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
        if((a[i+1]>y)!==(a[j+1]>y))
          xs.push(round(a[i]+(a[j]-a[i])*(y-a[i+1])/(a[j+1]-a[i+1])))
      }
      xs.sort((a,b)=>a-b)
      for(let i=0;i<xs.length;i+=2)b(c,xs[i],y,xs[i+1]-xs[i]+1)
    }
  }
  function star(x:number,y:number,c:string,n:number){
    b(c,x-n,y,1+2*n);b(c,x,y-n,1,1+2*n);b('#ffffff',x,y)
  }
  grad(0,104,sky,haze,sun)
  if(ridge||k===10){
    grad(0,91,sky,sky+'00')
    if(k===11||k>=14){
      for(let x=0;x<480;x++){
        const d=19+14*cos(x*.021+k)+6*sin(x*.047)
        const g=p.createLinearGradient(0,d-40,0,d+15)
        g.addColorStop(0,'#52dfff00');g.addColorStop(.8,k===15?'#e684f841':'#51eede55')
        g.addColorStop(1,'#73ffe300')
        p.fillStyle=g;p.fillRect(x,0,1,65)
      }
    }
    for(let i=0;i<200;i++){
      const x=rand(480),y=rand(70)
      if(i%18===0)star(x,y,sun,1)
      else b(i%3?'#d8fbff9a':sun,x,y)
    }
    if(k===14||k===15)for(let i=0;i<36;i++)b('#dcfaff'+(255-i*7).toString(16).padStart(2,'0'),120+i,30-i*.4)
  }
  const r=ridge?12:k===3?19:14
  glow(sunX,sunY,78,p,sun,.5)
  o(sun,sunX,sunY,r,r)
  if(ridge){
    o('#b4cde130',sunX+3,sunY-2,4,3);o('#97ceed39',sunX-4,sunY+4,3,2)
  }
  for(let i=0;i<14;i++){
    const x=rand(540)-28,y=rand(53)+5,w=rand(30)+22
    p.globalAlpha=ridge ? .18 : .56
    for(let j=0;j<11;j++){
      const u=rand(w)-w*.5,h=1+rand(8)*(1-abs(u)*2/w)
      o(sun,x+u,y-h,w*.13+h,h)
      o(haze,x+u+2,y-h+2,w*.13+h,max(1,h-1))
    }
    b(sun,x-w*.6,y,w*1.25,2)
    b(sun,x-w*.7,y+4,w*.35)
    p.globalAlpha=1
  }
  function fir(x:number,y:number,h:number,c:string,tone?:string){
    const w=h*.17
    b(c,x-1,y-h,2,h)
    for(let i=0;i<6;i++){
      const v=y-h+h*(.12+i*.14),d=w*(.24+i*.16)
      poly(c,x,v-h*.16,x-d,v+h*.14,x,v+h*.08,x+d,v+h*.14)
      if(tone)l(tone,x,v-h*.12,x-d*.9,v+h*.10)
    }
  }
  function peak(x:number,y:number,w:number,c:string){
    const h=107-y
    const a=sin(k+x)*.09+.18
    const profile=[-1,1,-.68,.63,-a,.24,0,0,.17,.27,.3,.34,1,1]
    for(let i=0;i<profile.length-2;i+=2){
      const start=profile[i],end=profile[i+2]
      for(let j=round(start*w);j<round(end*w);j++){
        const t=(j-start*w)/(w*(end-start))
        const z=profile[i+1]*(1-t)+profile[i+3]*t
        const edge=y+h*z-abs(2*sin(j*.36)+sin(j/2)+detail()*1.7)
        b(c,x+j,edge,1,110-edge)
      }
    }
    for(let j=0;j<5;j++){
      const d=(j+.5)/7
      poly(ink+'25',x+w*d*.43,y+h*d*.78,x+w*d*.51,y+h*d*.63,x+w*.91,107,x+w*.68,107)
    }
    const sign=x<sunX?1:-1
    poly(haze+'68',x,y,x+sign*w*.16,y+h*.27,x+sign*w*.32,y+h*.37,x+sign*w*.75,107,x+sign*w*.18,y+h*.6,x+sign*w*.22,y+h*.56)
    if(ridge||y<36){
      poly(sun+'a1',x,y,x-w*a,y+h*.24,x-w*.07,y+h*.15,x-w*.12,y+h*.33,x,y+h*.14,x+w*.14,y+h*.28,x+w*.10,y+h*.19,x+w*.22,y+h*.31)
      poly(sun+'84',x+w*.21,y+h*.31,x+w*.39,y+h*.47,x+w*.3,y+h*.36)
    }
  }
  for(let i=-1;i<9;i++)peak(i*69+rand(21),round((ridge?16:37)+rand(32)),59+rand(33),far)
  grad(60,40,haze+'00',haze+'af')
  for(let i=-1;i<7;i++)peak(i*101+rand(42),round(49+rand(19)-Number(ridge)*21),90+rand(47),middle)
  grad(68,40,haze+'00',haze+'9a')
  for(let depth=0;depth<2;depth++){
    const c=depth?fore:middle
    for(let x=-10;x<490;x+=2){
      const base=85+depth*12+sin(x*.024+depth*3+k)*9+cos(x*.055)*4
      b(c,x,base,2,43)
      const h=4+rand(9)+6*depth
      if(ridge||rnd()<.44)fir(x,base+4,h,c)
      else o(c,x,base,7,h*.46)
    }
    grad(71+depth*9,34,haze+'00',haze+(depth?'64':'af'))
  }
  for(let j=0;j<5;j++){
    const x=135+rand(127),y=rand(23)+14
    l(fore,x-4,y,x,y+2);l(fore,x,y+2,x+3,y-1)
  }

  function house(style:number,x:number,y:number,w:number){
    const img=building(style),h=round(w*img.height/img.width)
    p.drawImage(img,x-round(w*.5),y-h,w,h)
  }
  function crown(kind:number,x:number,y:number,h:number){
    let img=foliage.get(kind)
    if(!img){img=tree(kind,794+kind*181);foliage.set(kind,img)}
    const w=round(h*img.width/img.height)
    p.drawImage(img,round(x-w*.5),y-h,w,h)
  }
  function spire(x:number,y:number,h:number){
    const w=round(h*.135)
    b(fore,x-w,y-h,w*2,h)
    b(middle,x-w+1,y-h,w,h)
    for(let i=0;i<3;i++){
      b(ink,x-w-2,y-h+i*14,w*2+4,3)
      b(lit,x-w,y-h+i*14,w)
      b(ink,x-3,y-h+4+i*14,6,9)
      b(sun,x-2,y-h+5+i*14,3,6)
    }
    poly(ink,x-w-5,y-h+1,x,y-h-25,x+w+5,y-h+1)
    poly(middle,x-w-3,y-h,x,y-h-24,x-1,y-h)
    b(ink,x,y-h-33,1,14);b(sun,x-1,y-h-34,3,3)
    poly('#c24141',x+1,y-h-32,x+17,y-h-29,x+1,y-h-26)
  }
  if(k===0||k===13){
    spire(k?204:125,100,k?49:55)
    for(let i=0;i<9;i++)house(i%3,15+i*44,106+round(rand(7)),35+round(rand(22)))
    crown(1,k?106:193,114,71)
    house(k?1:0,k?131:94,124,k?100:139)
    house(k?0:1,452,117,127)
  }
  if(k===7||k===9){
    for(let i=0;i<8;i++)crown(3,round(rand(480)),119,round(47+rand(49)))
    house(k===7?2:0,k===7?120:174,128,k===7?133:105)
    if(k===9)house(2,44,124,96)
  }
  if(k===1||k===5||k===6){
    for(const x of [20,85,155,400,472]){
      crown(k===6?1:0,x,111,round(rand(42))+65)
    }
  }
  if(lake){
    grad(97,96,haze,fore,dark)
    for(let i=0;i<720;i++){
      const x=rand(480),y=rand(75)
      const c=abs(x-sunX)<rand(55)?sun+'be':i%3?sky+'77':haze+'80'
      b(c,x,98+y,rand(12)+2)
    }
    if(k===4){
      for(let i=-135;i<=135;i++){
        const y=76+i*i*.0014
        const base=115-sqrt(max(0,1-(i/99)**2))*30
        b(ink,i+171,y,1,base-y)
        b(middle,i+171,y+1,1,4)
        b(sun,i+171,y)
        b(fore,i+171,y-7)
        if(i%10===0)b(ink,i+171,y-8,2,9)
      }
      crown(1,63,121,106)
    }
    if(k===3){
      // A low ferry with mast and folded sails, moored across the inlet.
      b(ink,98,51,2,68)
      poly(fore,96,55,96,99,63,99)
      poly(lit,101,63,128,95,101,96)
      poly(ink,47,105,143,105,130,117,63,117)
      b(lit,50,106,88)
      for(let i=0;i<14;i++)b(fore+'90',63+rand(55),118+rand(16),rand(23))
    }
  }

  function column(x:number,y:number,h:number,w:number){
    b(ink,x-w/2,y-h,w,h)
    b(fore,x-w/2+2,y-h,w-5,h-2)
    b(middle,x-w/2+2,y-h,w*.32,h-2)
    for(let j=0;j<h-10;j+=10){
      b(ink+'79',x-w/2,y-h+j,w)
      b(far+'98',x-w/2+1,y-h+j+1,w*.35)
      b(ink+'52',x+rand(w*.3),y-h+j,1,10)
    }
    for(const z of [y-h,y-9]){
      b(ink,x-w*.65,z,w*1.3,9)
      b(middle,x-w*.65,z+1,w*1.3-2,4)
      b(haze,x-w*.65,z,w*1.3)
      b(far,x-w*.55,z+6,w)
    }
    const cy=y-h+20
    glow(x,cy,28,p,sun,.26)
    for(const [size,c] of [[8,ink],[6,lit],[4,fore],[3,sun]] as const)
      poly(c,x,cy-size,x+size*.7,cy,x,cy+size,x-size*.7,cy)
    if(ridge)glow(x,cy,16,p,'#94ecff',.54)
  }
  if(k===5||k===6||ridge){
    if(k===5||k===12){
      for(let i=0;i<5;i++)column(23+i*43,123,40+i*7,19)
      b(ink,6,44,203,9);b(far,6,44,203,3)
    }
    if(k===14||k===15)spire(k===14?214:408,111,64)
    if(k===11||k===14)for(let i=0;i<5;i++)column(175+i*47,109,26+7*sin(i*3),14)
    const left=[0,0,0,0,0,88,174,0,0,0,0,116,75,0,81,137][k]
    column(left,132,95,32)
    column(k===11?408:434,138,117,35)
    if(k===15||k===6){
      for(let x=left;x<435;x++){
        const d=(x-left)/(435-left)
        const y=33-20*d-sin(d*PI)*64
        b(ink,x,y,1,29);b(middle,x,y+14,1,11)
        b(lit,x,y+26)
        if(x%18===0)b(ink,x,y,1,28)
      }
    }
  }
  if(k===10){
    // Furnace mouth, soot-black voussoirs and an open bed of coals.
    b(ink,47,0,175,124)
    for(let j=0;j<9;j++)for(let i=0;i<6;i++){
      const x=45+i*29+(j%2)*12
      b(dark,x,j*14,27,13);b(fore,x,j*14,26,2)
    }
    for(let r=75;r>=48;r-=9){
      o(r===48?'#ff6028':r===57?'#b5392d':r===66?ink:dark,138,111,r,r)
    }
    for(let i=0;i<24;i++){
      const x=102+rand(72)
      poly(i%2?'#ffde5c':'#ff922d',x-11,120,x+4,76+rand(34),x+12,120)
    }
    glow(141,105,104,p,'#ff9428',.8)
    column(62,133,126,27);column(217,133,129,24)
  }

  // A lit strip beneath the characters. Keep fine details near its edges.
  if(k===3){
    for(let y=116;y<185;y+=8){
      const x=(y-116)*1.6
      b(ink,x,y,480,8);b(dark,x+1,y,480,6)
      b(grass,x,y,480,2);b(lit,x+rand(66),y,99+rand(160))
      for(let i=0;i<16;i++)b(fore,rand(480),y+rand(5),rand(22))
    }
    for(let i=0;i<5;i++){
      const x=40+i*97
      b(ink,x,97,9,37);b(grass,x,97,3,35)
      o(lit,x+4,97,5,2)
      if(i>0)for(let j=0;j<97;j++)b(fore,x-j,102+10*sin(j*PI/97),1,2)
    }
  }else if(k!==2){
    const horizon=k===8?122:k===4?118:107
    for(let x=0;x<480;x++){
      const y=horizon+6*sin(x*.027+k)+sin(x*.096)*2+rand(3)
      b(dark,x,y,1,110);b(grass,x,y,1,round(27+rand(8)))
    }
    grad(116,84,grass+'00',dark,ink)
    if(![4,6,8].includes(k)){
      for(let y=0;y<79;y++){
        const x=184+sin(y*.061+k)*46+y*1.5
        b((ridge?middle:autumn?grass:'#cc9059')+'a4',x-y*.9+rand(8),117+y,15+2.7*y+rand(8))
      }
    }
    for(let i=0;i<1420;i++){
      const x=rand(480),y=115+rand(84)
      b(i%2?lit+'51':ink+'4f',x,y,1+rand(6))
    }
  }
  if([0,1,7,9,13].includes(k)){
    const x0=k===1?55:15,n=k===1?8:6
    for(let i=0;i<n;i++){
      const x=x0+i*24,y=131-i*2
      if(i<n-1){
        for(const z of [y-12,y-6]){
          l(ink,x,z,x+24,z-2,4);l('#966145',x,z,x+24,z-2,2);l(lit,x,z,x+24,z-2)
        }
      }
      b(ink,x-1,y-16,6,18);b('#845443',x,y-15,4,16)
      b(lit,x,y-15,1,14);b('#e1ae6d',x,y-16,4,2)
    }
    if(k===1){
      b(ink,153,76,8,47);b('#995638',154,77,4,45)
      poly(ink,133,77,177,77,187,86,177,94,133,94)
      poly('#c08241',135,79,176,79,184,86,176,91,135,91)
      b(lit,135,79,40);b(ink,147,84,21,3)
      l(ink,161,81,168,85,2);l(ink,161,89,168,85,2)
    }
  }
  if(k===4||k===6||k===5){
    for(let j=0;j<51;j++){
      const x=detail()*480,y=119+detail()*44
      if(x>230&&x<405&&y<145)continue
      const h=7+detail()*14
      for(let i=0;i<6;i++){
        const u=x+detail()*22,v=y+detail()*9
        l(dark,u,v,u+3,v-h,2)
        l(grass,u,v,u+4,v-6)
        o(i%2?'#a32969':'#ad4345',u+4,v-h,3,2)
        o(i%2?'#ff8bad':'#ffb545',u+3,v-h-1,2,2)
        b(sun,u+2,v-h-2,2)
      }
    }
  }
  if(k===5||k===6){
    for(let i=0;i<23;i++){
      const x=51+detail()*146,h=detail()*44,y=k===5?44:6
      if(k===6&&x<149)continue
      for(let t=0;t<h;t+=2){
        const u=x+3*cos(t/8+i)
        b(ink,u,y+t,2,3)
        o(t%4?dark:grass,u+detail()*5-2,y+t,2,2)
        if(t%6===0)b(lit,u-1,y+t-1,2)
      }
    }
  }
  glow(318,113,92,p,sun,.18)
  for(const [start,w] of [[sunX,5],[sunX+12,2],[sunX+24,14],[sunX+61,5]]){
    poly(sun+'18',start,sunY,start+w,sunY,start+w*4-111,166,start-113,166)
  }
  // Reeds, snow grasses and clusters of near flowers.
  for(let i=0;i<405;i++){
    const x=rand(480)
    const y=178+rand(40)-34*(abs(x-263)/263)**2
    const h=(k===2?24:11)*(.4+rand(1.2))
    const lean=rand(11)-2
    for(let j=-1;j<2;j++){
      const u=x+lean+j*7,v=y-h+rand(6)
      l(i%3?ink:dark,x,y,u,v,3)
      l(i%3?dark:grass,x,y,u,v)
      if(k===2&&j===0)l(lit,u,v,u+2,v-7,2)
      if((k===4||k===6||k===0||k===13)&&i%7===0){
        o('#9c3855',u,v,3,2);o(i%2?'#ffafa3':'#ffdb68',u-1,v-1,2,1);b(sun,u,v-2)
      }
    }
  }
  if(ridge){
    for(let i=0;i<11;i++)fir(i%2?rand(68):419+rand(60),176,53+rand(87),ink,fore)
  }else{
    const kind=autumn?3:k>=4&&k<=6||k===0?1:0
    crown(kind,k===1?52:1,160,197)
    crown(kind===1&&k!==6?0:kind,492,162,183)
  }
  // Coloured light catches the edge foliage at dusk.
  if(k===3||k===6||k===9||k===10||k===13){
    p.save()
    p.globalCompositeOperation='multiply'
    const g=p.createLinearGradient(0,0,480,0)
    g.addColorStop(0,k===10?'#cc6579':'#d18fa6')
    g.addColorStop(.28,'#fff0e7');g.addColorStop(.77,'#fff1df')
    g.addColorStop(1,k===3?'#9286b6':'#bd7594')
    p.fillStyle=g;p.fillRect(0,0,480,200)
    p.restore()
  }
  for(let i=0;i<60;i++){
    const x=rand(480),y=rand(151)+25
    if(i%7===0)glow(x,y,7,p,lit,.42)
    b(i%5?lit+'b4':sun,x,y,1+rand(1))
  }
  grad(151,49,ink+'00',ink+'8f')
  return p.canvas
}
