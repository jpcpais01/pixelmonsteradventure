import {windows} from './buildings'
import type {Quad,Vec} from './mesh'
import {canvas,random,rect,round} from './pixels'

/** Obsidian, copper oxides, incandescent basalt and sulfur. The light mask
 * shares the texels of the seams so emissive detail stays sharp at night. */
const {max,min,sin,cos,abs,PI,floor}=Math
const tau=2*PI
const basalt=['#111124','#1c172e','#302039','#472843','#644055','#855064','#ad6561','#d48558','#ffae62']
const baked=['#250f22','#481628','#752030','#932931','#c43729','#e95122','#ff7e2a','#ffb33f','#ffd775']
const melt=['#691526','#a81921','#d92313','#f5400b','#ff6811','#ff9120','#ffb932','#ffdf65','#fffbbe']
const amethyst=['#0f1022','#181735','#282247','#40356a','#585486','#777fac','#a7b8d7','#f2d9c0']
const sulfur=['#613723','#97571c','#c17a22','#f7a617','#f6ca23','#ffe765','#fff191','#fffed3']
type UV=[number,number,number,number]
let sheet:HTMLCanvasElement|undefined
function atlas(){
  if(sheet)return sheet
  const p=canvas(512,256),glow=canvas(512,256),rand=random(50471)
  const field=Array.from({length:4096},()=>rand()-.5)
  const noise=(x:number,y:number)=>field[(x&63)+((y&63)<<6)]
  const tone=(palette:string[],n:number)=>palette[max(0,min(palette.length-1,round(n)))]
  // Shallow fissures and terraces run across the drier sections, while
  // characteristic strips of faster, hotter lava run along the slope.
  for(let k=0;k<10;k++){
    const u=k*32
    for(let j=0;j<40;j++)for(let i=0;i<32;i++){
      const x=i+u,y=j+k*21
      const dip=round(sin(x*.24)*1.3+sin(x*.48)*.7+noise(x>>2,k))
      const v=j+dip
      const strata=(v+14*k+11)%11
      const coarse=noise(x>>3,v>>2)*2+noise(x>>1,v>>1)+noise(x>>2,0)*.62
      const edge= i===0?.85:i===31?-1.35:0
      const chip=noise(x,y)*.12+coarse*.53+edge
      const value=3.75+chip*.83+(strata===10?-1.28:strata===0?1.23:0)+(j===0?1.55:j>36?-1.2:0)
      const crack=abs((x+round(2*sin(v*.43)+.4*v)+k*4)%19-8)<1
      const lit=crack&&noise(x>>4,y>>3)>.14
      rect(p,tone(basalt,value-(crack?1.3:0)),x,j)
      const heated=lit?6.4:value-1.6+sin(x*.2)*.75
      rect(p,tone(baked,heated),x,40+j)
      if(lit)rect(glow,melt[5],x,40+j)
      // A broken crust of cooling slag flanks the bright central filaments.
      const offset=sin(j*PI/39)*(4*sin(y*.16)+1.2*sin(y*.46))
      const d=abs(i-15.5-offset)/16
      const hot=7.6-7*d+noise(x>>1,y>>2)*1.6+noise(x,y)*.55+.83*sin(y*.23+x*.3)
      const flow=tone(melt,hot)
      rect(p,d>.93+chip*.065?tone(baked,value-1.6):flow,x,80+j)
      rect(glow,flow,x,80+j)
      const rib=sin(x*.29)+sin(x*.74)+noise(x>>2,k)
      const vein=lit&&j>9&&k%2===0
      const veinColor=tone(melt,5+chip)
      rect(p,vein?veinColor:tone(amethyst,2.6+chip*.5+rib*.62+(j<2?2:j===16+dip?-1.5:0)),x,120+j)
      if(vein)rect(glow,veinColor,x,120+j)
    }
  }
  // Polygonal islands of thin crust float on the glowing pool.
  for(let y=0;y<92;y++)for(let x=0;x<112;x++){
    if(((x-55.5)/42)**2+((y-45.5)/33)**2>1)continue
    const u=x+round(3*sin(y*.2)),v=y+round(2*sin(x*.21))
    let a=999,b=999
    for(let i=(u>>4)-1;i<=(u>>4)+1;i++)for(let j=(v>>4)-1;j<=(v>>4)+1;j++){
      const du=u-i*16-8-noise(i,j)*13,dv=v-j*16-8-noise(j,3*i)*13
      const d=du*du+dv*dv
      if(d<a){b=a;a=d}else if(d<b)b=d
    }
    const heat=7.65-min(5.3,(b-a)*.027)+sin(y*.4+x*.19)*.55+noise(x>>2,y>>2)+noise(x,y)
    const c=tone(melt,heat)
    rect(p,c,x,y+163);rect(glow,c,x,y+163)
  }
  for(const [k,palette] of [basalt,baked,amethyst,sulfur,melt].entries()){
    for(const [i,c] of palette.entries()){
      rect(p,c,116+i*6,164+k*6,6,6)
      if(k===4||k===3&&i>=4)rect(glow,c,116+i*6,164+k*6,6,6)
    }
  }
  for(let j=0;j<52;j++)for(let i=0;i<32;i++){
    const n=rand()*.65+1.6*sin(i*.27)+.6*noise(i>>2,0)
    const v=j+round(2*sin(i*.25))
    const t=i===0||i>29||v===17||v===18?6:3.7+n*.74-j*.036+(v<17?.8:0)
    rect(p,tone(sulfur,t),185+i,165+j)
    rect(glow,tone(sulfur,t),185+i,165+j)
  }
  for(let i=0;i<32;i++)for(let j=0;j<32;j++){
    const t=3.6+noise(i>>2,j>>1)+rand()*.33+sin(i*.27+j*.11)*.75
    const seam=abs(i-(11+round(j*.4+1.6*sin(j*.46))))<1||j===round(22-i*.34+sin(i*.75))&&i<17
    rect(p,tone(amethyst,seam?1:t),226+i,165+j)
  }
  // Diagonal glints across the two cut faces of volcanic glass.
  const ebony=['#0f1022','#161528','#221e38','#30294a','#393963','#505681','#92b6d2','#cef8fc']
  const ruby=['#35132a','#66102e','#971638','#d72136','#fe3c3a','#ff694f','#ffbc80','#fff3af']
  for(let j=0;j<64;j++)for(let i=0;i<32;i++){
    const glint=(i/3+j)%38
    const k=1.5+1.6*i/32+noise(i>>2,0)*.62+(glint<3?2.45:glint<6?1:0)+(i<2||j<2?2.8:0)
    rect(p,tone(ebony,k),352+i,j)
    const c=tone(ruby,k+.86+sin(j*.17+i*.06))
    rect(p,c,384+i,j)
    rect(glow,c,384+i,j)
  }
  for(const [k,palette] of [ebony,ruby].entries()){
    for(const [i,c] of palette.entries()){
      rect(p,c,116+i*6,194+k*6,6,6)
      if(k===1)rect(glow,c,116+i*6,194+k*6,6,6)
    }
  }

  // Iron and sulphur accretion around the lip of an active chimney.
  // Three bands in each strip run from cold mineral crust to a hot rim.
  const oxide=['#20162e','#3d2138','#6c293a','#9d3e2e','#d3672b','#ffa738','#ffdf6f','#fff7cc']
  for(let y=0;y<48;y++)for(let x=0;x<192;x++){
    const u=x%32
    const fleck=noise(x>>1,y>>1)+.72*noise(x>>2,y>>2)
    const v=y+round(1.7*sin(x*.37)+2.5*sin(x*.14)+fleck)
    const band=(v+64)%8
    const rind=band===0?1.35:band===7?-1:0
    const value=3.1+fleck+sin(x*.26)*.55+rind
    const seam=abs(u-14-round(4*sin(v*.17)+1.4*sin(v*.42)))
    const hot=v<6+4*fleck||seam<1&&v<22
    const col=hot?tone(oxide,4+value*.45-v*.1):v<17+3*fleck?
      tone(oxide,value+2.7-v*.17):tone(basalt,value+.4-v*.02)
    rect(p,col,x+320,66+y)
    if(hot)rect(glow,col,x+320,66+y)
    // Shattered black glass with cool striations and veins of live magma.
    const fault=round(13+6*sin(x*.15)+3*sin(x*.37)+fleck)
    const cleft=abs((y-fault+61)%29-14)
    const vein=cleft===0||seam===0&&cleft<5
    const flash=(x*.44+y+noise(x>>3,y>>2)*2)%26
    const dark=2.2+fleck*.55+sin(x*.39)*.55+(u<2||y<2?1.65:0)+(flash<3?1.55:0)
    const c=vein?tone(melt,4.2+fleck*2+sin(x*.19)*1.5):cleft<=2?tone(baked,2.4+fleck):tone(ebony,dark)
    rect(p,c,x+320,116+y)
    if(vein)rect(glow,c,x+320,116+y)
  }
  // Sunburst keystone and incised lava lines for the pilgrimage gates.
  for(let y=0;y<44;y++)for(let x=0;x<44;x++){
    const u=x-21.5,v=y-21.5,d=Math.hypot(u,v)
    const ring=abs(d-11)<1.5||abs(d-18)<.8
    const rays=cos(Math.atan2(v,u)*12)>.42&&d>12&&d<17
    const cut=abs(u)+abs(v)<7
    const c=cut||ring||rays?tone(melt,7-d*.18):d>20?tone(ebony,4+noise(x,y)):tone(basalt,1.4+noise(x>>1,y>>1))
    rect(p,c,421+x,y)
    if(ring||rays||cut)rect(glow,c,421+x,y)
  }
  for(let y=0;y<64;y++)for(let x=0;x<36;x++){
    const edge=min(x,35-x)
    const glyph=abs(abs(y%16-8)+abs(x-18)-7)<1.5
    const c=edge<2?basalt[2]:edge<4?basalt[6]:edge===6||glyph?melt[5]:tone(ebony,2.4+noise(x>>2,y>>2)+sin(x*.6))
    rect(p,c,469+x,y)
    if(glyph||edge===6)rect(glow,c,469+x,y)
  }
  for(let y=0;y<24;y++)for(let x=0;x<48;x++){
    const slate=y%6===0?1:3.5+sin(x*.8)*.8+noise(x>>2,y>>2)
    rect(p,tone(amethyst,slate),320+x,183+y)
  }
  sheet=p.canvas
  windows.set(sheet,glow.canvas)
  return sheet
}
const swatch=(material:number,n:number):UV=>[117+n*6,165+material*6,4,4]

