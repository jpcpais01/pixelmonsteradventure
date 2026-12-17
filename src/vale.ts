// Dawn over Willow Vale. All scenery is rasterized at native pixel scale.
// Retain the depth planes, then composite only visible scanlines each frame.
type Surface=OffscreenCanvas|HTMLCanvasElement
type Paint=OffscreenCanvasRenderingContext2D|CanvasRenderingContext2D
const W=960,H=480,sea=284
const {round:rn,sin,cos,abs,min,max,sqrt}=Math
function context(canvas:Surface){
  const c=canvas.getContext('2d') as Paint
  c.imageSmoothingEnabled=false
  return c
}
export function landscape(target:Surface){
  let seed=127703
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const jitter=(v:number)=>rn((rand()*2-1)*v)
  let p=context(target)
  function plane(){
    const layer=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(W,H):document.createElement('canvas')
    layer.width=W;layer.height=H
    p=context(layer)
    return layer
  }
  function bar(c:string,x:number,y:number,w=1,h=1){
    p.fillStyle=c;p.fillRect(rn(x),rn(y),rn(w),rn(h))
  }
  function dot(c:string,x:number,y:number,r:number,h=r){
    for(let i=-Math.floor(h);i<=h;i++){
      const n=rn(r*sqrt(1-i*i/(h+.25)**2))
      bar(c,x-n,y+i,n*2+1)
    }
  }
  function line(c:string,x:number,y:number,u:number,v:number,w=1){
    const steps=max(abs(u-x),abs(v-y),1)
    for(let i=0;i<=steps;i++)bar(c,x+(u-x)*i/steps,y+(v-y)*i/steps,w,w)
  }
  function fade(y:number,h:number,...colors:string[]){
    const g=p.createLinearGradient(0,y,0,y+h)
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
    p.fillStyle=g;p.fillRect(0,y,W,h)
  }
  function light(x:number,y:number,r:number,c:string){
    const g=p.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00')
    p.fillStyle=g;p.fillRect(x-r,y-r,2*r,2*r)
  }
  const sky=plane()
  fade(0,260,'#101937','#234074','#60619c','#c17da1','#ffbc88','#ffe5a3')
  light(600,191,209,'#ffb35a9a')
  light(600,191,89,'#ffdf78af')
  for(let i=0;i<230;i++)bar(i%3?'#ffeac573':'#fffae8',rand()*W,rand()*136)
  dot('#ffdf8c',600,191,27);dot('#fffad0',600,191,25)
  const clouds=plane()
  // Backlit banks of cumulus. Each silhouette is drawn before its shadow.
  function bank(x:number,y:number,w:number,h:number){
    const lobes=Array.from({length:48},()=>{
      const k=rand()*2-1,r=(1-k*k)*h*(.15+rand()*.45)
      return [x+k*w,y-r*.7+jitter(3),r*1.6+4,r+2]
    })
    for(const [i,c] of ['#ffdc9c','#ffad85','#d67b87','#95628d','#525185'].entries()){
      for(const [u,v,r,t] of lobes){
        if(t<i*2)continue
        const n=(u<600?-1:1)*i
        dot(c,u+n,v+i*(i+1)*.52,r,t)
      }
    }
    for(let i=0;i<55;i++)bar(i%2?'#ffd595':'#ffa57d',x+jitter(w*1.3),y+jitter(h*.29),1+rand()*22)
  }
  bank(143,147,197,72);bank(824,137,156,62)
  bank(190,195,268,18);bank(856,183,179,22)
  for(let i=0;i<180;i++){
    const x=rand()*W,y=137+jitter(31)
    if(x<245||x>783)dot('#ce779335',x,y,rand()*21,rand()*7)
  }
  for(let i=0;i<110;i++)bar('#fff4bb94',jitter(420)+490,194+jitter(22),rand()*56)
  const hills=plane()
  function ridge(y:number,a:number,k:number,c:string,sun:string,snow:string){
    const profile:number[]=[]
    let noise=0
    for(let x=0;x<W;x++){
      noise=noise*.91+jitter(1)
      const dx=x-495
      profile.push(rn(y-a*(.56*abs(sin(x*.014+k))+.24*sin(x*.046+k*3)+.2*sin(x*.078-k))-.1*abs(dx)+noise+max(0,32-abs(x-600))*.83))
    }
    for(let x=0;x<W;x++)bar(c,x,profile[x],1,sea-profile[x])
    for(let x=0;x<W;x++){
      const sign=x<600?1:-1,h=profile[x]
      const slope=(profile[min(W-1,x+6)]-profile[max(0,x-6)])*sign
      const amount=max(0,y-h-a*.31)
      const length=rn(max(0,amount*(.54+.18*sin(x*.24)+.05*sin(x))+jitter(2)))
      for(let j=0;j<length;j++){
        const u=x+sign*rn(j*.64+sin(j*.22)*2)
        if(h+j<profile[u])continue
        if(j<length*.26||slope>0)bar(slope>3&&j<length*.6?snow:sun,u,h+j,2)
      }
    }
  }
  ridge(236,53,1.8,'#997ca0','#e39a98','#fff1bc')
  ridge(254,39,3.8,'#685e8a','#ad7896','#ffb18e')
  fade(188,96,'#ffa68300','#ffb6899c')
  ridge(278,37,.4,'#434f78','#716286','#d18e96')
  fade(240,44,'#ffd9a100','#f7a794b8')
  function pine(c:string,x:number,y:number,h:number){
    bar(c,x,y-h,1,h)
    for(let j=2;j<h;j+=2){
      const w=j*.16+rand()*1.3
      bar(c,x-w,y-h+j,1+2*w,2)
    }
  }
  for(let x=0;x<W;x+=2){
    const y=rn(280-abs(480-x)*.083-13*sin(x*.029))
    bar('#344a6a',x,y,2,sea-y)
    pine('#344a6a',x,y+2,4+rand()*8)
  }
  fade(254,30,'#f3a58a00','#ffc99273')
  light(600,198,122,'#ffb16177')
  const citadel=plane()
  const pennants:number[][]=[]
  function tower(x:number,y:number,w:number,h:number,spire:number,flag=false){
    const u=x-w/2,v=y-h
    bar('#393653',u-1,v,w+2,h)
    bar('#745872',u,v,w,h)
    bar('#b5756c',u,v,w*.48,h)
    bar('#ffc281',u,v,w*.19,h)
    bar('#463c5d',u+w*.81,v,w*.19,h)
    for(let i=0;i<h*.4;i++)bar('#563b554f',u+rand()*(w-2),v+rand()*h,2)
    for(let i=5;i<h-4;i+=12){
      bar('#4c415e',u-1,v+i-3,w+2,2)
      bar('#f7aa6f',u-1,v+i-3,w*.65)
      for(let j=2;j<w-1;j+=4){
        bar('#362d50',u+j,v+i,2,5)
        if(rand()<.7)bar('#ffe69b',u+j,v+i+1,1,3)
      }
    }
    for(let j=0;j<=spire;j++){
      const r=rn(1+(w/2+2)*(j/spire)**1.35)
      bar('#292f53',x-r,v-spire+j,2*r+1)
      bar('#53628a',x-r,v-spire+j,r)
      bar(j%4?'#ed936f':'#ffdc97',x-r,v-spire+j,1+rn(r*.21))
    }
    bar('#ffc276',x,v-spire-5,1,6)
    if(flag){
      bar('#3c3352',x,v-spire-15,1,15)
      pennants.push([x,v-spire-14])
      dot('#fff8bf',x,v-spire-15,1)
    }
  }
  for(const [x,y,w,h,t] of [[785,212,15,62,28],[711,219,13,57,25],[750,208,23,87,43],[769,211,18,57,27],[734,213,16,63,29],[750,218,35,43,19],[713,221,24,32,14],[803,219,12,38,25],[692,224,10,35,19],[725,220,12,39,24],[775,219,12,50,21],[751,223,13,32,13]])
    tower(x,y,w,h,t,x===750&&h>60||x===711)
  // Vertical fluted basalt, catching warm light on the left.
  for(let x=649;x<W;){
    const y=rn(205+max(0,700-x)*.9+max(0,x-780)*.43+3*sin(x*.16)+jitter(3))
    const w=2+rn(rand()*9)
    bar('#303754',x,y,w,sea-y)
    bar('#5d4c68',x,y,w*.74,(sea-y)*(.4+rand()*.6))
    bar('#c27970',x,y,2,rand()*34)
    for(let j=0;j<4;j++)dot(['#364258','#315c64','#62806b','#edac60'][j],x,y-j*2,9-j,5-j)
    x+=w
  }
  const forest=plane()
  function crown(x:number,y:number,r:number,colors:string[]){
    for(let j=0;j<4;j++){
      const n=r*(1-j*.09),u=x+(x<480?1:-1)*r*j*.18,v=y-r*j*.22
      if(j<3)dot(colors[j],u,v,n,n*.56)
      for(let i=0;i<24;i++){
        const a=rand()*6.283,t=rand()*.45+.59
        dot(colors[j],u+n*t*cos(a),v+n*.62*t*sin(a),1+rand()*n*(j===3?.16:.3),1+rand()*n*(j===3?.09:.18))
      }
    }
  }
  function house(x:number,y:number,w:number){
    const h=w*.51
    bar('#383553',x,y-h,w,h)
    bar('#c67d6a',x+w*.64,y-h,w*.36,h)
    for(let i=2;i<w-1;i+=4)bar(rand()<.6?'#ffe292':'#241f40',x+i,y-h+2,2,3)
    const roof=rand()<.55?'#9d4552':'#375171'
    for(let i=0;i<h;i++){
      bar(roof,x+i*.59-2,y-h-i,w+4-i*1.18)
      bar('#ff9460',x+w-i*.59,y-h-i,2)
    }
    bar('#383553',x+w*.3,y-h*2,2,h*.6)
    bar('#ffc372',x+h*.59-2,y-h*2,w+4-h*1.18)
  }
  for(let row=0;row<3;row++){
    for(let x=0;x<W;x+=6){
      const y=rn(252+row*16+20*sin(x*.013+row*.71)-abs(480-x)*.087+row*4)
      if(x>350+row*31&&x<648+row*18||y>sea+6)continue
      bar('#193651',x,y,7,sea+8-y)
      if(row===1&&rand()<.42)house(x,y,12+rand()*13)
      else if(rand()<.22)pine('#1c374b',x,y,9+rand()*20)
      else crown(x,y,6+rand()*6,['#202e49','#285366','#38706a','#be914e'])
    }
  }
  // Arched aqueduct with individually laid capstones.
  for(let x=330;x<722;x++){
    const d=(x-330)%44-22
    const base=rn(260+abs(x-525)*.025)
    const h=abs(d)>18?36:24-sqrt(19*19-d*d)
    bar('#393352',x,base,1,h)
    bar('#ba7666',x,base,1,2)
    bar('#f9b679',x,base,1)
    if(h<36)bar('#945c60',x,base+h-2,1,2)
    if(x%7===0)bar('#463851',x,base-3,1,4)
    if((x-330)%44===0){bar('#372a40',x,base-8,2,9);dot('#ffdb80',x+1,base-8,1)}
  }
  fade(285,8,'#f7947a00','#ffad83a1')
  const front=plane()

  // Split rock promontory with a broken turf edge.
  const rock=['#101e32','#1c2943','#38334d','#73505a','#b57256']
  for(let x=0;x<W;){
    const y=rn(x<342?352+max(0,x-309)*.53+sin(x*.07)*2+jitter(2):min(478,506-max(0,x-590)*.33+jitter(7)))
    const w=3+rn(rand()*17)
    for(let i=0;i<5;i++)bar(rock[i],x,y,w*(1-i*.15),(H-y)*[1,.74,.36,.19,.04][i])
    x+=w
  }
  const leaf=['#091e2b','#113545','#165650','#779447']
  const amber=['#392337','#7b3643','#bd4d3e','#fb9c48']
  for(const direction of [1,-1]){
    const x=direction===1?101:866
    for(let i=0;i<14;i++){
      const a=x+jitter(88)
      pine('#11283b',a,406,105+rand()*117)
      crown(a,336+jitter(31),30,leaf)
    }
    for(let i=0;i<94;i++){
      const y=330+rand()*171,u=x+direction*(y-330)*1.57+jitter(72)
      if(u>177&&u<363&&y<393)continue
      crown(u,y,8+rand()*19,rand()<.19?amber:leaf)
    }
    // Arching branches frame the open valley on both sides.
    for(let j=0;j<185;j++){
      const u=x+direction*(13*sin(j*.018)-16)
      bar('#10162a',u-17,140+j,51)
      bar('#312337',u+(direction<0?-17:22),140+j,12)
      bar('#83403d',u+(direction<0?-17:31),140+j,3)
    }
    for(let j=0;j<20;j++){
      const a=x+direction*j*8,y=rn(196-38*sqrt(j+1))
      line('#15172b',a,y,a+direction*15,y-49/sqrt(j+2),max(2,34-j*2))
      if(j%3===0){
        line('#191b32',a,y,a+direction*46,y-17,4)
        crown(a+direction*46,y-17,16,leaf)
      }
      for(let i=0;i<4;i++)crown(a+jitter(42),y-36+jitter(40),14+rand()*24,rand()<.24?amber:leaf)
    }
    // Follow the inside of the fork with a tapering rim of warm bark.
    for(let j=0;j<80;j++){
      const u=x+direction*(13*sin(j*.018)-16)+(direction<0?-17:34)
      const reach=rn((direction===1?36:4)*max(0,1-j/77)**2)
      const edge=u+direction*reach
      bar('#221c32',u,140+j,direction*reach)
      bar('#562e42',edge,140+j,-direction*(4+sin(.12*j)*3))
      bar('#e57543',edge,140+j,-direction*(1+sin(.08*j)))
      if(j%15<11)bar('#422237',edge-direction*(12+sin(j*.15)*3),140+j,2)
    }

  }
  for(let i=0;i<180;i++){
    const x=i%2?rand()*198:803+rand()*157
    const y=rand()*120+290
    if(x<167||y>355||x>817)crown(x,y,10+rand()*19,rand()<.19?amber:leaf)
  }
  for(let i=0;i<58;i++){
    const x=rand()*W,y=rand()*54
    if(x<231||x>801)crown(x,y,11+rand()*21,leaf)
  }
  for(let i=0;i<940;i++){
    const x=rand()*344,y=351+max(0,x-309)*.56+jitter(5)
    line(['#497248','#bc923d','#ffc765','#1c4041'][i%4],x,y,x+jitter(3),y-rand()*7)
    if(i%11===0)dot(i%22?'#ffaf55':'#fce2b3',x,y-6,1)
  }
  for(let j=0;j<330;j++){
    const x=rand()*340,y=356+max(0,x-309)*.56+rand()*54
    bar('#1419347a',x,y,rand()*18,3)
    if(j%4===0)dot('#142e38',x,y,rand()*9,rand()*5)
  }
  for(let j=0;j<68;j++)crown(rand()*369,399+rand()*83,9+rand()*14,leaf)
  fade(350,130,'#060f2300','#060e21dd')
  const output=context(target)
  const valley=plane(),view=p
  const waves=Array.from({length:460},()=>[rand()*W,rand(),rand()*6.28,rand()*22])
  const sparks=Array.from({length:94},()=>[rand()*W,rand()*H,rand()*6.28,rand()])
  const river=plane()
  fade(sea,196,'#ffc586','#b57180','#575884','#2c4969','#15233d')
  light(600,sea+24,120,'#ffe79274')
  target.width=W;target.height=H
  output.imageSmoothingEnabled=false
  // The repeated column sits under the framing foliage on ultrawide screens.
  function layer(plane:Surface,x:number,y:number){
    if(x>0)p.drawImage(plane,0,0,1,H,0,y,x,H)
    if(x<0)p.drawImage(plane,W-1,0,1,H,W+x,y,-x,H)
    if(y>0)p.drawImage(plane,0,0,W,1,x,0,W,y)
    p.drawImage(plane,x,y)
  }
  return (t:number)=>{
    p=view
    const pan=sin(t*.19),rise=sin(t*.26)
    p.drawImage(sky,0,0)
    layer(clouds,rn(19*sin(t*.06)),0)
    layer(hills,rn(pan*3),0)
    layer(citadel,rn(pan*6),rn(rise))
    for(const [x,y] of pennants){
      for(let j=1;j<=20;j++){
        const fold=sin(j*.36+t*4+x)*min(1,j/6)
        const u=x-j+rn(pan*6),v=y+rn(rise)+2*fold
        bar(fold>0?'#b6343e':'#e5482d',u,v,1,6-j*.2)
        bar(fold>0?'#f16a33':'#ffb965',u,v)
      }
    }
    layer(forest,rn(pan*9),rn(rise))
    p=output
    p.drawImage(valley,0,0)
    p.drawImage(river,0,0)
    // Reflections sample the completed scene above the waterline.
    p.globalAlpha=.38
    for(let i=0;i<H-sea;i+=2){
      const dx=rn(sin(i*1.6+t*2)*(1+i/21))
      p.drawImage(valley,0,sea-2-rn(i*.69),W,2,dx,sea+i,W,2)
    }
    p.globalAlpha=1
    for(const [x,h,f,w] of waves){
      const y=sea+192*h,a=sin(f+t*2+h*8)
      if(a<0)continue
      const u=x+6*sin(f+t*.73)
      bar(abs(u-600)<20+h*60?'#fff5bfc9':'#ffeebc52',u,y,w*a*(h+.2))
    }
    for(let i=0;i<7;i++){
      const x=rn((t*14+310)%1220-i*10+4*sin(i*7)),y=rn(194+9*sin(i*3)+sin(t*1.3+i)*3+i)
      const f=rn(2*sin(t*7+i*2))
      line('#423552',x-3,y-f,x,y);line('#423552',x,y,x+3,y-f)
    }
    const u=rn(pan*16),v=rn(rise*3)
    layer(front,u,v)
    if(v<0)bar("#060e21",0,H+v,W,-v)
    p.save();p.translate(246+u,347+v)
    travelers(p,t)
    p.restore()
    for(const [x,y,a,z] of sparks){
      const f=sin(t*1.52+a)
      if(f<=0||y<130)continue
      const u=x+19*sin(t*.57+a)+pan*z*21,v=y+14*cos(t*.46+a)
      p.globalAlpha=f
      if(z>.65)light(u,v,7,'#ff9b315a')
      bar(z>.5?'#ffde73':'#fff4c4',u,v,z>.65?2:1,1)
    }
    for(let i=0;i<14;i++){
      const a=t*(.65+i*.023)+i*4.8
      const y=(a*31)%540-20,x=(229*i+a*48+13*sin(a))%1010-30
      p.globalAlpha=.84;bar('#f6974d',x,y,3+3*cos(a*3),2)
      bar('#ffe594',x+1,y-1,2*cos(a*3))
    }
    p.globalAlpha=1
  }
}


