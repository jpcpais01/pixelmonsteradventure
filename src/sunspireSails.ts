import {canvas,random,round,rect,line,oval,type Ctx} from './pixels'
import {brass,wood,iron} from './props'
import {blue} from './sunspireArt'

type Project=(x:number,y:number,z:number)=>{x:number,y:number}
const flat:Project=(x,y,z)=>({x,y:.48*y-.83*z})
const {sin,cos,PI}=Math
let sheets:{blade:HTMLCanvasElement,hub:HTMLCanvasElement,shadow:HTMLCanvasElement}|undefined
const twilight:ReturnType<typeof sailcloth>[]=[]
function sailcloth(){
  if(sheets)return sheets
  const p=canvas(112,42),r=random(27654)
  const b=(c:string,x:number,y:number,w=1,h=1)=>rect(p,c,x,y,w,h)
  const l=(c:string,x:number,y:number,u:number,v:number)=>line(p,c,x,y,u,v)
  // Lug and spar lie on y=8. The wind catches the cloth behind it.
  for(let i=0;i<8;i++)b(wood[[0,5,7,5,4,3,2,0][i]],0,5+i,106)
  for(let i=0;i<67;i++)b(wood[3+round(r()*3)],11+r()*89,7+r()*3,2+r()*3)
  for(const x of [11,21,34,46,58,70,82,94,105]){
    const h=x>=34?round(15+x*.1):1
    b(wood[0],x-2,2,4,13+h);b(wood[5],x-1,2,2,12+h);b(wood[7],x-1,2,1,11+h)
    b(iron[1],x-3,4,6,9);b(iron[4],x-2,4,4,8);b(iron[2],x-1,5,3,6)
    b(brass[3],x-1,7,2,3);b(brass[6],x-1,7)
  }
  l(wood[1],9,10,35,34);l(wood[6],9,9,35,33)
  l(wood[1],35,33,106,39);l(wood[6],35,32,106,38)
  const linen=['#725345','#9b7860','#be9568','#d2b279','#e5c992','#f6dfaa','#fff2c8','#ffffed']
  for(let x=34;x<106;x++){
    const span=(x-34)%12,v=round(31+(x-34)*.086+sin(span*PI/12)*1.5)
    b(wood[0],x,11,1,v-10)
    for(let y=12;y<v;y++){
      const fold=sin((y-12)/(v-12)*PI)
      let n=round(4.5+2.6*fold-.08*span+(r()-.5)*.8)
      if(y===12||span===0)n=2
      if(y===v-1||span===1)n=6
      const stripe=x===37||x>=40&&x<43||x>=95&&x<100||x===102
      b((stripe?blue:linen)[n],x,y)
    }
    if(x%7===0)b(wood[6],x,11,1,3)
  }
  for(const x of [57,80]){
    l('#8a674e',x-3,12,x+1,19);l('#fff2c3',x-4,12,x,19)
  }
  const hub=canvas(28,28)
  for(let i=13;i>=1;i--){
    const t=[6,5,4,3,1,2,5,1,0,3,4,5,1,0][i]
    oval(hub,brass[t],14,14,i,i)
  }
  for(let i=0;i<8;i++){
    const a=PI*i/4,x=14+10*cos(a),y=14+10*sin(a)
    oval(hub,iron[0],x,y,1,1);rect(hub,brass[6],x,y)
  }
  oval(hub,blue[1],14,14,5,5);oval(hub,blue[4],14,14,3,3);rect(hub,'#ddffff',12,12,2,2)
  const shadow=canvas(112,42)
  shadow.drawImage(p.canvas,0,0)
  shadow.globalCompositeOperation='source-in';rect(shadow,'#171530',0,0,112,42)
  sheets={blade:p.canvas,hub:hub.canvas,shadow:shadow.canvas}
  return sheets
}

// Match the blue shift of the terrain at dusk. Cache each small strip as
// it becomes visible so the rotor never does per-pixel work in motion.
function coloredSheets(night:number){
  const level=round(15*night),source=sailcloth()
  if(!level)return source
  if(twilight[level])return twilight[level]
  function tint(sheet:HTMLCanvasElement){
    const p=canvas(sheet.width,sheet.height)
    p.drawImage(sheet,0,0)
    const image=p.getImageData(0,0,sheet.width,sheet.height),d=image.data
    for(let i=0;i<d.length;i+=4){
      const l=d[i]*.27+d[i+1]*.59+d[i+2]*.14
      d[i]+=(3+.09*l-.82*d[i])*level/15
      d[i+1]+=(7+.17*l-.72*d[i+1])*level/15
      d[i+2]+=(21+.35*l-.56*d[i+2])*level/15
    }
    p.putImageData(image,0,0)
    return p.canvas
  }
  return twilight[level]={blade:tint(source.blade),hub:tint(source.hub),shadow:source.shadow}
}

/** Project the axle and each spar separately. The lifted tips turn further
 * toward the camera than the lowered ones, giving the sails foreshortening. */
export function drawSails(p:Ctx,time:number,project:Project=flat,night=0){
  const {blade,shadow,hub}=coloredSheets(night)
  const a=time*.32+.62
  const center=project(0,11,122)
  p.save()
  p.imageSmoothingEnabled=false
  const arms=(shade:boolean)=>{
    for(let i=0;i<4;i++){
      const theta=a+i*PI*.5,c=cos(theta),s=sin(theta)
      const u=project(106*c,11,122-106*s),v=project(-32*s,11,122-32*c)
      p.save()
      p.transform((u.x-center.x)/106,(u.y-center.y)/106,(v.x-center.x)/32,(v.y-center.y)/32,center.x,center.y)
      p.drawImage(shade?shadow:blade,0,-8)
      p.restore()
    }
  }
  // The tower catches the moving shadow. Clip it to the central masonry.
  p.save();p.beginPath()
  for(const [x,y,z] of [[-60,-44,0],[0,0,0],[59,-44,0],[48,-44,128],[-48,-44,128]]){
    const v=project(x,y,z)
    p.lineTo(v.x,v.y)
  }
  p.closePath();p.clip()
  const offset=project(10,-6,111)
  p.translate(offset.x-center.x,offset.y-center.y)
  p.globalAlpha*=.31-.16*night
  arms(true)
  p.restore()
  arms(false)
  const right=project(14,11,122),bottom=project(0,11,108)
  p.transform((right.x-center.x)/14,(right.y-center.y)/14,(bottom.x-center.x)/14,(bottom.y-center.y)/14,center.x,center.y)
  p.rotate(a);p.drawImage(hub,-14,-14)
  p.restore()
}