/** A hand-shaped hexagonal cross section. Basalt columns leave a broad
 * broken table top, whereas the glass nodules split into sharp points. */
function prism(q:Quad,x:number,y:number,z:number,r:number,h:number,dx:number,dy:number,material:number,seed:number){
  const img=atlas(),rand=random(seed*51+38),turn=rand()*.65
  const crystal=material===3||material>=5,spire=material===1
  const tilt=rand()*.35-.2
  const ring=(radius:number,f:number):Vec[]=>Array.from({length:6},(_,i)=>{
    const a=turn+tau*i/6
    return [x+f*dx+r*radius*sin(a),y+f*dy+r*radius*cos(a),z+h*f+tilt*cos(a)*r*radius]
  })
  const foot=ring(1.17,0),cap=ring(crystal?.67:spire?.55:.94,crystal?.68:spire?.79:.965)
  // On steep coastlines the far edge can sit several terraces below
  // the anchor. Embed the base without stretching the crystal texture.
  const skirt:Vec[]|undefined=z<0?foot.map(([u,v])=>[u,v,-55]):undefined
  const crown=ring(crystal||spire?0:.78,1)
  for(let i=0;i<6;i++){
    const j=(i+1)%6
    const light=.92-.26*sin(turn+tau*(i+.5)/6)
    const uv:UV=material>=5?[material===5?352:384,0,32,64]:crystal?[185,165,32,52]:[(seed+i)%10*32,spire?40:120,32,40]
    q(img,[cap[i],cap[j],foot[j],foot[i]],uv,light)
    if(skirt)q(img,[foot[i],foot[j],skirt[j],skirt[i]],[32*i,120,32,40],light*.74)
    q(img,[crown[i],crown[j],cap[j],cap[i]],spire?[i*32,40,32,40]:swatch(material,material===5?[4,2,3,5,7,6][i]:crystal?7-i%3:5),light)
    if(i%2===0&&!crystal&&!spire)q(img,[crown[i],crown[i+1],crown[(i+2)%6],crown[(i+2)%6]],[226,165,32,32])
  }
  if(!crystal&&!spire)q(img,[crown[0],crown[2],crown[4],crown[4]],[226,165,32,32])
}

