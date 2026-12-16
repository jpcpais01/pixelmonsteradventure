import {landscape} from './questLandscapes'
import {sprite} from './sprites'
import {canvas,rect,line,oval,random,round,glow,sin,cos,type Ctx} from './pixels'

const PI=Math.PI, turn=PI/8
const ink='#20162d', white='#fffde4', gold='#ffdb68', apricot='#ffab47', aqua='#80f4ff'
const lighting=['#ffd482','#ffe97f','#87fbff','#fd935c','#fff69c','#ffda86','#ffabec','#ffab48','#ffb46b','#ff8449','#ff7037','#80a6ff','#71e1ff','#ffd289','#b79cff','#f491ff']

// Sharp edges on all foreground shapes even when a scene is enlarged.
function polygon(p:Ctx,color:string,...a:number[]){
  let lo=200,hi=0
  for(let i=1;i<a.length;i+=2){lo=Math.min(lo,a[i]);hi=Math.max(hi,a[i])}
  for(let y=Math.floor(lo);y<=hi;y++){
    const hits:number[]=[]
    for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
      if((a[i+1]>y)!==(a[j+1]>y))hits.push(round(a[i]+(a[j]-a[i])*(y-a[i+1])/(a[j+1]-a[i+1])))
    }
    hits.sort((a,b)=>a-b)
    for(let i=0;i<hits.length;i+=2)rect(p,color,hits[i],y,hits[i+1]-hits[i]+1)
  }
}

