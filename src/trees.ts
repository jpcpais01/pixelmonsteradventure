import type {Quad, Vec} from './mesh'

type Region = [number, number, number, number]
interface Bough {
  layer:'crown'|'trunk'|'needles'|'tips'
  x:number
  y:number
  uv:Region
}
interface TreeGeometry {
  atlas:HTMLCanvasElement
  parts:Bough[]
  lean:number
  bottom:number
  pine:boolean
}
const geometry = new WeakMap<HTMLCanvasElement,TreeGeometry>()

/** Native-pixel forest sprites. Roots are anchored to the bottom centre. */
function swatches(colors: string) {
  return colors.split(' ').map(hex => {
    const n = parseInt(hex,16)
    return (0xff000000 | (n & 255) << 16 | (n & 0xff00) | n >>> 16) >>> 0
  })
}

const bark = swatches('211d2b 332538 4a3339 674338 83563d a56c44 c18e56 e9b96f fce6a0')
const leaves = [
  '0c2439 0f3141 13444a 185751 246e4d 378951 579e4e 77ae4d 9dc04b bcd551 dbea6e fcfbaf',
  '2c233f 4d2849 732f56 9b3763 c04468 da5676 ef7385 fa8e94 ffa7a3 ffc5b8 ffe1d5 fff7eb',
  '101e39 102b3e 133846 164c52 1c615a 257462 338967 4ba06c 71b775 97c579 bfd78b dfebae',
  '342139 572436 7d3036 9c422f bc5426 d37324 e58f26 f4ac23 ffca3a ffdd58 ffee84 fff9b3',
].map(swatches)

