import {canvas,random,round,rect,line,oval,glow} from './pixels'
import {brass,wood,iron,ivy,shade} from './props'
import {windows} from './buildings'

export type UV=[number,number,number,number]
export const panels:Record<string,UV>={
  door:[150,96,44,70],bay:[198,96,32,40],slit:[234,96,20,42],
  beacon:[260,96,22,43],pane:[286,96,20,43],flowers:[198,144,43,28],
  crest:[246,145,28,28],lamp:[278,144,26,28],flag:[150,178,42,26],
  rail:[198,178,20,19],brace:[225,176,68,24],oak:[150,208,56,12],
  gold:[150,224,56,10],rock:[150,238,56,18],blue:[150,260,56,15],
  band:[150,280,56,14],vine:[216,207,57,76],pot:[277,210,23,33],
  orb:[277,247,20,20],post:[277,272,8,24],grain:[292,270,18,30]
}
const ramp=(s:string)=>s.split(' ').map(v=>'#'+v)
const lime=ramp('413643 625261 8d7676 af907a c5a88a d9c3a3 e7d8b7 f3e5c7 faf2d5 fffae5')
const plaster=ramp('2b3146 494760 816f75 a68b82 c1ae96 d9c9b0 e4dcc1 efe7d1 f8f3df fffdf1')
export const blue=ramp('0e1e32 162e55 174179 175699 2279bb 4aa8d8 8ed8eb e7fbf5')
const clay=ramp('3e2430 662b31 903530 ab4233 cb5635 e87741 ff9852 ffb264 ffdb84 fffaca')
const copper=ramp('3b2633 662d2d 893731 a34531 be5634 dc713e e98748 ffa660 ffd180 fff3af')
const leaf=ramp('152c2c 1a483d 2b6b42 53903d 77ac41 b2ce50 e3ef83')
const pink=ramp('64203e af214c e23462 f86473 ff9f9e fff2b0')
let atlas:HTMLCanvasElement|undefined
export function coastAtlas(){
  if(atlas)return atlas
  const p=canvas(312,304),light=canvas(312,304),s=random(4519)
  const roll=(n:number)=>Math.floor(s()*n)
  const b=(c:string,x:number,y:number,w=1,h=1)=>rect(p,c,x,y,w,h)
  const l=(c:string,x:number,y:number,u:number,v:number,w=1)=>line(p,c,x,y,u,v,w)
  const o=(c:string,x:number,y:number,r:number,h=r)=>oval(p,c,x,y,r,h)
  const ink=iron[0]
  function pane(x:number,y:number,w:number,h:number){
    b(blue[0],x,y,w,h)
    b(blue[2],x+1,y+1,w-2,h-2)
    b(blue[4],x+1,y+2,1,h-3)
    b(blue[5],x+1,y+h-4,w-2,2)
    b('#b5eef6',x+2,y+h-4)
    rect(light,'#ffb84c',x+1,y+1,w-2,h-2)
    rect(light,'#fff2a1',x+1,y+h-4,w-2,2)
  }
  // Individually dressed blocks, chipped edges and warm salt deposits.
  function stone(x:number,y:number,w:number,h:number,pal:string[],base:number){
    const t=base+s()*1.45-.8
    b(shade(pal,t-2.2),x,y,w,h)
    b(shade(pal,t),x,y,w-1,h-1)
    b(shade(pal,t+1.6),x+1,y,w-3)
    b(shade(pal,t+.9),x,y+1,1,h-3)
    for(let i=0;i<8;i++){
      const u=x+roll(w-3),v=y+roll(h-1)
      b(shade(pal,t+s()*2.5-1.3),u,v,1+roll(3))
      if(i===2){b(shade(pal,t-1.8),u,y,2);b(shade(pal,t+1.6),u,y+1,2)}
    }
  }
  for(const mill of [false,true]){
    const y=mill?196:2,h=mill?104:190,pal=mill?plaster:lime
    p.save();p.beginPath();p.rect(2,y,144,h);p.clip()
    b(pal[7],2,y,144,h)
    for(let j=0;j<h/9;j++)for(let i=-1;i<10;i++)
      stone(2+16*i+j%2*8,y+9*j,16,9,pal,7.2)
    // Stucco wears through unevenly around the foundation and eaves.
    for(let j=0;j<144;j+=2){
      const edge=round(4*Math.sin(j/11)+2*Math.cos(j/4))+roll(6)
      const length=h-12+edge
      b(mill?'#fff9e5e9':'#faf1d4ae',2+j,y,2,length)
    }
    for(let j=0;j<h*4;j++){
      const u=2+roll(144),v=y+roll(h)
      b(s()<.5?'#b39a812d':'#fffbe9af',u,v,1+roll(5),1+roll(2))
      if(s()<.045){
        b('#8c666343',u,v,4,2);b('#fffcdd',u,v+2,3)
      }
    }
    for(let j=0;j<14;j++){
      const u=roll(143)+1,v=y+roll(h)
      l('#67424a40',u,v,u+2,v+6);l('#67424a40',u+2,v+6,u-1,v+11)
    }
    for(let j=0;j<18;j++)b('rgba(42,25,48,'+(.55*(1-j/18))+')',2,y+j,144)
    p.restore()
  }

  // Scalloped pan tiles and copper panels. The two roof profiles use
  // separate strips to avoid stretching a single texture near the finial.
  for(let i=0;i<10;i++)for(let j=0;j<11;j++){
    const x=150+i*9,y=2+j*8,grade=4+s()*1.7
    b(clay[0],x,y,9,8)
    for(let k=0;k<8;k++){
      const value=grade+[-2,-.25,1.3,1,.4,0,-.8,-1.7][k]
      b(shade(clay,value),x+k,y,1,6)
      if(k>0&&k<7)b(shade(clay,value+.3),x+k,y+6)
    }
    b(clay[1],x,y,8)
    b(shade(clay,grade+2.2),x+1,y+1,3)
    b(shade(clay,grade-.7),x+1+roll(4),y+2+roll(4),2)
  }
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const x=244+i*14,y=2+j*22
    b(copper[2],x,y,14,22);b(copper[4+roll(2)],x+2,y+1,11,20)
    b(copper[7],x+1,y,1,21);b(copper[1],x+3,y,1,22)
    b(copper[6],x+4,y+1,9)
    for(let k=0;k<14;k++)b(shade(copper,3.8+s()*2.8),x+4+roll(9),y+2+roll(14),1,1+roll(5))
    b(copper[8],x+2,y+3);b(copper[9],x+2,y+18)
  }
  // Dressed keystones over a deeply inset cobalt plank door.
  for(let k=0;k<4;k++){
    const r=21-k*2
    o([lime[1],lime[7],lime[4],blue[0]][k],171,119,r)
    b([lime[1],lime[7],lime[4],blue[0]][k],171-r,119,2*r+1,46)
  }
  for(let j=-4;j<=4;j++){
    const a=j*Math.PI/9
    l(lime[2],171+16*Math.sin(a),119-16*Math.cos(a),171+21*Math.sin(a),119-21*Math.cos(a))
  }
  for(const x of [151,187])for(let i=0;i<5;i++)stone(x,119+i*9,6,9,lime,6)
  stone(167,97,9,8,lime,8)
  for(let i=0;i<7;i++){
    const x=158+i*4
    b(blue[2],x,120,4,44);b(blue[3+roll(2)],x,120,3,44);b(blue[5],x,121,1,40)
    for(let j=0;j<8;j++)b(blue[2+roll(3)],x+1+roll(2),121+roll(38),1,3)
    const h=round(Math.sqrt(13*13-(i*4-12)**2))
    pane(x,119-h,4,h)
  }
  b(ink,157,120,29,2);b(brass[4],157,120,29)
  for(const x of [159,176])for(const y of [125,155]){
    b(iron[1],x,y,9,3);b(iron[4],x,y,9);b(brass[5],x+4,y+1)
  }
  o(ink,178,140,4,5);o(brass[4],178,139,3,4);o(brass[1],178,139,2);b(brass[6],176,136,3)
  // Louvered shutters, mullions and brass highlights.
  for(const x of [198,222]){
    b(ink,x,99,8,35);b(blue[3],x+1,100,6,33)
    for(let j=0;j<8;j++){b(blue[1],x+1,102+j*4,6,2);b(blue[5],x+1,101+j*4,6)}
  }
  b(wood[1],206,97,16,37);b(wood[6],207,98,14,35)
  for(let j=0;j<3;j++)for(let i=0;i<2;i++)pane(208+i*6,99+j*11,5,10)
  o(lime[3],244,106,9);o(lime[8],244,106,8)
  b(lime[3],235,106,19,30);b(lime[8],236,106,17,28)
  o(blue[0],244,106,6);b(blue[0],238,106,13,28)
  for(let j=0;j<3;j++)for(let i=0;i<2;i++)pane(239+i*6,105+j*9,5,8)
  b(brass[4],237,132,15)
  // Fresnel optics. Individual prisms refract the light in concentric arcs.
  for(const lens of [true,false]){
    const x=lens?260:286,w=lens?22:20
    b(ink,x,96,w,43)
    for(let j=0;j<39;j++)for(let i=2;i<w-2;i++){
      const r=Math.hypot((i-w/2)*1.25,j-19)
      const flicker=.6*Math.sin(r*2.7)+.4*Math.cos(j*2.2)
      const c=lens?shade(['#b35120','#df7f21','#ffaf23','#ffcf4d','#ffec7c','#fffbb9','#fffff8'],7-r*.27+flicker):
        shade(['#114567','#397589','#83adac','#f9ab41','#ffe479','#fff9bd'],5.5-r*.24+(i-w/2)*.24+flicker)
      b(c,x+i,98+j)
      rect(light,c,x+i,98+j)
    }
    b(brass[4],x+1,96,1,43);b(brass[5],x+2,96,1,43)
    b(brass[2],x+w-2,96,1,43)
    if(!lens)for(let y=107;y<137;y+=14){b(wood[1],x,y,w,2);b(brass[3],x,y,w);light.clearRect(x,y,w,2)}
  }
  function flourish(x:number,y:number,n:number){
    for(let i=0;i<n;i++){
      const u=x+roll(13)-6,v=y+roll(12)-6
      b(leaf[0],u-1,v,5,4)
      b(leaf[1+roll(3)],u-1,v-1,4,3);b(leaf[4+roll(2)],u-1,v-1,2)
      if(s()<.46){
        o(pink[0],u,v,2);b(pink[2+roll(2)],u-1,v-2,3,3)
        b(pink[4],u-2,v-2,2);b(pink[5],u,v-1)
      }
    }
  }
  for(const x of [207,216,224,232])flourish(x,153,15)
  ivy(p,202,156,13,s);ivy(p,227,156,11,s)
  for(let i=0;i<5;i++){
    const x=221+i*10
    ivy(p,x,215,22+roll(41),s)
    flourish(x+4,216+roll(17),15)
  }
  for(const x of [230,241,248,255])flourish(x,216,13)
  flourish(229,246,13);flourish(256,252,11)
  // Captain's compass, lamp, finials and a potted geranium.
  for(const [x,y,r] of [[260,159,13],[286,257,9]]){
    o(ink,x,y,r);o(brass[5],x,y,r-1);o(brass[2],x+1,y+1,r-2)
    o(brass[4],x-1,y-2,r-3);o(brass[6],x-4,y-4,2)
  }
  o(blue[1],260,159,10)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,d=i%2?7:11
    l(i%2?brass[3]:brass[5],260,159,260+d*Math.cos(a),159+d*Math.sin(a),2)
  }
  o(brass[0],260,159,4);o(brass[5],260,159,2);b(brass[6],259,158)
  l(iron[0],279,145,292,145,2);l(iron[0],291,145,291,150,2)
  for(let i=0;i<6;i++)b(iron[i%3+1],290-i,149+i,3+2*i)
  b(ink,285,155,13,15);b(brass[4],286,155,11,13);b('#fff7ab',287,155,9,11)
  rect(light,'#ffde72',287,155,9,11)
  b(iron[2],291,169,2,3)
  for(let j=0;j<18;j++){
    const r=j<4?10:9-round((j-4)*.24)
    b(clay[1],288-r,224+j,2*r+1)
    b(clay[3],289-r,224+j,2*r-2)
    b(clay[j===4?2:5],289-r,224+j,r)
    b(clay[7],290-r,224+j,2)
  }
  flourish(288,218,23)
  for(let i=0;i<42;i++){
    const x=150+i,y=179+round(2-2*Math.cos(i*.21)+i*.09),t=round(Math.cos(i*.27)*1.5)
    b(blue[0],x,y,1,18)
    b(blue[3+t],x,y+1,1,16)
    b(blue[6],x,y+1);b(brass[5],x,y+16)
    if(i>4&&i<17){
      const r=6-Math.abs(10-i)
      b('#fff5cc',x,y+8-r,1,2*r+1)
      if(r>2)b(blue[2],x,y+11-r,1,2*r-5)
    }
    if(i>27)p.clearRect(x,y+9-round((i-27)*.49),1,round((i-27)*.98))
  }
  for(const x of [198,207,216]){
    b(iron[0],x,178,2,19);b(brass[4],x,178,1,19)
    b(brass[6],x,180,1,3)
  }
  for(const y of [179,188,195]){
    b(iron[0],198,y,20,2);b(brass[y===179?6:3],198,y,20)
  }
  for(const x of [225,242,259,276]){
    b(wood[1],x,176,5,24);b(wood[4],x+1,176,2,22)
    l(wood[1],x+2,192,x+13,177,3);l(wood[6],x+2,191,x+13,177)
  }
  for(const [name,pal] of [['oak',wood],['gold',brass],['blue',blue]] as const){
    const [x,y,w,h]=panels[name]
    for(let i=0;i<h;i++){
      const j=[0,.92,1,.7,.53,.55,.42,.3,.2,0][round(i*9/(h-1))]
      b(shade(pal,j*(pal.length-1)),x,y+i,w)
    }
    for(let i=0;i<32;i++)b(shade(pal,2+s()*3),x+roll(w-5),y+1+roll(h-2),1+roll(4))
  }
  for(let j=0;j<2;j++)for(let i=0;i<4;i++)stone(150+14*i,238+9*j,14,9,lime,5.4)
  b(blue[0],150,280,56,14);b(blue[3],150,281,56,11);b(blue[6],150,281,56);b(brass[4],150,292,56)
  for(let i=0;i<4;i++)for(let j=-5;j<=5;j++){
    const x=156+i*14+j,r=5-Math.abs(j)
    b('#fff0bc',x,287-r,1,2*r+1);if(r>1)b(blue[2],x,289-r,1,2*r-3)
  }
  for(let i=0;i<8;i++)b(brass[[0,3,5,6,4,2,1,0][i]],277+i,272,1,24)
  // The miller's sign. A gilt ear of wheat on a fired blue tile.
  o(brass[0],300,284,8,14);o(brass[5],300,284,7,13);o(blue[1],300,284,6,12)
  l(brass[3],300,276,300,294)
  for(const d of [-1,1])for(let i=0;i<4;i++){
    const y=281+i*3
    l(brass[4],300+d,y+1,300+d*3,y-2,2)
    l(brass[6],300+d,y,300+d*3,y-3)
  }
  o(brass[5],300,277,1,3)
  atlas=p.canvas;windows.set(atlas,light.canvas)
  return atlas
}