function caldera(q:Quad){
  const img=atlas(),rand=random(2571)
  const n=32
  // Wide cooling fans at the foot, abrupt breaks in slope at the
  // shoulders, notches in the rim where the winding streams overflow.
  const profile=[
    [141,-48],[133,13],[117,25],[103,32],[99,53],[88,62],
    [79,83],[71,88],[66,108],[56,126],[53,143],[49,161],
    [40,162],[37,145]
  ]
  const flows=new Set([0,5,12,19,25,28,31])
  const valley=(i:number)=>flows.has(i)||flows.has((i+n-1)%n)
  const rings=profile.map(([radius,z],k)=>Array.from({length:n},(_,i):Vec=>{
    const a=tau*i/n
    const twist=.063*sin(k*1.25+a*3)+.043*sin(k*.6+a)
    const reach=radius*(1+sin(a*5)*.045+cos(a*3)*.035+rand()*.064)
    const ridge=valley(i)?0:sin(a*9)*7+5*rand()
    const cut=valley(i)&&k>=11?-7:0
    const lift=k===13?0:ridge+cut+rand()*5+(k>9?max(0,-cos(a))*8:0)
    return [reach*sin(a+twist),-105+reach*cos(a+twist)*.78,z+lift]
  }))
  for(let k=0;k<rings.length-1;k++){
    const lower=rings[k],upper=rings[k+1]
    for(let i=0;i<n;i++){
      const j=(i+1)%n,flow=flows.has(i)
      const heat=flow?2:k>=11||((valley(i)||valley(j))&&k>4)?1:0
      const angle=tau*(i+.5)/n
      const ledge=profile[k][0]-profile[k+1][0]>10
      const shade=flow?1.12:(k===11?1.24:ledge?1.03:.78)-.24*sin(angle)+.09*cos(angle)+.18*rand()
      const v=floor(rand()*10)
      q(img,[upper[i],upper[j],lower[j],lower[i]],[v*32,40*heat,32,40],shade)
    }
  }
  // Only the inner ellipse is opaque. The perimeter is submerged
  // under the rim, so the pool never cuts across the silhouette.
  q(img,[[-56,-151,155],[56,-151,155],[56,-59,155],[-56,-59,155]],[0,163,112,92],1.09)
  // Blocky dark basalt pipe clusters on the flanks, deliberately absent
  // from the river beds, give the volcano its fractured silhouette.
  for(let i=0;i<n;i++){
    if(flows.has(i)||i===30)continue
    for(let k=0;k<3;k++){
      const a=tau*(i+.18+rand()*.64)/n,r=133-k*17+rand()*8
      const radius=7+rand()*9
      prism(q,sin(a)*r,cos(a)*r*.78-105,-14+k*13,radius,26+rand()*20+k*12,
        -sin(a)*k*4,-cos(a)*k*4,2,3*i+k)
    }
  }
  // Narrow blades of glass grow at the cooling edge of each major flow.
  for(const [sector,tier,size] of [[2,6,13],[4,4,11],[7,7,10],[14,9,10],[23,7,16],[26,5,12],[30,7,10],[28,4,8]]){
    const [x,y,z]=rings[tier][sector]
    const outward=Math.sign(x)
    prism(q,x,y,z-15,size,25+size,outward*6,0,1,sector)
    prism(q,x+outward*6,y+5,z-15,size*.48,21+size*.54,outward*8,0,5,tier)
  }
}

