import type {Quad,Vec} from './mesh'
import {canvas,random,rect} from './pixels'
import {windows} from './buildings'

const {cos,sin,PI}=Math,tau=PI*2
// Midnight enamel, moonstone, aged brass, luminous crystal.
export const stone=['#131831','#242945','#323d65','#475980','#647ba5','#91a9c7','#c8d8e6','#fff5d8',
  '#593747','#936144','#d49654','#f4c778','#fff0ad','#2e3892','#386bd3','#45cbef','#a5ffff','#fffef2']
type Face=(a:Vec,b:Vec,c:Vec,d:Vec,material:number,light?:number)=>void
type Profile=number[][]
const polar=(a:number,r:number,h:number,x=0,y=0):Vec=>[x+r*cos(a),y+r*sin(a),h]

function masonry(face:Face){
  function lathe(x:number,y:number,profile:Profile,n=32,start=0,end=tau){
    for(let i=0;i<n;i++){
      const a=start+i*(end-start)/n,b=a+(end-start)/n
      const light=.79-.23*cos(a+.35)-.11*sin(a+.35)
      for(let j=1;j<profile.length;j++){
        const [r,h]=profile[j-1],[s,z,m]=profile[j]
        const shade=m>=14?1:z===h?1:light
        face(polar(a,r,h,x,y),polar(b,r,h,x,y),polar(b,s,z,x,y),polar(a,s,z,x,y),m,shade)
      }
    }
  }
  function crystal(x:number,y:number,z:number,r:number){
    for(let i=0;i<6;i++){
      const a=i*tau/6,b=a+tau/6
      const p=polar(a,r,z,x,y),q=polar(b,r,z,x,y)
      const tip:Vec=[x,y,z+r*1.98],base:Vec=[x,y,z-r*1.55]
      face(p,q,tip,tip,[14,15,17,15,16,14][i])
      face(p,q,base,base,[13,14,16,14,15,13][i])
    }
  }
  function spire(x:number,y:number,z:number,s:number){
    const steps=[[11,0],[11,4,2],[9,6,6],[9,8,9],[10,9,11],[10,11,12],[7,11,3],
      [6,14,2],[5,36,6],[7,38,5],[7,40,9],[8,41,12],[8,44,3],[6,46,11],[4,46,1],[0,46,14]]
    lathe(x,y,steps.map(([r,h,m])=>[r*s,z+h*s,m]),8)
    for(let i=0;i<4;i++){
      const a=i*PI/2
      lathe(x+cos(a)*5.6*s,y+sin(a)*5.6*s,[[1.5*s,z+11*s],[1.1*s,z+36*s,4],[0,z+37*s,11]],5)
    }
    crystal(x,y,z+56*s,5.5*s)
  }
  return {lathe,crystal,spire}
}

export function gateMesh(quad:Quad){
  const p=canvas(128,stone.length*8),lit=canvas(128,p.canvas.height),rng=random(512)
  stone.forEach((c,i)=>{
    rect(p,c,0,i*8,128,8)
    if(i>=14)rect(lit,c,0,i*8,128,8)
    for(let k=0;k<75;k++)rect(p,k%2?'#ffffff19':'#1d103324',rng()*125,i*8+rng()*6,rng()*5+1,1)
  })
  windows.set(p.canvas,lit.canvas)
  const face:Face=(a,b,c,d,i,l=1)=>quad(p.canvas,[a,b,c,d],[rng()*70,i*8+1,42,6],l)
  const {lathe,crystal,spire}=masonry(face)
  // Wide stepped elliptical base and two crystal braziers.
  const level:Face=(a,b,c,d,m,l)=>face(...[a,b,c,d].map(([x,y,z]):Vec=>[x,y*.51,z]) as [Vec,Vec,Vec,Vec],m,l)
  masonry(level).lathe(0,0,[[53,-2],[53,2,2],[51,3,6],[47,3,5],[47,5,3],[45,6,7],[42,6,5],
    [42,8,9],[41,9,12],[38,9,3],[35,9,15],[33,9,2],[0,9,3]],40)
  for(const sign of [-1,1]){
    spire(sign*39,1,6,.83)
    lathe(sign*26,0,[[10,7],[9,13,5],[9,15,11],[7,16,7],[5,28,4],[0,30,10]],8)
    crystal(sign*25,8,23,3)
  }
  // Extruded archivolt, oriented in the street plane. The recessed portal
  // occupies the throat of the ring rather than floating over the stone.
  const arch=(a:number,r:number,y:number):Vec=>[cos(a)*r,y,42+sin(a)*r]
  const profile=[[24,-5],[32,-5,2],[34,-3,6],[34,3,4],[33,5,7],[32,5,10],[31,6,12],
    [30,6,9],[30,5,2],[27,5,3],[27,6,11],[26,6,12],[25,4,15],[24,3,16],[24,-5,13]]
  for(let i=0;i<48;i++){
    const a=i*tau/48,b=(i+1)*tau/48
    for(let j=1;j<profile.length;j++){
      const [r,y]=profile[j-1],[s,z,m]=profile[j]
      face(arch(a,r,y),arch(b,r,y),arch(b,s,z),arch(a,s,z),m,m>=14?1:(.9+.15*sin(a)-.11*cos(a))*(i%3===0?.89:1))
    }
    if(i%3===0){
      const size=i%12===0?5:2
      face(arch(a,28-size,7),arch(a-.067,28,7),arch(a,28+size,7),arch(a+.067,28,7),i%6?11:16)
    }
    for(let k=0;k<6;k++){
      const r=k*4.05,s=r+4.05
      face(arch(a,r,-8+k),arch(b,r,-8+k),arch(b,s,-7+k),arch(a,s,-7+k),[16,15,14,13,1,13][k])
    }
  }
  lathe(0,0,[[8,73],[8,76,10],[6,78,12],[0,78,2]],8)
  crystal(0,0,84,5.7)
}

