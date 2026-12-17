import type {Quad,Vec} from './mesh'
import {windows} from './buildings'
import {canvas,line,random,rect} from './pixels'
import {brass,iron,wood} from './props'

type UV=[number,number,number,number]
type Course=[radius:number,height:number,material:UV]
const {sin,cos,PI}=Math
let atlas:HTMLCanvasElement|undefined
const facets:Parameters<Quad>[]=[]

// One lit texture and one geometry template for all the lanterns. The
// window mask keeps the lead seams dark when the panes light up at night.
function build(){
  const p=canvas(96,96),lit=canvas(96,96),rng=random(3204)
  atlas=p.canvas
  windows.set(atlas,lit.canvas)
  const chips=[iron[0],iron[2],iron[4],brass[1],brass[4],brass[6],
    '#174453','#327775','#74ac8e','#69595a','#978271','#d6b38d']
  const [ink,steel,rim,bronze,gold,sun,deep,green,jade,stone,ash,sand]=chips.map((color,i):UV=>{
    rect(p,color,i*8,0,8,8)
    return [2+i*8,2,4,4]
  })
  // Oiled oak staves and the carved diagonal brace.
  const timber:UV=[1,10,12,70]
  rect(p,wood[2],0,9,14,72)
  for(let i=0;i<12;i++){
    const tone=[3,6,7,5,4,5,6,5,4,5,4,2][i]
    rect(p,wood[tone],1+i,10,1,70)
    for(let j=0;j<8;j++)rect(p,wood[tone+(j%2?1:-1)],1+i,11+rng()*61,1,1+5*rng())
  }
  for(const [x,y] of [[4,21],[8,56]]){
    line(p,wood[3],x,y,x+1,y+4);line(p,wood[7],x-1,y,x,y+5)
  }
  const beam:UV=[17,10,44,8]
  for(let i=0;i<8;i++){
    rect(p,wood[[2,8,6,5,4,5,3,1][i]],17,10+i,44)
    if(i>1&&i<6)rect(p,wood[4],18+rng()*26,10+i,3+9*rng())
  }
  for(const u of [18,51,56]){
    rect(p,iron[0],u,10,4,8);rect(p,iron[3],u+1,11,2,5)
    rect(p,brass[5],u+1,12,2,2)
  }
  const cap:UV=[17,21,17,14],glass:UV=[37,21,16,24]
  for(let i=0;i<14;i++){
    rect(p,i%6===0?'#142d37':i%6===1?'#82b896':'#337270',17,21+i,17)
    rect(p,'#1b4755',17,21+i,2);rect(p,'#65aa90',19,21+i,2)
    rect(p,brass[3],33,21+i)
  }
  for(let y=0;y<24;y++)for(let x=0;x<16;x++){
    const edge=Math.min(x,15-x,y,23-y)
    const band=Math.min(4,Math.max(0,Math.floor((10-Math.hypot((x-7)*1.25,(y-12)*.77))/2)))
    const seam=edge===0||Math.abs(x-7.5)===y-3.5&&y<9
    rect(p,seam?iron[0]:['#a65829','#df8030','#ffa841','#ffd777','#fff2bc'][band],37+x,21+y)
    if(!seam)rect(lit,['#e2801c','#ffad25','#ffd451','#fff189','#fffde0'][band],37+x,21+y)
  }
  const pane=(a:Vec,b:Vec,c:Vec,d:Vec,uv:UV,light:number)=>{
    facets.push([p.canvas,[a,b,c,d],uv,light])
  }
  // Each pair of rings describes one solid course, bevel, or overhang.
  function turned(x:number,y:number,n:number,rows:Course[]){
    const point=(a:number,r:number,z:number):Vec=>[x+r*sin(a),y+r*cos(a),z]
    for(let i=0;i<n;i++){
      const a=2*PI*i/n,b=a+PI/n
      for(let j=1;j<rows.length;j++){
        const [r,h]=rows[j-1],[u,z,mat]=rows[j]
        const shade=mat===glass?.96:h===z?1.06:.92-.2*sin(a)-.11*cos(a)
        pane(point(b,u,z),point(b-2*PI/n,u,z),point(b-2*PI/n,r,h),point(b,r,h),mat,shade)
      }
    }
  }
  const x=-6.5,y=-5
  turned(x,y,8,[
    [7.6,-4,ink],[7.6,1,stone],[6.7,2.4,sand],[6.7,6,ash],[5.3,7.3,sand],
    [5.1,10,ink],[5.3,11,gold],[4.4,12,bronze],[4.2,14,steel],[4.2,15,rim],
    [4,15,ink],[3.6,54,timber],[4.1,54,steel],[4.1,56,ink],[4.1,57,gold],
    [3.7,57,bronze],[3.65,68,timber],[4.65,68,ink],[4.65,72,steel],[4.65,73,gold],
    [4.1,73,bronze],[4.1,75,deep],[1.5,78,jade],[1.4,80,gold],[0,81,sun]
  ])
  // Orient the mortised arm along the line from post to hanging lamp.
  const dx=12.5,dy=-4.6,len=Math.hypot(dx,dy)
  const v=(u:number,w:number,z:number):Vec=>[x+(u*dx-w*dy)/len,y+(u*dy+w*dx)/len,z]
  const bar=(a:number,h:number,b:number,z:number,w:number,t:number,uv:UV)=>{
    for(const s of [-1,1]){
      pane(v(a,s*w,h+t),v(b,s*w,z+t),v(b,s*w,z),v(a,s*w,h),uv,s>0?.94:.7)
      const d=s>0?t:0
      pane(v(a,-w,h+d),v(b,-w,z+d),v(b,w,z+d),v(a,w,h+d),uv,s>0?1.24:.56)
      const e=s>0?b:a,k=s>0?z:h
      pane(v(e,-w,k+t),v(e,w,k+t),v(e,w,k),v(e,-w,k),bronze,.77)
    }
  }
  bar(1,55.8,10.6,68.3,1.34,3.8,steel)
  bar(1,57.4,10.6,69.9,1.42,.84,gold)
  bar(-6,68,19,68,2.45,4.2,beam)
  // Beacon centre matches the light source in lighting.ts.
  turned(6,-9.6,6,[
    [0,37,ink],[1.4,39,gold],[1.4,40,bronze],[4.3,42,green],[6.2,42.6,ink],
    [6.2,43.7,gold],[5.7,44.7,steel],[6.8,57.4,glass],[7,58,ink],[8.6,58,gold],
    [8.6,59,bronze],[8.1,59.7,sun],[3.2,64.5,cap],[2.7,65,jade],[2.7,66,bronze],
    [1.32,66,gold],[1.32,69,steel]
  ])
  // Projecting ribs frame the six individual pieces of amber glass.
  for(let i=0;i<6;i++){
    const a=PI/6+i*PI/3
    const rib=(z:number,r:number,d:number):Vec=>[6+r*sin(a)+d*cos(a),-9.6+r*cos(a)-d*sin(a),z]
    pane(rib(58,7,.64),rib(58,7,-.64),rib(44,5.91,-.64),rib(44,5.91,.64),bronze,.91)
    pane(rib(58,7.1,0),rib(58,7.1,-.38),rib(44,6,-.38),rib(44,6,0),gold,.94)
  }
}

export function lampMesh(q:Quad){
  if(!atlas)build()
  for(const face of facets)q(...face)
}
