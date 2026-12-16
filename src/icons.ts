/** A half-unit brush gives these 28-unit designs 56 distinct pixels on
 * high density displays. Render once per type and share the pixel buffers. */
const size=56
const cache = new Map<string,ImageData>()
const colors = (hex:string) => hex.split(' ').map(value => '#'+value)
const [ink,shade,white] = colors('0a101d 191c26 fffff7')
const [g0,g1,g2,g3,g4,g5,g6] = colors('552c29 895021 c77c2c e7a139 ffc957 ffe899 fff7ce')
const [b0,b1,b2,b3,b4,b5,b6] = colors('301b22 5b3026 874127 b86232 d88644 f3af61 ffdda0')
const [s0,s1,s2,s3,s4,s5,s6] = colors('121e2c 2b3c53 49607a 6784a4 93b4c9 c4e3eb f5fffb')
const [t0,t1,t2,t3,t4,t5,t6] = colors('0b2335 114368 09659a 169dbe 32dfec 92fff3 f4ffff')
const [r0,r1,r2,r3,r4,r5] = colors('3b1522 721f2b a62a36 d6403b f46d4a ffb680')
const [v1,v2,v3,v5] = colors('522b84 9553ee cc97fe fff2ff')
const [e1,e2,e3,e4,e5,e6] = colors('075348 098762 20b581 5fe59c afffbc efffe6')