export function tree(kind: number,seed: number): HTMLCanvasElement {
  let s = Math.imul(seed+31,0x9e3779b9) || 0x9e3779b9
  function rand() {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return (s >>> 0)/4294967296
  }
  const wiggle = (r:number)=>(rand()*2-1)*r
  const pine = kind === 2, cherry = kind === 1
  const palette = leaves[kind]
  const leaf = (v:number)=>palette[Math.min(11, Math.max(0, Math.round(v)))]
  const W=224,H=180
  const pixels=new Uint32Array(W*H)
  // Paint individual limbs into scratch pixels. Their tight bounds go into
  // a shared atlas, while the composited tree also serves the 2D renderer.
  const flat=new Uint32Array(W*H)
  const parts:Bough[]=[]
  const strips:Uint32Array[]=[]
  let first=H,last=0
  function finish(layer:Bough['layer']) {
    let x0=W,y0=H,x1=0,y1=0
    for(let i=W*first;i<W*(last+1);i++) if(pixels[i]) {
      const x=i%W,y=(i/W)|0
      x0=Math.min(x,x0);x1=Math.max(x,x1)
      y0=Math.min(y,y0);y1=Math.max(y,y1)
      flat[i]=pixels[i]
    }
    const w=x1-x0+1,h=y1-y0+1
    const strip=new Uint32Array(w*h)
    for(let j=0;j<h;j++) {
      const row=(y0+j)*W+x0
      strip.set(pixels.subarray(row,row+w),j*w)
    }
    parts.push({layer,x:x0-W/2,y:y0-28,uv:[0,0,w,h]})
    strips.push(strip)
    pixels.fill(0,W*first,W*(last+1))
    first=H;last=0
  }
  function packAtlas() {
    // Decreasing-height shelves leave a one-pixel transparent gutter.
    let x=1,y=1,next=1
    const width=256
    const order=parts.map((_,i)=>i).sort((a,b)=>parts[b].uv[3]-parts[a].uv[3])
    for(const i of order) {
      const uv=parts[i].uv
      if(x+uv[2]+1>width) {y=next;x=1}
      uv[0]=x;uv[1]=y
      x+=uv[2]+2
      next=Math.max(next,y+uv[3]+2)
    }
    const atlas=document.createElement('canvas')
    atlas.width=width
    atlas.height=next
    const ctx=atlas.getContext('2d')!
    const image=ctx.createImageData(width,next)
    const data=new Uint32Array(image.data.buffer)
    parts.forEach(({uv:[u,v,w,h]},i)=>{
      for(let j=0;j<h;j++)data.set(strips[i].subarray(w*j,w*(j+1)),width*(v+j)+u)
    })
    ctx.putImageData(image,0,0)
    return atlas
  }
  const round = Math.round
  function dot(x:number,y:number,color:number) {
    const row=round(y)+28
    first=Math.min(first,row);last=Math.max(last,row)
    pixels[row*W+round(x)+W/2]=color
  }
  function blob(cx:number,cy:number,rx:number,ry:number,c:number) {
    const row=round(cy)+28
    first=Math.min(first,row-Math.floor(ry));last=Math.max(last,row+Math.floor(ry))
    const base=row*W+round(cx)+W/2
    for(let i=-Math.floor(ry);i<=ry;i++) {
      const w=round(rx*Math.sqrt(1-i*i/(ry+.2)**2))
      pixels.fill(c,base+i*W-w,base+i*W+w+1)
    }
  }

  // Overlapping arched knots create tapering roots and kinked branch joins.
  type Joint=[number,number,number]
  function wood(nodes:Joint[],shade=0) {
    const layers=[2,4,5,4,5,3,2,4,3,2,2,1,1]
    for(const [x,y,r] of nodes)blob(x,y,r,r*.75,bark[1])
    for(let i=1;i<nodes.length;i++) {
      const [x,y,r]=nodes[i-1],[u,v,w]=nodes[i]
      const [px,py]=nodes[i-2]??nodes[i-1],[nx,ny]=nodes[i+1]??nodes[i]
      const dx=u-x,dy=v-y,len=Math.hypot(dx,dy)
      const flip=dy-dx>0?-1:1
      for(let k=0;k<=len;k+=.43) {
        const t=k/len,a=t*(1-t)*(1-t)*.42,b=t*t*(1-t)*.42,p=t*t*(3-2*t)
        const cx=x+dx*p+(u-px)*a-(nx-x)*b,cy=y+dy*p+(v-py)*a-(ny-y)*b,rr=r+(w-r)*t+.32
        for(let j=-rr;j<=rr+.23;j+=.55) {
          const X=cx-dy*j*flip/len,Y=cy+dx*j*flip/len
          const strip=round(6+6*j/rr+Math.sin(Y*.36+X*.21)*.77)
          const light=Math.sin(Y*.31-X*.13)+Math.sin(X*.46+Y*.17)*.6-Math.min(1.7,Math.max(0,(109-Y)/14))
          const band=(layers[strip]??1)
          dot(X,Y,bark[Math.min(8,Math.max(0,round(band+light+shade+.5)))])
        }
      }
    }
  }
  const lean=wiggle(pine?2:12), mirror=rand()<.5?-1:1
  const fork=mirror*8+wiggle(4)
  const curl=lean*.45-fork
  function trunk() {
    const f=pine ? .59 : 1
    wood([[-1,139,8*f],[-11*f,137,4*f],[-17*f,141,2],[-24*f,142,.6]])
    wood([[2,136,7*f],[12*f,143,4*f],[23*f,144,.6]])
    if(!pine) {
      // Rear limbs weave in and out of the canopy.
      wood([[lean*.65,114,4],[curl,99,4],[curl-4,85,3],[curl-12,80,2],[curl-22,56,.5]],-1)
      wood([[curl-4,85,2],[curl+6,72,1.3],[curl+9,52,.5]],-.8)
      wood([[lean,113,6],[lean+fork,103,5],[lean+fork*1.1,83,4],[fork,65,3],[fork-5,43,2],[0,27,.5]],-.6)
    }
    const turn=pine?0:fork*.23
    wood([[0,140,10*f],[turn,131,8*f],[lean*.6,120,7*f],[lean,113,7*f],[lean+turn,103,5*f],[lean+turn*2,88,3.8*f],[lean+turn,68,1]])
    if(!pine) {
      // Off-centre forks with one long, low-reaching bough.
      for(const d of [-1,1]) {
        const y=108+wiggle(5)+d*4*mirror
        const base=lean+d*3
        const a=base+d*10,b=a+d*9
        wood([[base,y+3,4.2],[a,y-6,3.9],[b,y-17,3.1],[d*37,y-21,2.1],[d*49,y-29,1.1],[d*56,y-43,.4]],-.55)
        wood([[b,y-17,2.2],[b+wiggle(6),y-37,1.8],[d*27,y-55,.6]],-1)
        wood([[d*37,y-21,1.4],[d*48,y-20,1],[d*53,y-28,.3]],-.6)
        wood([[d*48,y-20,1],[d*51,y-18,.3]],-.6)
      }
    }
    // Roots splay out from the grain of the trunk.
    for(const dir of [-1,1]) {
      const x=dir*f
      wood([[lean*.4+x*3,126+wiggle(2),2*f],[x*6,136,4*f],[x*11,142,3*f],[x*17,146+wiggle(1),.7]],dir<0 ? .65 : -.6)
      wood([[x,133,2*f],[x*2,142,3*f],[x*5,148,.5]],dir<0 ? .3 : -1)
    }
    // Narrow flecks of reflected light on one side of the trunk.
    for(let y=117;y<141;y++) {
      const x=-5*f+lean*Math.max(0,131-y)/19+turn*Math.max(0,1-Math.abs(131-y)/10)
      if(Math.sin(y*.6)>-.1) {
        dot(x,y,bark[6])
        dot(x+1,y,bark[5])
      }
      if(Math.cos(y*.55)>.68)dot(x-1,y,bark[7])
    }
    // Sun flecks and small knots of moss around the feet.
    for(let i=0;i<42;i++) {
      const x=round(wiggle(17)*f),y=round(143+wiggle(3))
      blob(x,y,rand()*1.7,rand()*1.5,leaves[0][round(3+wiggle(2)-x*.05)])
    }
    finish("trunk")
  }
  function spray(x:number,y:number,tone:number,dir:number) {
    const dark=leaf(tone-1.6),mid=leaf(tone),lit=leaf(tone+1)
    if(cherry) {
      blob(x,y+1,2,1.3,dark)
      blob(x,y,1.8,1.5,mid)
      dot(x-1,y-1,lit); dot(x-2,y,lit)
      dot(x+1,y-1,lit); dot(x,y,dark)
      dot(x+1,y+1,tone>6?bark[7]:mid)
    } else {
      const slope=rand()<.8?-1:1
      dot(x,y+1,dark);dot(x+dir,y+1,dark)
      dot(x,y,mid);dot(x+dir,y,mid)
      dot(x+dir,y+slope,lit);dot(x+dir*2,y+slope,mid)
      if(rand()<.6) {
        dot(x+dir*2,y+slope-1,lit)
        dot(x+dir*3,y+slope-1,lit)
      }
    }
  }

  // Broken, angled shelves of leaves. Backlit sprays bend downwards at the ends.
  function crown(x:number,y:number,r:number,tone:number,slope=0) {
    const lobes=[{dx:0,dy:0,k:.42*r}]
    for(let i=0;i<15;i++) {
      const angle=Math.PI*2*i/15+wiggle(.14), dist=i%4 ? .8+wiggle(.24) : rand()*.5
      const dx=Math.cos(angle)*dist,dy=Math.sin(angle)*dist
      lobes.push({dx,dy,k:(.36+wiggle(.12))*r})
    }
    lobes.sort((a,b)=>b.dy-a.dy+.35*(b.dx-a.dx))
    const depth=cherry ? .51 : .45
    blob(x,y,r*.84,r*depth*.8,leaf(tone-2.7))
    for(const {dx,dy,k} of lobes) {
      const X=x+dx*r,Y=y+(dy*depth+dx*slope+Math.abs(dx)*.16)*r
      const level=tone-dx*1.6-dy*2.7+wiggle(.92)
      blob(X,Y,k,.8*k,leaf(level-2.3))
      blob(X-.15*k,Y-.2*k,k*.83,.58*k,leaf(level-.8))
      spray(X-k*.2,Y-k*.32,level+1,-1)
      spray(X+k*.17,Y-k*.27,level+.45,1)
      for(let i=0;i<k*1.9;i++) {
        const a=rand()*Math.PI*2,b=Math.sqrt(rand())*1.24
        const u=Math.cos(a)*b,v=Math.sin(a)*b
        const l=level-u*.7-v*1.5+wiggle(1.15)
        spray(X+u*k,Y+v*k*.76,l,u<0?-1:1)
      }
      // Tips interlock with nearby leaves, while the smallest sprays catch sunlight.
      const d=dx<0?-1:1
      let u=X+k*.55*d, v=Y+k*.26
      const n=rand()*(cherry?6:5)+1
      for(let j=0;j<n;j++) {
        u+=d*(.8+wiggle(1.2))
        v+=1.3+wiggle(1.1)
        spray(u,v,level+wiggle(1.4),j%2?d:-d)
        if(rand()<.4)dot(u+2,v+2,leaf(level+2))
      }
    }
    finish("crown")
  }

  if(!pine) {
    const bias=wiggle(.92)+.25
    for(const d of [-1,1]) {
      crown(41*d,74+wiggle(6),18,2-d+bias,-.16*d)
      crown(27*d,59,20,2.1-d+bias,.2*d)
      crown(4*d,70,18,1.3-d*.5+bias)
    }
    crown(lean*1.1,77+wiggle(6),17,1.5+bias)
    trunk()
    const skew=wiggle(6)+mirror*2
    const tiers=[
      [42,75,18,3.1],[-45,70,17,4.6],[30,46,22,4.2],
      [-27,44,21,6.6],[11,23,21,6.1],[-13,21,19,8.2],
      [19,69,15,3.2],[-22,73,15,4.8],[1,55,18,5.6],
    ]
    for(const [x,y,r,t] of tiers) {
      crown(x+wiggle(5)+fork*(1-y/80),y+wiggle(6)+x*skew/22,r+wiggle(2),t+bias,wiggle(.25))
    }
    if(cherry || mirror<0)crown(mirror*5,84+wiggle(6),11,3.8+bias,.2)
    if(rand()<.5)crown(mirror*38,93+wiggle(6),10,3.2-mirror+bias,-.3)
    // Broad branch tips catching a shaft of sunlight.
    crown(-mirror*46,41+wiggle(12),11+wiggle(3),5.5+mirror*1.6+bias,wiggle(.2))
    crown(mirror*55,72+wiggle(9),10+wiggle(2),4-mirror+bias,.2*mirror)
    crown(fork*2,35+wiggle(6),12,5.3-mirror+bias,-.26*mirror)
    // Sunlit leaf sprays reaching beyond the main silhouette.
    for(const dir of [-1,1]) {
      const y=70+wiggle(7)
      const tone=4.3-dir*1.5+wiggle(.5)
      wood([[dir*49,y,1],[dir*57,y-3,.6],[dir*63,y-7,.32]],-.6)
      for(let j=0;j<5;j++) {
        const X=dir*(54+rand()*11),Y=y-5+wiggle(5)
        for(let k=0;k<8;k++) spray(X+wiggle(4),Y+wiggle(3),tone+wiggle(1.7),rand()<.5?1:-1)
      }
    }
    // Fine branchlets smothered in blossom, visible under the crown.
    for(const dir of [-1,1]) {
      const side=dir*round(42+wiggle(5))
      for(let i=0;i<5;i++) {
        const x=side+wiggle(11),y=84+wiggle(8)
        const b=2.8-dir+wiggle(1.2)
        for(let j=0;j<7;j++)spray(x+wiggle(6),y+wiggle(3),b+wiggle(1.4),rand()<.5?1:-1)
      }
    }
    // Small spurs curl upwards from the outer boughs.
    for(const dir of [-1,1]) {
      const u=dir*51,v=67+wiggle(4)
      wood([[u,v,.5],[u+dir*6,v-8,.4],[u+dir*12,v-10,.2]],-.6)
      for(let j=0;j<20;j++) {
        const a=rand()*13
        spray(u+dir*a+wiggle(3),v-a*.85+wiggle(2.4),4.6-dir*2+wiggle(1.7),rand()<.5?1:-1)
      }
    }
    finish("tips")
    // A few leaves just inside the canopy pick up shafts of sunlight.
    for(let i=0;i<100;i++) {
      const x=round(wiggle(64)),y=round(53+wiggle(42))
      const value=palette.indexOf(flat[(y+28)*W+x+W/2])
      if(value<1 || value>9)continue
      const amount=rand()<.25?4:2
      spray(x,y,value+amount,rand()<.5?1:-1)
      dot(x-2,y-2,leaf(value+amount+1))
    }
    for(let i=0;i<pixels.length;i++) if(pixels[i])flat[i]=pixels[i]
  } else {
    trunk()
    // Descending spruce limbs carry paired fans of short needles.
    function frond(x:number,y:number,d:number,span:number,drop:number,light:number) {
      const n = Math.max(1,Math.round(Math.hypot(span,drop)))
      const size=Math.min(n/30,1)
      for(let i=0;i<n;i++) {
        const t=i/n
        const X=x+d*t*span,Y=y+drop*(t*.97+Math.sin(t*2.7)*.18)
        const r=(1-t)*size*7+1
        blob(X,Y,r,r*.75,leaf(light-4+t))
      }
      for(let i=n;i>=0;i-=2) {
        const t=i/n
        const X=x+d*t*span,Y=y+drop*(t*.97+Math.sin(t*2.7)*.18)
        const r=(1-t)*size*8+1
        const level=light+wiggle(.9)+.8*t
        for(let j=0;j<=4;j++) {
          const a=X-d*(r*(2-j)*.46+wiggle(.8)),b=Y+r*(2-j)*.4
          const c=leaf(level-4+j*1.35)
          const tilt=wiggle(.53)
          for(let k=0;k<8*size+1;k++) {
            const px=a+d*(j*.25+tilt)*k
            const py=b+(1-j*.28+tilt)*k
            if(k<4)blob(px,py,1,1,c)
            else dot(px,py,c)
            if(k>4 && j>1)dot(px,py-1,leaf(level-3+j*1.2))
          }
        }
      }
    }
    const size=.94+wiggle(.14)
    for(let i=0;i<7;i++) {
      const t=1-i/7,y=6+t*79,x=mirror*(1-t)*3
      const w=size*(1+t*39),drop=4+t*22
      for(const d of [1,-1]) frond(x,y-4,d,w+wiggle(7),drop+wiggle(6),4.4-d*1.7+i*.24)
      for(const d of [1,-1]) frond(x,y-5,d,w*(.48+wiggle(.2)),drop+wiggle(5)+6,5.1-d*.9+i*.22)
      frond(x,y-3,i%2?1:-1,w*.14,drop+6,5.2+wiggle(.7)+i*.21)
      if(i<6)frond(x,y+3,rand()<.5?1:-1,w*(.56+wiggle(.18)),drop*.57,6.3+wiggle(.8))
      if(i<6)finish("needles")
    }
    for(let y=21;y>3;y--) {
      const d=y%2?1:-1
      for(let j=0;j<y*.32;j++) {
        const l=leaf(7-d*1.4+wiggle(1))
        dot(j*d+mirror*3,y+j*.4,l)
        dot(j*d+mirror*3,y+j*.4-1,l)
      }
    }

    finish("needles")
  }

  pixels.set(flat)
  let radius=0,top=H,bottom=0
  for(let i=0;i<pixels.length;i++) if(pixels[i]) {
    radius=Math.max(radius,Math.abs(i%W-W/2))
    top=Math.min(top,Math.floor(i/W))
    bottom=Math.max(bottom,Math.floor(i/W))
  }
  const out=document.createElement('canvas')
  out.width=2*radius+2
  out.height=bottom-top+1
  const ctx=out.getContext('2d')!
  const image=ctx.createImageData(W,H)
  new Uint32Array(image.data.buffer).set(pixels)
  ctx.putImageData(image,out.width/2-W/2,-top)
  geometry.set(out,{atlas:packAtlas(),parts,lean,bottom:bottom-27,pine})
  return out
}