/** A chimney has a mineral skirt, three terraces, and an open throat.
 * The lips tilt toward the path to expose the live embers inside. */
function fumarole(q:Quad){
  const img=atlas(),rng=random(580)
  for(const [x,y,r,h,lean] of [[0,-13,15,48,-4],[14,-9,10,31,5],[-14,-8,8,20,-4]]){
    const n=9
    const reach=Array.from({length:n},()=>.92+rng()*.19)
    let last:Vec[]=[]
    for(const [ratio,height,v,d] of [
      [1.32,-34,0,0],[.94,h*.37,30,18],[.75,h*.62,17,13],[.86,h*.68,13,4],
      [.65,h*.88,6,7],[.78,h*.98,2,4],[.51,h,0,3],[.44,h-r*.42,-1,0],[0,h-r*.43,-2,0]
    ]){
      const ring:Vec[]=reach.map((scale,i)=>{
        const angle=i*tau/n+.3,rad=ratio*r*scale
        return [x+max(0,height)/h*lean+rad*sin(angle),y+rad*cos(angle),
          height+rad*(.11*sin(angle*4)-.27*cos(angle))]
      })
      if(last.length)for(let i=0;i<n;i++){
        const j=(i+1)%n
        const uv:UV=v<0?swatch(4,v===-2?8:4):[320+(i%6)*32,66+v,32,d]
        const shade=v<0?1:.89-.25*sin((i+.5)*tau/n+.3)+(v===0?.15:0)
        q(img,[ring[i],ring[j],last[j],last[i]],uv,shade)
      }
      last=ring
    }
  }
  for(const [i,[x,y,h]] of [[-9,-3,11],[-3,-4,7],[20,-5,9],[7,-6,16]].entries()){
    prism(q,x,y,-6,3+i%2,h+6,x*.14,0,3,i)
  }
}