// Two silhouettes on the cliff, lit from the right. Cape, scarf, ears and
// tail share the same wind cycle, with a delay towards the fabric tips.
function travelers(p:Paint,t:number){
  function shape(c:string,...points:number[]){
    p.fillStyle=c
    const ys=points.filter((_,i)=>i%2)
    for(let y=min(...ys);y<max(...ys);y++){
      const cuts:number[]=[]
      for(let j=0,i=points.length-2;j<points.length;i=j,j+=2){
        const x=points[i],v=points[i+1],w=points[j+1]
        if((v>y)!==(w>y))cuts.push(rn(x+(points[j]-x)*(y-v)/(w-v)))
      }
      cuts.sort((a,b)=>a-b)
      for(let k=0;k<cuts.length;k+=2)p.fillRect(cuts[k],y,cuts[k+1]-cuts[k],1)
    }
  }
  const ink='#121628',gold='#ffd880',rust='#a43e2d',red='#da4729'
  shape('#100f20a5',-40,2,-9,-3,64,-2,34,4,-33,5)
  for(const s of [-1,1]){
    p.save();p.scale(s,1)
    shape(ink,-2,-37,12,-32,12,-18,15,-5,19,-2,19,1,6,1,4,-16,-2,-27)
    shape('#383451',1,-31,10,-32,9,-20,5,-19)
    shape('#664451',5,-18,13,-20,12,-13,15,-4,9,-6)
    shape('#c07a48',5,-18,13,-20,13,-17,6,-16)
    shape('#393347',8,-14,12,-13,14,-5,10,-4)
    shape('#805043',8,-4,16,-4,18,-2,7,-2)
    if(s===1)shape(gold,12,-18,15,-6,16,-4,14,-5)
    p.restore()
  }
  const breath=rn(sin(2.2*t)*.6)
  p.save();p.translate(0,breath)
  shape(ink,-10,-61,8,-61,17,-56,19,-39,21,-34,19,-28,14,-28,12,-38,11,-29,-12,-29,-19,-44,-16,-55)
  shape('#704645',8,-58,16,-55,19,-41,15,-40,12,-50,7,-48)
  shape('#35334a',11,-56,15,-53,18,-45,14,-44)
  shape('#e18c4f',14,-56,17,-55,19,-47,17,-50)
  shape(gold,15,-56,17,-55,18,-51,16,-54)
  shape('#a45d37',14,-39,19,-41,19,-37,15,-36)
  shape('#553946',15,-35,19,-37,20,-32,16,-30)
  shape('#f6a05c',18,-42,20,-38,21,-32,19,-36)
  shape('#3b435d',-12,-56,9,-55,12,-34,8,-30,-7,-31)
  shape('#844535',-10,-38,12,-40,12,-36,-11,-34)
  shape('#da9850',4,-40,10,-41,10,-37,4,-36)
  // Windblown mantle, drawn one column at a time.
  for(let i=0;i<58;i++){
    const f=i/58,x=8-i,y=rn(-57+f*21-5*sin(f*3.4)+f*5*sin(3*t-f*6))
    const h=rn(5+21*sin(f*3.05)+7*sin(f*7-t)*f)
    p.fillStyle='#522038';p.fillRect(x,y,1,h+1)
    p.fillStyle=i<15?'#aa2930':'#b82f2e';p.fillRect(x,y,1,h*.67)
    p.fillStyle='#e65330';p.fillRect(x,y,1,1+rn(h*.26))
    p.fillStyle='#ff9841';p.fillRect(x,y,1,1)
    if(h>12){p.fillStyle='#b84e34';p.fillRect(x,y+h-3,1,1)}
  }
  // Leather strap and sheathed sword.
  shape(ink,-21,-21,9,-58,13,-55,-19,-18)
  shape('#835149',-19,-23,10,-56,11,-54,-19,-19)
  shape('#deb168',-19,-22,-17,-24,-16,-21,-19,-20)
  shape(ink,6,-58,17,-72,21,-69,10,-54)
  shape('#996149',9,-57,17,-70,19,-69,11,-56)
  shape(gold,15,-70,17,-73,21,-70,19,-67)
  shape('#a86844',3,-63,17,-53,15,-51,1,-61)
  shape(gold,3,-63,17,-54,16,-53,3,-61)
  // Hair and the folded scarf.
  shape('#eb8854',3,-77,11,-73,11,-68,12,-65,10,-64,9,-60,1,-61)
  shape(ink,9,-68,6,-63,5,-60,-5,-58,-13,-62,-10,-63,-16,-67,-12,-68,-15,-73,-10,-71,-10,-77,-6,-75,-2,-81,1,-78,9,-80,7,-77,14,-73,10,-73,13,-69,10,-70)
  shape('#3b3550',-12,-71,-7,-74,-7,-71,0,-78,7,-77,12,-73,4,-74,7,-70,0,-72,-5,-68,-6,-71)
  shape('#815064',-3,-77,2,-79,9,-78,12,-74,5,-76,3,-75)
  shape(gold,-1,-79,4,-80,9,-78,14,-73,6,-77)
  shape('#8e242e',-13,-62,0,-59,10,-63,11,-58,-1,-53,-13,-56)
  shape('#ff662c',-13,-62,-2,-60,10,-63,8,-60,-2,-57,-11,-59)
  shape(gold,5,-61,10,-63,11,-61,7,-60)
  for(let i=0;i<51;i++){
    const y=rn(-60-i*.15+sin(t*3-i*.14)*i*.12)
    p.fillStyle=red;p.fillRect(-10-i,y,1,4)
    p.fillStyle='#ffa749';p.fillRect(-10-i,y,1,1)
  }
  p.restore()
  p.save();p.translate(41,0)
  shape(ink,-12,1,-11,-12,-6,-25,-14,-30,-10,-31,-12,-44,-3,-37,4,-38,13,-46,11,-31,16,-30,9,-22,13,-2,10,1)
  shape(rust,-10,-1,-9,-14,-4,-24,-12,-30,-8,-32,-10,-40,-3,-35,6,-36,12,-43,9,-30,14,-29,7,-24,11,-3)
  shape('#ff8027',-9,-29,-5,-34,4,-36,11,-41,9,-29,14,-29,6,-24,10,-12,6,-15,1,-23)
  shape('#ffdd94',6,-35,13,-44,10,-33,12,-38)
  shape('#ffdc99',3,-23,10,-26,13,-29,10,-20,13,-21,9,-12,7,-17)
  shape('#ffad45',-8,-32,-10,-40,-3,-35,3,-33,-3,-32)
  shape('#49273c',-8,-34,-10,-39,-5,-34)
  const tip=rn(sin(t*2)*3)
  shape(ink,-11,-11,-3,-8,17,-12,27,-10+tip,37,-12+tip,29,-4,18,0,-9,1)
  shape('#ef5a1f',-10,-12,4,-10,11,-15,19,-14,29,-10+tip,19,-4,-8,-1)
  shape('#ffa02d',-7,-11,5,-13,12,-16,23,-14,32,-10+tip,18,-8,5,-9)
  shape('#ffe297',13,-16,23,-16,28,-13+tip,38,-14+tip,29,-7,16,-5,19,-10,13,-8,17,-13)
  shape('#fffdda',17,-17,23,-16,30,-13+tip,37,-14+tip,30,-11+tip,23,-14)
  p.restore()
}