/** Textured bole with a flared foot and individually pitched boughs.
 * A local horizontal axis follows the line of the branch forks. */
export function canopy(img:HTMLCanvasElement,quad:Quad):void {
  const g=geometry.get(img)
  if(!g)return
  const {atlas,parts,lean,bottom,pine}=g
  const trunk=parts.find(b=>b.layer==='trunk')!
  const [u,v,w,h]=trunk.uv
  const rootWidth=pine ? .59 : 1
  const azimuth=-14*Math.PI/180
  const cos=Math.cos(azimuth),sin=Math.sin(azimuth)
  function xyz(x:number,y:number,z:number):Vec {
    return [(x*cos+y*sin)*.91,(y*cos-x*sin)*.91,z*.91]
  }

  // The tapered pentagonal trunk bends towards its main fork. Bark is
  // sampled from the heart of the trunk and shaded by each face's angle.
  function ring(i:number,r:number,x:number,z:number) {
    const a=2*Math.PI*i/5
    return xyz(x+r*Math.sin(a),r*Math.cos(a),z)
  }
  for(let i=0;i<5;i++){
    const a=2*Math.PI*(i+.5)/5
    const light=.75+.2*Math.cos(a+1.1)
    const foot=(n:number)=>ring(n,10*rootWidth,0,0)
    const waist=(n:number)=>ring(n,6*rootWidth,lean*.2,25)
    const fork=(n:number)=>ring(n,4*rootWidth,lean,66)
    const grain:Region=[u-trunk.x-2,v-trunk.y+131,5,10]
    quad(atlas,[waist(i),waist(i+1),foot(i+1),foot(i)],grain,light)
    quad(atlas,[fork(i),fork(i+1),waist(i+1),waist(i)],grain,light*.91)
  }

  // Roots flare out onto the terrain, meeting the bark at the first bend.
  const l=trunk.x, r=l+w
  const rootY=133,split=rootY-trunk.y
  quad(atlas,[xyz(l,7,23),xyz(r,7,23),xyz(r,9,.6),xyz(l,9,.6)],
    [u,v+split,w,h-split])
  const top=(bottom-trunk.y)*Math.SQRT2
  quad(atlas,[xyz(l,1,top),xyz(r,1,top),xyz(r,7,23),xyz(l,7,23)],[u,v,w,split])
  if(!pine) {
    // A transverse pair of branches extends deeper into the crown.
    quad(atlas,[xyz(-18,l*.51,top*.86),xyz(18,r*.51,top*.86),xyz(12,r*.51,37),xyz(-12,l*.51,37)],
      [u,v,w,split],.74)
  }

  // Wrap clusters around a common axis. Each has its own pitch and
  // azimuth, from nearly horizontal top sprays to the hanging lower rim.
  function bough({uv,x,y}:Bough,forward:number,slope:number,twist:number,light:number) {
    const [, ,width,height]=uv
    function edge(b:number,a:number):Vec {
      const t=forward+(b-.5)*height*slope+(a-.5)*width*twist
      const z=forward+Math.SQRT2*(bottom-y-b*height)+(b-.5)*height*slope*.85+(a-.5)*width*twist*.55
      return xyz(x+a*width,t,z)
    }
    quad(atlas,[edge(0,0),edge(0,1),edge(1,1),edge(1,0)],uv,light)
  }
  if(!pine) {
    // Deeper, shaded side growth connects the front sprays to the rear
    // of the tree as the camera passes the trunk.
    for(const d of [-1,1]) {
      const side=parts[d<0?1:4]
      const dx=d*30
      quad(atlas,[xyz(dx-24,-36,131),xyz(dx+24,-36,131),xyz(dx+24,22,116),xyz(dx-24,22,116)],
        side.uv,.85)
      const lower=parts[d<0?0:3]
      quad(atlas,[xyz(dx-21,-18,116),xyz(dx+21,-18,116),xyz(dx+21,28,95),xyz(dx-21,28,95)],
        lower.uv,.75)
    }
  }
  for(const [index,part] of parts.entries()) {
    const {layer,uv,x,y}=part
    const center=x+uv[2]*.5
    const level=y+uv[3]*.5
    if(layer==='trunk')continue
    if(layer==='needles') {
      // Swept tiers of needles fan around the stem, tapering to the tip.
      const forward=uv[2]*.21
      bough(part,forward,.64,.04,1)
      for(const d of [-1,1]) {
        const [a,b,width,height]=uv
        const reach=width*.42
        const z=(bottom-y)*Math.SQRT2
        function corner(m:number,n:number) {
          return xyz(center+m*width*.33+d*reach*.4,(m*d-.8)*reach+n*height*.42,z-n*height*1.14-10)
        }
        quad(atlas,[corner(-1,0),corner(1,0),corner(1,1),corner(-1,1)],[a,b,width,height],.78)
      }
    } else if(layer==='tips') {
      bough(part,25,.35,.04,1)
    } else {
      const rear=index<7
      const spread=Math.sqrt(Math.max(0,1-(center/72)**2))
      const face=level<39 ? .94 : level<66 ? .72 : .34
      const forward=rear ? -26*spread : (Math.min(1,level/63)*72-27)*spread
      bough(part,forward,face,-center/160,rear ? .79 : 1)
    }
  }
}
