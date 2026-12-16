import {airframe} from './flightArt'
import {choreography} from './poses'
import {eastCreature} from './eastCreatures'
import {castPose} from './casting'
import {appearanceKey,HAIR_RAMPS,SKIN_RAMPS,SCARF_RAMPS,COAT_RAMPS,GEAR_RAMPS} from './characterArt'
import type {Character} from './progression'
import type {Gear} from './gear'
import {outfitKey,wornGear} from './wornGear'
/** Coordinates are world units, relative to the feet. One pixel = 0.5 units.
 * The nine authored angles run from south through east to north, in 22.5°
 * steps. Reflect the seven oblique views for their western counterparts. */
type Pose = 'ride' | 'wings' | 'crest' | 'idle' | 'walk' | 'attack' | 'hit'
type Ramp = number[]
const size = 224
const originX = 112, originY = 144
interface Frame {
  canvas:HTMLCanvasElement
  left:number
  top:number
  shadow?:HTMLCanvasElement
  lit?:HTMLCanvasElement
  lightKey?:number
}
const frames = new Map<number|string, Frame>()
const outlinePixels=new Uint16Array(size*size)
let scratch: {image:ImageData,data:Uint32Array}|undefined
function rasterBuffer(){
  const image=new ImageData(size,size)
  return {image,data:new Uint32Array(image.data.buffer)}
}
const palette = (s:string) => s.split(' ').map(value => {
  const c = parseInt(value,16)
  return (0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >>> 16)) >>> 0
})
const [ink,black,white] = palette('24182d 121528 fffff2')
const red = palette('5b2032 902636 b7292f e54233 ff7953 ffbd76')
const fur = palette('6e2030 a93326 d54c24 f5742e ffb340 fff68b')
const cream = palette('55354b 95605a cc9069 edc48e ffe5b4 fffff0')
const green = palette('143438 146052 168458 47bb61 a5e450 eaff8c')
const mint = palette('15313b 17574d 238e6f 49ba86 99e393 dcf9b2')
const aqua = palette('272150 233d81 1c62a6 3792cf 57dcfb cbffff')
const blue = palette('1d1b3d 223266 30529a 3878c6 61bcf4 a8faff')
const plum = palette('291744 4d207f 6e32b1 a15cf1 d496ff f0dfff')
const pink = palette('471555 871585 ce36ab f465bd ff9dd9 fff8e8')
const slate = palette('1d203b 343955 55587b 7d829a a0acb1 d8dcce')
const crystal = palette('10224a 164779 0077a9 05c9db 8fffff f6ffff')
const brown = palette('361927 592535 874134 b96036 e48343 fdc975')
const complexions=SKIN_RAMPS.map(palette), hairColors=HAIR_RAMPS.map(palette)
const scarves=SCARF_RAMPS.map(palette), coats=COAT_RAMPS.map(palette)
const defaultCoat=blue, defaultScarf=red
const materials=GEAR_RAMPS.map(palette)
const travelCloth=palette("18182e 292537 414157 62647c 989bae cdcfc3")
const steel=palette('1d1935 354269 566689 788ca4 b4d4e2 eef9ff')
const gold = palette('581f2d 993d20 ce711c f3ad28 ffde59 ffffbc')
const ember = palette('481d2e 812738 c43820 ed5016 ff9839 fff3a2')
const jade = palette('132b31 214345 1b7261 2e9771 67cc7e d6ed94')
const tide = palette('101f43 243970 29599d 2b8fab 6ecbea e0fffb')

const strideDistances = [52,53,56,60,52,36,36,56,27,64]
// One lap from heel strike to the next heel strike. On frames 0–5 the sole
// travels precisely -52/16 on each sample. Heel and toe roll separately.
const runFoot=[8,4.75,1.5,-1.75,-5,-8.25,-10.5,-11,-10,-8,-5,-1,3,7,9.5,10]
const runLift=[0,0,0,0,0,.5,2,4.5,7,8.5,9,8,7,5.5,4,2]
const runKnee=[5.5,4,3.5,2.5,1,0,-1.5,-2,-1,.5,3,5,7,8,7.5,6.5]
const runThigh=[6,6.5,6.5,7,7.5,8,8,8,8,8,7.5,6.5,5,4,4.5,5.5]
const runRoll=[-.75,0,0,0,.5,1,2.5,3,3,3,2.5,2,1.5,1,0,-1]
const runElbow=[3,2,1,-1,-3,-5,-6.5,-7,-7,-6,-5,-3,-1,1,2.5,3.5]
const runHand=[9,8,6,3,.5,-2,-4,-5,-5,-4,-2,1,4,6.5,8.5,9.5]
const runWrist=[2.5,4,6.5,9,10.5,11,10.5,9,8,8,9,10,9,7,4.5,2.5]
export function strideLength(id:number,evolved=false) {
  return strideDistances[id+1] * (evolved ? 1.1 : 1)
}
const snap = (value:number) => Math.round(value*2)/2

/** Stance cancels ground motion. During the swing the foot rolls off the
 * toe, accelerates past the opposite leg, and decelerates before contact. */
function stridePose(cycle:number, stance:number, distance:number, height:number){
  const t = cycle - Math.floor(cycle)
  const reach = stance*distance/2
  if(t < stance) return {reach:reach-t*distance, lift:0, roll:0}
  const u=(t-stance)/(1-stance)
  const arc=Math.sin(u*Math.PI)
  const smooth=u*u*(3-2*u)
  return {
    reach:reach*(smooth*2-1) - (1-stance)*distance*u*(1-u)*(1-2*u),
    lift:height*arc*arc*(1.15-.3*u),
    roll:Math.sin(u*Math.PI*2)*arc
  }
}

function outline(data:Uint32Array,left:number,top:number,right:number,bottom:number){
  // Defer writing the silhouette so the outline cannot spread into adjacent
  // pixels. Only revisit its boundary, not the entire frame.
  let count=0
  for(let y=top;y<=bottom;y++){
    const end=y*size+right
    for(let i=y*size+left;i<=end;i++){
      if(!data[i] && (data[i-1]>1||data[i+1]>1||data[i-size]>1||data[i+size]>1))
        outlinePixels[count++]=i
    }
  }
  for(let i=0;i<count;i++)data[outlinePixels[i]]=ink
}

