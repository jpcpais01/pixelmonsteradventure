import {townGate} from './adventure'
import {canvas,line,oval,random,rect,round,type Ctx} from './pixels'

// Each door has its own approach point on the south side of the counter.
export const starGate={x:135,y:-76,panel:'starGate',name:'Star Gate',icon:'celestial',color:'#b8d5ff'}
export const storefronts=[
  {x:11,y:-125,panel:'shop',name:'Willow Market',icon:'market',color:'#94d9ff'},
  {x:-80,y:-86,panel:'magic',name:'Magic Market',icon:'bolt',color:'#ddb1ff'},
  starGate,
  {x:-198,y:-124,panel:'inn',name:'Willow Inn',icon:'moon',color:'#ffcb7a'},
  townGate,
  {x:-354,y:-130,panel:'guild',name:'Guild Farm',icon:'leaf',color:'#9aec89'},
  {x:-446,y:224,panel:'journal',name:'Creature Library',icon:'book',color:'#91bdff'}
]
const {abs,min,max}=Math
// Clipped corners leave space for the raised flower beds. The west and
// east lanes open onto the existing roads beyond the gate lamps.
export function plaza(x:number,y:number){
  const u=abs(x-4),v=abs(y+9)
  const west=abs(x+368)
  return min(max(abs(x-starGate.x)-74,abs(y+94)-91,abs(x-starGate.x)+abs(y+94)-135),max(u-134,v-130,u+v-217),
    max(west-183,abs(y+9)-94,west+abs(y+9)-237),
    max(abs(x+446)-26,48-y,y-245),
    max(abs(x+138)-28,45-y,y-279),max(abs(x+315)-27,68-y,y-281),
    max(abs(x+190)-350,abs(y-263)-21),
    max(abs(x+247)-20,207-y,y-265),max(abs(x-132)-21,213-y,y-269),
    max(west-177,-y-148,y+21),
    max(abs(x+184)-88,abs(y+8)-116),
    max(-x-203,x+97,-y-40,y-19),max(x-158,92-x,-y-10,y-37),
    max(abs(x-11)-38,-y-117,y+54),max(abs(x+174)-22,-y-70,y))
}

export function townSquare(p:Ctx){
  const rng=random(6962)
  p.save()
  const tones=['#cda884','#d4b28e','#d6b693','#d0ae8d','#d5b48e','#dfbf98','#cdab8e']
  // Running bond sandstone with light upper bevels and narrow joints.
  for(let row=-15;row<=28;row++){
    const y=row*10
    for(let x=-549-round(rng()*18);x<173;){
      const w=14+round(rng()*10),c=tones[Math.floor(rng()*tones.length)]
      if(plaza(x+w/2,y+5)<0){
        rect(p,'#826550',x,y,w,10)
        rect(p,'#ae896d',x,y,w,9)
        rect(p,c,x+1,y+1,w-1,8)
        rect(p,'#ffdea798',x+2,y+1,w-3)
        rect(p,'#ffdfb568',x+1,y+2,1,6)
        rect(p,'#96736055',x+2,y+8,w-3)
        for(let i=0;i<5;i++)rect(p,i%2?'#855f541c':'#fff1c430',x+2+rng()*(w-6),y+2+rng()*5,1+rng()*3)
        if(rng()<.36)rect(p,'#bd9979',x+1,y+1,2,2)
      }
      x+=w
    }
  }
  // The west court is edged with double bands of dark river stone.
  for(const y of [-83,68]){
    rect(p,'#916648',-494,y,285,7)
    rect(p,'#627772',-494,y+1,285,4)
    rect(p,'#ffe29e',-494,y+5,285)
    for(let i=0;i<17;i++)rect(p,'#e6b875',-488+17*i,y+1,4,4)
  }
  // An octagonal tide-star set flush with the ground at the crossroads.
  // Leave the centre pale so the keeper and companions read against it.
  for(let y=-55;y<=55;y++)for(let x=-55;x<=55;x++){
    const u=max(abs(x),abs(y)),v=min(abs(x),abs(y))
    const d=max(u,(u+v)*Math.SQRT1_2)
    if(d>54)continue
    const seam=abs(v-u*.414)<.64||v===0||u===v
    const sun=y<0&&abs(y)>=abs(x)||x<0&&abs(x)>abs(y)
    const r=Math.hypot(u,v)
    let c=d>53?'#81614f':d>50?sun?'#ffdda0':'#e2af6f':
      d>44?seam?'#b98d55':d>48?'#3c6967':'#50837a':
      d>42?'#fbd889':d>41?'#896655':d>38?'#ffdfa8':r>=34?'#bb886a':undefined
    if(r<37){
      c=r>35?'#825a48':r>33?'#fcd380':r>31?'#5e8980':'#ebc89a'
      const diagonal=(u+v)*Math.SQRT1_2,side=(u-v)*Math.SQRT1_2
      if(diagonal+side*2.7<30)c=diagonal+side*2.7>26?'#ae805e':'#d2a062'
      if(u+v*3<32)c=u+v*3>28?'#996a48':(x*y>=0)===(u===abs(x))?'#518782':'#23535c'
      if(r<10)c=r>8?'#b87a4c':r>6?'#ffdf96':'#47787a'
    }
    if(c)rect(p,c,x,y+8)
    if((d>42||r<37)&&rng()<.1)rect(p,rng()<.5?'#ffedbd31':'#7a484325',x,y+8)
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,x=round(47*Math.cos(a)),y=round(47*Math.sin(a))+8
    for(let j=-4;j<=4;j++){
      const n=4-abs(j)
      rect(p,'#754e36',x-n,y+j,2*n+1)
      if(n)rect(p,j<0?'#fff5b4':'#ffc45b',x-n+1,y+j,2*n-1)
    }
  }
  // The astrarium has its own moonstone court and a brass compass inlay.
  for(let y=-81;y<=96;y++)for(let x=-67;x<=67;x++){
    const u=abs(x),v=abs(y-8)
    const edge=max(u,v*.74,(u+v*.74)*.708)
    if(edge>65)continue
    const radius=Math.hypot(x,y-49),a=Math.atan2(y-49,x)
    const ray=Math.abs(Math.sin(a*4))*radius
    const tile=(Math.floor((x+220+Math.floor(y/10)*7)/15)+Math.floor(y/10))%3
    let color=edge>63?'#725149':edge>61?'#fad781':edge>57?'#36567a':edge>56?'#fce29b':
      y%10===0||(x+Math.floor(y/10)*7)%15===0?'#697690':['#9fa9ba','#b1bbc6','#aab4c4'][Math.abs(tile)]
    if(radius<38)color=radius>36?'#876044':radius>34?'#ffe398':radius>30?'#394f78':
      radius>29?'#faf1be':radius<8?'#66c4ca':ray+radius<29?'#eed09b':'#6d88a3'
    rect(p,color,starGate.x+x,starGate.y-30+y)
  }
  // Matched stone borders running along the south gardens.
  for(const [x,y,count] of [[-255,106,7],[-102,120,5],[-48,120,2],[49,120,4],[130,40,3],[-526,83,4],[-405,83,5]]){
    for(let i=0;i<count;i++){
      const u=x+i*11
      rect(p,'#47444a',u,y,11,7);rect(p,'#907963',u+1,y,10,6)
      rect(p,'#ceb995',u,y,10,4);rect(p,'#ffedbd',u+1,y,8)
    }
  }
  p.restore()
}