// All surfaces, including the compass and brass filigree, have a position
// in the arena's coordinate system. The combat floor is z=0.
export function arenaMesh(face:Face){
  const {lathe,crystal,spire}=masonry(face)
  const rand=random(720)
  lathe(0,0,[[0,-94],[93,-81,0],[132,-63,1],[140,-60,10],[147,-59,1],[158,-51,3],
    [160,-48,11],[162,-45,2],[165,-20,3],[167,-18,11],[172,-18,4],[174,-13,1],
    [174,-11,15],[175,-9,2],[178,-8,10],[178,-5,11],[176,-4,12],[176,-1,4],[174,0,6],[0,0,2]],96)
  for(let j=0;j<48;j++){
    const a=tau*j/48,b=a+tau/48
    if(j%2===0){
      lathe(0,0,[[156,-54],[168,-46,4],[174,-22,5],[175,-13,3],[172,-12,6]],2,a,b)
      const [x,y]=polar((a+b)/2,174,-29)
      crystal(x,y,-22,3.8)
    }
  }
  for(const [r,s,n] of [[0,47,16],[47,93,24],[93,127,32],[127,145,48],[145,160,64],[160,174,64]]){
    for(let i=0;i<n;i++){
      const a=i*tau/n+.003,b=(i+1)*tau/n-.003
      const m=r===145?1:r===160?5:3
      lathe(0,0,[[r+.44,.05],[s-.35,.05,m]],4,a,b)
      const u=(a+b)/2
      if(r===145||r===160){
        face(polar(u,r+2,.16),polar(u-.022,r+7,.16),polar(u,s-2,.16),polar(u+.022,r+7,.16),r===145?i%4?5:12:4)
      }else if(r>0){
        const shade=.96+rand()*.1
        face(polar(a,r+1,.1),polar(a,s-1,.1),polar(u,s-1,.1),polar(u,r+1,.1),m,shade)
      }
    }
  }
  for(const [r,w,m] of [[17,2,10],[45,1,6],[47,1,9],[92,1,5],[126,1,6],[129,1,9],[143,1,12],[145,1,10],[159,1,12],[171,2,11],[174,1,7]])
    lathe(0,0,[[r,.22],[r+w,.22,m]],128)
  for(let i=0;i<16;i++){
    const a=tau*i/16,r=i%2?54:i%4?85:121
    const tip=polar(a,r,.27),p=polar(a-.43,26,.27),q=polar(a+.43,26,.27),o=polar(a,0,.27)
    face(o,p,tip,tip,i%2?2:4)
    face(o,q,tip,tip,i%2?4:5)
    face(p,polar(a-.41,26,.32),tip,tip,11)
    const b=a+tau/32
    face(polar(b,131,.27),polar(b-.025,136,.27),polar(b,141,.27),polar(b+.025,136,.27),6)
  }
  lathe(0,0,[[0,.42],[10,.42,14],[12,.42,16],[15,.42,1],[17,.42,11]],16)
  // Leave the near lip low so no tall structure ever crosses a fighter.
  for(const [x,y,s] of [[-172,-91,1.22],[-86,-178,.83],[0,-202,1.12],[86,-178,.83],[172,-91,1.22],[-201,3,.72],[201,3,.72]]){
    lathe(x,y,[[0,-64],[14,-41,1],[19,-22,2],[20,-15,11],[22,-14,5],[22,-10,2],[21,-8,15],[18,-6,6],[0,-6,4]],10)
    spire(x,y,-6,s)
  }
  for(const sign of [-1,1]){
    for(let j=0;j<5;j++){
      const x=sign*(235+rand()*120),y=rand()*270-130,z=rand()*80-115
      lathe(x,y,[[0,z-26],[12,z,2],[10,z+3,10],[0,z+3,4]],6)
      crystal(x,y,z+18,5+rand()*5)
    }
  }
}