/** A split spire leans away from its seam of exposed garnet. Varying
 * the shell thickness at each break gives the stone its hooked profile. */
function fissure(q:Quad){
  const img=atlas()
  for(const side of [-1,1]){
    let below:Vec[]=[]
    const high=side===1
    const profile=high?
      [[4,-34,16],[13,28,12],[22,44,13],[26,68,8],[21,86,5],[11,103,0]]:
      [[4,-34,15],[15,17,13],[24,32,8],[24,46,9],[20,60,6],[24,76,0]]
    for(const [k,[x,z,r]] of profile.entries()){
      const ring:Vec[]=Array.from({length:7},(_,i)=>{
        const a=tau*i/7+.24
        return [side*(x+r*sin(a)),-13+r*cos(a),z+r*.5*sin(a*2)]
      })
      if(k>0)for(let i=0;i<7;i++){
        const j=(i+1)%7
        const inner=sin((i+.5)*tau/7+.24)<-.4
        const uv:UV=inner&&k<4?[((i+k)%10)*32,40,32,40]:
          k===5?[352,0,32,64]:[320+(i+k)%6*32,116,32,48]
        q(img,[ring[i],ring[j],below[j],below[i]],uv,1-side*.33*sin((i+.5)*tau/7+.24))
      }
      below=ring
    }
  }
  for(const [i,[x,y,r,h,dx,material]] of [
    [0,-15,11,55,3,6],[-8,-15,6,36,-5,6],[9,-11,6,24,3,6],
    [-13,-7,7,23,-8,5],[5,-7,8,16,6,5],[-4,-3,4,10,-3,6],[20,-11,5,21,10,5]
  ].entries())prism(q,x,y,-9,r,h+9,dx,0,material,i)
}

function shrine(q:Quad,gate:boolean){
  const img=atlas()
  const slab:UV=[96,0,32,40],band=swatch(0,1),copper=swatch(0,7),gold=swatch(4,5)
  function lintel(x:number,z:number,w:number,d:number,h:number,uv:UV,lift=0){
    const l=x-w/2,r=x+w/2,v=-12+d/2,b=v-d
    const a=z+lift
    q(img,[[l,v,z+h],[r,v,a+h],[r,v,a],[l,v,z]],uv)
    for(const [u,t] of [[l,z],[r,a]])q(img,[[u,b,t+h],[u,v,t+h],[u,v,t],[u,b,t]],uv,u===l?.94:.62)
    q(img,[[l,b,z+h],[r,b,a+h],[r,v,a+h],[l,v,z+h]],uv===gold?[320,183,48,24]:uv,1.24)
  }
  for(const x of (gate?[-41,41]:[0])){
    lintel(x,-44,22,22,51,slab)
    lintel(x,7,24,24,3,copper)
    lintel(x,10,20,20,7,band)
    lintel(x,17,16,16,gate?52:21,[469,0,36,64])
    const top=gate?69:38
    lintel(x,top,21,21,4,band)
    lintel(x,top+4,23,23,2,gold)
    lintel(x,top+6,21,21,6,slab)
    if(!gate){
      prism(q,0,-12,top+11,7,16,0,0,6,7)
      return
    }
    lintel(x,top+12,15,15,12,[469,0,36,16])
  }
  lintel(0,77,112,12,7,band)
  lintel(0,80,113,13,2,copper)
  for(const side of [-1,1]){
    lintel(side*45,92+(side<0?8:0),42,19,10,band,side*8)
    lintel(side*45,94+(side<0?8:0),42,20,2,copper,side*8)
    lintel(side*45,101+(side<0?8:0),42,21,4,slab,side*8)
    lintel(side*46,105+(side<0?8:0),44,22,2,gold,side*8)
  }
  lintel(0,92,48,19,10,band)
  lintel(0,94,48,20,2,copper)
  lintel(0,101,48,21,4,slab)
  lintel(0,105,48,22,2,gold)
  lintel(0,77,25,24,26,[421,0,44,44])
}