function paint(id:number, d:number, frame:number, pose:Pose, evo:boolean, skill:0|1|2|3=0,character?:Character,gear?:Gear):Frame {
  // putImageData copies the pixels into the frame, so all poses can reuse one buffer.
  const {image,data} = scratch ??= rasterBuffer()
  data.fill(0)
  let ox = originX, oy = originY
  function move(x:number,y:number) {ox=originX+Math.round(x*2); oy=originY+Math.round(y*2)}
  let left=size, top=size, right=0, bottom=0
  function span(c:number,x:number,y:number,w:number,h:number) {
    x+=ox; y+=oy
    left=Math.min(left,x-1); right=Math.max(right,x+w)
    top=Math.min(top,y-1); bottom=Math.max(bottom,y+h)
    let start=y*size+x
    for(let i=0;i<h;i++,start+=size)for(let j=0;j<w;j++)data[start+j]=c
  }
  function box(c:number,x:number,y:number,w=1,h=1) {
    span(c,Math.round(2*x),Math.round(2*y),Math.round(2*w),Math.round(2*h))
  }
  function oval(c:number,x:number,y:number,rx:number,ry:number) {
    x=Math.round(x*2); y=Math.round(y*2)
    rx=Math.round(rx*2); ry=Math.round(ry*2)
    for(let j=-ry;j<=ry;j++){
      const n = Math.round(rx*Math.sqrt(1-(j/(ry+.28))**2))
      span(c,x-n,y+j,n*2+1,1)
    }
  }
  function stroke(c:number,x:number,y:number,u:number,v:number,w:number) {
    // Clip bounds are determined by the endpoints. Most strokes are a
    // single pixel wide, including every outlined edge of a polygon.
    const dx=u-x,dy=v-y
    const n=Math.max(Math.abs(dx),Math.abs(dy),1)
    left=Math.min(left,ox+Math.min(x,u)-1)
    right=Math.max(right,ox+Math.max(x,u)+w)
    top=Math.min(top,oy+Math.min(y,v)-1)
    bottom=Math.max(bottom,oy+Math.max(y,v)+w)
    const start=(oy+y)*size+ox+x
    if(w===1){
      for(let k=0;k<=n;k++)data[start+Math.round(dx*k/n)+size*Math.round(dy*k/n)]=c
      return
    }
    if(w===2){
      for(let k=0;k<=n;k++){
        const i=start+Math.round(dx*k/n)+size*Math.round(dy*k/n)
        data[i]=data[i+1]=data[i+size]=data[i+size+1]=c
      }
      return
    }
    for(let k=0;k<=n;k++){
      let i=start+Math.round(dx*k/n)+size*Math.round(dy*k/n)
      for(let j=0;j<w;j++,i+=size)for(let l=0;l<w;l++)data[i+l]=c
    }
  }
  function line(c:number,x:number,y:number,u:number,v:number,w=1) {
    stroke(c,Math.round(2*x),Math.round(2*y),Math.round(2*u),Math.round(2*v),Math.round(2*w))
  }
  // Polygon fill with an explicit border so tapered feathers and flame tips stay connected.
  const xs:number[]=[]
  function poly(c:number,...p:number[]) {
    let a=size,b=-size
    for(let i=0;i<p.length;i++)p[i]=Math.round(2*p[i])
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
      stroke(c,p[j],p[j+1],p[i],p[i+1],1)
      a=Math.min(a,p[i+1]); b=Math.max(b,p[i+1])
    }
    for(let y=a;y<=b;y++){
      // Nearly every scanline crosses two edges. Inserting in order avoids
      // allocating a new comparator and sorting for each row.
      let count=0
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        if((p[i+1]>y)!==(p[j+1]>y)){
          const x=Math.round(p[i]+(y-p[i+1])*(p[j]-p[i])/(p[j+1]-p[i+1]))
          let k=count++
          while(k>0&&xs[k-1]>x){xs[k]=xs[k-1];k--}
          xs[k]=x
        }
      }
      for(let i=0;i<count-1;i+=2) span(c,xs[i],y,xs[i+1]-xs[i]+1,1)
    }
  }
  function round(p:Ramp,x:number,y:number,w:number,h:number) {
    oval(p[0],x,y,w,h)
    oval(p[1],x,y-1,w-1,h-1)
    oval(p[2],x,y-1,w-1,h-2)
    oval(p[3],x-1,y-2,w-2,h-2)
    oval(p[4],x-2,y-h+2,Math.max(1,w-4),1)
  }

  const walking=pose==='walk', attacking=pose==='attack', hit=pose==='hit'
  const idle=pose==='idle'
  const longCycle=walking||idle||attacking
  const riding=pose==='ride'
  const cycle=pose==='wings'?frame/32:(idle&&frame===16?11:frame)/(longCycle?16:8)
  const beat=Math.floor(cycle*8), phase=cycle*Math.PI*2
  const sin = Math.sin(phase), cos=Math.cos(phase)
  const blink = (idle&&frame===16) || (hit && frame<4)
  const footfall=Math.cos(phase*2-1.6)
  const rise = walking?snap(-.75+footfall): idle?snap(sin*.5):0
  const thrust = attacking ? [-1,-2,-3,1,6,5,3,1][beat] : hit ? [-3,-4,-3,-2,-2,-1,0,0][beat] : 0
  const dx = Math.sin(d*Math.PI/8), dy=Math.cos(d*Math.PI/8)
  // The heading is already in screen coordinates. Invert the foreshortening
  // along that ray to obtain the distance travelled on a 45° ground plane.
  const ground=1/Math.sqrt(1+dy*dy)
  const attack=attacking&&id>=0?choreography(id,skill===3?0:skill,frame,evo):undefined
  const x = attack?snap(attack.push*dx + attack.sway*dy):Math.round(thrust*dx)
  const y = attack?snap((attack.push*dy - attack.sway*dx)*.65 - attack.height):Math.round(thrust*dy*.65) + (attacking?[0,1,2,-1,-3,-2,-1,0][beat]:hit?[0,-2,-3,-2,-1,0,0,0][beat]:rise)
  const rear=d>4, side=d===4, straight=d===0||d===8
  // How far the body has turned away from the head-on axis.
  const oblique=Math.min(d,8-d)
  const both=[-1,1]
  function gem(p:Ramp,x:number,y:number,w:number,h:number) {
    poly(p[0],x,y-h,x+w,y,x,y+h,x-w,y)
    poly(p[2],x,y-h+1,x+w-1,y,x,y+h-1,x-w+1,y)
    poly(p[4],x,y-h+1,x,y+1,x-w+1,y)
    line(p[3],x+1,y+1,x+w-1,y)
    line(p[4],x+.5,y+.5,x+w-.5,y,.5)
    line(p[5],x-1,y-.5,x,y-h+1,.5)
    box(white,x-.5,y-1,.5,.5)
  }

  if(id===-1){
    const job=character?.job??(gear?0:undefined), style=character?.style??0
    const hair=hairColors[character?.hair??0]
    const skin=complexions[character?.skin??0]
    const blue=job===undefined?defaultCoat:gear&&gear.equipped[2]<0?travelCloth:coats[job]
    const red=job===undefined?defaultScarf:scarves[job]
    const spell=attacking?castPose(job??0,skill,frame):undefined
    const hue=[mint,gold,aqua,plum][skill]
    const thread=(c:number,a:number,b:number,u:number,v:number)=>line(c,a,b,u,v,.5)
    const dot=(c:number,a:number,b:number)=>box(c,a,b,.5,.5)
    const facing=[0,0,1,1,1][oblique]
    const bob=snap(walking?2*Math.sin(phase*2-1.6)+sin:Math.sin(phase-.85))
    const weight=walking?snap(Math.sin(phase+.35)*dy*1.25):0
    const torso=riding?snap(dx*2.6):spell?snap(spell.lean*dx+spell.turn*dy):x+weight+(walking?snap(dx*(2.5+.45*footfall)):0)
    // Plant the caster's feet while the upper body leans into the gesture.
    const leanY=spell?snap(spell.bend+spell.lean*dy*.4):walking?[0,1,1.5,1,.5,-.5,-1.5,-1][frame&7]:Math.max(-2,Math.min(2,y))
    const belt=leanY-17
    const shoulder=belt-11+(idle?snap(.5*cos):walking?snap(dy*1.5+.5*footfall):0)
    const breadth=[6,6,5,4,2][oblique]+(job===0?1:0)
    const wind=riding?6:walking?4:spell?snap(spell.release*4+spell.energy):0
    const kit=gear?wornGear(gear,job??0,d,phase,wind,{line,poly,oval,box,gem},
      {ink,white,skin,cloth:red,coat:blue,materials,jewel:[red,aqua,green][job??0]}):undefined
    const hasCape=!kit||kit.tier(6)>=0
    // Let the two fabric layers trail the body at slightly different phases.
    const tail=[-17,-18,-19,-20,-21][oblique]-wind+snap(cos*1.5)
    const tip=11+bob-wind*2
    function mantle(){
      move(torso,shoulder)
      if(kit)return kit.cape()
      // Split, lined travelling cloak, tapered over the trailing leg.
      const lean=[-3,-4,-6,-8,-10][oblique]+snap(Math.cos(phase-.35)*(walking?1.5:.5))
      const hem=19+snap(1.6*Math.sin(phase-.65))-wind
      poly(red[0],-5,-2,4,0,lean+7,hem-4,lean,hem-3,lean-4,hem,lean-9,hem+1,lean-7,hem-4)
      poly(red[1],-5,-2,3,1,lean+5,hem-6,lean-4,hem-2,lean-8,hem,lean-6,hem-6)
      poly(red[2],-5,-1,1,1,lean-2,hem-6,lean-5,hem-3,lean-7,hem-2)
      // Pleated lining and narrow brass embroidery follow the swinging hem.
      poly(red[0],-2,3,lean+3,hem-6,lean-1,hem-6)
      poly(red[3],-4,2,lean-5,hem-5,lean-6,hem-3,lean-5,hem-8)
      thread(red[4],-5,3,lean-6,hem-4)
      thread(red[1],-2,5,lean-4,hem-3)
      thread(red[0],-2,4,lean-2,hem-4)
      thread(gold[2],lean-7,hem-1,lean+3,hem-5)
      thread(gold[4],lean-6,hem-1.5,lean-4,hem-2)
      thread(gold[3],lean-6.5,hem-1.5,lean-6,hem-4)
      thread(red[3],lean-2,hem-6,lean,hem-8)
    }
    // Load-bearing straps and back pieces turn with the rib cage. The upper
    // edge peeks above the far shoulder even when seen from the front.
    function regalia(){
      move(torso,shoulder)
      if(kit)return kit.weapon()
      const offset=-[5,7,8,8,8,7,5,3,0][d]
      if(job===0){
        const r=[3,3,3,2,2,3,4,6,7][d]
        move(torso+offset,shoulder+7)
        poly(ink,-r,-5,0,-8,r,-5,r,3,0,10,-r,3)
        poly(gold[2],.5-r,-4.5,0,-7.5,r-.5,-4.5,r-.5,3,0,9,.5-r,3)
        poly(gold[4],.5-r,-4.5,0,-7.5,r-.5,-4.5,0,-5,1-r,-3)
        poly(steel[1],1-r,-4,0,-6,r-1,-4,r-1,2,0,8,1-r,2)
        poly(steel[3],1-r,-4,0,-6,0,7,1-r,2)
        thread(steel[5],1-r,-4,0,-5.5)
        if(r>=3){
          for(const s of both){
            thread(gold[3],0,1,(r-1)*s,-2)
            thread(gold[4],0,2,(r-1)*s,0)
            dot(gold[5],(r-1)*s,-2)
          }
          gem(gold,0,0,2,3)
          gem(red,0,0,1,1.5)
        }
      }else if(job===1){
        const a=offset-6
        const top=-11+snap(bob*.5)
        line(ink,a-1,top,offset+4,18,2.5)
        line(brown[2],a-.5,top,offset+4.5,18,1.5)
        thread(gold[3],a-.5,top,offset+4.5,18)
        for(let i=0;i<3;i++)thread(gold[4],a+i*.5,top+4+i,a+2+i*.5,top+3+i)
        // Lunar crescent framing a suspended sapphire.
        poly(gold[1],a,top+4,a-5,top,a-5,top-5,a-2,top-8,a-3,top-3,a,top+1,a+3,top-2,a+3,top-5,a+5,top-1,a+3,top+3)
        poly(gold[3],a,top+3,a-4.5,top,a-4.5,top-5,a-2.5,top-7,a-3.5,top-3,a,top+2,a+4,top-2,a+3,top+2)
        thread(gold[5],a-4.5,top-5,a-4.5,top-1)
        thread(cream[5],a-3,top+1,a,top+3)
        gem(aqua,a,top-2.5,2,3)
        thread(aqua[5],a-1,top-3,a+.5,top-3)
      }else if(job===2){
        const a=offset-3
        for(let i=0;i<3;i++){
          const x=a-3+i*2.5, y=-11+(i===1?-3:0)+snap(bob*.5)
          line(ink,x-.5,y,a+1+i,5,1.5)
          thread(cream[3],x,y,a+1+i,5)
          poly(brown[0],x-1.5,y-2,x+1,y,x+2,y+5,x-1,y+3)
          poly(red[3],x-1,y-1,x+.5,y+.5,x+1.5,y+4,x-.5,y+3)
          thread(gold[4],x-.5,y,x+1,y+4)
          dot(cream[5],x-.5,y)
        }
        poly(brown[0],a-2,-3,a+5,-5,a+9,11,a+5,14,a+2,13)
        poly(brown[2],a-1,-2,a+4,-4,a+8,11,a+4,13)
        thread(brown[4],a,-2,a+4,12)
        line(gold[2],a-2,-3,a+5,-5,1.5)
        thread(gold[4],a-2,-3,a+5,-5)
        thread(gold[4],a,1,a+6,-1)
        thread(gold[3],a+3,9,a+8,7)
        gem(green,a+4,4,2,2.5)
      }
    }
    function scarf(){
      move(torso,shoulder)
      if(!hasCape)return
      const fold=tip-3, lift=snap(Math.sin(phase+.3))
      poly(red[0],-7,3,tail+9,tip+2+lift,tail+3,tip+5,tail+8,tip+5+lift,-6,5)
      poly(red[2],-7,3.5,tail+9,tip+2.5+lift,tail+4,tip+5,tail+8,tip+4+lift,-7,4.5)
      thread(red[4],tail+5,tip+4.5,tail+9,tip+2+lift)
      thread(red[3],tail+10,tip+1.5+lift,-7,3)
      poly(red[0],-1,-4,-10,2,tail,fold,tail+2,tip,tail,tip+2,tail+6,tip+1,-2,1)
      poly(red[2],-2,-4,-10,2.5,tail+.5,fold,tail+2.5,tip,tail+1,tip+1.5,tail+6,tip,-3,1)
      poly(red[3],-8,2,tail+6,fold,tail+1,fold+.5,tail+3,tip-.5,tail+7,tip-1)
      thread(red[4],tail+1,fold,tail+5,fold)
      thread(red[1],tail+2.5,tip,tail+6,tip-.5)
      thread(red[1],tail+7,tip-1,-6,2)
      thread(gold[4],tail+3,fold,tail+4,tip-.5)
      thread(gold[2],tail+4,tip-.5,tail+3,tip+1)
      thread(red[4],tail+7,fold,-9,2.5)
      dot(gold[5],tail+3.5,fold+.5)
    }
    if(!rear)mantle()
    if(!rear)regalia()
    if(!rear)scarf()
    function leg(s:number){
      const base=spell?0:x+weight
      move(base,belt)
      const step=(frame+(s<0?8:0))&15
      const stride=walking?runFoot[step]*ground:2*s
      const u=s*(walking?[3,3,2.5,1.5,0]:[3,3,3,2,1])[oblique]
      const a=riding?snap(u*1.85+1.5*dx+s):walking?u+snap(stride*dx)-weight:u+Math.round(stride*dx)+s
      // On the receding half of a stride the toe is already foreshortened
      // into the hip. Preserve the boot silhouette as the heel comes up.
      const heel=runLift[step]*(1-.30*dy*dy)+.55*Math.max(0,runRoll[step])*dx
      const floor=riding?12+s*dx:16-leanY+(walking?snap(Math.max(-9,stride*dy-heel)-s*dx):Math.min(1,Math.round(stride*dy*.54)))
      const knee=riding?snap(u*1.85+dx*6+s):walking?u+snap(dx*ground*runKnee[step]):u+Math.round(stride*dx*.4)+facing+(spell?snap((spell.bend+spell.lean)*dx*.6+dy*spell.turn*.5):0)
      const bend=riding?-3:walking?snap(Math.max(floor-19,runThigh[step]-7+dy*ground*runKnee[step]*.58-s*dx*.65)):0
      poly(ink,u-3,-1,u+2,0,knee+2,9+bend,a+1,floor,a-2,floor,knee-2,9+bend)
      poly(blue[1],u-2,0,u+1,1,knee+1,8+bend,a,floor-2,knee-2,8+bend)
      line(blue[2],u-1.5,2,knee-1.5,7+bend,1.5)
      thread(blue[3],u-1.5,3,knee-1.5,6+bend)
      move(base,belt+bend)
      const h=floor-bend
      thread(blue[0],knee-1,4.5,knee+1,6)
      thread(blue[3],knee-.5,5,knee+1,5.5)
      thread(slate[2],knee-2,7,knee+1,7)
      // Tapered riding boots, with a folded cuff, two bands and a steel toe.
      const ankle=h-3
      poly(ink,knee-2.5,7,knee+2,7,a+2,ankle,a+1,h,a-2.5,h,a-2,ankle)
      line(brown[1],knee-1.5,8,a-1.5,ankle,3)
      line(brown[2],knee-1.5,9,a-1.5,ankle,1.5)
      thread(brown[3],knee-1.5,9,a-1.5,ankle)
      thread(brown[0],knee,9,a+.5,ankle)
      box(brown[0],knee-2.5,7.5,5,2)
      box(brown[3],knee-2,7.5,4,.5)
      box(brown[2],knee-2,8,2,.5)
      box(gold[3],knee-1,7.5,1.5,1)
      dot(gold[5],knee-1,7.5)
      thread(brown[0],a-2,ankle-1,a+1.5,ankle)
      thread(brown[3],a-2,ankle-1.5,a,ankle-1)
      dot(gold[3],a-.5,ankle-1)
      const pitch=walking?snap(runRoll[step]*dx):0
      const toe=a+1.5+facing-snap(Math.max(0,pitch)*.35)
      const tip=h+pitch
      poly(ink,a-2,ankle,a+1,ankle,toe+1,tip-1,toe+1,tip,a-2,h)
      poly(brown[1],a-1.5,ankle,a+.5,ankle,toe+.5,tip-1.5,toe,tip-1,a-1.5,h-1)
      thread(brown[3],a-1.5,ankle,a,ankle+.5)
      thread(brown[2],a-1.5,h-.5,toe,tip-.5)
      if(!rear){
        poly(slate[1],toe-2,tip-2,toe,tip-2,toe+.5,tip-1,toe-2,tip-1)
        thread(slate[3],toe-2,tip-2,toe,tip-1.5)
        dot(slate[4],toe-1.5,tip-2)
      } else {
        thread(brown[3],a-1.5,h-2,a+1,h-2)
        dot(gold[2],a,h-2)
      }
      kit?.leg(knee,a,h,toe,tip)
    }
    leg(1)
    leg(-1)
    const leadingSide=rear&&(character||spell)?1:-1
    function arm(s:number,foreground=false){
      const step=(frame+(s<0?0:8))&15
      const pump=walking?runHand[step]:0
      move(torso+snap(pump*dx*.16),shoulder-s*[0,0,1,2,2][oblique]+snap(dy*pump*.12))
      const u=s*breadth
      const active=s===leadingSide
      const lead=spell?(active?spell.lead:spell.counter):0
      const spread=spell?(active?spell.spread:spell.open):1
      const raise=spell?(active?spell.raise:spell.brace):0
      const extend=spell&&active?spell.release*(skill===1?s*3.5:skill===2?dx*2.5+(rear?4:0):0):0
      const a=riding?snap(u*.8+dx*6):spell?u+snap(s*(1+(spread-1)*Math.abs(dy))+lead*dx+extend):walking?u+snap(dx*pump*ground-s*dy*dy*pump*.26):u+s
      const v=riding?8+dy*2:walking?snap(runWrist[step]+dy*pump*.29):12+snap(lead*dy*.45-raise-s*(spread-1)*dx*.2)
      const elbow=spell?snap((u+a)*.5+s*(1.5+spell.energy)+dx*(spell.load*2-1)):walking?u+snap(dx*runElbow[step]*ground+s*dy*dy):u+s*2-facing
      const middle=walking?snap(6.5-runElbow[step]**2*.09+dy*runElbow[step]*.25):snap(v*.48+(spell?spell.energy*2:0))
      if(!foreground){
        line(ink,u-2,-1,elbow-2,middle-1,4.5)
        line(blue[1],u-1.5,0,elbow-1.5,middle-2,3)
        line(blue[3],u-1,0,elbow-1,middle-2)
        thread(blue[4],u-1,1,elbow-1.5,middle-2)
        thread(blue[0],elbow-1.5,middle-3,elbow+.5,middle-2.5)
        if(kit)kit.shoulder(u,s,elbow,middle)
        else{
          // Lacquered shoulder guard with gilt lip and rivets.
          poly(ink,u-2,2,u-2,-.5,u, -1.5,u+2,0,u+2.5,2,u,3)
          poly(brown[2],u-2,1,u-1.5,0,u,-1,u+1.5,0,u+2,1.5,u,2)
          poly(brown[3],u-2,1,u-1,0,u,-.5,u+1,1)
          thread(gold[2],u-2,1.5,u,2)
          thread(gold[3],u,2,u+2,1.5)
          thread(brown[4],u-1.5,.5,u,-.5)
          dot(gold[5],u-1,.5)
          dot(gold[4],u+.5,.5)
          if(job===0){
            poly(steel[0],u-4,2,u-3,-1,u,-3,u+3,-2,u+4,2,u+2,4,u-3,4)
            poly(steel[2],u-3.5,2,u-2,-1,u,-2.5,u+2.5,-1.5,u+3.5,2,u+1.5,3.5,u-2.5,3)
            poly(steel[4],u-3,1,u-2,-1,u,-2,u+2,-1.5,u+2.5,.5,u,-.5)
            thread(steel[5],u-2,-.5,u,-2)
            thread(gold[4],u-3,1.5,u+2.5,2)
            thread(gold[2],u-3,2,u+2,2.5)
            dot(gold[5],u-2,1.5)
            poly(steel[0],u-3.5,2,u+3,2,u+3.5,4.5,u,5.5,u-3.5,4)
            poly(steel[3],u-3,2.5,u+2.5,2.5,u+3,4,u,5,u-3,3.5)
            thread(steel[5],u-3,2.5,u,3.5)
            thread(gold[4],u-2.5,4,u,5)
            dot(gold[5],u+1,4)
          }else if(job===1){
            poly(red[1],u-3,-1,u+2,-1,elbow+3,middle+3,elbow,middle+6,elbow-3,middle+4)
            poly(red[3],u-2,-1,u+1,-1,elbow+2,middle+2,elbow,middle+4,elbow-2,middle+3)
            thread(red[4],u-1,0,elbow-1,middle+3)
            thread(gold[4],elbow-2,middle+3,elbow,middle+4)
          }else if(job===2){
            poly(green[1],u-3,0,u,-3,u+3,0,u+4*s,5,u+2*s,4,u+2*s,6,u-2,3)
            poly(red[3],u-2,0,u,-2,u+2,0,u+3*s,4,u+s,3,u+s,4,u-1,2)
            thread(green[4],u,0,u+2*s,3)
          }
        }
        if(spell&&active&&!rear)return
      }
      if(kit)kit.glove(elbow,middle,a,v)
      else{
        // Three-quarter leather bracer and glove.
        line(ink,elbow-2,middle-1,a-2,v-2,4)
        line(brown[1],elbow-1.5,middle-.5,a-1.5,v-2,3)
        line(brown[2],elbow-1,middle,a-1,v-2,1.5)
        thread(brown[3],elbow-1.5,middle,a-1.5,v-2)
        thread(brown[4],elbow-1.5,middle,elbow+1,middle-.5)
        thread(brown[0],elbow-1.5,middle+.5,elbow+1,middle)
        thread(gold[3],a-1.5,v-1,a+1,v-1.5)
        oval(ink,a,v+.5,1.5,1.5)
        box(brown[1],a-1,v,2,1.5)
        box(brown[2],a-1,v,1,1)
        box(brown[3],a-1.5,v-.5,1,1)
        dot(brown[4],a-1.5,v-.5)
        for(let j=0;j<3;j++) dot(brown[3],a-1+j,v+1)
      }
      if(active){
        gem(gold,a,v-3,2,2.5)
        poly(crystal[1],a,v-5,a+1.5,v-3,a,v-1,a-1.5,v-3)
        poly(crystal[3],a,v-4.5,a+1,v-3,a,v-1.5,a-1,v-3)
        thread(crystal[5],a,v-4,a-.5,v-3)
        dot(crystal[4],a,v-2.5)
      }
      if(spell&&spell.energy>.2&&(active||skill===0||skill===3)){
        const n=snap(spell.energy*1.75+spell.release*1.5)
        const gx=a+snap(dx*n*.5),gy=v-snap(n*.65)
        gem(hue,gx,gy,n,n+.5)
        line(hue[4],a,v-2,elbow,middle,.5)
        thread(white,gx,gy-n,gx,gy+n*.5)
        thread(hue[5],gx-n,gy,gx+n,gy)
        if(spell.release>.25){
          const r=n+1
          for(const j of both){
            thread(hue[4],gx+j*r,gy,gx+j*(r+2),gy)
            thread(hue[4],gx,gy+j*r,gx,gy+j*(r+2))
          }
        }
      }
    }
    arm(1)
    move(torso,shoulder)
    const w=[6,6,6,5,4][oblique]
    poly(ink,-w,0,w,0,w-2,10,w+1,16,2,17,-1,14,-4,18,-w-2,17,1-w,11)
    poly(blue[2],1-w,0,w-1,0,w-2,10,w,15,2,16,-1,13,-4,17,-w-1,16,2-w,10)
    poly(blue[3],1-w,1,2,2,-1,12,-4,15,-w,15,2-w,10)
    // Tailored blue coat. The gold piping follows both panels of the split.
    thread(blue[4],1-w,2,2-w,7)
    thread(blue[2],-w+1,4,-w+4,7)
    thread(blue[3],w-2,4,w-2.5,8)
    thread(blue[1],-w+2,7,-w+5,9)
    thread(blue[1],1,12,3,14)
    thread(blue[1],-1,12,-4,16)
    thread(blue[2],-4,12,-3,14)
    thread(blue[4],2-w,12,-w,15)
    thread(blue[5],-w,15,2-w,15.5)
    thread(blue[3],2,14,w-1,14.5)
    thread(gold[3],-w-.5,16,-4,17)
    thread(gold[4],-4,17,-2.5,15)
    thread(gold[3],2,16,w,15)
    dot(gold[5],-w,16)
    dot(gold[5],3,15.5)
    const placket=[0,1,2,3,4][oblique]
    line(blue[1],placket,3,placket,14)
    thread(blue[4],placket-.5,3,placket-.5,8)
    for (const z of [5.5,7.5,13]){
      box(gold[3],placket,z,1,.5)
      dot(gold[5],placket,z)
    }
    if(kit)kit.cuirass(w,placket)
    else if(job===0){
      poly(steel[1],1-w,2,w-1,2,w-2,8,placket,10,2-w,8)
      poly(steel[3],1-w,2,w-1,2,w-2,6,placket,8,2-w,6)
      poly(steel[4],1-w,2,placket,3,placket,6,2-w,5)
      thread(steel[5],2-w,4,placket,5.5)
      thread(gold[3],2-w,7,placket,9)
      thread(gold[3],placket,9,w-1,7)
    }else if(job===1){
      const drape=-snap(2*dx+cos*1.5)
      for(const s of both){
        const u=(w-2)*s
        const end=(w+1)*s+drape
        poly(red[0],u,9,end+s*2,22,end,24,0,15,0,10)
        poly(red[2],u,10,end+s,22,end,23,0,15,0,10)
        poly(red[3],u,10,end,22,end-2*s,19)
        thread(gold[4],u,10,end+s,22)
        thread(gold[3],end+s,22,end-3*s,18)
        dot(gold[5],end,21.5)
      }
    }
    // Saddle leather strap, two keepers and brass pin buckle.
    line(brown[0],w-2,1,-4,9,2)
    line(brown[2],w-2,1,-4,9,1.5)
    thread(brown[4],w-2,1,-4,9)
    thread(brown[3],w-1.5,2,-3.5,10)
    thread(gold[3],-.5,5.5,1,7)
    thread(gold[4],-1.5,6.5,0,8)
    dot(gold[5],0,6)
    box(brown[0],-5,9,11,3)
    box(brown[2],-4.5,9.5,10,1.5)
    box(brown[3],-4.5,9.5,10,.5)
    for (const a of [-3,-1.5,2.5,4]) dot(brown[0],a,10.5)
    box(gold[2],placket-1,9,3,2.5)
    box(gold[3],placket-1,9,3,2)
    box(brown[1],placket-.5,9.5,2,1.5)
    box(gold[4],placket-1,9,2,.5)
    box(gold[3],placket-.5,10.5,1,.5)
    dot(gold[5],placket-1,9)
    box(brown[0],-6,10,4,4)
    box(brown[2],-5.5,10.5,3,3)
    box(brown[3],-5.5,10,3,1.5)
    box(brown[4],-5,10,2,.5)
    dot(gold[4],-4.5,11)
    if(rear)mantle()
    if(rear)regalia()
    if(d>=1&&job===undefined){
      move(torso-[0,5,6,7,6,5,3,2,0][d],shoulder+(rear?8:6))
      const r=[0,2,3,3,3,4,5,5,5][d]
      // Arched flap, buckled straps and the waxed bedroll.
      poly(ink,-r,-5,r,-5,r,4,r-1,5.5,-r+1,5.5,-r,4)
      box(brown[1],.5-r,-4,2*r-.5,8.5)
      box(brown[2],1-r,-4,2*r-1.5,8)
      poly(brown[0],-r,-3,r,-3,r,0,0,2,-r,0)
      poly(brown[3],-r+.5,-3,r-.5,-3,r-.5,-.5,0,1,-r+.5,-.5)
      thread(brown[4],-r+.5,-1,0,.5)
      thread(brown[4],0,.5,r-.5,-1)
      thread(brown[3],2-r,3,r-1,3)
      thread(brown[4],1-r,3,2-r,3)
      box(brown[0],-1,-1,2.5,4)
      box(gold[2],-1,-.5,2.5,2)
      box(gold[4],-1,-.5,2.5,.5)
      box(brown[2],-.5,0,1.5,.5)
      dot(gold[5],-.5,0)
      if(r>2){
        for(const s of both){
          const a=s*(r-1.5)
          box(brown[1],a-.5,-3,1,7)
          box(brown[4],a-.5,-2.5,.5,2.5)
          box(brown[3],a-.5,2,.5,2)
          dot(gold[3],a,1)
        }
      }
      box(ink,-r-1,-6,2*r+2.5,4)
      box(cream[1],-r-.5,-5.5,2*r+1,3)
      box(cream[2],-r-.5,-5,2*r+1,2)
      box(cream[4],-r,-5,2*r,.5)
      for(const s of both)box(brown[1],s*(r-1)-.5,-5.5,1,3)
      if(d<6) {
        oval(cream[0],-r-.5,-4,1,1.5)
        oval(cream[3],-r-.5,-4,1,1)
        thread(cream[1],-r-1,-4,-r,-4.5)
        dot(cream[0],-r-.5,-3.5)
      }
    }
    arm(-1)
    if(rear)scarf()
    move(torso,shoulder-1)
    // Collar folds meet under the jaw. A miniature compass pins the scarf.
    const wrap=rear?0:oblique*.5
    poly(red[0],-7,-3,5,-3,7,1,1+wrap,5,-7,2)
    poly(red[2],-6,-3,5,-3,6,1,1+wrap,4.5,-6,1)
    poly(red[1],-6,-2,5,-2,5,0,2+wrap,2,-4,-1)
    poly(red[3],-6,-1.5,2+wrap,2.5,5,1,2+wrap,3.5,-5,1)
    thread(red[4],-5,-.5,-1,1.5)
    thread(red[4],-3,1.5,1+wrap,3)
    thread(red[1],-4,2,0,3.5)
    thread(red[1],4+wrap,1.5,6,.5)
    thread(red[3],4+wrap,0,5,-1)
    if(rear){
      poly(red[1],-6,-3.5,-2,-2.5,1,-3,6,-3,4,-1,0,0,-4,-1)
      thread(red[3],-6,-2.5,-2,-1)
      thread(red[2],3,-2,5,-3)
      thread(red[3],-1,1.5,3,.5)
    }
    const pin=-5.5+wrap
    oval(gold[0],pin,1.5,1.5,1.5)
    oval(gold[3],pin,1.5,1,1)
    oval(blue[1],pin,1.5,.5,.5)
    dot(gold[5],pin-.5,1)
    dot(crystal[4],pin,1.5)
    kit?.amulet()
    if(spell&&!rear)arm(-1,true)
    move(torso+facing-snap(weight*.5)+(walking?snap(dx*1.75):0),shoulder-10-(walking?snap(leanY*.32-.5-dy):0))
    // The part, nose, jaw and ears follow different arcs as the head turns.
    // Eye foreshortening is independent of the shoulder animation.
    const chin=[0,1,2.5,4,5,4,3,1,0][d]
    const ear=[-5.5,-5,-4,-2,0,2.5,4.5,5.5,6][d]
    const nose=[0,1.5,3.5,5.5,6.5][d]
    const part=[1,1.5,2,3,3.5,3,2,1,0][d]
    oval(ink,0,-.5,6,6.5)
    if(style===3){
      const lock=-5-snap(dx*3)
      const end=lock-1+snap(sin*1.5)-(walking?3:0)
      poly(hair[0],-5,-3,3,-4,4,6,lock+4,10,end+3,15,end+2,12,end-2,16,end-1,12,end-4,13,lock-2,6)
      poly(hair[1],-5,-2,1,-1,3,6,lock+3,9,end+2,13,end+1,11,end-1,14,end,10,end-3,12,lock-1.5,6)
      poly(hair[2],-5,-2,-1,-1,lock+.5,6,end,10,end-2,11,lock-1,6)
      thread(hair[3],-5,0,lock-.5,6)
      thread(hair[3],lock-.5,6,end-1,10)
      thread(hair[4],lock-1,5,lock-1,7)
      thread(hair[2],lock+3,6,end+2,10)
      if(straight&&!rear){
        poly(hair[0],4,-1,6,-1,7,5,9,10,7,9,6,13,4,6)
        poly(hair[2],5,0,5.5,0,7,6,8,9,6.5,7,6,11,5,6)
        thread(hair[3],6,1,7,7)
      }
    }
    oval(hair[0],0,-1,6,6)
    if(!rear){
      const edge=[5.5,6,6,6.5,6.5][d]
      const angle=ear+1.5
      poly(skin[0],ear,-1,edge,-1,edge,5.5,chin+1,8,chin-1,8,angle,6.5,ear,4)
      poly(skin[2],ear,-1,edge,-1,edge,5,chin+1,7.5,chin-1,7.5,angle,6,ear,3.5)
      poly(skin[3],ear+1,0,edge-.5,-1,edge,4.5,chin+1,7,chin-1,7.5,angle,5.5)
      poly(skin[4],ear+2,1.5,edge-.5,0,edge-.5,4.5,chin+.5,7,chin-1.5,6.5,angle+.5,4.5)
      // Warm reflected light under the fringe and on the cheekbone.
      poly(skin[3],ear+.5,-1,edge,-1,edge,1,nose,1.5,ear+2,.5)
      thread(skin[5],angle+.5,4,angle+2,4.5)
      dot(skin[2],angle+1,5)
      dot(skin[2],angle+2,5.5)
      if(!d){
        oval(brown[0],5.5,3,1,1.5)
        oval(skin[3],5.5,3,1,1)
        box(skin[4],5,2,1.5,.5)
        box(skin[1],5,3,1,.5)
        dot(skin[2],5.5,3.5)
      }
      for(const s of both){
        if(side&&s>0) continue
        const e=(s<0?[-2.5,-1.5,0,2.5,4.5]:[2.5,3.5,5,6])[d]
        const width=s>0 && d>1 ? .5 : 1
        const brow=attacking ? .5 : 0
        thread(hair[0],e-width*s,1+brow,e+width*s,.5)
        thread(hair[1],e-s*.5,1.5+brow,e+width*s,1)
        if(blink){
          thread(brown[0],e-width,3,e+width,3)
          thread(skin[2],e-width,3.5,e+.5,3.5)
          continue
        }
        // Keep the pupil away from the lid's catch light even in profile.
        box(cream[5],e-width,2.5,2*width+.5,1.5)
        box(black,e-width,2,2*width+.5,.5)
        if(s<0||d<2) dot(brown[1],e+(width+.5)*s,2)
        const iris=e+(d>0 && s<0 ? .5 : 0)
        box(black,iris-.5,2.5,1.5,1.5)
        box(aqua[2],iris-.5,3,1,.5)
        box(aqua[3],iris-.5,3.5,1,.5)
        dot(aqua[4],iris-.5,3.5)
        dot(white,iris-.5,2.5)
        dot(brown[0],e+width*s,2.5)
        thread(skin[2],e-width,4,e+width,4)
      }
      thread(skin[3],nose-.5,3,nose-1,4.5)
      thread(skin[2],nose-.5,5,nose,5)
      box(skin[5],nose,4,1,.5)
      if(side){
        box(skin[3],6.5,4,.5,1)
        dot(skin[5],6.5,4.5)
      }
      thread(skin[1],chin-1.5,6,chin+1.5,6)
      thread(brown[1],chin-.5,6,chin+1,6)
      dot(skin[2],chin+1.5,5.5)
      box(skin[5],chin-.5,6.5,1.5,.5)
      if(attacking&&beat===4) box(skin[0],chin-.5,6.5,1.5,.5)
    }
    // Loose lower layers are shorter against the neck than at the temples.
    if(d>0){
      const nape=rear?5.5:ear
      poly(hair[1],-6,-3,nape,-3,nape,3,nape-1,5,nape-2,4,-4,5.5,-4.5,4,-7,4.5,-6,2,-7,1)
      poly(hair[2],-6,-3,-3,-3,-5,1,-6,3,-5.5,1,-7,1.5)
      thread(hair[3],-6,-1,-6.5,1)
      thread(hair[3],-5,0,-5.5,2)
      thread(hair[0],-4,2,-5.5,4)
    }
    if(rear){
      poly(hair[1],-5,-2,6,-3,6.5,3,5,2,5,4.5,3,3.5,3,5,1.5,4,.5,5.5,-1,4.5,-3,5.5,-3,3)
      poly(hair[2],-4,-1,4,-2,5,2,3,1,3.5,3.5,1,2,.5,4,-1,2,-1.5,4,-3,2,-4,3.5)
      thread(hair[3],-4,-1,-3,1.5)
      thread(hair[3],-3.5,-1,-2,.5)
      thread(hair[3],1,0,2,1)
      thread(hair[1],-1,1,.5,3)
      thread(hair[0],2.5,2,4,4)
      if(d===5){
        poly(skin[2],4,-1,6,0,6,4,5,5,3.5,4)
        poly(skin[3],4,1,6,.5,6.5,4,5,5.5,4,4)
        thread(skin[4],5.5,2,6,4)
        thread(hair[1],4,0,4.5,2)
      }
      poly(hair[0],-3,3,1,4,4,3.5,4,5,2,4.5,1,6,-.5,5,-2,6,-3.5,5,-5,6,-4,3)
      thread(hair[2],-4,2,-3,4)
      thread(hair[3],-3,1,-1.5,3)
      thread(hair[2],-.5,2,1,4)
      thread(hair[2],2,1.5,3,3)
      thread(hair[2],-3.5,3,-4.5,4.5)
    }
    if(d<7){
      oval(hair[0],ear,3,1,1.5)
      oval(skin[3],ear,3,1,1)
      box(skin[4],ear-1,2,1.5,.5)
      box(skin[1],ear-.5,3,1,.5)
      dot(skin[2],ear,3)
      box(gold[3],ear-.5,4,1,.5)
      dot(gold[5],ear-.5,4)
    }
    if(style===1){
      // A low swept crown with a short tapered edge over each temple.
      poly(hair[1],-6,-1,-6,-4,-4,-5,-3,-7,0,-6,2,-8,3,-6,5,-6,7,-3,6,.5,4,-1,3,.5,1,-1,-2,.5,-5,-.5)
      poly(hair[2],-6,-2,-4,-5,-3,-6,-1,-5.5,2,-7,2.5,-5,4.5,-5.5,6.5,-3,5.5,-.5,4,-2,1,-.5,2,-2,-1,-1,-2,-2,-4,-1)
      poly(hair[3],-5,-3,-3,-5,-2,-4,1,-6,1,-4,4,-5,6,-3.5,4,-4,1,-3,-1,-3.5,-3,-2)
      thread(hair[4],-3,-4,-1,-5)
      thread(hair[4],1,-4,3,-5)
      thread(hair[4],4,-4,5,-3)
      dot(hair[5],-2,-4.5)
      thread(hair[2],-5,-.5,-3,-1)
      thread(hair[3],-6,-1.5,-5,-2)
      thread(hair[1],-6,1,-5,.5)
    }else if(style===2||style===3){
      const tie=-snap(dx*5)
      if(style===2){
        round(hair,tie,-8,4,3)
        thread(hair[3],tie-3,-7,tie-1,-9)
        thread(hair[4],tie-2,-9.5,tie+1,-10)
        box(gold[1],tie-2.5,-6.5,5,1.5)
        thread(gold[4],tie-2,-6.5,tie+1.5,-6.5)
        dot(gold[5],tie-1.5,-6.5)
      }
      poly(hair[1],-6.5,1,-6,-4,-3,-6.5,0,-7,4,-6,6.5,-3,6.5,.5,part,-2,ear+1,1,ear,2)
      poly(hair[2],-6,0,-5,-4,-3,-6,0,-6.5,4,-5.5,6,-3,6,0,part,-3,-2,-1.5,-4,.5)
      poly(hair[3],-6,-2,-4,-5,0,-6,4,-5,5.5,-3,part,-4,-1,-4,-3,-2)
      thread(hair[4],-5,-3,-2,-5)
      thread(hair[4],-3,-3,0,-5)
      thread(hair[4],1,-5,3,-5)
      dot(hair[5],-3,-4.5)
      thread(hair[3],-6,-1,-4,-2)
      thread(hair[1],-5,1,-1,-1)
      thread(hair[1],2,-4,5,-2)
      if(!rear){
        poly(hair[1],part,-3,part+1,-2,part,1,part-.5,-.5,ear+2,1,ear+1.5,5,ear+.5,2,ear+1,-1)
        thread(hair[2],part,-2,ear+1.5,0)
        thread(hair[3],part-1,-2,ear+2,0)
        thread(hair[2],ear+1,0,ear+1.5,3)
        thread(hair[4],ear+1.5,.5,ear+1.5,1.5)
      }
      if(style===3&&rear){
        const x=-snap(2*dx)
        poly(hair[1],-6,-1,5,-2,x+6,10,x+4,9,x+4,13,x,11,x-3,14,x-4,8,-6,11)
        poly(hair[2],-5,-2,4,-2,x+5,9,x+3,7,x+3,11,x+1,9,x-2,12,x-4,5,-5,9)
        for(let i=-4;i<=4;i+=2){
          thread(hair[3],i,-1,x+i,6)
          thread(hair[4],i,0,i-.5,2)
          thread(hair[1],x+i,4,x+i,8)
        }
      }
    }else{
      // Tousled locks. Each taper follows the split in the fringe.
      poly(hair[1],-7,-3,-4,-6,part,-7,5,-5,7,-1,6,1,5,-.5,5,0,3,-1,2,0,0,-1,-2,.5,-2,0,-4,1,-5,0,-6,1,-7,.5)
      if(!rear){
        poly(hair[1],part,-4,ear,-3,ear+1,2.5,ear+2,.5,ear+2,1,part-.5,-1)
        poly(hair[2],part,-4,ear,-3,ear+1,1,ear+2,0,ear+3,-2)
        thread(hair[3],ear+.5,-1.5,ear+1,0)
        poly(hair[1],part,-3,6,-3,7.5,0,6,0,6,.5,part,-1)
      }
      poly(hair[2],-7,-2,-5,-5,-7,-4.5,-4,-6.5,-4,-8,-2,-7.5,-2.5,-9,0,-8,3,-9,2,-7,5,-7,4.5,-6,7,-4,6,-4,8,-2,5.5,-2.5,6.5,-1,part,-3,part-2,-.5,part-2,-2.5,-3,.5,-3,-1.5,-5,0,-5,-2)
      poly(hair[3],-6,-3,-4.5,-5,-6,-5,-2.5,-6.5,-2,-8,0,-7,2,-8,1,-6.5,4,-6,5.5,-4.5,part,-5,part-2,-3,part-1.5,-5,-3,-2.5,-2,-4.5)
      thread(hair[1],-4,-2,-2.5,-3.5)
      thread(hair[1],part,-4,part-2,-1)
      thread(hair[1],part-.5,-5,part+2,-3)
      thread(hair[4],-5,-5,-3,-6)
      thread(hair[4],-3.5,-4.5,-1,-6)
      thread(hair[4],.5,-5.5,2,-6.5)
      thread(hair[4],3,-5.5,4.5,-5)
      thread(hair[5],-4,-5.5,-3.5,-5.5)
      thread(hair[5],-2.5,-5,-2,-5.5)
      thread(hair[3],-6.5,-2,-4.5,-3)
      thread(hair[3],part+1,-3.5,part+2.5,-2.5)
      thread(hair[3],-2,-1,part-1,-3)
      thread(hair[4],-6.5,-3,-5.5,-4)
      thread(hair[3],-2,-7.5,-3,-8.5)
      thread(hair[4],-3.5,-8.5,-3,-8.5)
      // A cowlick, a few flyaway strands and the split over the nearer temple.
      poly(hair[2],-3,-7.5,-2,-9.5,-.5,-10,1.5,-9,-.5,-9,-1,-7,-2,-6.5)
      thread(hair[3],-2.5,-7,-1.5,-9)
      thread(hair[4],-2,-9,-1,-9.5)
      dot(hair[5],-1,-9.5)
      thread(hair[1],-1,-8.5,0,-7)
      thread(hair[2],-5.5,-3,-7.5,0)
      thread(hair[4],-6,-3,-7,-2)
      thread(hair[5],-5.5,-4,-5,-4.5)
      thread(hair[3],3.5,-6,5.5,-5.5)
      thread(hair[1],4,-4.5,6.5,-3)
      thread(hair[4],part-.5,-5.5,part-2,-4)
      if(!rear){
        poly(hair[1],part,-2,part-1,0,part-2,1.5,part-1.5,-1)
        thread(hair[2],part,-3,part-1.5,0)
        thread(hair[3],part-1,-3,part-1.5,-2)
        thread(hair[2],ear+.5,0,ear+1,2.5)
        dot(hair[4],ear+1,1)
      }
      if(!d){
        poly(hair[1],5,-1,6,-1,5,2,4.5,1)
        dot(hair[3],5,.5)
      }
    }
    kit?.helm()
  }
  if(id>=0 && id<=2){
    const fox=id===0, deer=id===1, drake=id===2
    const E=+evo
    const p=fox?fur:deer?mint:aqua
    const hoof=fox?brown:deer?green:blue
    // Transfer weight across diagonal pairs, with the pelvis taking the
    // compression before the shoulders. The drake swims through its spine.
    const swimming=drake&&(walking||idle)
    const bound=walking&&!drake
    const roll=swimming?snap(Math.sin(phase+.3)*(walking?3.5:1.75)):walking?snap(Math.sin(phase+.3)*.95):0
    const flex=swimming?snap(cos*1.25):bound?snap(-sin*(deer?2.25:1.75)):0
    const gaitY=swimming?snap(-7.5+sin*(walking?2:1.5)):bound?snap(-1-cos*(deer?2.5:2)+Math.sin(phase*2-.5)*.8):drake?y-7:y
    const pelvisY=gaitY-(fox?13:deer?18:11)-E*3
    const spine=(drake?[0,4,8,11,13]:fox?[0,3.5,6.5,9,10]:[0,3,6,8,9])[oblique]+Math.round(dx*E*2)
    const rise=[3,3,2,1,0,-1,-2,-3,-3][d]
    const bend=snap(roll*dy+(bound?Math.cos(phase+.4)*dx*(fox?1.75:1):0))
    const hind=x-spine-bend, back=pelvisY-rise+flex
    const front=x+spine+bend, chest=pelvisY+rise-1-flex+(idle?snap(.5*cos):0)-snap(attack?.chest??0)
    const headLean=swimming?snap(dx*2+dy*roll*.7):bound?snap(dx*(fox?3.5:1)+bend*.75-dy*roll*.35):0
    const headHeight=swimming?snap(-7+Math.sin(phase+.7)*1.25):bound?snap(gaitY*.75-flex*.65+(deer?-1:4.5)):drake?y-7:y
    const hx=x+spine+headLean+(fox?[0,2,4,5,5]:deer?[0,2,3,4,4]:[0,2,4,5,6])[oblique]
      + (attack?snap(attack.reach*dx+attack.sway*dy*.55):0)
    const hy=headHeight-(fox?24:deer?31:21)-E*4+Math.round(dy*2)
      + (attack?snap(attack.bow-attack.chest+dy*attack.reach*.65):0)
    const neck=chest-2
    const swish=snap(Math.sin(phase-.9)*(drake?3:deer?1:2))
    function leaf(a:number,b:number,s:number,slope:number){
      move(a,b)
      poly(jade[0],0,.5,2*s,slope-1,4*s,slope-2,9*s,slope-2.5,6*s,slope+2,2*s,2)
      poly(jade[2],.5*s,0,3*s,slope-1,8*s,slope-2,6*s,slope+1.5,2*s,1.5)
      poly(green[3],.5*s,0,3*s,slope-1,8*s,slope-2,5*s,slope+.5,1.5*s,1)
      line(green[4],3*s,slope-1,7*s,slope-1.5,.5)
      line(green[1],.5*s,1,7*s,slope-1,.5)
      line(green[5],.5*s,.5,7*s,slope-1.5,.5)
      line(jade[4],s*3,slope+.5,s*5,slope+1.5,.5)
      line(green[4],s*5,slope,s*6,slope+.5,.5)
      line(jade[2],s*3,slope,s*3.5,slope-1,.5)
      box(green[5],4*s,slope-1,.5,.5)
    }
    function blaze(a:number,b:number,s:number,t:number,extended=false){
      move(a,b)
      const wave=snap(2*Math.sin(phase+t))
      const h=(extended?16:10)+snap((attack?.charge??0)*(evo?6:4))
      poly(red[0],0,0,s*5,1,s*9,-3,s*12,-8,s*10,-7,s*(9+wave),-h-1,s*6,-h+4,s*6,-h+1,s*2,-6)
      poly(fur[2],0,-1,s*5,0,s*9,-4,s*11,-7,s*9,-6,s*(9+wave),-h,s*5,-h+5,s*5,-h+3,s*2,-5)
      poly(fur[3],s,-2,s*5,-1,s*8,-4,s*8,-7,s*6,-5,s*5,-6,s*3,-4)
      poly(fur[4],s*2,-2,s*6,-2,s*9,-5,s*7,-4,s*(8+wave),-h+2,s*4,-5)
      poly(fur[5],s*3,-3,s*6,-3,s*7,-6,s*5,-4,s*6,-7)
      line(fur[2],s*10,-6,s*13,-10+wave)
      line(fur[3],s*9,-6,s*12,-8+wave)
      box(fur[4],s*10,-7)
      box(fur[5],s*8,-5)
      poly(ember[1],1*s,.5,4*s,-.5,7*s,-2,5*s,.5)
      poly(ember[3],s*4,-1,s*7,-2.5,s*10,-5.5,s*8,-2)
      line(ember[4],s*7,-4,s*11,-8,.5)
      line(fur[4],s*8,-5.5,s*(9+wave),-h+1,.5)
      poly(fur[5],s*4,-4.5,s*6.5,-8.5,s*6,-5.5,s*7.5,-6.5,s*5,-3)
      poly(cream[5],s*3,-3,s*5,-5,s*4.5,-3.5,s*5.5,-4,s*5,-2.5)
      line(ember[5],s*5,-6,s*5,-h+5,.5)
      line(ember[2],s*6.5,-h+3,s*(8+wave),-h+1,.5)
      box(fur[5],s*8.5,-h+5,.5,.5)
      if(extended){
        const flick=snap(2*Math.cos(phase+t+.7))
        poly(ember[2],4*s,-3,11*s,-9,16*s,-10+flick,13*s,-9+flick,18*s,-15+flick,16*s,-9+flick,11*s,-5,13*s,-5,8*s,-1,3*s,0)
        poly(ember[4],5*s,-3,10*s,-8,14*s,-9+flick,11*s,-7+flick,16*s,-12+flick,14*s,-8+flick,9*s,-4,11*s,-4,7*s,-2)
        poly(fur[5],4*s,-3,10*s,-7,8*s,-4.5,13*s,-7.5+flick,9*s,-4,7*s,-2)
        line(cream[5],5*s,-3,8*s,-4.5,.5)
      }
    }
    function fin(a:number,b:number,s:number,n:number){
      move(a,b)
      poly(blue[0],0,0,5*s,n-3,13*s,n-6,9*s,n-1,12*s,n-1,7*s,n+3,9*s,n+3,5*s,n+6,s,4)
      poly(blue[2],s,0,5*s,n-2,12*s,n-5,8*s,n,10*s,n,5*s,n+4,s,3)
      poly(aqua[3],s,0,5*s,n-2,12*s,n-5,6*s,n+1,s,2)
      poly(tide[3],s,.5,5*s,n-1,11*s,n-4,7*s,n,4*s,n+2)
      for(let j=0;j<3;j++){
        const u=(12-j*2)*s,v=n+[-5,0,3][j]
        line(aqua[2],s,1+j,u,v+.5,.5)
        line(aqua[4],s,.5+j,u,v,.5)
        line(aqua[5],s*(6-j),n-.5+j,u,v,.5)
        box(crystal[4],s*(5-j),n+1+j,.5,.5)
      }
      poly(blue[1],0,2,s,0,s*4,n+1,s*2,n+3,s*6,n+3,s*3,n+5)
      line(aqua[3],s*2,2,s*5,n+2,.5)
      box(aqua[4],s*4,n+2,.5,.5)
      box(aqua[4],s*5,n+1,.5,.5)
      line(tide[4],s*3,.5,s*6,n-3,.5)
      box(aqua[5],s*8,n-4,.5,.5)
    }
    function tail(){
      move(0,0)
      const sideShift=[11,10,8,8,8,8,8,6,4][d]
      const u=hind-sideShift+swish+snap(attack?.bank??0)+(fox&&!attack?-1:0)
      const v=back+[-3,-3,-2,-1,0,2,4,5,6][d]+snap(Math.cos(phase-.45)*(walking?2:1))-snap(attack?.tail??0)+(fox&&!attack?snap(-3+sin*2):0)
      if(fox){
        if(evo){
          blaze(u+4,v-4,-1,1,true)
          blaze(u-5,v+2,-1,3,true)
          move(0,0)
        }
        line(fur[0],hind-3,back-3,u-3,v-3,7)
        line(fur[2],hind-2,back-2,u-2,v-2,5)
        line(fur[3],hind-2,back-3,u-2,v-3,4)
        line(fur[4],hind-3,back-3,u-2,v-3)
        poly(ember[3],hind,back,u-2,v-2,u,v+2,u+2,v+1,hind,back+2)
        line(fur[5],u-1,v-2,u+1,v-1,.5)
        line(fur[2],u,v,u+2,v+1,.5)
        line(fur[4],u+1,v-1,u+4,v-1,.5)
        blaze(u+2,v+2,-1,0,true)
        line(cream[4],-6,-3,-2,-4)
        line(fur[5],-4,-8,-6,-6)
      } else if(deer){
        const flick=snap(attack?.tail??0)
        leaf(hind-3,back-1,-1,swish-4-flick)
        leaf(hind-1,back-1,-1,swish-2-flick)
        if(evo)leaf(hind+1,back-2,-1,swish-5-flick)
        oval(cream[3],-1,0,2,2)
        poly(cream[4],-3,-.5,-4,-1.5,-2,-1.5,-2.5,-3,1,-1.5,-1,1)
        line(cream[5],-2.5,-1,-1,-1.5,.5)
        line(cream[2],-2,1,-1,1.5,.5)
      } else {
        const a=u-6+snap(Math.sin(phase-1.6)*1.5), b=v+(rear?-6:3)+snap(Math.sin(phase-2)*2.5)
        // A smooth curve carries the reflected stripe to the end of the tail.
        const endX=Math.min(a,hind-9)
        const endY=b+snap(attack?attack.bank*.55:Math.sin(phase-2.8)*4)
        for(let layer=0;layer<4;layer++)for(let i=0;i<=14;i++){
          const t=i/14,q=1-t
          const cx=hind*q*q+2*u*q*t+endX*t*t
          const cy=back*q*q+2*(v+2)*q*t+endY*t*t+(swimming?Math.sin(phase-t*4.5)*t*q*9:0)
          const w=4.5-2.25*t
          if(layer===0)oval(blue[0],cx,cy,w,w)
          if(layer===1)oval(blue[2],cx,cy,w-.75,w-.75)
          if(layer===2)oval(aqua[3],cx,cy-1,w-1.5,w-1.5)
          if(layer===3){
            line(aqua[4],cx-.5,cy-w+1,cx+.5,cy-w+1,.5)
            if(!(i%4))line(blue[1],cx-1,cy,cx-1.5,cy+1,.5)
          }
        }
        const wave=snap(attack?attack.bank*.5-attack.tail*.3:Math.sin(phase-3.8)*4)
        fin(endX,endY,-1,wave-2)
        if(evo)fin(endX,endY+2,-1,wave+4)
      }
    }
    // The hind legs flex at the hock while the forelegs reach out from
    // beneath the shoulder.
    function leg(s:number,e:number){
      move(0,0)
      const far=s===1
      const fore=e>0
      const offset=s*(walking?[3,3,2.5,1.5,0][oblique]:[4,4,4,2,1][oblique])
      // Stagger the leading and trailing foot. In a bound the back pair
      // contact as the front pair tuck, then push into the extended flight.
      const t=cycle+(fore?0:.5)+(far?(deer?.185:.125):0)
      const gait=stridePose(t,deer?.30:.31,strideLength(id,evo),deer?(fore?9:7):fore?6:5)
      // Separate the footfalls on landing. A planted paw counters the
      // weight shift of the torso, while airborne paws follow the spine.
      const extension=attack?(fore?attack.kick:attack.trail):0
      const stride=walking?gait.reach*ground:e+s*[0,0,0,1,2][oblique]+extension
      const lift=walking?gait.lift:attack?(fore?attack.fore:attack.hind)*(1-.18*s):0
      const a=(fore?front:hind)+offset
      const b=(fore?chest:back)
      if(drake){
        // Paired sculling fins. The first ray leads, the membrane bows
        // under the stroke and the trailing edge follows a quarter beat late.
        const theta=phase+(fore?0:-1.35)+s*.23
        const sweep=Math.sin(theta), curl=Math.cos(theta)
        const wing=fore?16:10
        const length=wing+E*4
        const lateral=s*(1-dx*.64)
        const finX=snap(lateral*length*(.85+.14*curl)-dx*(fore?9:6))
        const finY=snap((fore?1:2)+sweep*(fore?6:4)-s*dx*3+(attack?.bank??0)*s*.45-(attack?.fore??0)*.6)
        const tx=finX-snap(4*dx),ty=finY+snap(5-2*curl)
        move(a,b)
        poly(blue[0],0,-3,finX,finY-3,tx,ty,tx+3*dx,ty-1,finX*.55-3*dx,ty+3,0,6)
        for(let i=3;i>=0;i--){
          const q=i/3
          const px=snap(finX*(1-q*.48)-dx*q*5)
          const py=snap(finY-2+q*(10-curl*2))
          const midX=snap(px*.5+dx*2),midY=snap((py-3)*.5+curl*2)
          poly(blue[1],0,-3,midX,midY-1,px,py-1,px-dx,py+2,0,6)
          poly(aqua[far?2:i===0?3:2],0,-2,midX,midY,px,py,px*.7,py+1,0,5)
          line(tide[4],0,-1,midX,midY,.5)
          line(aqua[far?3:4],midX,midY,px,py,.5)
          line(aqua[5],px,py,px*.83,py*.84,.5)
        }
        for(let j=0;j<4;j++){
          const q=j/3
          const px=snap(finX*(1-q*.48)-dx*q*5)
          const py=snap(finY-2+q*(10-curl*2))
          const mx=snap(px*.5+dx*2),my=snap(py*.5+curl*2)
          line(blue[1],0,-1,mx,my,.5)
          line(tide[4],mx,my,px,py,.5)
          line(aqua[5],px,py,px*.84,py*.84,.5)
          if(!far){
            line(aqua[4],1,0,mx,my-.5,.5)
            box(crystal[5],mx,my-.5,.5,.5)
          }
        }
        oval(tide[2],0,0,3.5,3.5)
        poly(aqua[3],-3,-1,0,-3,3,-2,1,1,-1,2)
        line(aqua[4],-2,-1,0,-2,.5)
        box(crystal[5],0,-2,.5,.5)
        return
      }
      const plant=attack?Math.max(0,1-(lift+attack.air)*.22):0
      const u=walking?snap(x+e*spine+offset+stride*dx+s*dy*(drake?2:.75)):a+snap(stride*dx-x*plant)+(straight?s:0)
      const floor=walking?e*dy*2.5-s*dx*1.5+stride*dy:e*dy*1.5-s*dx
      const v=-2+snap(floor-lift+(attack?Math.min(0,-attack.air+dy*extension*.36):0))
      // Stifle folds forward; hock rolls back. The opposite geometry at
      // the front legs folds the elbow under the chest on recovery.
      const kneeFlex=(fore?-1:2)+(fore?.25:.45)*stride+(fore?(bound?.14:-.2):.42)*lift
      const kx=a+snap(dx*kneeFlex)
      const ky=b+(deer?6:4)+snap(walking||attack?dy*kneeFlex*.35-lift*.23:0)
      const jointLift=walking?gait.roll*1.5:0
      const hock=fore ? (bound?.65:.45)*lift : -(3+lift*.28)
      const jx=snap((kx+u)*.5+dx*hock)
      const jy=snap((ky+v)*.5-jointLift+dy*hock*.3)
      const w=(deer?3:4)+E
      const half=Math.floor(w/2)
      line(p[0],a-half-1,b-2,kx-half-1,ky-2,w+2)
      line(p[far?1:2],a-half,b-2,kx-half,ky-2,w)
      line(p[far?2:3],a-half,b-2,kx-half,ky-1,2)
      line(p[far?2:4],a-half,b-1.5,kx-half,ky-2,.5)
      line(p[far?1:2],a,b+1,kx-.5,ky,.5)
      line(p[far?1:3],a+.5,b,kx+.5,ky-1,.5)
      line(hoof[0],kx-half,ky-1,jx-half,jy-1,w)
      line(p[far?1:2],kx-half,ky-1,jx-half,jy-1,w-1)
      if(!far){
        // Bring the thigh into the hip with a taper instead of a hard seam.
        poly(p[2],a-half-.5,b-.5,a-half,b-2.5,a,b-3.5,a+half,b-2,kx+half,ky-1,kx,ky+1,kx-half,ky)
        poly(p[3],a-half,b-.5,a-half,b-2.5,a,b-3,a+half,b-1.5,kx,ky-1,kx-half,ky-.5)
        line(p[4],a-half,b-2,a-.5,b-3,.5)
        line(p[1],kx+half-.5,ky-2,kx,ky+1,.5)
        line(p[3],kx-.5,ky-1,jx-.5,jy-.5,.5)
        if(fox){
          poly(fur[4],a-half-.5,b-1,a-.5,b-2.5,a-half+.5,b,a-1,b+.5,a-half,b+2)
          line(ember[3],a+1,b,a+1.5,b+2,.5)
          line(ember[2],kx+1,ky-2,kx,ky,.5)
          line(ember[1],jx-1,jy,jx-.5,jy+1,.5)
          box(fur[5],a-1,b-2,.5,.5)
        }else if(deer){
          line(jade[3],a-1,b,a,ky-2,.5)
          for(const [u,v] of [[-1,-1.5],[1,-.5],[-.5,1.5]]){
            line(cream[4],a+u,b+v,a+u+.5,b+v-.5,.5)
          }
        }else{
          line(aqua[4],a-half,b-1,a,b,.5)
          line(aqua[4],a,b,a+half,b-1.5,.5)
          box(aqua[3],a,b+1,.5,.5)
          line(tide[2],kx,ky-1,kx+2,ky-3,.5)
        }
      }
      line(hoof[0],jx-1,jy-1,u-1,v-2,3)
      line(hoof[far?1:2],jx-1,jy-1,u-1,v-1,2)
      line(hoof[3],jx-.5,jy-.5,u-.5,v-1,.5)
      line(hoof[0],jx+.5,jy+1,u+.5,v-1,.5)
      box(p[3],jx-.5,jy,1,.5)
      box(hoof[1],jx,jy+1,.5,.5)
      const toe=deer?1:2
      poly(ink,u-1,v-1,u+.5,v-2,u+toe+.5,v-.5,u+toe+.5,v+.5,u-1,v+.5)
      line(hoof[1],u-.5,v-1,u+toe-1,v-1)
      line(hoof[3],u-.5,v-1,u+toe-1,v-1,.5)
      box(hoof[0],u+.5,v-.5,.5,.5)
      if(drake){
        line(aqua[4],u+1,v-.5,u+2.5,v,.5)
        box(aqua[5],u,v,.5,.5)
      }
      if(deer){
        box(gold[1],u-1,v-3,2,1)
        box(gold[3],u-1,v-3,1.5,.5)
        box(gold[5],u-.5,v-3,.5,.5)
        line(cream[3],jx-.5,jy,u-.5,v-3,.5)
        line(cream[5],u-.5,v-3.5,u+.5,v-3.5,.5)
      }else if(fox){
        line(ink,jx-1,jy-.5,u-1,v-2,2)
        line(ember[1],jx-1,jy,u-1,v-2)
        line(ember[3],jx-.5,jy,u,v-2,.5)
        line(gold[4],jx-1.5,jy-.5,jx+.5,jy+.5,.5)
        box(cream[5],jx-1,jy,.5,.5)
      }
    }
    function flower(x:number,y:number,n:number){
      oval(jade[0],x,y,n+.5,n+.5)
      for(const s of both){
        oval(pink[4],x+s*n*.7,y,n*.6,n*.65)
        oval(pink[4],x,y+s*n*.7,n*.65,n*.6)
      }
      line(cream[5],x-n,y,x+n,y,.5)
      box(gold[3],x-.5,y-.5,1.5,1.5)
      box(gold[5],x-.5,y-.5,.5,.5)
    }
    function body(){
      move(0,0)
      // Pelvis, tucked flank, shoulder and an unbroken topline.
      poly(p[0],hind-4,back-4,hind,back-6,front+4,chest-6,front+5,chest+4,front,chest+6,x,pelvisY+3,hind-4,back+5)
      poly(p[2],hind-4,back-3,hind,back-5,front+3,chest-5,front+4,chest+3,front,chest+5,x,pelvisY+2,hind-3,back+4)
      poly(p[3],hind-3,back-3,hind,back-5,front+3,chest-5,front+3,chest,x,pelvisY,hind-3,back+1)
      line(p[4],hind-1,back-5,front,chest-5)
      line(p[1],hind,back+2,front,chest+4,2)
      round(p,hind,back,6+E,6+E)
      round(p,front,chest,6+E,6+E)
      if(deer){
        for(const [a,b] of [[-4,-2],[-2,0],[0,-3],[-5,1],[2,1],[1,-1],[2.5,-4],[4,-2.5]]){
          line(jade[2],hind+a,back+b+.5,hind+a+1,back+b,.5)
          line(cream[4],hind+a,back+b,hind+a+1,back+b-.5,.5)
          box(white,hind+a+.5,back+b,.5,.5)
        }
        line(mint[4],x-2,pelvisY-3,x+1,pelvisY-4,.5)
        line(jade[4],x-2,pelvisY-2,x+1,pelvisY-2.5,.5)
        line(jade[2],x-1,pelvisY-.5,x+2,pelvisY+.5,.5)
        line(cream[3],x-1,pelvisY+2.5,x+3,pelvisY+3,.5)
        box(mint[1],x,pelvisY+1,2)
        box(green[5],hind-4,back-3)
        // A train of folded linden leaves fans from the withers.
        for(let i=0;i<(evo?5:3);i++){
          const u=front-1-i*2.5*dx
          const v=chest-2-Math.abs(i-2)*.5
          const r=6+i*.75
          const wave=snap(Math.cos(phase-i*.55)*1.5)
          const ty=v-5+wave+i*.65
          const tx=u-r
          poly(jade[0],u+1,v+2,u-5,v,tx-3,ty-3,tx+2,ty-2,u-1,v-3)
          poly(jade[2],u,v+1,u-5,v-.5,tx-2,ty-2,tx+2,ty-1.5,u-1,v-2)
          poly(green[3],u,v,tx-1,ty-1.5,tx+1,ty-1.5,u-2,v-2)
          line(green[5],u-1,v,tx-1,ty-1.5,.5)
          line(jade[4],u-2,v+.5,tx+1,ty+1,.5)
          if(!i||evo&&i===2)flower(u-3,v-2,1.5)
        }
      } else if(fox){
        poly(fur[3],hind-5,back-2,hind,back-7,hind+6,back-5,hind+4,back-2,hind+2,back-3,hind,back+1,hind-1,back-2,hind-3,back)
        line(fur[4],hind-4,back-4,hind,back-6)
        box(fur[5],hind-2,back-5,2)
        line(fur[2],hind-4,back,hind-2,back+2)
        box(fur[4],hind+1,back-3,2)
        box(fur[4],hind-1,back-2)
        line(fur[2],x-1,pelvisY-2,x+1,pelvisY-1)
        box(fur[4],x-2,pelvisY-4,3)
        poly(ember[3],x-5,pelvisY-2,x-2,pelvisY-1,x-3,pelvisY-2,x+2,pelvisY,x+5,pelvisY-.5,x+3,pelvisY+1,x,pelvisY+2)
        line(ember[4],x-4,pelvisY-3,x-1,pelvisY-2,.5)
        line(fur[5],x-1,pelvisY-4,x+2,pelvisY-4.5,.5)
        line(fur[1],x-1,pelvisY+2,x+2,pelvisY+1,.5)
        line(cream[2],x-2,pelvisY+2.5,x+3,pelvisY+3.5,.5)
        line(fur[3],hind-2,back-4,hind,back-5,.5)
        line(fur[4],hind+.5,back-4.5,hind+3.5,back-3,.5)
      } else {
        for(let i=0;i<4;i++){
          const a=hind+Math.round(spine*.5*i)
          const b=back-3+Math.round(rise*.5*i)
          poly(blue[1],a-2,b+1,a-4,b-5,a+3,b)
          poly(tide[2],a-3,b-4,a-2,b,a+1,b)
          line(aqua[4],a-4,b-5,a+2,b,.5)
          line(aqua[3],a-3,b-3.5,a+1,b,.5)
          box(aqua[5],a-2,b-3.5,.5,.5)
          for(let j=0;j<3;j++){
            const u=a+j*.5, v=b+1.5+j*1.5
            line(blue[1],u-1,v,u+.5,v+1,.5)
            line(tide[4-j],u+.5,v+.5,u+2,v-.5,.5)
            box(tide[3],u,v,.5,.5)
          }
        }
      }
    }
    function mane(){
      move(0,0)
      const width=deer?7:9
      line(p[0],front-5,neck-3,hx-5,hy-2,10)
      line(p[2],front-4,neck-3,hx-4,hy-2,width)
      line(p[3],front-4,neck-3,hx-4,hy-2,3)
      line(p[4],front-4,neck-2,hx-4,hy+1,.5)
      line(p[1],front+3,neck+1,hx+3,hy+3,.5)
      poly(p[2],front-4,neck,front-6,neck-2,front-4,neck-2,front-6,neck-5,front-2,neck-3)
      line(p[3],front-5,neck-3,front-3,neck-1,.5)
      if(!rear){
        const a=front+Math.round(dx*3)
        poly(cream[2],hx-5,hy+2,hx+4,hy+2,a+4,neck+4,a+1,neck+9,a-3,neck+6,a-5,neck+7)
        poly(cream[4],hx-4,hy+1,hx+4,hy+1,a+3,neck+4,a+1,neck+8,a-2,neck+4,a-4,neck+5)
        poly(cream[5],hx-2,hy+3,hx+3,hy+3,a,neck+5,a-2,neck+1)
        line(cream[3],a+3,neck+1,a+1,neck+7,.5)
        line(cream[3],a-2,neck+3,a,neck+6,.5)
        line(cream[5],a+2,neck+2,a+.5,neck+5,.5)
        line(cream[2],a+3.5,neck-.5,a+3,neck+2,.5)
        for(let i=0;i<3;i++){
          const v=neck+1+i*1.5
          line(cream[3],a-1,v,a,v+1,.5)
          line(cream[4],a+.5,v+1,a+1.5,v,.5)
        }
        if(fox){
          for(const s of both){
            if(oblique>=3&&s===1)continue
            move(front,neck)
            poly(fur[2],s,-6,9*s,-9,6*s,-4,9*s,-5,6*s,-1,8*s,0,4*s,4,2*s,1)
            line(fur[4],8*s,-8,4*s,-5)
            poly(cream[4],s,-4,6*s,-6,4*s,-2,7*s,-3,4*s,1,5*s,2,s,5)
            line(cream[5],s,-3,3*s,-4)
            line(cream[3],2*s,2,4*s,0)
            box(cream[3],3*s,-1)
            box(cream[5],s,4)
            line(cream[2],2*s,-2,4*s,-3)
            line(fur[3],5*s,-6,7*s,-7)
            poly(cream[3],s,-1,5.5*s,-3,3*s,-.5,5*s,-1,1.5*s,2)
            poly(cream[5],s,0,5*s,-2.5,3*s,0,4*s,-.5,s,3.5)
            line(cream[2],s*2,3,s*4,1,.5)
            line(cream[3],s*2.5,3.5,s*4,2,.5)
            line(cream[5],s*2,4.5,s*4,2.5,.5)
            line(ember[1],5*s,-3,8.5*s,-5,.5)
            line(fur[4],6*s,-2,7.5*s,-3.5,.5)
            line(ember[5],5*s,-5.5,8*s,-8,.5)
          }
          if(evo)blaze(front-3,neck,-1,1)
        }
        if(deer){
          for(const s of both){
            if(oblique>=3&&s===1)continue
            const bloom=snap((attack?.charge??0)*4)
            leaf(front+2*s,neck+3,s,-2+bloom)
            leaf(front+s,neck,s,-3-bloom)
            if(evo)leaf(front+s,neck-3,s,-6-bloom)
          }
          move(a,neck)
          gem(evo?gold:green,0,4,2+E,3+E)
          line(cream[3],-2,0,0,1)
          box(cream[5],-1,-1)
        }
        if(drake){
          for(const s of both){
            if(oblique>=3&&s===1)continue
            const flare=snap((attack?.charge??0)*4)
            fin(front+3*s,neck-1,s,1+flare)
            if(evo)fin(front+3*s,neck-5,s,-2-flare)
          }
          move(a,neck)
          gem(crystal,0,3,2+E,3+E)
        }
      }
    }
    function ear(s:number){
      const u=hx+s*[4,4,4,3,3][oblique]-[0,0,1,1,2][oblique]
      const v=hy-2-(s>0?[0,0,1,2,3][oblique]:0)+snap(walking?.6*Math.sin(phase*2-.6):sin*s*.55)
      move(u,v)
      if(fox){
        const h=9+E*2-snap((attack?.jaw??0)*3)
        poly(ink,s*3,2,s*4.5,-4,s*5.5,-h,s*3.5,-h+1,-s*3,-2)
        poly(fur[1],s*3,.5,s*4,-h+2,0,-4,-s*2,-1)
        poly(fur[3],s*2.5,1,s*3.5,2-h,-s*2,-2)
        line(fur[4],-s,-3,s*3.5,-h+2,.5)
        line(brown[2],s*4,-h+2,s*5,-h+.5,.5)
        if(!rear){
          poly(red[0],s*2,0,s*3.5,3-h,-s,-2)
          poly(red[1],s*1.5,-1,s*3,-4.5,s*.5,-2.5)
          poly(cream[3],-s,-1,s*2,-4.5,s*1.5,-2,s*3,-3,s*2,0)
          line(cream[5],0,-2,s*1.5,-3.5,.5)
          line(cream[4],s,-1.5,s*2.5,-2.5,.5)
          line(fur[2],-s,-3,s,-1,.5)
        }else{
          line(fur[4],0,-2,s*2.5,-5,.5)
          line(fur[2],2*s,0,3.5*s,-4,.5)
        }
        if(evo){
          line(gold[4],s*4,-h+1,s*3,-h-2)
          box(fur[5],s*3,-h-3)
        }
      } else if(deer){
        leaf(u,v,s,-2+snap(cos*s*1.35))
        move(u-s*2,v)
        const h=evo?14:11
        line(brown[0],0,0,s*4,-h+4,2)
        line(brown[0],s*4,-h+4,s*3,-h,2)
        line(gold[3],0,-1,s*4,-h+4)
        line(gold[4],s*4,-h+4,s*3,-h)
        line(gold[2],s*2,-4,s*8,-7)
        line(gold[4],s*8,-7,s*10,-11)
        box(gold[5],s*10,-11)
        line(gold[3],s*3,-6,0,-10)
        box(gold[5],0,-10)
        line(gold[4],s*.5,-1,s*4,-h+4,.5)
        line(cream[4],s*5,-6,s*8,-7.5,.5)
        line(cream[5],s*8.5,-7.5,s*10,-10.5,.5)
        line(gold[2],s*3,-5,s*2,-3,.5)
        box(gold[5],s*2,-4,.5,.5)
        // The stems divide twice into hooked tines. A cluster of
        // small flowers sits below the fork on the older antler.
        line(brown[1],s*7,-7,s*8,-11)
        line(gold[3],s*7,-7,s*8,-10,.5)
        line(gold[5],s*8,-10,s*7,-12,.5)
        line(gold[3],s*9,-9,s*13,-11,.5)
        line(cream[5],s*13,-11,s*14,-13,.5)
        flower(s*7,-7,evo?1.5:1)
        if(evo)flower(s*10,-10,1)
        if(attack && attack.charge>.25){
          const n=snap(attack.charge*(evo?3.5:2.5))
          line(cream[5],s*4,-h+4,s*3,-h,.5)
          line(mint[5],s*10,-11-n,s*10,-11+n,.5)
          line(white,s*10-n,-11,s*10+n,-11,.5)
          if(skill===1){
            for(const t of both){
              oval(pink[4],s*3+t*n*.6,-h,n*.5,n*.4)
              oval(pink[3],s*3,-h+t*n*.6,n*.4,n*.5)
            }
            oval(gold[5],s*3,-h,.75,.75)
          }
        }
        if(evo){
          line(gold[2],s*3,-10,-s,-13)
          line(gold[4],s*3,-10,s*7,-14)
          box(gold[5],s*7,-14)
          gem(green,s*3,-h,2,3)
          box(pink[4],s*3,-5,2,2)
          box(cream[4],s*3,-5)
        } else {
          poly(green[0],s*3,-h+1,s*3,-h-1,s*6,-h-3,s*6,-h,s*4,-h+1)
          poly(green[3],s*3,-h+1,s*3.5,-h-.5,s*5.5,-h-2,s*5.5,-h,s*4,-h+.5)
          line(green[beat<4?5:4],s*3,-h+1,s*5.5,-h-2,.5)
          box(green[2],s*4,-h,.5,.5)
        }
      } else {
        fin(u,v,s,-4)
        if(evo)fin(u,v+4,s,-2)
      }
    }
    function animalEye(ex:number,ey:number,s:number,far=false){
      // A tiny catchlight sits against the dark pupil. No visible sclera.
      const w=far?.5:deer?1.5:1
      if(blink){
        line(p[0],ex-w,ey+.5,ex+w,ey,.5)
        return
      }
      const outer=ex+s*w
      const inner=ex-s*w
      const tint=fox?ember:deer?cream:blue
      const iris=fox?(evo?aqua:gold):deer?(evo?mint:gold):(evo?fur:crystal)
      // The markings wrap around the socket, following the skull.
      if(!far){
        const outerEdge=outer+s*(deer?.5:1.5)
        poly(tint[deer?3:2],inner-s,ey+1.5,inner-s,ey-1,ex,ey-2,outerEdge,ey-1,outerEdge,ey+1,ex,ey+2)
        poly(tint[deer?4:1],inner-s,ey+1.5,inner,ey-1,ex,ey-1.5,outerEdge,ey-.5,outer,ey+1.5)
        if(!deer)line(tint[2],inner,ey+1,inner-s,ey+1.5,.5)
      }
      if(deer){
        oval(brown[0],ex,ey,w+.5,1.5)
        oval(black,ex,ey,w,1)
        line(iris[2],ex-1,ey+.5,ex+1,ey+.5,.5)
        line(iris[3],ex-.5,ey+1,ex+.5,ey+1,.5)
        box(iris[4],ex-.5,ey+.5,1,.5)
        line(black,ex-1,ey,ex+1,ey,.5)
      }else{
        poly(black,inner-s*.5,ey+.5,inner,ey-.5,ex,ey-1,outer,ey-.5,outer+s,ey,outer,ey+1,inner,ey+1)
        if(!far){
          oval(iris[2],ex,ey,w,.5)
          box(iris[4],ex-1,ey,2,.5)
          box(iris[3],ex-.5,ey+.5,1.5,.5)
          box(black,ex,ey-.5,.5,1.5)
        }else box(iris[3],ex-.5,ey,1,.5)
      }
      box(white,ex-.5,ey-.5,.5,.5)
    }
    function foxFace(){
      const bridge=[0,1.5,3,4,5][d]
      const nose=[0,3,6,9,11][d]
      const ny=[5.5,5,4.5,3.5,2.5][d]
      // A broad orange forehead narrows to a long, black-tipped muzzle.
      poly(fur[2],-6,-3,-1,-5.5,5,-4,6,1,nose+1,ny,nose,ny+1.5,-2,5,-7,2)
      poly(fur[3],-5.5,-3,-1,-5,4,-4,5.5,.5,bridge,2,-3,3,-6,0)
      poly(fur[4],-5,-3,-2,-5,2,-4.5,.5,-3.5,bridge+1,-2,bridge,-1,bridge-2,-3,-3,-2)
      line(fur[5],-4,-3.5,-2,-4.5,.5)
      line(ember[4],-5,-1,-2,-2,.5)
      poly(fur[2],-6,-1,-5,-2,-3.5,-2,-5,-1,-3,0,-6,1)
      line(ember[4],-6,-1,-4,-1.5,.5)
      line(fur[2],-2.5,-4,-1,-4.5,.5)
      line(ember[4],bridge-2.5,-1,bridge-1.5,-1.5,.5)
      box(fur[4],bridge+.5,-2,.5,.5)
      for(const s of both){
        if(s===1&&d>2)continue
        const reach=s===1?[8,7,6,5,4][d]:-8
        const root=bridge+s*2
        poly(cream[2],root,1.5,reach,1.5,reach-s*2,3.5,reach-s,4,root,5,nose,ny+.5)
        poly(cream[4],root,1.5,reach,1,reach-s*2,3,reach-s,3.5,root,4.5,nose,ny)
        poly(cream[5],root,2.5,reach-2*s,2,reach-4*s,3.5,nose,ny)
        line(cream[3],reach-s*3,3.5,reach-s*2,3,.5)
        line(cream[5],reach-s*4,2.5,reach-s,1.5,.5)
        line(cream[2],reach-s*2,4,reach-s,3.5,.5)
        line(fur[2],reach-s*2,1.5,reach+s,.5,.5)
        line(fur[4],reach-s*2,.5,reach,-.5,.5)
        line(fur[2],reach-s*2,0,reach+s,-1.5,.5)
      }
      poly(cream[3],bridge-2,2.5,bridge+1,2.5,nose+1,ny,nose+.5,ny+1.5,nose-1,ny+1.5,bridge-3,4.5)
      poly(cream[5],bridge-1.5,2,bridge+1,2,nose+1,ny,nose,ny+1,bridge-2,4.5)
      poly(fur[4],bridge-1,-1,bridge+1,-1,nose+1,ny-.5,nose,ny,bridge-.5,2.5)
      poly(fur[5],bridge-1,-3.5,bridge+.5,-3.5,bridge,-1.5)
      line(cream[4],bridge,1,nose,ny-1,.5)
      line(cream[3],nose-3,ny+.5,nose-1,ny+1,.5)
      line(fur[3],bridge-1,0,bridge-1,1.5,.5)
      if(evo)gem(gold,bridge,-4.5,1.5,2)
      const near=[-3.5,-2,-.5,2,4][d]
      animalEye(near,.5,-1)
      if(d<3)animalEye([3.5,4.5,5.5][d],d===0?.5:0,1,d===2)
      poly(black,nose-1.5,ny-.5,nose-1,ny-1,nose+1,ny-1,nose+1.5,ny-.5,nose+.5,ny+.5,nose-.5,ny+.5)
      box(slate[2],nose-.5,ny-1,1,.5)
      box(cream[2],nose-2,ny-.5,.5,.5)
      box(cream[2],nose-3,ny-1,.5,.5)
      if(attack && attack.jaw>.1){
        const drop=snap(attack.jaw*3)
        poly(brown[0],nose-3,ny+.5,nose+1,ny+.5,nose,ny+1+drop,nose-2,ny+drop)
        line(red[3],nose-2,ny+drop-.5,nose-.5,ny+drop,.5)
        line(cream[4],nose-3,ny+drop,nose,ny+drop+1,.5)
        if(drop>=1.5){
          poly(white,nose-2.5,ny+.5,nose-1.5,ny+.5,nose-2,ny+2)
          box(fur[5],nose,ny+1,.5,1.5)
        }
      }
    }
    function deerFace(){
      const ridge=[0,1,2,3,4][d]
      const nose=[0,3,6,8.5,10][d]
      const ny=[7,6.5,5.5,4.5,3.5][d]
      // High, widely spaced eyes leave room for the long nasal bridge.
      poly(mint[1],-6,-2,-3,-5,3,-5,6,-2,5,2,nose+1.5,ny,nose,ny+1.5,nose-2,ny,-5,3)
      poly(mint[2],-5.5,-2,-2,-5,4,-4.5,5.5,-1,4,3,nose,ny+1,nose-2,ny,-4.5,2.5)
      poly(mint[3],-5,-2,-2.5,-4.5,3,-4.5,4.5,-1,ridge+1,2,nose,ny,0,4,-4,1)
      poly(mint[4],-4,-3,-2,-5,2,-4.5,ridge+1,-2,ridge,-.5,ridge-2,-2)
      line(mint[5],-3,-4,-1.5,-4.5,.5)
      line(jade[4],-3.5,-3,-2,-4,.5)
      line(mint[4],-5,-2.5,-4,-3,.5)
      line(jade[2],-5,1,-3,3,.5)
      line(mint[3],-4,2,-1,3.5,.5)
      line(mint[4],ridge+1,-2,ridge+.5,-.5,.5)
      for(const s of both){
        const u=ridge+2*s
        box(cream[4],u,-2.5,.5,.5)
        box(cream[5],ridge+s,-1.5,.5,.5)
        box(cream[4],ridge+3*s,-3,.5,.5)
      }
      if(evo)gem(gold,ridge,-4.5,1.5,2)
      poly(cream[3],ridge-4,1,ridge+1.5,1,nose+2,ny-.5,nose+1,ny+1,nose-1.5,ny+1,ridge-4,3)
      poly(cream[4],ridge-5,1,ridge-2,0,nose,ny,nose-2,ny-.5,ridge-4,3)
      if(d<2)poly(cream[4],ridge+5,1,ridge+2,0,nose,ny,nose+2,ny-.5,ridge+4,3)
      poly(cream[4],ridge-1,2,ridge+1.5,2,nose+1.5,ny,nose-1.5,ny,ridge-2.5,4)
      poly(jade[4],ridge-2,-1,ridge+2,0,nose+1.5,ny-1,nose-1,ny-1,ridge-1.5,3)
      line(mint[5],ridge,0,nose,ny-1,.5)
      line(jade[3],ridge,2,nose-.5,ny-1,.5)
      line(cream[5],ridge-2.5,3,nose-2,ny-.5,.5)
      const near=[-3.5,-3,-1.5,0,2][d]
      line(cream[4],near-1.5,1,near+.5,2,.5)
      animalEye(near,0,-1)
      if(d<2){
        const far=d===0?3.5:4.5
        line(cream[4],far+1.5,1,far-.5,2,.5)
        animalEye(far,0,1,d===1)
      }
      oval(brown[0],nose,ny,1.5,1)
      oval(black,nose,ny,1.5,.5)
      box(slate[2],nose-.5,ny-.5,1,.5)
    }
    function drakeFace(){
      const bridge=[0,1,2.5,3.5,4.5][d]
      const nose=[0,2.5,5,7,9][d]
      const ny=[5,4.5,4,3.5,2][d]
      // Flattened aquatic snout, luminous cheek markings and swept barbels.
      poly(blue[1],-6,-2,-2,-4,5,-3,6,0,nose+2,ny,nose+.5,ny+2,nose-2,ny+1,-6,3)
      poly(aqua[2],-6,-2,-2,-3.5,5,-2.5,5,1,nose+1,ny,nose-2,ny+1,-5,2)
      poly(aqua[3],-5,-2,-1,-4,4,-3,5,0,bridge+1,2,-4,2)
      poly(aqua[4],-4,-2,-1,-3.5,2,-3,bridge,-1,bridge-1,1)
      line(tide[3],-5,-2,-3,-2.5,.5)
      line(aqua[4],-6,-.5,-4,-1.5,.5)
      line(aqua[5],bridge-2,-2.5,bridge,-1,.5)
      line(aqua[4],bridge,-1,bridge+1.5,-2,.5)
      gem(crystal,bridge,-4,1.5,2.5)
      for(const s of both){
        if(d>1&&s===1)continue
        line(tide[4],bridge+2*s,2,s*6,2.5,.5)
        line(aqua[5],s*4,3,s*7,1.5,.5)
        line(aqua[4],s*4,3.5,s*9,3,.5)
        line(aqua[5],s*4,4,s*10,5.5,.5)
      }
      poly(blue[1],bridge-5,2,bridge+2,0,nose+2.5,ny-1,nose+2.5,ny+1,nose+1,ny+2.5,nose-2,ny+2.5,bridge-4,4)
      poly(tide[4],bridge-4,2,bridge+2,1,nose+2.5,ny,nose+1,ny+2,nose-2,ny+2,bridge-4,3)
      poly(tide[5],bridge-3,2,bridge+1,2,nose+2,ny+.5,nose+1,ny+1.5,nose-2,ny+1.5)
      poly(tide[2],bridge-2,-1,bridge+1,-1,nose+2,ny-1.5,nose+2.5,ny-.5,nose+1.5,ny+.5,nose-2,ny+.5)
      poly(aqua[3],bridge-1,0,bridge+1,0,nose+2,ny-.5,nose-1,ny)
      line(aqua[4],bridge,1,nose,ny-1,.5)
      line(aqua[2],bridge-.5,2,nose-1,ny-.5,.5)
      box(crystal[4],bridge-1,1,.5,.5)
      box(aqua[4],bridge-2,1.5,.5,.5)
      line(aqua[5],nose-1,ny-1,nose+.5,ny-1,.5)
      box(blue[0],nose-1.5,ny-.5,.5,.5)
      box(blue[0],nose+1.5,ny-.5,.5,.5)
      line(blue[1],nose-1,ny+.5,nose+1.5,ny+.5,.5)
      if(attack && attack.jaw>.1){
        const gap=snap(attack.jaw*1.5)
        oval(blue[0],nose,ny+1,1.5,gap)
        line(aqua[4],nose-1,ny+gap+1,nose+1,ny+gap+1,.5)
        box(crystal[5],nose,ny+.5)
      }
      animalEye([-3.5,-2.5,-1,1,3][d],0,-1)
      if(d<3)animalEye([3.5,4,5][d],0,1,d===2)
    }
    function head(){
      ear(1)
      if(oblique<3)ear(-1)
      move(hx,hy)
      const r=6+E
      poly(p[0],-r,-3,-2,-6,r-1,-4,r,2,1,6,-3,5,-r,2)
      poly(p[2],-r+1,-3,-2,-5,r-1,-4,r-1,2,1,5,-3,4,-r+1,2)
      poly(p[3],-r+1,-3,-2,-5,r-2,-4,r-3,1,0,3,-r+1,1)
      line(p[4],-r+1,-3,-2,-5,.5)
      poly(p[4],-r+1,-3,-1.5,-5.5,1.5,-5,-.5,-4.5,1,-4,-2,-4,-3.5,-3)
      line(p[5],-4,-4,-2,-5,.5)
      line(p[2],3,-3,4.5,-2,.5)
      line(p[4],-.5,-3.5,-2,-2,.5)
      line(p[2],-5,-2,-5.5,0,.5)
      if(fox){
        for(const s of both){
          poly(fur[2],s*(r-2),-1,s*(r+3),-2,s*r,1,s*(r+2),2,s*(r-3),4)
          poly(fur[3],s*(r-2),-1,s*(r+1),-1,s*(r-1),1,s*r,2,s*(r-3),3)
          line(fur[4],s*(r-1),-.5,s*(r+2),-1.5,.5)
          line(fur[1],s*(r-1),1.5,s*(r+1),.5,.5)
        }
      }
      if(drake){
        const n=evo?6:4
        poly(blue[1],-3,-4,-n-2,-9,-1,-7,-n,-10-n,2,-10,5,-11-n,3,-4)
        poly(aqua[3],-2,-4,-n,-8,0,-6,2-n,-8-n,2,-9,4,-9-n,2,-5)
        line(aqua[4],2-n,-8-n,2,-6,.5)
        line(aqua[5],1,-8,3,-10,.5)
        poly(aqua[4],1,-6,4,-9-n,3,-6)
        poly(aqua[2],-3,-5,-n,-8,0,-5.5,.5,-9,2,-5)
        line(aqua[5],2.5,-8,4,-9-n,.5)
        line(aqua[3],-2,-6,0,-5,.5)
        line(blue[1],-.5,-5,1,-7,.5)
      }
      if(!rear){
        if(oblique>=3){
          ear(-1)
          move(hx,hy)
        }
        if(fox)foxFace()
        else if(deer)deerFace()
        else drakeFace()
      } else {
        poly(p[3],-4,-3,3,-4,5,1,3,0,1,3,-2,1,-3,3)
        line(p[4],-4,-3,-2,-3)
        line(p[2],3,-2,5,0)
        box(p[4],0,-4,2)
        for(const s of both){
          line(p[4],s*2,-3.5,s*4,-2,.5)
          line(p[2],s,1,s*3.5,2,.5)
          poly(p[2],s*2,3,s*4,2,s*3,5)
          line(p[1],s*3,4,s*5,2.5,.5)
        }
        if(d===5){
          // A sliver of the muzzle remains visible past the far cheek.
          poly(p[2],4,-2,8,0,10,2,7,5,4,4)
          poly(cream[3],5,2,9,1,8,4,5,4)
          box(cream[4],7,2,2)
          box(ink,9,1,2,2)
        }else if(d===6){
          line(cream[3],5,3,7,1)
        }
      }
      if(fox){
        move(hx,hy)
        const u=snap(dx*1.5)
        const sway=snap(Math.cos(phase-.6))
        poly(ember[1],u-1,-3,u-6,-6,u-4,-6,u-6+sway,-10-E*2,u-1,-7,u-1,-9-E*2,u+2,-6,u+3,-8,u+2,-4,u,-2)
        poly(ember[3],u-1,-3,u-5,-5.5,u-3,-5.5,u-5+sway,-9-E,u,-6,u,-8-E,u+2,-5,u,-2)
        poly(fur[4],u,-2.5,u-3,-5,u-3+sway,-7,u,-5,u+.5,-6,u+1,-4)
        line(fur[5],u,-3,u-2,-5.5,.5)
        line(cream[5],u,-3,u,-4,.5)
      }
      if(rear&&oblique>=3)ear(-1)
    }
    if(!rear)tail()
    leg(1,-1)
    leg(1,1)
    if(rear){
      mane()
      head()
    }
    body()
    leg(-1,-1)
    leg(-1,1)
    if(!rear){
      mane()
      head()
    }else{
      tail()
    }
  }
  if(pose==='wings'){
    airframe(dx,dy,phase,evo,{line,poly,oval,box,move,gem},{ink,white,cream,brown,gold,crystal,tide})
  }else if(id===3){
    const E=+evo
    const flying=idle||walking
    // The wrist leads the outer primaries. Fold on the recovery stroke,
    // spreading the long feathers before pressing down through the air.
    const bank=flying?snap(Math.sin(phase-.55)*(walking?1.35:.65)):0
    const fold=flying?Math.max(0,Math.sin(phase+.2)):0
    const bob=flying?snap(-Math.cos(phase-.7)*2):Math.round(2*sin)
    const by=(flying?-2:y)-18-E*4+bob
    const bx=x+snap(bank*dy)
    const hx=bx+[0,2,4,5,6][oblique]+snap((attack?.kick??0)*dx*.6+(walking?dx:0))
    const hy=by-8-[0,0,1,1,2][oblique]+snap(attack?.bow??(flying?-bob*.55:0))
    const flap=attack?snap(attack.wing):hit?[4,6,9,7,2,-2,-4,-1][beat]:snap((walking?12:11)*cos)
    function wing(s:number){
      const receding=!straight&&s===1
      move(bx+s*[5,5,5,3,2][oblique],by-3-s*[0,1,2,3,3][oblique]+snap(s*bank*.5))
      const lift=flap-6-(receding?[0,1,3,5,7][oblique]:0)+snap((attack?.bank??bank)*s)
      const reach=receding?[21,20,16,11,0]:[21,21,21,20,18]
      const tuck=flying?snap(4*cos*cos+fold*5):Math.abs(flap>>1)
      const end=Math.max(flying||attack?7:0,reach[oblique]+E*4-tuck+snap(attack?.spread??0))
      const elbow=snap(end*.45+fold)
      const wristY=flying?snap(lift*.45-3.5-sin*2.85):Math.round(lift*.5)-4
      // Flex at the wrist, then fan the flight feathers out behind it.
      const spread=flying?3-fold*.65-Math.max(0,cos)*.85:3
      const cover=flying?snap(Math.min(7,lift*.5+7)):7
      poly(brown[0],0,-2,s*elbow,wristY-1,s*end,lift,s*(end-4),lift+9,s*elbow,cover,0,6)
      for(let j=5;j>=0;j--){
        const tip=s*(end+2-j*2)
        const height=lift+snap(j*spread)
        const base=(elbow-snap(j*.6))*s
        const v=wristY+j
        const mid=Math.round(tip+base)/2,mh=Math.round(height+v)/2
        poly(brown[0],base,v,tip+s,height-.5,tip-s,height+2,tip-s*3,height+4,base,v+4)
        poly(gold[1],base,v,tip,height,tip-3*s,height+3.5,base,v+3.5)
        poly(gold[3],base,v,tip-s,height,tip-3*s,height+2.5,base,v+2)
        line(cream[4],base,v,tip,height,.5)
        line(gold[5],mid,mh+1.5,tip-2*s,height+1,.5)
        line(brown[2],mid-s,mh+.5,mid-3*s,mh+2.5,.5)
        line(cream[2],mid+2*s,mh+1,mid,mh+3,.5)
        line(cream[4],tip-2*s,height+1.5,tip-s*3.5,height+2,.5)
        box(gold[5],tip-s*4,height,.5,.5)
        if(j%2===0)box(cream[5],tip-s*5,height+1,1,.5)
      }
      poly(cream[2],0,-3,s*elbow,wristY-1,s*(end-2),lift,s*(elbow+5),wristY+5,s*elbow,3,s*4,7,0,4)
      // Layer of scalloped coverts over the ochre primaries.
      for(let j=4;j>=0;j--){
        const tip=(end-2-j*3)*s
        const h=snap(lift*(1-j*.16)-fold*j*.48)+j
        const base=snap((elbow-j*2)*s)
        const v=wristY+j
        poly(cream[1],base,v,tip+s,h,tip-s*3,h+3,base,v+4)
        poly(cream[3],base,v,tip,h,tip-s*3,h+2.5,base,v+3.5)
        poly(cream[4],base,v,tip,h,tip-s*3,h+1,base,v+2)
        line(cream[5],base,v,tip,h,.5)
        line(cream[2],base,v+2,tip-s*3,h+1,.5)
        line(white,tip-2*s,h+.5,tip-4*s,h+1,.5)
        line(cream[4],tip-2*s,h+1.5,tip-3.5*s,h+2,.5)
      }
      poly(cream[4],0,-3,s*elbow,wristY,s*(elbow+4),wristY+2,6*s,0,2*s,2)
      line(white,s,-3,s*elbow,wristY,.5)
      for(let j=0;j<4;j++){
        const u=(elbow-2*j)*s
        const v=wristY+Math.round(j*1.5)
        line(cream[3],u-s*2,v+2,u,v+3,.5)
        line(cream[5],u-1.5*s,v+1.5,u+.5*s,v+2.5,.5)
        line(cream[2],u,v+3,u+s,v+2,.5)
      }
      const curl=flying?snap(wristY*.55):0
      line(gold[2],3*s,1,7*s,curl,.5)
      for(let j=0;j<3;j++){
        line(cream[4],s*(2+j*2),3-j,s*(5+j*2),1-j,.5)
        line(cream[1],s*(2+j*2),4-j,s*(4+j*2),2.5-j,.5)
      }
      box(gold[4],6*s,curl,1,.5)
      if(attack && attack.charge>.25){
        const n=Math.ceil(attack.charge*5)
        for(let i=0;i<n;i++){
          const a=s*(end+2-2*i)
          line(evo?crystal[5]:gold[5],a,lift+3*i,a-3*s,lift+3*i+2,.5)
          box(white,a,lift+3*i)
        }
      }
      if(evo){
        line(gold[5],s*elbow,wristY,s*(end+3),lift-7)
        line(gold[3],s*elbow,wristY+1,s*(end+5),lift-4)
        line(gold[4],s*elbow,wristY,s*(end+4),lift-2)
        gem(crystal,s*elbow,wristY,2,3)
      }
    }
    function wings(){
      if(!side)wing(1)
      wing(-1)
    }
    if(pose!=='crest'){
      move(bx,by)
      for(let i=-2;i<=2;i++){
        const end=i*4-Math.round(dx*10)-snap(dx*(attack?.tail??(walking?2:0))+bank*1.25)
        const v=16-Math.abs(i)*2+E*3-snap(attack?.tail??(flying?1.4*cos-i*bank*.45:0))
        poly(brown[0],i,0,end-3,v-3,end,v,end+3,v-3,i+1,0)
        poly(cream[3],i,0,end-2,v-3,end,v-1,end+2,v-3,i+1,0)
        line(cream[5],i,1,end,v-2,.5)
        line(gold[3],end-1.5,v-4,end,v-3,.5)
        line(gold[2],end,v-3,end+1.5,v-4,.5)
        line(cream[5],end-1,v-2.5,end,v-2,.5)
      }
      if(d===3)wing(1)
      if(d<3)wings()
      move(bx,by)
      for(const s of both){
        const tx=snap(dx*(attack?.kick??(walking?-2:0))), ty=snap((attack?.kick??0)*(.45*dy-.32)+(flying?cos*.55-(walking?1:0):0))
        poly(brown[0],s*3,5,s*5,5,s*6+tx,10+ty,s*5+tx,12+ty,s*2+tx,11+ty)
        line(gold[3],s*3,7,s*4+tx,10+ty)
        for(let k=0;k<3;k++){
          const toe=(3+k*1.5)*s+tx
          line(gold[2],s*4+tx,9+ty,toe,11+ty,.5)
          line(gold[4],s*4+tx,8.5+ty,toe,10.5+ty,.5)
          line(ink,toe,11+ty,toe-s*.5,12+ty,.5)
        }
      }
      round(cream,0,0,7+2*E,9+E)
      if(!rear){
        const offset=Math.round(dx*3)
        oval(cream[4],offset,0,5+E,7)
        for(const s of both){
          for(let i=0;i<4;i++){
            const a=s*(5-i*.5)+offset,v=i*2-.5
            poly(cream[3],a,v-1,a-s,v+1.5,a-2.5*s,v)
            line(i%2?gold[3]:cream[2],a,v-.5,a-s,v+1,.5)
            line(cream[5],a-s,v,a-2*s,v-.5,.5)
            line(cream[4],a,v+.5,a-1.5*s,v+1.5,.5)
            line(cream[5],a-2*s,v,a-3*s,v+1,.5)
          }
        }
        line(cream[3],offset-1,6,offset,7,.5)
        line(white,offset,7,offset+1,6,.5)
        for(let j=0;j<3;j++){
          const u=offset+(j%2?1:0)
          line(cream[3],u-1,2*j+.5,u,2*j+1.5,.5)
          line(cream[5],u,2*j+1.5,u+1,2*j+.5,.5)
        }
        if(evo)gem(crystal,offset,2,3,4)
      } else wings()
      if(side||d===3)wing(-1)
    }
    if(pose==='crest')move(0,-16)
    else move(hx,hy)
    const r=7+E
    round(cream,0,0,r,6+E)
    for(const s of both){
      const u=s*(r+3-[0,0,1,2,3][oblique])
      const v=-10-4*E-(s===1?[0,0,1,1,2][oblique]:0)
      poly(brown[1],s*2,-4,u,v,u-s,-3,u+s,-4,s*(r-1),2,s*3,1)
      poly(gold[3],s*2,-3,u-s,v+2,u-2*s,-2,u,-3,s*r,1,s*3,0)
      line(cream[5],s*3,-4,u,v)
      line(cream[4],s*5,-3,u-s,v+4)
      poly(cream[3],s*2,0,s*(r+3),1,s*r,2,s*(r+1),4,s*3,6)
      line(brown[2],u-s,v+2,s*5,-1,.5)
      line(cream[3],s*6,-3,u-s*.5,v+3,.5)
      for(let i=0;i<3;i++){
        const end=(r+2-i)*s
        line(cream[5],s*4,i+1,end,.5+i*1.5,.5)
        line(cream[2],s*5,i+2,end,.5+i*1.5,.5)
      }
      if(evo){
        poly(gold[1],0,-6,s*4,-12,s*4,-7,s,-4)
        line(gold[4],0,-6,s*4,-12)
        box(gold[5],s*4,-12)
      }
    }
    if(!rear){
      const mid=[0,1,2,3,4][d]
      for(const s of both){
        if(oblique>=3&&s===1)continue
        const a=s<0?[-3,-2,-1,2,5][d]:[3,4,5,6,6][d]
        poly(cream[5],a-s*2,-1,a+4*s,-3,a+3*s,3,a,6,a-2*s,3)
        poly(cream[2],a-s*2,-.5,a+4*s,-2,a+3*s,3,a,5,a-2*s,2)
        poly(brown[0],a-s*2,0,a+4*s,-2,a+2*s,3,a,4.5,a-2*s,2)
        if(!blink){
          oval(gold[1],a,1,2,2)
          oval(gold[3],a,1.5,2,1.5)
          oval(gold[4],a,2,1.5,1)
          oval(black,a,1,1,1.5)
          box(white,a-.5,.5,.5,.5)
          box(cream[5],a+1,2,.5,.5)
        }else line(cream[3],a-1,1,a+1,1,.5)
        line(brown[0],a-s*2,.5,a+s*3.5,-2,.5)
        line(brown[1],a-s*2,0,a+s*3,-2.5,.5)
        line(cream[2],a-s*2,-.5,a+s*4,-3,.5)
        line(cream[4],a-s*2,-1,a+s*4,-4,.5)
        line(white,a-s*2,-1.5,a+s*4,-5,.5)
        line(cream[4],a,4.5,a+2*s,3,.5)
      }
      const beak=[0,1,3,6,9][d]
      poly(brown[0],beak-2,2,beak+2,2,beak,7)
      poly(gold[2],beak-1.5,2,beak+1.5,2,beak+.5,5.5)
      poly(gold[4],beak-1,2,beak+.5,2,beak,5)
      line(gold[5],beak-1,2,beak,3,.5)
      box(gold[1],beak+.5,3,.5,.5)
      gem(evo?crystal:gold,mid,-4-E,2+E,3+E)
    } else {
      for(const s of both){
        line(gold[3],s,-1,s*5,-3)
        line(cream[5],s,2,s*5,0)
      }
      if(d===5)poly(gold[3],6,0,9,2,8,4,6,3)
      if(evo)gem(gold,0,-2,2,4)
    }
  }

  if(id===4){
    const E=+evo
    const flying=idle||walking
    const bank=flying?snap(Math.sin(phase-.65)*(walking?1.75:1)):0
    const bob=flying?snap(-Math.cos(phase-.65)*1.5):Math.round(2*sin)
    const by=(flying?-2:y)-19-E*4+bob
    const bx=x+snap(dy*bank*.65)
    const hx=bx+[0,1,2,3,4][oblique]
    const hy=by-6+snap(attack?.bow??(flying?-bob*.45:0))
    const wave=attack?snap(attack.wing):snap(6*cos)
    function wing(s:number){
      move(bx+s*2,by-s*[0,1,2,3,3][oblique]+snap(bank*s*.5))
      const receding=!straight&&s===1
      const span=receding?[19,18,16,13,0]:[19,19,19,18,17]
      const reach=Math.max(9,span[oblique]+4*E+wave+snap(attack?.spread??0))
      const u=s*reach, v=-15+wave-3*E-(receding?[0,1,3,4,5][oblique]:0)+snap((attack?.bank??bank)*s+(flying?sin*2:0))
      const mid=snap(reach*.56)*s
      const h=12+E*3+snap(wave/2+(flying?sin*2:0))
      const tail=mid+snap(sin*3)+snap(attack?.tail??-bank*1.6)
      // Tailed hindwings, a pair of crescent eyespots and stardust.
      poly(plum[0],0,0,u,-3,u,h-6,u-4*s,h-2,mid+4*s,h,tail+3*s,h+6,tail,h+4,mid-3*s,h-3,0,5)
      poly(plum[2],0,1,u-s,-1,u-s,h-6,u-5*s,h-3,mid+3*s,h-1,tail+2*s,h+5,mid-2*s,h-4,0,4)
      poly(plum[3],s*3,3,u-s*2,h-7,u-s*6,h-3,mid,h-3)
      line(pink[3],s*3,3,u-4*s,h-5)
      line(plum[4],mid-2*s,h-6,tail+2*s,h+4,.5)
      line(pink[4],mid+s,h-3,tail+1.5*s,h+3,.5)
      line(plum[3],s*3,3,mid-2*s,h-5,.5)
      for(let j=0;j<4;j++){
        const a=u-(j*2+2)*s,b=h-7+j
        line(plum[1],s*3,2.5,a,b,.5)
        line(plum[5],a,b,a+s*.5,b+1,.5)
        box(aqua[4],a+s,b,.5,.5)
      }
      box(plum[5],tail+s,h+2,.5,.5)
      gem(evo?pink:crystal,mid-s,h-6,2,3)
      // Translucent-looking veins and scalloped dark violet edges.
      poly(plum[0],0,-2,mid,v+2,u+3*s,v-3,u,v+3,u+3*s,v+2,u+2*s,v+7,u+4*s,v+7,u+2*s,0,mid,4,0,2)
      poly(plum[2],s,-2,mid,v+3,u+s,v-1,u-s,v+4,u+2*s,v+3,u+s,v+7,u+3*s,v+8,u+s,-1,mid,3,s,2)
      poly(plum[3],s,-2,mid,v+3,u-s,v+2,u,v+6,mid,1,s,1)
      line(plum[5],mid,v+3,u+s,v-1,.5)
      line(pink[3],mid-s,v+4,u+s,v,.5)
      poly(plum[1],s,-2,mid,v+5,u-s,v+5,u-s,-2,mid,1,s,1)
      for(let k=0;k<4;k++){
        line(plum[2],s,-1,u-2*s,v+5+k*3,.5)
        line(plum[3],s,-1,u-2*s,v+5.5+k*3,.5)
        box(plum[5],(k%2?u:u-s),v+4+k*3,.5,.5)
        box(pink[4],u+1.5*s,v+3+k*2,.5,.5)
      }
      line(aqua[3],mid,v+5,s*3,-2,.5)
      line(pink[3],mid,2,s*3,0,.5)
      const ex=snap((mid+u)/2),ey=snap(v*.48)
      oval(plum[0],ex,ey,5+E,5+E)
      oval(pink[3],ex,ey,4+E,4+E)
      oval(plum[1],ex+s,ey-1,3+E,3+E)
      oval(plum[0],ex+s,ey-1,2.5+E,2.5+E)
      line(pink[5],ex-3*s,ey-1,ex-2*s,ey+2,.5)
      line(pink[4],ex-2*s,ey+2,ex+s,ey+3,.5)
      line(plum[3],ex+s,ey+3,ex+3*s,ey+2,.5)
      line(crystal[3],ex-1*s,ey-2,ex+s,ey-3,.5)
      box(crystal[5],ex+s,ey-3,.5,.5)
      const star=ex+.5*s
      line(crystal[3],star,ey-2,star,ey+1,.5)
      line(aqua[3],star-1,ey-.5,star+1,ey-.5,.5)
      box(white,star,ey-.5,.5,.5)
      box(plum[5],ex+2*s,ey+1,.5,.5)
      box(plum[3],ex-s,ey+1,.5,.5)
      box(plum[5],u,0)
      box(plum[5],u-3*s,1)
      box(plum[5],mid-2*s,v+6)
      box(plum[4],mid-3*s,v+9)
      box(aqua[4],mid,1)
      if(attack && attack.charge>.2){
        const diameter=snap(attack.charge*(evo?5:3))
        line(pink[4],star-diameter,ey,star+diameter,ey,.5)
        line(white,star,ey-diameter,star,ey+diameter,.5)
        if(attack.charge>.65) oval(white,star,ey,1,1)
      }
      if(evo){
        gem(crystal,ex+s,ey,2,3)
        line(pink[3],u,v,u+5*s,v-5)
        box(pink[5],u+5*s,v-5)
        gem(pink,u-s,h-4,2,3)
      }
    }
    if(!rear&&!side){
      wing(1)
      wing(-1)
    }
    move(bx,by)
    const abdomen=-[0,2,4,6,8][oblique]+snap(attack?.tail??-bank)
    poly(plum[0],-4,-2,4,-2,abdomen+2,10,abdomen,13,abdomen-2,9)
    line(plum[2],-1,0,abdomen-1,10,2)
    for(let i=0;i<3;i++){
      const a=Math.round(abdomen*(4+i*2)/10)
      line(pink[3],a-2,4+i*2,a,5+i*2,.5)
      line(plum[3],a,5+i*2,a+2,4+i*2,.5)
      box(plum[5],a-1,4.5+i*2,.5,.5)
    }
    oval(plum[4],0,0,6+E,3+E)
    for(const s of both){
      poly(plum[5],0,0,s*7,-2,s*5,1,s*3,2)
      poly(plum[4],s*3,-1,s*7,-2,s*5,0,s*6,1,s*4,1)
      line(pink[3],s*2,-2,s*6,-4,.5)
      line(plum[5],s*2,0,s*5,-1,.5)
      line(plum[3],s*3,1.5,s*5,.5,.5)
    }
    gem(evo?crystal:pink,0,1,2+E,3+E)
    if(side||rear)wing(-1)
    if(rear)wing(1)
    move(hx,hy)
    round(plum,0,0,4+E,4+E)
    for(const s of both){
      const a=s*([7,7,6,5,4][oblique]+E)+snap(sin)-bank
      line(plum[0],s*2,-3,a,-10)
      line(plum[4],s*2,-3,a,-10,.5)
      line(pink[3],a,-10,a+s*3,-11,.5)
      line(plum[5],a,-10,a+s,-12,.5)
      line(plum[3],a-s,-8,a+s,-9,.5)
      line(plum[4],a-s,-7,a+s,-8,.5)
      box(pink[5],a+s*3,-11,.5,.5)
      if(evo)line(plum[4],a,-7,a+2*s,-9)
    }
    if(!rear){
      const mid=[0,1,2,2,3][d]
      oval(ink,mid,1,3,3)
      for(const s of both){
        if(oblique>=3&&s===1)continue
        const u=s<0?[-2,-1,0,2,4][d]:[2,3,4,4,4][d]
        line(plum[4],u-s,1,u+s,-1,.5)
        if(!blink){
          oval(pink[2],u,1,1,1.5)
          oval(pink[4],u,1,.5,1)
          box(cream[5],u-.5,.5,.5,.5)
          box(white,u,1,.5,.5)
        }
        line(plum[3],u,3,u+s*2,1.5,.5)
      }
      gem(evo?crystal:pink,mid,-3,2,2)
    }
  }

  if(id===5){
    const E=+evo
    const roll=walking?snap(Math.sin(phase+.3)*2):0
    const bx=x+snap(roll*dy)
    const by=(walking?snap(Math.cos(phase*2-.45)*1.25-.75):y)-17-4*E
    const hx=bx+[0,2,4,6,7][oblique], hy=by-7-E+snap(attack?.bow??(walking?.6*Math.sin(phase*2):0))
    function rock(u:number,v:number,w:number,h:number){
      move(u,v)
      poly(slate[0],-w,2-h,0,-h,w-2,1-h,w,h-3,2,h,2-w,h-1,-w,2)
      poly(slate[1],1-w,3-h,0,-h+1,w-3,2-h,w-1,h-3,2,h-1,3-w,h-2,1-w,1)
      poly(slate[2],1-w,3-h,0,1-h,w-3,2-h,w-2,0,-1,h-2,3-w,h-2,1-w,0)
      poly(slate[3],1-w,3-h,0,1-h,w-3,2-h,0,0,3-w,0)
      poly(slate[4],1-w,3-h,0,1-h,1,2-h,-2,2-h,3-w,4-h)
      poly(slate[1],1-w,.5-h,3-w,3-h,1-w,2.5)
      poly(slate[3],2-w,3-h,3-w,-.5,2-w,1.5)
      poly(slate[3],1,1-h,w-3,2-h,w-2,-.5,1.5,-1)
      line(slate[4],1-w,3-h,0,1-h,.5)
      line(slate[5],2-w,3-h,4-w,2-h,.5)
      line(slate[1],-2,1,1-w,1,.5)
      line(slate[1],-2,1,0,-2,.5)
      line(slate[4],3-w,-1,-2,0,.5)
      line(slate[0],w-1,0,w-3,1,.5)
      line(slate[2],w-1,.5,w-2,1,.5)
      line(slate[1],w-3,1,w-4,2.5,.5)
      line(slate[3],1,2,w-4,2,.5)
      line(slate[0],2-w,h-1,2,h-.5,.5)
      box(slate[3],2,-2,.5,.5)
      box(slate[3],3-w,2,1,.5)
      box(slate[2],2,h-2,2,.5)
      box(slate[1],1,2,.5,.5)
      box(slate[4],-2,3-h,.5,.5)
      box(slate[5],-1,2-h,.5,.5)
    }
    function shard(u:number,v:number,w:number,h:number,s:number){
      move(u,v)
      const point=s*Math.round(h*.25)
      poly(crystal[0],0,2,-w,-h+4,point,-h,w,-h+4,w-2,0)
      poly(crystal[2],0,1,1-w,-h+4,point,-h+1,w-1,-h+4,w-2,-1)
      poly(crystal[3],0,-1,1-w,-h+4,point,-h+1,point,-h+5)
      poly(crystal[4],1-w,-h+4,point,-h+1,point,-h+4)
      poly(crystal[1],point,-h+1,w-1,-h+4,point,-h+5)
      poly(crystal[3],point,-h+1,w-1.5,-h+4,point,-h+3)
      line(crystal[4],1-w,-h+4,point,-h+1,.5)
      line(crystal[4],point,-h+2,0,-1,.5)
      line(crystal[2],point-1,-h+5,-1,-1,.5)
      line(crystal[1],w-.5,-h+4,w-2,0,.5)
      line(crystal[4],w-1,-h+4,w-2,-h+6,.5)
      box(white,point,-h+1,.5,.5)
      box(crystal[5],1-w,-h+4,.5,.5)
      box(crystal[3],w-2,-h+6,.5,.5)
      // Narrow moving caustic inside each stone.
      const facetY=-h+2+Math.round((h-5)*(.5+cos*.45))
      const facetX=Math.round(point*(-facetY/h))
      line(crystal[sin>0?5:4],facetX-1,facetY,facetX+1,facetY-.5,.5)
    }
    function arm(s:number){
      const shoulder=bx+s*([11,11,10,7,4][oblique]+E*[3,3,2,1,0][oblique])
      const lead=skill===0&&s===1 ? -.35 : 1
      const lunge=attack ? attack.punch*lead : walking ? -s*7*Math.cos(phase-.22) : thrust
      const guard=attack ? attack.guard*Math.abs(dy)*s : 0
      const lift=attack ? attack.raise*(lead<0 ? .45 : 1) : Math.max(0,lunge*.38)
      const u=shoulder+s*3+snap(dx*lunge-guard)
      const v=Math.min(attack ? -5-E*2 : Infinity,
        by+8+snap(dy*lunge*(walking?.4:.65)-lift)-s*[0,1,1,2,2][oblique]+snap((walking?roll:cos)*s))
      move(0,0)
      line(slate[0],shoulder-4,by-4,u-4,v-4,9)
      line(slate[2],shoulder-3,by-3,u-3,v-3,6)
      rock(shoulder,by-2,7+E,6+E)
      shard(shoulder+s*3,by-5,4,8+E*3,s)
      shard(shoulder+s*5,by-1,3,6,s)
      if(evo)shard(shoulder-s*2,by-3,4,11,s)
      // Separate plates become visible as the fist extends out of its socket.
      if(attack && Math.abs(lunge)+lift>14) {
        rock((shoulder+u)/2,(by+v)/2,5+E,5+E)
        line(crystal[3],-3,-1,0,1,.5)
        line(crystal[5],-3,-1,-1,0,.5)
      }
      const foreshorten=attack&&skill===0&&lead>0?snap(2*attack.charge*Math.max(0,dy)):0
      rock(u,v,6+2*E+foreshorten,7+2*E+foreshorten)
      move(u,v)
      line(crystal[1],-4,-2,1,2)
      line(crystal[4],-3,-2,1,1,.5)
      line(crystal[3],1,1,3,-1,.5)
      line(crystal[5],-1,0,.5,1,.5)
      for(let j=0;j<3;j++){
        const a=-3+j*3
        poly(slate[0],a,2,a+2.5,2,a+2,5.5,a,5)
        poly(slate[2],a+.5,2.5,a+2,2,a+2,4,a+.5,4.5)
        line(slate[3],a+.5,2.5,a+2,2,.5)
        box(slate[4],a+.5,2.5,.5,.5)
      }
      if(evo)gem(crystal,0,-2,3,4)
      if(attack && attack.charge>.25 && lead>0){
        const n=snap(3*attack.charge)
        for(const t of both){
          line(crystal[3],t*3,-1,t*(3+n),-3,.5)
          line(crystal[4],0,0,t*3,-1,.5)
          line(white,0,0,t*n,-.5,.5)
        }
        if(skill===2) shard(u,v-3,3,5+n+E*2,s)
      }
    }
    arm(1)
    for(const s of [1,-1]){
      const gait=stridePose(cycle+(s<0?.5:0),.48,strideLength(id,evo),5)
      const hip=(attack?0:x)+s*[6,6,5,4,2][oblique]
      const foot=hip+(walking?snap(dx*gait.reach*ground):0)
      const floor=(attack?0:walking?snap(gait.reach*ground*dy-s*dx*1.25-gait.lift):Math.min(y,0))-4
      const knee=walking?snap((foot+hip)*.5+dx*(2+gait.lift*.46)):foot
      rock(knee,floor-5,5+E,6+E)
      rock(foot+Math.round(dx*2),floor,5+E,4)
      line(crystal[3],-3,-1,-.5,-.5,.5)
      line(slate[1],-1,1,-1,3,.5)
      line(slate[1],1,1,1,3,.5)
    }
    rock(bx,by,11+E*3,10+E*2)
    if(!rear){
      const mid=[0,2,4,5,6][d]
      line(slate[4],mid-5,1,mid-3,3)
      gem(crystal,mid,3+E,4+E,5+E)
      for(const s of both){
        line(slate[0],mid+s*4,3,mid+s*7,1)
        line(crystal[3],mid+s*4,3,mid+s*7,1,.5)
        line(slate[3],mid+s*4,6,mid+s*6,4,.5)
        line(slate[0],mid+s*2,8,mid+s*5,6,.5)
        line(crystal[2],mid+s*2,7,mid+s*4,5,.5)
      }
    }
    shard(bx-5,hy-2,4,11+E*4,-1)
    shard(bx+4,hy-3,4,8+E*4,1)
    if(evo)shard(bx,hy-3,4,14,0)
    rock(hx,hy,7+E,6+E)
    if(!rear){
      const mid=[0,1,2,3,4][d]
      poly(ink,mid-6,-1.5,mid,0,mid+5.5,-1.5,mid+4,3,mid,4,mid-4,3)
      poly(slate[0],mid-2,3,mid,4,mid+2,3,mid+1,5,mid-1,5)
      line(slate[3],mid-2,3,mid,4,.5)
      line(slate[2],mid,4,mid+2,3,.5)
      for(const s of both){
        if(oblique>=3&&s===1) continue
        const u=s<0?[-3,-2,-1,1,4][d]:[3,4,5,6,6][d]
        poly(crystal[1],u-2*s,1,u+2*s,-.5,u+s,2,u-1.5*s,2.5)
        line(crystal[3],u-1.5*s,1,u+s,0,.5)
        if(!blink){
          line(crystal[4],u-1.5*s,1.5,u+s,.5,.5)
          line(white,u-s,1.5,u,.5,.5)
        }
        poly(slate[2],u-2*s,-.5,u+2*s,-3,u+1.5*s,-1)
        line(slate[4],u-2*s,-.5,u+2*s,-3,.5)
        line(slate[5],u+s,-2.5,u+2*s,-3,.5)
        line(slate[1],u-2*s,3,u+s,2.5,.5)
        line(slate[3],u-2*s,3.5,u+s,3,.5)
      }
    } else shard(x-1,by,4,10,1)
    arm(-1)
  }

  if(id>=6){
    eastCreature(id,{x,y,d,dx,dy,evo,phase,frame,walking,idle,blink,hit,attack},
      {line,poly,oval,box,move,gem},{white,ink,black,cream,gold,crystal,plum,blue,tide,fur,red})
  }

  outline(data,left,top,right,bottom)
  const canvas=document.createElement('canvas')
  canvas.width=right-left+1
  canvas.height=bottom-top+1
  const ctx=canvas.getContext('2d')!
  ctx.putImageData(image,-left,-top,left,top,canvas.width,canvas.height)
  if(hit&&frame<3){
    ctx.globalCompositeOperation='source-atop'
    ctx.fillStyle=frame===0?'#fff5dfa6':'#ffb18e57'
    ctx.fillRect(0,0,canvas.width,canvas.height)
  }
  return {canvas, left:left-originX, top:top-originY,shadow:undefined,lit:undefined,lightKey:undefined}
}