export function questScene(index:number):HTMLCanvasElement{
  index=Math.max(0,Math.min(15,Math.trunc(index)))
  const scene=landscape(index)
  const p=scene.getContext('2d')!
  p.imageSmoothingEnabled=false
  const rand=random(0x191c+index*517)
  const light=lighting[index]
  const poly=(c:string,...a:number[])=>polygon(p,c,...a)
  const dot=(c:string,x:number,y:number,w=1,h=1)=>rect(p,c,x,y,w,h)
  const stroke=(c:string,x:number,y:number,u:number,v:number,w=1)=>line(p,c,x,y,u,v,w)
  const disc=(c:string,x:number,y:number,w:number,h=w)=>oval(p,c,x,y,w,h)
  const halo=(x:number,y:number,r:number,c:string,intensity=.4)=>glow(x,y,r,p,c,intensity)
  const arc=(c:string,x:number,y:number,w:number,h:number,start=0,end=2*PI,b=1)=>{
    const step=.74/Math.max(w,h)
    for(let a=start;a<end;a+=step)dot(c,x+cos(a)*w,y+sin(a)*h,b,b)
  }
  function star(x:number,y:number,r:number,c:string=gold){
    halo(x,y,r*3.2,c,.45)
    for(let i=1;i<=r;i++){
      const n=1-i/r
      const w=round(n*n*r*.32)
      for(const s of [-1,1]){
        dot(c,x-w,y+s*i,1+2*w)
        dot(c,x+s*i*.72,y-w,1,1+2*w)
      }
    }
    disc(white,x,y,Math.max(1,round(r*.22)))
  }
  function shade(x:number,y:number,size:number){
    disc('#20163123',x+size*.22,y,size,size*.16)
    disc('#1c133637',x,y,size*.76,size*.12)
    disc('#19132d64',x,y,size*.47,size*.09)
  }

  // Render the actual creature into a separate light pass. At each step of
  // its silhouette, catch a line of warm sky or cold moon on the upper edge.
  function actor(id:number,x:number,y:number,scale:number,facing:number,frame:number,evo=false,pose:'idle'|'walk'|'attack'='idle',skill:0|1|2=0){
    const flight=id===2||id===3||id===4
    shade(x,flight?Math.max(y,135):y,scale*(flight?17:14))
    halo(x,y-scale*22,scale*32,light,.26)
    const layer=canvas(340,200)
    const t=(frame+.05+(frame===11&&pose==='idle'?16:0))/(pose==='attack'?40:pose==='walk'?16:id===3?18:id===4?26:8)
    sprite(layer,id,170,y,scale,facing*turn,t,pose,evo,false,skill)
    const image=layer.getImageData(0,0,340,200),data=image.data
    const rgb=[1,3,5].map(i=>parseInt(light.slice(i,i+2),16))
    for(let i=0;i<data.length;i+=4){
      if(!data[i+3])continue
      const u=(i/4%340-170)/scale,v=(y-Math.floor(i/1360))/scale
      let r=data[i],g=data[i+1],b=data[i+2]
      const penumbra=Math.max(0,Math.min(.33,(17-v)*.022+u*.002))
      // Sea-green primaries of Crosswind and the scarlet courier's pinions.
      if(index===3&&id===3&&Math.abs(u)>8&&r>b+28){
        const l=(r+g)*.5
        r=l*.45;g=l*.84+10;b=l*.91+16
      }
      if(index===8&&id===3&&(Math.abs(u)>7||v<17)&&r>b+12){
        g=g*.47+5;b=b*.52+17
      }
      if(index===15&&id===4&&r>85&&b>r*1.35)r+=27
      const rim=!data[i-1360+3]||!data[i-1]
      const high=!data[i-2720+3]||!data[i-5]
      const power=rim?.58:high?.32:Math.max(0,(v-25)*.004)
      data[i]=r*(1-penumbra)+rgb[0]*power
      data[i+1]=g*(1-penumbra)+rgb[1]*power
      data[i+2]=b*(1-penumbra*.48)+rgb[2]*power+penumbra*28
    }
    layer.putImageData(image,0,0)
    p.drawImage(layer.canvas,x-170,0)
  }

  function cord(x:number,y:number,u:number,v:number){
    for(let i=0;i<3;i++){
      const c=[ink,'#bb3737','#ff9055'][i]
      stroke(c,x-2+i,y,u-2+i,v,4-i)
    }
  }
  function bell(x:number,y:number,r:number){
    const h=round(1.4*r)
    halo(x,y+h*.55,r*2.7,'#ffb235',.55)
    for(let i=0;i<4;i++)arc([ink,'#8a3920',gold,'#c46c22'][i],x,y-2,r*.33-i*.7,r*.42-i*.7,0,2*PI,2)
    for(let j=0;j<h;j++){
      const t=j/h
      const w=round(r*(.35+.32*Math.sqrt(Math.min(1,t*3))+.29*Math.pow(t,5)))
      for(let i=-w;i<=w;i++){
        const s=i/w
        let c=s<-.8?'#d17422':s<-.55?gold:s<-.38?'#fffbb0':s<-.08?'#ffbf35':s<.19?'#e98a22':s<.3?'#bc5a20':s<.78?'#903f22':'#ffb643'
        if(Math.abs(i)===w||j===0)c=ink
        else if(j===1||j===h-2)c=gold
        else if(j===round(h*.27)||j===round(h*.75))c='#7e371b'
        else if(j===round(h*.27)+1||j===round(h*.75)+1)c='#ffce55'
        dot(c,x+i,y+j)
      }
    }
    for(const s of [-1,1])stroke('#873a20',x,y+h*.68,x+r*.4*s,y+h*.44)
    disc(ink,x,y+h,r,r*.25)
    disc(gold,x,y+h,r-1,r*.19)
    disc('#702328',x,y+h+1,r-2,Math.max(1,r*.12))
    stroke(white,x-r+2,y+h-1,x-2,y+h-2)
    star(x-r*.5,y+h*.27,round(r*.45))
  }

  function satchel(x:number,y:number){
    poly(ink,x-20,y-12,x+16,y-16,x+22,y+10,x+12,y+15,x-16,y+17)
    poly('#833932',x-18,y-10,x+15,y-14,x+19,y+10,x-14,y+15)
    poly('#bc5833',x-17,y-5,x+14,y-10,x+17,y+8,x-13,y+12)
    poly('#e9984b',x-11,y+10,x-10,y+6,x+14,y+4,x+14,y+8)
    poly('#542032',x-20,y-10,x+16,y-15,x+17,y-2,x-3,y+6,x-17,y+2)
    poly('#d77437',x-18,y-11,x+15,y-14,x+16,y-4,x-2,y+3,x-16,y)
    stroke('#ffbd62',x-16,y-10,x+14,y-13,2)
    for(let i=-12;i<16;i+=4)dot(gold,x+i,y-3-i*.2,2)
    dot(ink,x-5,y-6,9,15)
    dot('#a04422',x-4,y-5,7,13)
    dot(gold,x-5,y-1,9,6)
    dot('#692c22',x-4,y,7,4)
    dot(white,x-4,y-1,3)
    dot(apricot,x-1,y,2,3)
  }

  function cog(x:number,y:number,r:number){
    const dark='#47213a'
    for(let k=0;k<12;k++){
      const a=k*PI/6
      const tip=(r:number,s:number)=>[x+r*cos(a)-s*sin(a),y+r*sin(a)+s*cos(a)]
      poly(dark,...tip(r-3,-6),...tip(r+6,-5),...tip(r+6,5),...tip(r-3,6))
      poly('#c47732',...tip(r-3,-4),...tip(r+4,-4),...tip(r+4,3),...tip(r-3,4))
      const [u,v]=tip(r+4,-4),[m,n]=tip(r+4,3)
      stroke(gold,u,v,m,n)
    }
    const rings=[dark,'#f9b74e','#c67631','#d79438','#ffdf77','#713b2b',dark,'#944e29','#d68034','#ffde76']
    rings.forEach((c,i)=>arc(c,x,y,r-i,r-i,0,PI*2,2))
    for(let i=0;i<6;i++){
      const a=i*PI/3
      stroke(dark,x-3,y-3,x+(r-9)*cos(a)-3,y+(r-9)*sin(a)-3,7)
      stroke('#c07132',x-2,y-2,x+(r-9)*cos(a)-2,y+(r-9)*sin(a)-2,4)
      stroke(gold,x-2,y-2,x+(r-9)*cos(a)-2,y+(r-9)*sin(a)-2)
    }
    disc(ink,x,y,10);disc('#e79a3a',x,y,8);disc(gold,x-1,y-2,6);disc('#612732',x,y,4)
    star(x-4,y-6,6)
  }

  function leaf(x:number,y:number,dx:number,dy:number,c:string,h:string){
    const w=round(dy*.15),v=-round(dx*.15)
    poly(c,x,y,x+dx*.42-w,y+dy*.42-v,x+dx,y+dy,x+dx*.48+w,y+dy*.48+v)
    stroke(h,x,y,x+dx*.78,y+dy*.78)
  }
  function bloom(x:number,y:number,r:number,c:string){
    for(let i=0;i<5;i++){
      const a=i*PI*.4
      disc('#a14a55',x+r*cos(a),y+1+r*sin(a),r*.75)
      disc(c,x+r*cos(a),y+r*sin(a),r*.65)
      dot(white,x+r*cos(a),y-1+r*sin(a),2)
    }
    disc('#d67524',x,y,r*.58);disc(gold,x-1,y-1,r*.5)
  }
  function vine(x:number,y:number,u:number,v:number){
    for(let i=0;i<=100;i++){
      const t=i*.01
      const a=x+t*(u-x),b=y+t*(v-y)+sin(2.4*PI*t)*9
      disc('#152c38',a,b,3)
      disc('#317945',a,b-1,2)
      dot('#96d060',a,b-2,2)
      if(i%18===4)leaf(a,b,(i%36===4?-1:1)*12,-14,'#21854f','#85e963')
      if(i%31===3)bloom(a,b-3,4,'#ffa0bb')
    }
  }
  function ripples(x:number,y:number,r:number){
    for(let i=0;i<20;i++){
      const a=rand()*2*PI, d=r*(.45+rand()*.65)
      arc(i%3===0?white:'#8ce6e6',x,y,d,d*.18,a,a+.1+rand()*.5)
    }
    for(let k=0;k<22;k++){
      const s=k%2?-1:1,h=rand()*26,w=r*(.28+rand()*.49)
      poly('#bffbf9',x+s*w,y-1,x+s*(w+6),y-h,x+s*(w+4),y-2)
      dot(white,x+s*(w+7),y-h-5,2,2)
    }
  }
  function trail(x:number,y:number,u:number,v:number,c:string){
    for(let i=0;i<=140;i++){
      const t=i/140,a=x+t*(u-x),b=y+t*(v-y)+sin(t*PI*2)*22
      if(i%5!==1)dot(c+'aa',a,b,2)
      const wave=(rand()-.5)*25
      if(i%2===0)dot(c,a+wave*.35,b+wave,rand()<.3?2:1,2)
      if(i%31===4)star(a,b,3+rand()*2,c)
    }
  }
  // Outer flight feathers extend beyond the normal in-game silhouette.
  function pinion(x:number,y:number,d:number,h:number){
    const tones=index===3?['#214062','#347fa0','#73dada','#deffff']:
      index===8?['#6d192b','#ce383c','#ff845a','#fff2c7']:
      ['#72303a','#be6532','#ffb749','#fff8d2']
    for(let i=5;i>=0;i--){
      const ax=x+d*(33+i),ay=y+4+i*4
      const bx=x+d*[108,119,116,110,101,87][i],by=y+h+[0,11,23,37,49,60][i]
      const mx=round(ax*.47+bx*.53),my=round(ay*.46+by*.54)+[9,11,10,9,7,5][i]
      poly(ink,ax,ay-3,mx,my-6,bx,by,bx-d*4,by+9,mx,my+10,ax,ay+9)
      poly(tones[0],ax,ay-2,mx,my-4,bx-d*2,by+2,bx-d*5,by+8,mx,my+8,ax,ay+8)
      poly(tones[1],ax,ay-1,mx,my-4,bx-d*2,by+2,bx-d*7,by+7,mx,my+6,ax,ay+6)
      poly(tones[2],ax,ay,mx,my-3,bx-d*3,by+2,mx,my+3,ax,ay+4)
      stroke(tones[3],mx,my-3,bx-d*3,by+2)
      stroke(tones[3],mx,my-2,bx-d*8,by+4)
      stroke(tones[0],bx-d*14,by+9,bx-d*19,by+4)
      stroke(tones[2],bx-d*12,by+8,bx-d*17,by+4)
      stroke(tones[3],bx-d*8,by+6,bx-d*4,by+4)
      dot(tones[3],bx-d*11,by+5,2)
      const bandX=round(mx*.65+bx*.35),bandY=round(my*.65+by*.35)
      stroke(tones[0],bandX,bandY-2,bandX-6*d,bandY+4,2)
      stroke(tones[2],bandX+2*d,bandY-1,bandX-3*d,bandY+4)
      dot(tones[3],mx,my+2,3)
    }
  }
  function feather(x:number,y:number,s:number){
    poly('#833426',x,y,x+s*6,y-9,x+s*13,y-12,x+s*16,y-18,x+s*16,y-12,x+s*12,y-5,x+s*9,y-6,x+s*9,y-3)
    poly(index===8?'#ef5d46':'#ffe6b4',x,y,x+s*6,y-8,x+s*13,y-11,x+s*15,y-15,x+s*13,y-8,x+s*7,y-6,x+s*8,y-4)
    stroke(white,x-s*4,y+1,x+s*8,y-6)
    stroke(white,x+s*7,y-5,x+s*13,y-11)
  }
  function clump(x:number,y:number,n:number){
    const tones=index===7||index===8||index===10?['#391835','#844434','#d35c2e','#ffbd4d']:
      index>10&&index!==13?['#17162f','#202f5d','#4065a0','#b1e5ef']:
      index===6?['#1d1b3d','#29404b','#456c62','#9ce78c']:['#142636','#216045','#399456','#c7e973']
    disc(tones[0],x,y,n,n*.25)
    for(let i=0;i<11;i++){
      const u=x+(rand()-.5)*n*1.35
      const dx=(rand()-.5)*n*2.7
      const dy=-n*(.5+rand()*1.3)
      leaf(u,y,dx,dy,tones[1],tones[2])
      if(i%3===0)leaf(u,y,dx*.85,dy*.75,tones[2],tones[3])
    }
  }
  function ashes(x:number,y:number,count:number){
    for(let k=0;k<count;k++){
      const u=x+(rand()-.5)*180,v=y-rand()*97
      const length=2+rand()*5
      if(k%3===0)halo(u,v,10,apricot,.28)
      stroke('#ff5629',u-1,v+2,u+length,v-length)
      dot(gold,u+length*.6,v-length*.6,2,2)
    }
  }
  function letter(x:number,y:number){
    poly('#502334',x-24,y-8,x+13,y-18,x+23,y+9,x-16,y+17)
    poly('#c38c5b',x-22,y-7,x+12,y-16,x+21,y+8,x-15,y+15)
    poly('#ffedac',x-21,y-7,x+12,y-16,x+1,y+1)
    stroke('#805032',x-22,y-7,x+1,y+2)
    stroke('#805032',x+1,y+2,x+13,y-16)
    stroke('#ffedac',x-14,y+13,x-4,y)
    stroke('#ffedac',x+18,y+6,x+4,y-4)
    disc(ink,x,y,5);disc('#a42034',x,y,4);disc('#fe6045',x-1,y-2,2)
    dot(gold,x-2,y-2,2)
  }
  function haloRing(x:number,y:number,r:number,c:string){
    for(let k=0;k<8;k++){
      const a=k*PI/4
      arc(c+'9f',x,y,r,r,a+.04,a+PI/4-.04)
      arc(c+'73',x,y,r+3,r+3,a+.12,a+PI/4-.12)
      const u=x+cos(a)*r,v=y+sin(a)*r
      star(u,v,4,c)
    }
  }
  switch(index){
    case 0:
      pinion(315,65,-1,-42)
      pinion(315,67,1,-29)
      actor(3,315,144,3.05,5,11)
      feather(178,81,1)
      feather(411,104,-1)
      star(278,48,4)
      poly(ink,293,121,273,120,252,131,244,129,250,134,247,139,273,125,294,126)
      poly('#ea3e32',293,122,273,121,252,132,248,131,252,134,250,136,273,124,293,125)
      stroke('#ff9b59',251,133,273,121)
      cord(302,106,291,124)
      cord(309,109,292,124)
      bell(290,126,13)
      break
    case 1:
      clump(398,132,13)
      actor(5,387,129,2.52,6,12)
      actor(0,257,151,2.92,5,6)
      clump(213,161,13)
      clump(338,155,8)
      star(365,84,6,aqua)
      break
    case 2:
      actor(2,117,115,1.28,2,4,false,'walk')
      actor(2,194,95,1.58,2,11,false,'walk')
      actor(2,339,150,2.92,2,7,false,'walk')
      ripples(318,141,85)
      ripples(191,97,30)
      for(let i=0;i<8;i++){
        const x=388+rand()*57,y=155+rand()*22
        const tip=y-34-rand()*32
        stroke('#77a747',x,y,x-5,tip)
        stroke('#623631',x-7,tip-12,x-5,tip,4)
        stroke('#c28446',x-7,tip-12,x-5,tip,2)
        leaf(x,y,-14,tip-y+9,'#276d56','#97c248')
      }
      break
    case 3:
      pinion(318,59,-1,-47)
      pinion(318,59,1,-47)
      actor(3,318,150,2.77,3,7,true)
      feather(161,109,1)
      feather(432,80,-1)
      shade(213,145,22)
      bell(213,120,14)
      break
    case 4:
      trail(86,85,396,47,gold)
      actor(2,207,96,1.55,2,11,false,'walk')
      actor(1,333,149,2.77,6,3)
      for(const x of [198,228,262,357,384,420]){
        clump(x,159,12+rand()*8)
        for(let i=0;i<5;i++){
          const a=x+rand()*25-12,b=140+rand()*19
          stroke('#519052',a,b,x,160)
          bloom(a,b,2+rand()*4,i%2?'#ff88ae':'#fffbbc')
        }
      }
      break
    case 5:
      actor(4,207,103,1.66,2,4)
      actor(5,345,136,2.64,6,6)
      cog(268,129,32)
      vine(222,144,329,139)
      clump(233,162,15)
      clump(296,166,19)
      clump(358,148,8)
      break
    case 6:
      vine(155,102,238,93)
      vine(235,95,399,48)
      vine(397,48,481,83)
      clump(200,158,24)
      actor(1,312,154,2.52,5,13,true)
      vine(210,151,396,134)
      clump(384,153,23)
      for(let i=0;i<12;i++)bloom(378+rand()*32,121+rand()*27,3+rand()*3,'#ffb3cf')
      halo(278,57,20,'#ffc28a',.4)
      halo(324,50,21,'#ffaf72',.35)
      break
    case 7:
      actor(5,414,109,1.83,6,6)
      actor(0,271,140,2.95,6,13,false,'walk')
      for(let i=0;i<42;i++){
        const s=i%2?1:-1
        const x=275+s*(62+rand()*120), y=rand()*100+42
        stroke('#ffd16d',x,y,x+2+rand()*6,y-2)
      }
      break
    case 8:
      pinion(301,66,-1,-44)
      pinion(301,68,1,-29)
      feather(431,121,-1)
      feather(197,129,1)
      trail(454,89,304,118,'#ffac69')
      actor(3,301,150,2.76,6,11,true)
      cord(291,111,307,127);cord(326,111,321,121)
      satchel(315,138)
      break
    case 9:
      actor(1,159,139,1.71,2,1)
      actor(5,334,137,2.96,5,4)
      poly(ink,195,100,269,100,280,112,256,123,254,134,270,141,269,148,210,148,212,139,227,135,228,123)
      poly('#4b475d',200,102,267,102,276,111,252,122,251,136,265,143,214,143,230,136,231,121)
      poly('#9292a4',199,102,267,102,267,109,213,109)
      stroke('#f6cb90',204,102,266,102)
      stroke('#1f2039',216,111,265,111,2)
      bell(244,81,12)
      star(224,102,4)
      stroke('#977884',230,124,251,124)
      stroke('#30203a',233,137,252,137,2)
      poly('#6c6574',230,119,237,126,236,137,231,141)
      poly('#342334',250,117,245,126,246,134,250,138)
      stroke('#b28277',217,142,255,142)
      stroke('#d8a486',218,142,230,142)
      dot('#3d314a',250,104,4,3)
      clump(194,157,12)
      clump(271,154,8)
      break
    case 10:
      halo(326,90,116,'#ff5823',.48)
      ashes(364,119,42)
      actor(0,320,145,3.04,6,5,true)
      bell(233,115,16)
      halo(354,79,63,'#ff6727',.23)
      star(389,62,7)
      break
    case 11:
      actor(4,189,90,1.27,3,1)
      actor(4,428,102,1.38,6,7)
      haloRing(311,71,61,'#bfacff')
      actor(4,311,137,2.84,5,13)
      trail(136,114,416,46,'#ffbbff')
      break
    case 12:
      trail(180,74,398,41,aqua)
      actor(5,326,132,2.58,4,2)
      for(let i=0;i<4;i++){
        const x=213+i*57,y=117+sin(i*1.2)*12
        arc('#59b8fc',x,y+15,19,4,0,PI*2)
        arc(aqua,x,y+14,16,3,0,PI*2)
        bell(x,y,11)
        star(x,y-16,4,aqua)
      }
      break
    case 13:
      actor(0,365,145,2.74,6,5)
      actor(3,245,119,2.19,3,11)
      letter(266,139)
      bell(291,129,11)
      clump(400,157,17)
      feather(193,124,1)
      break
    case 14:
      actor(4,230,101,1.76,3,11)
      actor(3,337,131,2.67,2,5)
      trail(163,94,439,33,aqua)
      for(let i=0;i<80;i++){
        const x=rand()*400,y=rand()*170
        stroke('#f4fbff99',x,y,x+rand()*6,y-1)
      }
      break
    case 15:
      halo(313,81,134,'#b760fa',.39)
      haloRing(315,75,66,'#ffbdee')
      haloRing(315,75,78,'#b469ff')
      for(const s of [-1,1]){
        for(let i=0;i<3;i++){
          const x=315+s*(72+i*7),y=84+i*4
          const tip=x+s*(21+11*i),ty=y+60-6*i
          for(let k=0;k<=60;k++){
            const t=k/60
            const u=x+t*(tip-x)+s*sin(t*PI*2-i*.6)*6
            const v=y+t*(ty-y)
            const w=round(6*(1-t)+1+2*sin(PI*t*2))
            dot('#261442',u-w,v,2*w+1)
            dot('#7430ad',u-w+1,v,2*w-1)
            dot('#d371ef',u-w+1,v,Math.max(1,w-1))
            dot('#ffcefc',u-w+1,v)
            if(k%6===1)dot('#85ffff',u,v)
            if(k===60){
              disc('#271b43',u,v,4,6)
              disc('#863ed3',u,v,3,5)
              disc('#52bde9',u,v,2,3)
              star(u,v,4,'#ffbafa')
            }
          }
        }
      }
      actor(4,315,153,3.10,4,14,true)
      cord(315,99,315,121)
      bell(315,124,13)
      star(315,22,10,'#ffcfff')
      break
  }
  // Loose leaves on the near plane cut across the camera at different depths.
  if([0,1,4,6,7,8,13].includes(index)){
    const autumn=index===7||index===8
    for(let i=0;i<17;i++){
      const x=rand()*480,y=rand()*146
      if(x>210&&x<408&&y<120)continue
      const c=autumn?'#eb642f':index===1?'#8eb838':'#f18eaf'
      const h=autumn?gold:index===1?'#d8f16d':'#fff6db'
      leaf(x,y,5+rand()*10,rand()*15-8,c,h)
    }
  }
  return scene
}
