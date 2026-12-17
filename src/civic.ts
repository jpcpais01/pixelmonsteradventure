import {canvas,line,oval,random,rect} from './pixels'
import type {Quad,Vec} from './mesh'
import {icon} from './icons'

// Texture space is shared by the roofs, masonry, clock and guild banners.
// The two towers, porch and projecting eaves cast their own shadows.
const sheets=new Map<string,HTMLCanvasElement>()
function texture(kind:string){
  const p=canvas(256,192),rng=random(746)
  const arena=kind==='arena',guild=kind==='guild'
  const ink='#242237',light='#ffe197',gold='#c38546'
  const roof=arena?['#32162e','#62213c','#922637','#bb3d44','#ed6150','#ff9366']:
    guild?['#123342','#0f5051','#166663','#288579','#4aa780','#92cc83']:
      ['#191e39','#283453','#364a78','#526aae','#7791c7','#97cce5']
  const brick=arena?['#64586a','#706571','#827778','#91858a','#a49a96']:
    ['#a87455','#b58968','#c69b71','#d9af83','#ead29e']
  rect(p,ink,0,0,108,84)
  for(let y=1;y<82;y+=6)for(let x=y%4===1?-6:0;x<108;x+=12){
    const c=1+Math.floor(rng()*3)
    rect(p,brick[0],x,y,12,6);rect(p,brick[c],x,y,11,5)
    rect(p,'#fffae139',x+1,y,9);rect(p,'#35253c23',x,y+4,10)
    if(rng()<.5)rect(p,brick[c-1],x+4,y+2,3)
  }
  for(const u of [0,33,69,101]){
    rect(p,ink,u,0,7,82)
    rect(p,'#6e3d33',u+1,0,5,80);rect(p,'#b67c4e',u+2,0,1,80)
    for(const y of [5,23,66,74]){
      rect(p,ink,u,y,7,4);rect(p,gold,u,y,6,2);rect(p,light,u+1,y,2)
    }
  }
  for(let y of [0,18,70,78]){
    rect(p,ink,0,y,108,6);rect(p,'#754638',0,y+1,108,3);rect(p,gold,0,y+1,108)
  }
  function arch(x:number,y:number,r:number,h:number,door=false){
    for(let i=0;i<5;i++){
      const c=[ink,'#8f5c48','#f1c379',ink,door?'#693631':'#2f5568'][i]
      oval(p,c,x,y,r-i,r-i);rect(p,c,x-r+i,y,2*(r-i)+1,h-i)
    }
    for(let i=5-r;i<r-4;i+=3){
      const k=Math.round(Math.sqrt((r-4)**2-i*i))
      rect(p,door?'#a45a39':'#e4974b',x+i,y-k,2,h+k-5)
      rect(p,door?'#c37847':'#fff099',x+i,y-k,1,k+3)
    }
    for(let j=1;j<h-4;j+=8)rect(p,ink,x-r+3,y+j,2*r-5,2)
    rect(p,ink,x-1,y-r+3,3,h+r-6)
    if(door)for(const d of [-1,1])oval(p,light,x+d*4,y+13,1,2)
  }
  arch(54,52,16,31,true)
  for(const x of [19,88]){arch(x,41,10,21);rect(p,ink,x-12,61,25,4);rect(p,light,x-11,61,23)}
  // Glazed slate, laid in offset courses.
  rect(p,ink,0,88,120,59)
  for(let y=89;y<143;y+=6)for(let x=y%4===1?-4:0;x<120;x+=8){
    const k=1+Math.floor(rng()*2)
    rect(p,roof[k],x,y,8,6);rect(p,roof[k+1],x,y+1,7,4)
    rect(p,roof[k+2],x+1,y+1,2,4);rect(p,roof[k+2],x+1,y+4,6)
    rect(p,roof[k+3],x+1,y+4,2)
  }
  rect(p,light,0,143,120);rect(p,gold,0,144,120,2)
  // Narrow tower elevations with a lantern above a slit window.
  for(let y=0;y<110;y+=5)for(let x=127;x<167;x+=8){
    rect(p,brick[0],x,y,8,5);rect(p,brick[1+Math.floor(rng()*3)],x,y,7,4)
    rect(p,'#ffe8b042',x,y,6)
  }
  for(let y of [0,32,89,101]){
    rect(p,ink,127,y,40,7);rect(p,'#8d5941',127,y+1,40,4)
    rect(p,light,127,y+1,40);rect(p,gold,127,y+2,40)
  }
  arch(146,20,7,12);arch(146,60,8,23)
  for(let i=0;i<6;i++)oval(p,[ink,gold,light,ink,roof[1],'#193345'][i],202,26,25-i,25-i)
  if(kind==='journal'){
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      line(p,light,202+15*Math.cos(a),26+15*Math.sin(a),202+18*Math.cos(a),26+18*Math.sin(a),2)
    }
    line(p,light,202,26,193,20,2);line(p,light,202,26,208,15,2);oval(p,'#fff6b8',202,26,2,2)
  }else p.drawImage(icon(arena?'sword':'leaf'),185,9,34,34)
  for(let x=184;x<=215;x++){
    const h=57-Math.round(Math.abs(200-x)*.74)
    rect(p,ink,x,64,1,h);rect(p,gold,x,65,1,h-3)
    rect(p,roof[x%8<3?2:3],x,66,1,h-7)
  }
  p.drawImage(icon(arena?'sword':guild?'leaf':'book'),188,75,24,24)
  sheets.set(kind,p.canvas)
  return p.canvas
}
type UV=[number,number,number,number]
export function hall(kind:string,q:Quad){
  const img=sheets.get(kind)??texture(kind)
  const facade:UV=[0,0,108,84],tower:UV=[127,0,40,108],tiles:UV=[0,88,120,59],rim:UV=[0,142,120,5]
  function face(x:number,y:number,z:number,w:number,h:number,uv:UV,light=1){
    q(img,[[x-w,y,z+h],[x+w,y,z+h],[x+w,y,z],[x-w,y,z]],uv,light)
  }
  function block(x:number,y:number,z:number,w:number,d:number,h:number,uv:UV){
    face(x,y,z,w,h,uv)
    for(const i of [-1,1]){
      const u=x+w*i
      q(img,[[u,y,z+h],[u,y-d,z+h],[u,y-d,z],[u,y,z]],uv,i>0?.69:.84)
    }
    q(img,[[x-w,y-d,z+h],[x+w,y-d,z+h],[x+w,y,z+h],[x-w,y,z+h]],tiles)
  }
  function hip(x:number,y:number,z:number,w:number,d:number,r:number,h:number){
    for(const s of [-1,1]){
      q(img,[[x-r,y,z+h],[x+r,y,z+h],[x+w,y+d*s,z],[x-w,y+d*s,z]],tiles,s>0?1.07:.71)
      q(img,[[x+r*s,y,z+h],[x+r*s,y,z+h],[x+w*s,y+d,z],[x+w*s,y-d,z]],tiles,s>0?.72:.86)
    }
    block(x,y+d,z-4,w,d*2,4,rim)
    block(x,y+2,z+h-1,r+2,4,4,rim)
  }
  const arena=kind==='arena',guild=kind==='guild'
  block(0,0,0,53,56,74,facade)
  hip(0,-28,76,59,34,arena?39:28,guild?41:27)
  for(const s of [-1,1]){
    if(arena){
      block(s*48,7,0,17,40,92,tower)
      hip(s*48,-13,95,21,24,1,38)
    }
    face(s*(arena?25:47),9,25,8,38,[184,64,32,58])
  }
  if(!arena){
    const height=guild?125:151
    block(0,-10,72,19,37,height-72,tower)
    hip(0,-29,height,24,24,1,34)
    face(0,-9,height-37,17,34,[176,0,52,52])
  }else face(0,4,49,17,34,[176,0,52,52])
  for(let i=0;i<3;i++)block(0,13-4*i,2*i,21-i,5,2,rim)
}

export function hallStamp(kind:string){
  const p=canvas(144,196)
  const project=([x,y,z]:Vec)=>[72+x,195+y*.61-z*.81]
  hall(kind,(img,[a,b,,c],uv)=>{
    if(!uv||a[0]===b[0])return
    const [x,y]=project(a),[u,v]=project(b),[w,h]=project(c)
    p.setTransform(u-x,v-y,w-x,h-y,x,y)
    p.drawImage(img,...uv,0,0,1,1)
  })
  return p.canvas
}