const codes={idle:0,walk:1,attack:2,hit:3,ride:9,wings:10,crest:11}
/** Radians clockwise from east. Pass cycles (distance / strideLength) for walk and wings,
 * elapsed seconds for all other states. */
// Keep at most one shaded copy per source frame. UI artwork always uses
// the unlit original, even if a field sprite shares its pose and equipment.
export type Tint={night:number,shade:number,warmth:number}
function illuminated(image:Frame,tint:Tint){
  const frame=image.canvas
  const n=Math.round(24*tint.night),d=Math.round(12*tint.shade),w=Math.round(16*tint.warmth)
  if(!n&&!d&&!w)return frame
  const key=(n*13+d)*17+w
  if(image.lightKey===key)return image.lit!
  const c=image.lit??document.createElement('canvas')
  if(!image.lit){c.width=frame.width;c.height=frame.height}
  const p=c.getContext('2d')!
  p.globalCompositeOperation='copy';p.drawImage(frame,0,0)
  p.globalCompositeOperation='source-atop'
  const grad=p.createLinearGradient(0,0,0,c.height)
  const dim=n/24*(1-.55*w/16)
  const shade=d/12
  grad.addColorStop(0,`rgba(117,181,244,${dim*.27+shade*.11})`)
  grad.addColorStop(.35,`rgba(35,58,118,${dim*.36+shade*.21})`)
  grad.addColorStop(1,`rgba(7,18,57,${dim*.55+shade*.24})`)
  p.fillStyle=grad;p.fillRect(0,0,c.width,c.height)
  if(w){
    p.fillStyle=`rgba(255,157,49,${w/16*.21})`
    p.fillRect(0,0,c.width,c.height)
  }
  image.lit=c
  image.lightKey=key
  return c
}