function paint(ctx:CanvasRenderingContext2D,name:string){
  const image = ctx.createImageData(size,size)
  const pixels:string[] = Array(size*size).fill('')
  let mirror = false
  function dot(color:string,x:number,y:number){
    if(x>=0&&x<size&&y>=0&&y<size)pixels[y*size+(mirror?size-1-x:x)]=color
  }
  function box(color:string,x:number,y:number,w=1,h=1){
    for(let i=Math.round(2*x);i<Math.round(2*(x+w));i++)
      for(let j=Math.round(2*y);j<Math.round(2*(y+h));j++)dot(color,i,j)
  }
  function stroke(weight:number,color:string,...p:number[]){
    for(let i=2;i<p.length;i+=2){
      const x=p[i-2],y=p[i-1],dx=p[i]-x,dy=p[i+1]-y
      const n=Math.max(Math.abs(dx)*2,Math.abs(dy)*2,1)
      for(let j=0;j<=n;j++)box(color,x+j*dx/n,y+j*dy/n,weight,weight)
    }
  }
  function line(color:string,...p:number[]){stroke(1,color,...p)}
  function etch(color:string,...p:number[]){stroke(.5,color,...p)}
  function poly(color:string,...p:number[]){
    // Even/odd scan conversion leaves the diagonal steps crisp at any scale.
    for(let y=0;y<size;y++){
      const cut:number[]=[]
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        if((2*p[i+1]>y)!==(2*p[j+1]>y))
          cut.push(2*p[i]+(2*p[j]-2*p[i])*(y-2*p[i+1])/(2*p[j+1]-2*p[i+1]))
      }
      cut.sort((a,b)=>a-b)
      for(let i=1;i<cut.length;i+=2)
        for(let x=Math.ceil(cut[i-1]);x<=Math.floor(cut[i]);x++)dot(color,x,y)
    }
    etch(color,...p,p[0],p[1])
  }
  function oval(c:string,x:number,y:number,w:number,h=w){
    for(let j=0;j<2*h;j++){
      const t=(j+.5)/h-1
      const m=Math.round(w*(1-Math.sqrt(1-t*t)))*.5
      box(c,x+m,y+.5*j,w-2*m,.5)
    }
  }
  function both(draw:()=>void){draw();mirror=true;draw();mirror=false}
  function glint(c:string,x:number,y:number,r=1){
    box(c,x-r,y,2*r+1,.5); box(c,x,y-r,.5,2*r+1)
    box(white,x,y,1,1)
  }

  switch(name){
    case 'bag':{
      // Oilskin body and rolled teal travelling blanket.
      oval(b0,10,1,8,6); oval(b4,10.5,1.5,7,5);oval('',11.5,2.5,5,4)
      poly(b0,4,23,4,10,8,5,20,5,23.5,10,23.5,23.5,21,26,7,26)
      poly(b3,5,22,5,10,9,6,19,6,22.5,10,22.5,23,20,25,7,25)
      both(()=>{
        poly(b0,1,15,4,13,7,14,7,24,2.5,24,1,22.5)
        box(b2,1.5,16,5,6.5);box(b3,2,17,2,5.5);box(b5,2,18,.5,3.5)
        box(b1,1.5,14.5,5,3);box(b4,1.5,14,4.5,2.5);box(b5,2,14,3,1)
        box(g1,3,15.5,1.5,2);box(g5,3,15.5,1,1)
        box(b1,6,13,3,11);box(b4,7,16,1,7)
      })
      box(b0,5,4,18,4.5);box('#10454b',5,4,18,4)
      box('#217168',5,4,18,2.5);box('#52af8d',5,4,18,1.5)
      box('#a2ddaa',6,4,12,.5)
      for(const x of [3,20.5]){
        oval(t0,x,3.5,5);oval('#439e87',x+.5,4,4)
        oval('#134d50',x+1,4.5,3);oval('#81c6a0',x+1.5,5,2);oval('#1b5b59',x+1.5,5.5,1.5)
      }
      for(const x of [7,18.5]){
        box(b0,x,3.5,2.5,5);box(b2,x+.5,3.5,1.5,4);box(b5,x+.5,3.5,1.5,1)
      }
      // Bellows pocket with contrasting double stitching.
      box(b0,8,16,12,9.5);box(b2,8.5,16,11,8.5);box(b3,9.5,16,9,8)
      box(b4,10,20,6,3);box(b1,9,19.5,10,1)
      box(b5,9,18,10,1);box(b6,9,18,5,.5)
      for(let k=0;k<5;k++)box(b5,9.5+k*2,23.5,1,.5)
      poly(b0,4,13,4,10,6.5,7,21,7,23.5,10,23.5,13,19,18.5,8,18.5)
      poly(b2,5,13,5,10,7,8,20.5,8,22.5,10,22.5,13,19,17,8,17)
      poly(b4,5,12,5,10,7,8,20,8,22,10,18,15,10,16)
      poly(b5,5.5,11,7,8,19,8,16,10.5,7,12)
      etch(b6,5.5,11,7.5,8.5,17,8.5)
      for(let i=0;i<5;i++)box(b5,9+i*2,16,1,.5)
      both(()=>{
        box(b0,6.5,8,3,12);box(b2,7,8,2,11.5);box(b4,7,8,.5,11)
        box(b3,7,8,2,1.5)
        for(const y of [10,12,17])box(b0,7.5,y,1,1)
        box(b0,6,13,4,4);box(g3,6,13,4,3.5);box(g5,6,13,4,1)
        box(g6,6,13.5,.5,2);box(b1,7,14,2,1.5);box(g5,7.5,14,.5,2)
      })
      // Embossed guild seal with an aquamarine center.
      box(b0,12,16,4,6);box(b2,12.5,16,3,5.5);oval(g3,13,19,2);box(g6,13,19)
      poly(b1,13.5,9,17.5,13,13.5,17.5,10,13)
      poly(g4,13.5,9,17,12.5,13.5,16.5,10.5,12.5)
      poly(t0,13.5,10.5,16,12.5,13.5,15,11.5,12.5)
      poly(t4,13.5,11,15,12.5,13.5,14,12,12.5)
      box(t6,13,11.5,1,1);etch(g6,10.5,12.5,13.5,9)
      break
    }
    case 'book':{
      // Red goatskin field notes, brass corners, silk ribbon and page block.
      poly(b0,2.5,6,21.5,1,24.5,3,24.5,22,6,26.5,2.5,23.5)
      poly(r2,3.5,6,22,2,24,3,24,21,6,25.5,4,23)
      poly(b3,4,20,23,16,23,20.5,6,25,4,24)
      poly(b6,6,21,23,17,23,20,6,24)
      etch(b4,6,23,22.5,19);etch(g6,6,24,22.5,20);etch(white,6,22,22.5,18)
      poly('#06363a',15.5,19,20.5,18,20.5,25,18,24,15.5,26.5)
      poly('#197760',16,19,20,18,20,24,18,23,16,25)
      line('#61d6ab',16.5,20,16.5,23.5);etch('#a6efbb',16,21,16,24)
      poly(r0,2.5,6,22,1,24.5,2,24.5,17,5,22,3,22)
      poly(r2,3,6,22.5,1.5,24,2.5,24,16,5,21,3,21)
      poly(r3,3,6,22,1.5,23,2,23,9,9,17,4,18)
      poly(r4,4,6,20,2,12,8,5,10)
      etch(r5,4,6,21,1.5);line(r1,7,5.5,7,20)
      etch(r5,8.5,6,8.5,19);etch(r0,4,21,23,16.5)
      etch(g4,10,17,10,6.5,22,3,22,15,10,18)
      for(const y of [6,10,17]){
        line(r0,3,y+1.5,6,y+1);line(g3,3,y+.5,6,y);line(g5,3,y,6,y-.5)
        box(g6,4,y-.5,.5,2)
      }
      poly(g3,19,2,23,1,24,2,24,6);line(g5,20,2,23,1.5)
      poly(g3,19,17,24,12,24,16);box(g5,23,13,1,3)
      box(g0,22.5,15);box(g0,22,2.5)
      // A recessed pawprint in a gilt lozenge.
      poly(r0,16,3.5,22,9,16,17,10,11)
      poly(g3,16,3.5,22,9,16,16.5,10,11)
      poly(r1,16,5,21,9,16,15,11,11)
      etch(g6,10,11,16,3.5,20.5,7.5)
      for(const [x,y] of [[12.5,9],[14,7.5],[16,7],[18,8]])oval(g5,x,y,1.5,2)
      poly(g5,13.5,12,15,10,17,9.5,18.5,11.5,17.5,12.5,16,12,14,13)
      box(g6,14.5,11,1.5,.5)
      break
    }
    case 'gear':{
      // Chamfered steel with a brass bearing. The tooth distance is
      // evaluated in the local frame of the nearest spoke.
      const steel=colors('283242 3a495e 58718a 7b96a8 9eb5c1 c5d6d7 e4efec ffffe9')
      function rim(x:number,y:number){
        const t=Math.round(Math.atan2(y,x)*4/Math.PI)*Math.PI/4
        const u=x*Math.cos(t)+y*Math.sin(t),v=Math.abs(y*Math.cos(t)-x*Math.sin(t))
        return Math.max(19-Math.hypot(x,y),Math.min(25-u,6.5-v,30.5-u-v))
      }
      for(let j=0;j<size;j++)for(let i=0;i<size;i++){
        const x=i-27.5,y=j-26.5,r=Math.hypot(x,y),d=rim(x,y)
        const light=-(x*.45+y*.89)/r
        if(rim(x,y-3)>0)dot(s1,i,j)
        if(d>0){
          const bevel=d<2.1 ? rim(x+1,y+1)-rim(x-1,y-1) : 0
          let tone=4+light*1.6+bevel*1.55+Math.sin((x+y*.6)/3)*.65
          if(r<17)tone=5-light*2.7
          if(r<15)tone=2-light*1.7
          if(r<12.5)tone=0
          dot(steel[Math.min(7,Math.max(0,Math.round(tone)))],i,j)
        }
      }
      oval(s0,8,7.5,12)
      oval(g1,8.5,8,11);oval(g3,8.5,8,11,10)
      oval(g5,9,8,10,8);oval(g2,10,9,8);oval(g4,10.5,9.5,7)
      poly(g0,12,11,15.5,11,17,13,15.5,15.5,12,15.5,10.5,13)
      poly(s1,12.5,11.5,15,11.5,16,13,15,15,12.5,15,11,13)
      line(g6,11,9,14,8,16,8.5);glint(s6,7,5)
      break
    }
    case 'map':{
      // Three folded panels, dark ochre shadows in the creases.
      poly(b1,1,5,9,1,18,5,26.5,1.5,26.5,22,18,26,9,22.5,1,26)
      poly('#efc47e',1.5,5.5,9,2,9,21.5,1.5,25)
      poly('#ffedb9',2,6,8.5,3,8.5,17,2,22)
      poly('#d49e5e',9,2,18,5.5,18,25,9,21.5)
      poly('#efc484',10,3,17,6.5,16,19,10,20.5)
      poly('#ffdfa1',18,5.5,26,2,26,21,18,25)
      poly('#fff1bd',19,6,25.5,3,25.5,16,19,22)
      // Wooded hills and water.
      poly('#679354',1.5,13,5,9,9,12,13,14,9,17,1.5,19)
      poly('#a3bc5e',1.5,13,5,11,7.5,15,1.5,18)
      poly('#65945b',18,19,21,16,26,13,26,20,18,24)
      poly('#8cb655',19,22,24,16,26,19,25,21)
      for(const [x,y] of [[3,13],[5,11],[7,14],[22,20],[24,18]]){
        poly('#245e49',x,y-2,x+1,y+1,x-1,y+1)
        box('#674729',x,y+1,.5,1)
      }
      stroke(2.5,'#287b83',2,21,6,17,11,16,16,19,22,16,24,13.5)
      line('#7ecec5',2,21.5,6,17.5,11,16.5,16,19.5,22,16.5,24,14)
      etch(g6,1.5,5,9,2,18,5.5,26,2)
      etch(b3,9,3,9,21.5);etch(g6,8.5,3,8.5,21)
      line('#b58751',17,5.5,17,23.5);etch(g6,18,6,18,24)
      etch('#ffe8a6',2,24,8.5,21);etch(b4,19,23.5,25.5,20.5)
      for(const [x,y] of [[4,8],[7,7],[10,8],[12,10.5],[14,13],[17,12]])oval(b1,x,y,1.75,1.75)
      for(const d of [1,0]){
        stroke(2,r1,18.5,7+d,23.5,12+d)
        stroke(2,r2,23.5,7+d,18.5,12+d)
      }
      line(r3,19,7,24,12);line(r3,24,7,19,12)
      box(r5,21.5,9);glint(g6,3,6)
      break
    }
    case 'fire':{
      poly(r1,10,1,16,5,19,10,22,6,24,16,22,22,17,26,10,26,5,22,3,16,5,8,7,12,11,7)
      poly(r3,10,1,16,5,19,12,22,7,23.5,16,21,22,17,25,10,25,6,22,3,16,5,8,7,13,12,7)
      poly('#ff742d',12,3,16,7,17,14,21,10,22,17,20,22,16,25,11,25,6,21,5,13,8,15,12,10)
      poly(g4,13,6,16,16,19,13,20,20,17,24,11,24,7,20,8,16,11,17,10,13)
      poly(g6,14,12,16,19,17,17,17.5,21,15,24,12,24,10,21,11,18,12,20)
      oval(white,12,20,4,4)
      glint(g5,6,5);box(g3,19,2,1.5,2)
      break
    }
    case 'water':{
      oval(t1,3.5,8,21,19)
      oval('#198dde',4,8,20,18)
      oval('#56cefa',4.5,8,18,15)
      poly('#198dde',13.5,1,22.5,13,5,13)
      poly('#55d6ff',13.5,1,19,12,11,20,4.5,17,6,11.5)
      poly(t5,13.5,2,10,13,6,16,7,11.5)
      oval('#2062b7',13,17,9,7)
      oval('#218cf3',10,12,11,10)
      poly('#53c8f2',6,18,10,22,20,23,15,25,10,24)
      etch(t5,7,21,11,24,16,24);line(white,7,16,8,13,11,9)
      oval(white,7,16.5,2,2);glint(t6,20,17,1.5)
      break
    }
    case 'air':{
      poly(g1,2,13,9,8,20,6,26,2,24,10,20,14,23,14,17,20,19,20,12,25,5,24,2,20)
      poly(g4,2,13,9,8,20,6,26,2,23,10,17,14,23,14,17,19,10,20,18,20,12,24,5,23,2,20)
      poly(g6,2,14,9,8,20,6,26,2,21,10,11,13,17,14,12,17,7,18)
      line(white,4,13,10,8,21,6,25,3)
      line(g5,10,16,21,14);line(white,10,21,15,20)
      oval(g1,2,13,10,10);oval(g3,2,13,9,9);oval(g6,3,14,7,7)
      oval(s4,4,15,5,5);oval(s6,4,15,4,4)
      break
    }
    case 'spirit':{
      oval(v1,2,2,24)
      oval(v2,2,2,23)
      oval(v3,3,2,20,19)
      oval(v5,4,3,17,16)
      oval('',9,0,20,19)
      poly(v3,18,4,20,10,25,12,20,14,18,18,16,14,11,12,16,10)
      glint(v5,17.5,11.5,3.5);glint(white,23,5)
      line(v5,5,17,9,21,14,22)
      break
    }
    case 'earth':{
      poly(t1,2,14,6,6,11,9,15,1,22,5,22,12,26,14,22,23,12,26,5,23)
      poly(t3,4,14,6,7,11,11,15,2,21,6,20,16,25,14,21,22,12,25,6,22)
      poly(t5,4,14,6,7,10,11,8,19)
      poly(t4,10,19,11,11,15,2,20,6,15,19)
      poly(t6,11,11,15,2,17,7)
      poly(t5,18,22,25,14,21,21)
      poly(s1,3,20,11,17,16,21,23,18,24,23,14,26,6,25)
      poly(s4,3,20,11,17,16,21,23,18,18,23,10,24)
      poly(s6,3,20,11,17,8,21)
      glint(t6,12,11)
      break
    }
    case 'lightning':{
      // Split, luminous fork around a faceted amber core.
      poly(g1,13,1,25,1,16,11,24,11,6,27,11,16,3,16)
      poly(g3,13,1,24,1,15,12,23,12,7,26,12,15,4,15)
      poly(g4,13,1,22,1,13,13,20,13,8,24,13,14,4,15)
      poly(g6,13,1,18,1,9,13,5,14)
      poly(white,15,2,11,10,19,3)
      line(g5,10,21,15,14,19,13)
      line(t4,3,10,4,6,7,7,8,3)
      line(t5,20,20,24,17,24,21,26,19)
      glint(white,15,3,2)
      break
    }
    case 'tide':{
      // Turquoise breaker folding back on itself, with a foam-white rim.
      poly('#103666',1,22,5,19,9,9,14,5,21,4,26,8,27,13,21,11,18,14,19,19,26,22,23,25,8,25)
      poly('#007ea0',2,22,6,18,10,9,16,5,21,5,25,8,24,11,19,11,16,14,17,19,24,23,16,24,8,24)
      poly('#13c7bd',2,21,7,17,10,10,16,6,22,5,25,10,21,9,17,10,13,16,14,20,19,23,11,22)
      poly('#96fff1',3,21,8,15,11,8,15,5,21,4,26,8,26,12,23,10,20,11,20,9,17,9,14,13,15,9,10,14,8,19)
      poly(white,7,14,11,7,15,4,21,4,25,7,21,6,19,8,18,6,15,8,14,7,12,11,11,10)
      line('#52efd6',8,20,10,19,11,16)
      line('#91ffff',16,16,19,20,23,21)
      oval(white,6,6,2.5);oval(t5,21,14,2);glint(t6,17,6,2)
      break
    }
    case 'celestial':{
      // North star cut into a midnight-blue compass rose.
      oval(v1,4,4,20);oval('#5461cb',5,5,18);oval('#252852',6,6,16)
      both(()=>{
        poly(t3,4,4,14,11,14,17,4,24,10,14)
        line(t5,5,5,12,12);line(t4,5,23,12,16)
      })
      poly(g2,14,1,18,10,27,14,18,18,14,27,10,18,1,14,10,10)
      poly(g4,14,1,17,11,26,14,17,17,14,26,11,17,2,14,11,11)
      poly(g6,14,1,14,14,2,14,11,11)
      poly(white,14,4,16,12,23,14,16,16,14,24,12,16,5,14,12,12)
      poly(t3,14,9,18,14,14,19,10,14)
      poly(t5,14,10,17,14,14,17,11,14)
      glint(white,13.5,13.5,2);glint(v5,22,5,1.5)
      break
    }
    case 'paw':{
      for(const [x,y] of [[1,8],[7,2],[15,2],[21,8]]){
        oval(g0,x,y,6,8);oval(g2,x,y,6,7.5);oval(g3,x,y,5.5,6.5)
        oval(g4,x+.5,y,5,6);oval(g5,x+1,y+.5,4,4);oval(g6,x+1,y+1,2.5,2)
      }
      poly(g1,4,21,11,12,16,12,23.5,21,23,24,20,26,14,24,7,26,4,24)
      poly(g3,4,21,11,12,16,12,23.5,21,22,24,20,25,14,23,7,25,4,23)
      poly(g4,5,21,11,12,16,12,20,19,20,22,14,21,6,23)
      line(g5,6,20,12,13,16,13);line(g6,10,16,12,14,14,14)
      etch(g5,5,22,7,23.5,13,21.5,20,23,22,21)
      break
    }
    case 'moon':{
      poly(s1,15,1,7,3,2,10,2,17,6,23,14,26,21,24,26,17,20,19,14,17,10,12,10,7)
      poly(s4,13,2,7,4,3,10,3,17,7,22,14,25,21,23,24,19,19,20,13,17,9,12,9,6)
      poly(t6,9,5,5,10,5,16,8,21,14,23,19,22,13,19,8,14,7,9)
      etch(white,10,3,6,7,4,12)
      glint(g5,19,8,4)
      glint(white,24,13,2)
      break
    }
    case 'sun':{
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,x=Math.cos(a),y=Math.sin(a)
        const point=(d:number,s:number)=>[13.5+x*d+y*s,13.5+y*d-x*s]
        poly(g2,...point(13,0),...point(9.5,1.8),...point(8.5,0),...point(9.5,-1.8))
        poly(g5,...point(13,0),...point(9.5,1.8),...point(8.5,0))
        box(g6,13.5+10*x,13.5+10*y)
      }
      oval(g2,6,6,16);oval(g4,6,6,16,15);oval(g5,7,6,13,11)
      oval(g6,8,7.5,8,5);oval(white,10,8,5,2)
      etch(g3,10,19,13,20,17,19)
      glint(white,9,10,1.5)
      break
    }
    case 'heal':{
      // A heart-shaped emerald cut into individual planes.
      both(()=>{
        poly(e1,13.5,7,10,3.5,5,3.5,1,7.5,1,14.5,13.5,26.5)
        poly(e2,13.5,7,10,3.5,5,3.5,1,7.5,1,13.5,13.5,25)
        poly(e3,13.5,7,10,3.5,5,3.5,1,7.5,1,13,13.5,22.5)
        poly(e4,13.5,9,10,4,5,4,1.5,8,2,12,13.5,19)
        poly(e5,13.5,9,10,4,5,4,2,8,5.5,9)
        poly('#1d9877',1.5,13.5,5,14,13.5,23.5)
        poly(e4,3.5,15,8,16,13.5,23.5)
        poly('#156958',13.5,19,9,17,13.5,24)
        line(e6,2.5,8,6,4.5,9,4.5)
        etch('#2dcaa4',2,14,13.5,24.5)
      })
      box(e1,11,7,6,14);box(e1,7,11,14,6)
      box(e2,11,6.5,6,13);box(e2,7,10,14,6)
      box(e5,11.5,7,5,13);box(e5,7.5,10.5,13,5)
      box(white,12,7,4,11.5);box(white,7.5,11,13,3.5)
      etch(e6,5,7,10,5);glint(white,5,6.5,2)
      glint(g5,23.5,17,1.5);glint(e6,21,10,1)
      break
    }
    case 'buff':{
      // A gilded pair of chevrons, with flared, fire-lit feathers.
      both(()=>{
        poly(r1,13.5,1,7,9,1,5,2.5,13,7,17,4,16,7,23,13.5,18)
        poly(r3,13.5,1.5,7,10,1,5,4,13,9,16,7,19,7,21,13.5,17)
        poly(g2,13.5,2,7,11,1,5,5,13,8,14.5,13.5,10)
        poly(g4,13.5,1.5,7,11,1.5,6,5,12,8,13.5,13.5,9)
        poly(g5,13.5,1.5,7,11,6,12,13.5,7)
        poly(g2,13.5,5,7,13,13.5,9)
        line(g6,13.5,1.5,7,11,2,6.5)
        poly(r0,13.5,9.5,3.5,15.5,7,21,13.5,17)
        poly(r3,13.5,11,5,16,7,20,13.5,16)
        poly(g4,13.5,11,5,16,7,18,13.5,14)
        etch(g6,13.5,11,5.5,16)
        etch(g3,7,20,13.5,16)
        poly(g1,13.5,18,9,22,13.5,26.5)
        poly(g3,13.5,18,9.5,22,13.5,25)
        poly(g5,13.5,19,11,22,13.5,23)
        glint(g5,5,4)
        line(g3,4,20,6,23)
      })
      poly(g6,13.5,2,11,7,13.5,5,16,7)
      etch(g4,13.5,11,13.5,16)
      glint(g6,13.5,21.5)
      break
    }
    case 'bolt':{
      both(()=>{
        glint(v3,5,6,2);glint(v5,5,6)
        glint(v3,4,20);box(v5,4,20)
        line(v1,3,9,1.5,13,3,16)
        etch(v3,2,11,1.5,13,2.5,14.5)
        etch(v2,9,3,8,4,8,6)
      })
      poly(v1,13,1,24,1,17,10,24,10,8,26.5,10,17,3,17)
      poly(v3,13,1,23,1,16,11,23,11,8,26.5,11,16,4,16)
      poly(v5,14,1,22.5,1,14,11,22.5,11,8,26.5,11.5,15.5,5,15.5)
      poly(g2,14,1,22,1,14,11,22,11,8,26.5,12,15,5,15)
      poly(g4,14,1,21,1,13,12,20,12,8,26.5,13,14,6,14)
      poly(g5,15,1,19,1,12,12,19,12,10,22,15,13,7,13)
      poly(g6,15,1,17.5,1,10,12,17,12,11,20,14,13,7,13)
      etch(white,16,1,8,13,17,13,11,21);line(white,15,1,19,1)
      glint(v5,19,11,2)
      break
    }
    case 'link':{
      // A hollow gold suspension frame around a glowing aquamarine.
      both(()=>{
        poly(t0,13.5,1,5.5,13.5,13.5,26)
        poly(t3,13.5,1,6,13,13.5,25)
        poly(t5,13.5,1,7,13,13.5,17)
        poly(t1,7,13,13.5,17,13.5,24)
        poly(t2,7,13,13.5,17,13.5,21)
        etch(t4,6,13,13.5,25)
        poly(t2,13.5,4,9,13,13.5,16)
        poly(t4,13.5,7,9,13,13.5,15)
        etch(t6,7,12,13.5,2)
        poly(g0,1.5,8,10,3,3,12,3,14,10,23.5,1,18)
        poly(g3,1.5,8,9,3.5,3,12,3,14,9,22.5,1,17)
        poly(g5,1.5,8,9,3.5,3,10)
        poly(g2,1.5,15,5,18,9,22.5,3,18)
        etch(g6,1,9,8,4);etch(g4,1,9,1,16,7.5,21.5)
        poly(t0,3,9,6,13,3,17,.5,13)
        poly(t3,3,10,5.5,13,3,16,1,13)
        poly(t5,3,11,4,13,3,14,1.5,13)
        glint(t6,2.5,12.5)
        etch(g6,9,22,12,24)
      })
      poly(t3,14,2,21,13,14,16)
      poly(t4,14,3,19,13,14,15)
      poly(t5,13.5,4.5,17.5,12,13.5,18,10,12)
      poly(t6,13.5,6,15,10.5,19,12,15,13,13.5,18,12.5,13,8,12,12.5,10.5)
      etch(t5,13.5,18,13.5,23)
      glint(white,13.5,11.5,3.5);glint(t6,9,8)
      break
    }
    case 'coin':{
      // Knurled edge and a double-struck lozenge.
      oval(b0,2,2,24,24.5);oval(g1,2.5,2.5,23,23.5)
      for(let j=0;j<12;j++){
        const a=j*Math.PI/14-.8,x=13+10*Math.cos(a),y=13+11*Math.sin(a)
        line(j%3?g2:g3,x,y,x+2,y+1)
      }
      oval(g2,2,2,22,23);oval(g4,2,2,21,22);oval(g5,2.5,2.5,20,20.5)
      oval(g2,4,4,17,18);oval(g1,4.5,4.5,16,16.5)
      oval(g3,5,5,15,16);oval(g4,6,6,13)
      for(let j=0;j<16;j++){
        const a=j*Math.PI/8,x=12+8.8*Math.cos(a),y=12.5+9*Math.sin(a)
        box(j%4===0?g6:g3,x,y,1,1)
      }
      poly(g1,12.5,6.5,18.5,13,12.5,20,6.5,13)
      poly(g5,12.5,6,18.5,12,12.5,18.5,6.5,12)
      poly(g6,12.5,6,12.5,11,6.5,12)
      poly(g3,12.5,9,15.5,12,12.5,15.5,9.5,12)
      poly(g1,12.5,9,15.5,12,12.5,11.5,9.5,12)
      etch(g6,2.5,11,4,8,8,4,13,3)
      glint(white,6,5.5,2);glint(g6,18.5,20)
      break
    }
    case 'potion':{
      // Cork, blue-green glass, berry cordial, a gold stopper chain.
      box(b0,9,2,10,6);box(b4,10,1.5,8,5);box(b2,15,2,3,3)
      oval(b5,9,1,10,3);oval(b6,10,1.5,7,1.5)
      box(b1,12,3,.5,1.5);box(b1,14,2);box(b3,11,2,1.5,.5)
      oval(s1,3.5,8,21,19);oval(s3,4,8,20,18);oval(s5,5,9,17,16)
      box(s4,9,6,10,7);box(s5,10,6,6,7)
      oval(r1,5,11,18,14);oval(r2,5.5,12,16,12)
      oval(r3,6,12,13,11);oval('#e33858',7,15,12,8)
      box(s5,7,11,13,3);oval(r1,5.5,12,16.5,5)
      oval(r4,6,12,15,4);oval(r5,8,12.5,11,2)
      box(s2,8,5,12,4);box(s5,8,5,11,3);box(white,9,5,7)
      box(s3,16,5.5,2,2);box(s6,18,5.5,.5,2)
      box(g1,9,8,10,2);box(g3,9,8,9);box(g5,10,8,4)
      line(white,5,17,6,14,9,11);oval(white,8,12.5,2,3)
      etch(s5,17,24.5,21,22,23,18)
      line(s6,7,22,9,24,12,25);glint(white,10,18)
      oval(r5,15,20,2,2);oval(r4,17,18,1.5)
      etch(g3,16,9,18,11,21,12)
      poly(g1,21,10,24,13.5,21,17,18,13.5)
      poly(g4,21,10.5,23.5,13,21,16,18.5,13)
      poly(g6,21,11,22,13,21,14,20,13)
      glint(g6,22,7,2)
      break
    }
    case 'nature':
    case 'leaf':{
      poly(e1,3,20,4,12,9,7,24,2,23,14,20,19,13,23,5,23)
      poly(e3,3,20,4,12,9,7,24,2,22,14,19,18,13,22,5,22)
      poly(e4,3,20,5,12,9,8,24,2,16,13,5,21)
      poly(e5,6,12,10,7,24,2,13,9,5,16)
      poly(e2,6,21,24,2,19,11,12,19)
      line(e2,10,17,9,12);line(e2,15,13,14,8)
      line(e5,10,18,17,17);line(e5,15,13,20,12)
      line(e1,2,26,12,16,21,7)
      line(g4,2,25,11,16,21,6);line(g5,2,24,11,15,20,6)
      glint(e6,9,9)
      break
    }
    case 'sword':{
      both(()=>{
        poly(ink,1,1,7,2,23,18,18,23,2,7)
        poly(s2,2,2,7,3,21,17,17,21,3,7)
        poly(s4,2,2,7,3,21,17,19,19)
        poly(s5,2,2,6,3,20,17,19,18)
        line(white,2,2,18,18);line(s4,3,7,16,20);etch(s3,4,6,17,19)
        poly(b0,18,21,21,18,26,23,23,26)
        line(b4,19,21,23,25);line(b3,20,20,24,24)
        oval(g1,21.5,21.5,5.5);oval(g4,22,22,4);oval(g6,22.5,22.5,2)
        poly(g1,13,22,16,21,21,16,22,13,24,16,16,24)
        line(g4,13,22,16,21,21,16,22,13);line(g3,14,23,22,15)
        oval(g5,16.5,16.5,5);oval(t2,17.5,17.5,3);oval(t5,18,18,1.5)
      })
      break
    }
    case 'run':{
      poly(b0,7,6,19,4,18,16,25,18,26,23,6,25,4,22,8,15)
      poly(b3,8,7,18,4,17,16,24,18,25,21,6,23,8,14)
      poly(b4,11,8,18,4,17,16,24,18,25,20,17,19,12,20)
      box(b6,20,18,4);line(b6,17,15,18,17)
      line(b2,5,23,25,21);line(b5,6,22,25,20)
      poly(b1,7,5,20,2,19,9,8,11)
      poly(b4,7,5,20,2,19,7,8,9)
      line(b6,7,5,20,2);line(b3,8,8,19,6)
      for(let y=10;y<=14;y+=4){line(b1,12,y+2,18,y+1);line(g4,12,y+1,18,y)}
      poly(s1,1,4,9,10,12,15,8,19,3,17,6,16,2,12,4,12,1,9)
      poly(s5,1,4,9,10,11,15,8,18,4,17,7,16,2,12,6,13,1,8)
      poly(s6,1,4,9,10,10,14,2,8)
      line(white,2,7,9,12);line(s6,3,12,9,15)
      oval(g1,8,12,7);oval(g4,8,12,6);oval(g6,9,13,4);oval(t3,10,14,2)
      etch(s3,4,9,9,13);etch(s4,6,13,9,15);box(g5,23,18,2)
      break
    }
  }
  // Continuous lighting is quantized into a few values to keep the clusters
  // clean. Kick back cool color from the shadow side of each object.
  for(let i=0;i<pixels.length;i++){
    const x=i%size,y=Math.floor(i/size)
    const at=(u:number,v:number)=>u>=0&&v>=0&&u<size&&v<size&&pixels[u+v*size]
    let c=pixels[i],light=1
    if(!c){
      if(at(x-1,y)||at(x+1,y)||at(x,y-1)||at(x,y+1)||at(x-1,y-1)||at(x+1,y-1)) c=ink
      else if(at(x,y-2)||at(x-1,y-2)||at(x+1,y-2)) c=shade
      else continue
    }else{
      const gold=c===g4||c===g3,hot=c===g6||c===white||c===s6||c===t6
      const t=(x+1.6*y)/size
      light=hot?1:1+Math.round((1.28-t)*3)/20
      if(!at(x-1,y-1))light+=.115
      if(!at(x+1,y+1))light-=.17
      if(gold && (x+y)%23<4)light+=.1
    }
    const value=parseInt(c.slice(1),16)
    image.data.set([(value>>16)*light,((value>>8)&255)*light,(value&255)*(.36+light*.64),255],i*4)
  }
  cache.set(name,image)
  return image
}

export function icon(name:string):HTMLCanvasElement{
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  canvas.style.imageRendering='pixelated'
  canvas.setAttribute('aria-hidden','true')
  const ctx=canvas.getContext('2d')!
  ctx.putImageData(cache.get(name)??paint(ctx,name),0,0)
  return canvas
}