export function flowerBox(seed:number){
  const p=canvas(54,28),r=random(seed)
  rect(p,'#362f39',3,15,48,13)
  rect(p,'#81563b',4,17,46,10)
  for(let i=0;i<6;i++){
    rect(p,'#bb7951',5+i*7,19,6,6)
    rect(p,'#efaa62',5+i*7,19,1,6)
  }
  rect(p,'#593935',1,14,52,5);rect(p,'#e1a35e',2,14,50,3)
  for(const u of [6,44]){
    rect(p,'#363438',u,16,3,12);rect(p,'#b99058',u,17,2,10)
    rect(p,'#ffde8a',u,20);rect(p,'#ffde8a',u,25)
  }
  for(let i=0;i<45;i++){
    const x=4+r()*45,y=6+r()*9
    oval(p,'#163d3b',x,y,4,4);oval(p,'#34724b',x,y-1,3,3)
    line(p,'#86ac45',x-2,y-2,x+1,y-1)
  }
  for(let i=0;i<25;i++){
    const x=3+r()*47,y=3+r()*11
    const white=i%3===0
    oval(p,white?'#d48e3d':'#ac3654',x,y+1,2,2)
    rect(p,white?'#fff4ce':'#ff8295',x-2,y-1,5,2)
    rect(p,white?'#fff9da':'#ffc0b0',x-1,y-2,2,4)
    rect(p,'#ffda56',x,y)
  }
  return p.canvas
}

// Layered marble courses, patinated bronze and falling water.
export function fountain(){
  const p=canvas(94,103)
  const stone=['#282338','#64566a','#a08b85','#d4c2a2','#f8eacd']
  const jade=['#16313d','#255355','#32827c','#4bbba2','#bbe9ba']
  function bowl(y:number,r:number,h:number,pal=stone){
    for(let i=0;i<5;i++)oval(p,pal[i],47,y+[h,h-2,3,1,0][i],r-(i===1?1:0),round(r*.42))
    for(let i=0;i<4;i++)oval(p,['#79614d','#184260','#148495','#3ac8bc'][i],47,y+1,r-4-i,round(r*.42)-2-i)
    for(let i=0;i<12;i++){
      const a=i*2.39
      rect(p,'#e1fff6',46+Math.cos(a)*(r-8)*.81,y+Math.sin(a)*(r-8)*.31,2+i%4)
    }
  }
  bowl(72,46,10)
  for(const [w,h,y] of [[10,18,55],[6,14,34],[4,12,16]]){
    for(let i=0;i<5;i++)rect(p,jade[i],47-w+i*2,y,Math.max(1,w*2-i*4),h)
    oval(p,'#946243',47,y+1,w+3,4);oval(p,'#ffcb71',47,y-1,w+3,3)
    if(w>5)bowl(y-4,w*3-3,6,jade)
    else for(let j=-9;j<=9;j++){
      const n=round((9-Math.abs(j))*.76)
      rect(p,'#224856',47-n,12+j,n*2+1)
      if(n>0)rect(p,j<0?'#84fff9':'#36b4c0',48-n,12+j,n*2-1)
      if(n>2)rect(p,'#edffff',48-n,12+j,2)
    }
  }
  for(const side of [-1,1])for(const [x,y,t] of [[11,30,22],[22,54,23],[16,57,25],[27,52,21]]){
    const u=47+side*x
    for(let j=0;j<t;j++){
      const a=u+side*round(4*(1-Math.exp(-j*.25)))
      rect(p,'#009abcad',a-2,y+j,5)
      rect(p,'#8cfaff',a-1,y+j,2)
      if(j%6<3)rect(p,'#ffffff',a-1,y+j)
    }
    oval(p,'#b4fff5',u+side*4,y+t,5,2)
  }
  return p.canvas
}