export function sprite(ctx:CanvasRenderingContext2D,id:number,x:number,y:number,scale:number,angle:number,time:number,state:Pose,evolved=false,shadow=false,skill:0|1|2|3=0,character?:Character,gear?:Gear,tint?:Tint) {
  const turn=Math.round(angle*8/Math.PI)&15
  const side=((4-turn+24)&15)-8
  const d=Math.abs(side)
  let frame:number
  if(state==='wings')frame=Math.round(time*32)&31
  else if(state==='crest')frame=0
  else if(state==='ride')frame=Math.floor(time*8)&7
  else if(state==='idle'){
    const tick=time*(id===3?18:id===4?26:id===8?16:8)
    const period=id===3?64:id===4?96:id===8?64:32
    frame=Math.floor(tick)%period===11 ? 16 : Math.floor(tick)&15
  } else if(state==='walk'){
    // Mirroring swaps the left and right limbs. Offset a half-stride so a
    // planted foot stays planted as a walker turns through north or south.
    frame=(Math.floor(time*16)+(side<0&&(id===-1||id===5)?8:0))&15
  } else {
    // Match the battle wind-up and impact, then settle back before unlocking.
    const count=state==='attack'?16:8
    frame=Math.max(0,Math.min(count-1,Math.floor(time*count/(state==='hit'?.16:.40))))
  }
  // Hero variants are nonpositive, leaving all positive pairs for species
  // and their evolutions, even as the field guide grows.
  const variant=id===-1?(character?-appearanceKey(character):0):(id+1)*2+Number(evolved)
  const base=(variant*9+d)*512+codes[state]*32+frame+(state==='attack'?skill*64:0)
  // Equipment has 17 choices per slot including rank. Keep its exact code
  // separate from the body key to stay below JS integer precision limits.
  const key=id===-1&&gear?base+':'+outfitKey(gear):base
  let image=frames.get(key)
  if(!image){
    if(frames.size>=448)frames.delete(frames.keys().next().value!)
    image=paint(id,d,frame,state,evolved,skill,character,gear)
  } else frames.delete(key)
  frames.set(key,image)
  let canvas=image.canvas
  if(shadow){
    let shape=image.shadow
    if(!shape){
      shape=document.createElement('canvas')
      shape.width=image.canvas.width;shape.height=image.canvas.height
      const mask=shape.getContext('2d')!
      mask.drawImage(image.canvas,0,0);mask.globalCompositeOperation='source-in'
      mask.fillStyle='#131b37';mask.fillRect(0,0,shape.width,shape.height)
      image.shadow=shape
    }
    canvas=shape
  }else if(tint)canvas=illuminated(image,tint)
  if(scale===2&&side>=0){
    ctx.drawImage(canvas,x+image.left,y+image.top)
    return
  }
  ctx.save()
  ctx.imageSmoothingEnabled=false
  ctx.translate(x,y)
  ctx.scale(side<0?-scale/2:scale/2,scale/2)
  ctx.drawImage(canvas,image.left,image.top)
  ctx.restore()
}