export function volcano(q:Quad,kind:number){
  if(kind===5)return fumarole(q)
  if(kind===8)return fissure(q)
  if(kind===6||kind===9)return shrine(q,kind===6)
  if(kind===4||kind===7){
    const scale=kind===7?.49:1
    for(const [i,[x,y,r,h,lean]] of [
      [-20,-18,8,31,-13],[17,-16,11,45,11],[-3,-24,14,66,-7],[6,-17,9,47,5],
      [-13,-12,6,28,-5],[20,-8,5,20,7],[0,-7,7,17,3]
    ].entries())prism(q,x*scale,y*scale,-9,r*scale,h*scale+9,lean*scale,0,i===3||i===4||i===5?6:5,i)
    return
  }
  if(kind===0)return caldera(q)
  if(kind===1){
    for(const [i,[x,y,r,h]] of [
      [-20,-26,11,45],[-2,-31,12,64],[16,-26,10,52],[23,-14,9,24],
      [-18,-11,11,30],[-5,-15,9,43],[9,-11,10,33],[0,-5,7,17]
    ].entries())prism(q,x,y,-14,r,h+14,0,0,2,i+1)
  }else if(kind===2){
    for(const [i,[x,y,r,h,lean]] of [
      [-10,-15,7,27,-6],[5,-16,8,36,3],[11,-9,6,21,9],[-6,-7,7,19,-3],[2,-7,5,12,2]
    ].entries())prism(q,x,y,-8,r,h+8,lean,0,3,i+1)
  }else{
    for(const [i,[x,y,r,h,lean]] of [
      [-20,-29,13,51,-8],[9,-33,14,92,-8],[20,-18,13,54,10],
      [-7,-17,13,69,-4],[7,-9,10,38,7],[-24,-10,8,21,0]
    ].entries())prism(q,x,y,-14,r,h+14,lean,-3,i===1||i===3?1:2,i*3)
  }
}

// A small orthographic depth buffer projects the same facets for the
// paper map and Canvas fallback, without a second set of illustrations.
const stamps=new Map<number,HTMLCanvasElement>()
export function volcanoStamp(kind:number){
  const cached=stamps.get(kind)
  if(cached)return cached
  const [w,h]=[[320,242],[72,84],[48,52],[84,114],[76,82],[68,66],[140,120],[40,42],[88,104],[28,70]][kind]
  const p=canvas(w,h),out=p.createImageData(w,h),depth=new Float32Array(w*h).fill(-Infinity)
  const src=atlas().getContext('2d')!.getImageData(0,0,512,256).data
  volcano((_,corners,uv,light=1)=>{
    if(!uv)return
    const [u,v,width,height]=uv
    const points=corners.map(([x,y,z])=>[x+w*.5,h+.55*y-.84*z,.84*y+.55*z,z])
    const [x,y,z,o]=points[0]
    for(const k of [1,2]){
      const [x1,y1,z1,o1]=points[k],[x2,y2,z2,o2]=points[k+1]
      const a=x1-x,b=y1-y,c=x2-x,d=y2-y,det=a*d-b*c
      if(abs(det)<.01)continue
      const x0=max(0,floor(min(x,x1,x2))),right=min(w,Math.ceil(max(x,x1,x2)))
      const y0=max(0,floor(min(y,y1,y2))),bottom=min(h,Math.ceil(max(y,y1,y2)))
      for(let j=y0;j<bottom;j++)for(let i=x0;i<right;i++){
        const s=((i+.5-x)*d-(j+.5-y)*c)/det,t=((j+.5-y)*a-(i+.5-x)*b)/det
        if(s<0||t<0||s+t>1||o+(o1-o)*s+(o2-o)*t<0)continue
        const n=j*w+i,r=z+(z1-z)*s+(z2-z)*t
        if(depth[n]>r)continue
        const tx=u+floor((k===1?s+t:s)*(width-.01)),ty=v+floor((k===1?t:s+t)*(height-.01))
        const f=(ty*512+tx)*4
        if(!src[f+3])continue
        depth[n]=r
        for(let l=0;l<3;l++)out.data[4*n+l]=src[f+l]*light
        out.data[4*n+3]=255
      }
    }
  },kind)
  p.putImageData(out,0,0)
  stamps.set(kind,p.canvas)
  return p.canvas
}
