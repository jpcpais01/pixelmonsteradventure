import {palette} from './ink'
import type {Bone,Motion,Rig,V} from './rig'

const aurora=['151b38','32316a','3369a0','28b4af','7eeec4','eefff4']
const rose=['2f142e','631a44','b4395b','e56c6a','ffc06b','fff2be']

// Bake six replacement shades once per model. The hue variation within
// the original coat, eye catchlights and material flags survive dyeing.
export function dye(r:Rig,skin:number){
  const rgb=palette(r.colors)
  const tones=palette([(skin===1?aurora:rose).join(' ')])
  const accents=r.ascension?palette(r.ascension==='Sun'?[dawn,solar]:[frost,lunar]):null
  r.colors=r.colors.map((code,i)=>{
    if(code===solar||code===lunar||code===dawn||code===frost||code==='ink'||code==='shine')return code
    const base=i*24
    const lum=(k:number)=>.27*rgb[base+k]+.61*rgb[base+k+1]+.12*rgb[base+k+2]
    const mid=lum(12)
    // Keep existing emissive details exactly as bright. Only their hue
    // shifts, so rare coats retain their shadows and species markings.
    const shiny=code[0]==='*',emissive=code[0]==='+'
    const accent=accents&&(emissive||shiny&&mid>128)
    if(!accent&&(!skin||emissive||mid<42||mid>236))return code
    const shades=[]
    for(let k=0;k<24;k+=4){
      const f=Math.min(4.99,Math.max(0,lum(k)/48-.28)),j=Math.floor(f),p=f-j
      let hex=''
      for(let c=0;c<3;c++){
        let tone=(1-p)*tones[j*4+c]+p*tones[j*4+c+4]
        if(accent){
          const offset=(shiny?24:0)+k
          const level=.27*accents[offset]+.61*accents[offset+1]+.12*accents[offset+2]
          tone=Math.min(255,accents[offset+c]*lum(k)/level)
        }
        const amount=accent?.67:.85
        hex+=Math.round(amount*tone+(1-amount)*rgb[base+k+c]).toString(16).padStart(2,'0')
      }
      shades.push(hex)
    }
    return (shiny||emissive?code[0]:'')+shades.join(' ')
  })
}

const {PI,sin,cos}=Math
const sides=[-1,1]
const solar='*53182f 9b3323 d96918 fda123 ffd971 fff9c6'
const lunar='*241c53 454399 6b77c7 99b6f5 ccecfb f9ffff'
const dawn='+9b2210 e54d0c ff9222 ffce34 fff782 fffff0'
const frost='+293d8c 337fba 2ec0e7 6de5ff caffff f8f6ff'

// The mounting points are real joints, so head turns, planted strides,
// banking, recoil and attack poses all move the new surfaces in 3D.
export function ascend(r:Rig,id:number,b:Bone,h=b){
  if(!r.ascension)return
  const sun=r.ascension==='Sun'
  const metal=sun?solar:lunar,light=sun?dawn:frost,shade=sun?'a8292d':'553486'
  const anim:Array<(m:Motion)=>void>=[]
  // Broad burnished rays fold at the tips. The lunar shape is swept back
  // with a hooked point and a pale illuminated outer edge.
  function vane(p:Bone,a:V,t:V,w:number){
    const [x,y,z]=a,dx=t[0]-x,dy=t[1]-y,dz=t[2]-z
    const q=Math.abs(dx)>Math.abs(dy)?'x':'y'
    const side=sun?0:Math.sign(x||dx)*w
    p.loft(shade,q,[[...a,w*.69,w*.76],
      [x+.36*dx,y+.36*dy,z+.36*dz,w,w*1.14,metal],
      [x+.72*dx+side,y+.72*dy,z+.72*dz-(sun?0:2),w*.69,w*.72,light],
      [t[0],t[1],t[2],0,0]
    ],6,true)
  }
  // Pulse the enamel nucleus, leaving the rigid bezel fixed to its mount.
  function mark(p:Bone,x:number,y:number,z:number,radius:number,back=false){
    const s=back?-1:1
    p.gem(metal,x,y,z,radius,1.35*radius,.65*radius)
    const jewel=p.joint(x,y,z+s*.44*radius)
    jewel.gem(light,0,0,0,radius*.58,radius*.93,radius*.47)
    anim.push(({phase,a})=>{jewel.sy=jewel.sx=.92+.13*sin(phase*2)+a.charge*.19})
  }
  function disk(p:Bone,x:number,y:number,z:number,d:number){
    if(sun){
      p.hoop(metal,x,y,z,d,d*.12,14)
      for(let j=0;j<8;j++){
        const a=j*PI/4
        p.tube(light,[x+d*sin(a),y+d*cos(a),z],[x+1.44*d*sin(a),y+1.44*d*cos(a),z],d*.23,0,5,true)
      }
    }else{
      // Open crescent with two points rising toward the head.
      for(let i=0;i<10;i++){
        const pt=(j:number):V=>[x+d*sin((j-5)*.51),y-d*cos((j-5)*.51),z]
        p.tube(i===0||i===9?light:metal,pt(i),pt(i+1),d*.29*sin(i*PI/10),d*.29*sin((i+1)*PI/10),6,true)
      }
    }
    mark(p,x,y-d,z,d*.32)
  }
  function banner(p:Bone,s:number,x:number,y:number,z:number,length:number){
    const cloth=p.joint(x,y,z)
    cloth.loft(shade,'z',[[0,0,.7,1.7,1.94],[s*4,2,-length*.42,3.8,2.1,metal],
      [s*7,.3,-length*.78,2.95,1.4,light],[s*(sun?10:4),sun?5:-3,-length,0,0]],6)
    cloth.tube(light,[s*.5,1.36,-.4],[s*5,3.22,-length*.64],.71,.19,5)
    anim.push(({phase,a})=>{
      cloth.rx=.14*sin(phase+s*.77)+.013*a.tail
      cloth.ry=s*(.11*cos(phase)+.014*a.spread)
    })
  }
  switch(id){
    case 0: // Two additional flame brushes frame the central tail.
      for(const s of sides){
        const plume=b.joint(s*2.7,.34,-9.4)
        plume.loft(shade,'z',[[0,0,1,1.7,2.1],[s*5,1,-6,3.61,4.2,metal],
          [s*10,3,-11,4.5,4.4,light],[s*13,8,-14,2.4,2.9],[s*(sun?16:10),15,-17,0,0]],8)
        plume.tube(light,[s*2,2,-3],[s*10,7,-11],.73,.54,6)
        anim.push(({phase,a})=>{
          plume.ry=s*(.18*cos(phase-1)+a.tail*.019)
          plume.rx=.18+.19*sin(phase+s*.63)
        })
      }
      mark(h,0,1,8.76,3.4)
      break
    case 1: // Crown of leaves with an opening flower on the withers.
      for(let i=0;i<8;i++){
        const a=i*PI/4,x=sin(a),z=cos(a)
        vane(b,[x,4.23,z-3],[11*x,12+2*cos(a*3),10*z-3],3.24)
      }
      b.ball(light,0,10.43,-3,3.9,3.65,3.9,8)
      for(const s of sides)mark(h,s*5.2,4.7,4.74,2.13)
      break
    case 2: // Twin scalloped dorsal sails.
      for(const s of sides){
        for(let i=0;i<3;i++)vane(b,[s*3,3,4-i*4],[s*(10+i*2),13-i*2,-6-i*5],2.96)
        mark(h,s*5.2,3.4,1.77,2.3)
      }
      break
    case 3: // Swept coronet and a gorget under the beak.
      for(const s of sides)for(let i=0;i<3;i++)vane(h,[s*4,2-i,-2],[s*(9+4*i),16-i*4,-7-i],2.41)
      for(const s of sides)banner(b,s,3.54*s,3,-4.41,23.2)
      mark(h,0,5,5.63,2.65)
      mark(b,0,-1.23,9.23,3.47)
      break
    case 4: // A second pair of swallowtail lobes.
      for(const s of sides){
        banner(b,s,1.63*s,-1.58,-1.5,20)
        vane(h,[s*2,3,-1],[s*3,13,-5],1.88)
      }
      mark(h,0,3.61,4.37,2.39)
      break
    case 5: // Basalt visor with a ring of prismatic battlements.
      for(let i=-2;i<=2;i++)vane(h,[2.45*i,3.7,-1],[5*i,16-2*Math.abs(i),-3.54],2.57)
      mark(h,0,4.42,4.56,2.88)
      mark(b,0,3,-12.47,4,true)
      break
    case 6: // Lightning-shaped outriggers over the haunches.
      for(const s of sides){
        vane(b,[s*3,2,-3],[s*12,8,-9],2.72)
        vane(b,[s*6,5,-6],[s*16,6,-18],1.87)
        vane(b,[s*7,4,-7],[s*13,14,-16],1.84)
      }
      mark(h,0,4.21,5.62,2.61)
      break
    case 7: // Two branching pearl corals rise around the shell.
      for(const s of sides){
        const branch:V=[s*13,10,.4]
        h.tube(metal,[s*5,4,.5],branch,2.42,1.63,6,true)
        for(let i=-1;i<=1;i++){
          const bud:V=[s*(13+5*i),16-i*2,i*3]
          h.tube(metal,branch,bud,1.74,1.13,6)
          h.ball(light,...bud,1.81,2.13,1.81,6)
        }
      }
      mark(h,0,0,10.76,4.31)
      break
    case 8: // Celestial wheel behind the crest and two silk streamers.
      disk(h,0,6,-5.67,12.41)
      for(const s of sides)banner(b,s,3.11*s,3,-3,17)
      break
    case 9: // Living lanterns pendant from the outer antlers.
      for(const s of sides){
        h.tube(metal,[s*8.6,11.23,-5],[s*16,10.12,-4],1.14,.86,6)
        h.tube(light,[s*16,10.12,-4],[s*16,4,-4],.58,.58,6)
        mark(h,s*16,3.3,-4,2.84)
        banner(b,s,4*s,3,-6,16.3)
      }
      break
    case 10: // A trailing pair of ribbed manta fins.
      for(const s of sides){
        for(let i=0;i<3;i++)vane(b,[s*2,1,-3],[s*(11+i*4),4-i*3,-23+4*i],3.16)
        mark(b,s*3,3.32,6.51,2.23)
      }
      break
    case 11: // Forge mask with tusks and an armoured bridge.
      h.loft(metal,'z',[[0,4,0,5,4],[0,4,5,4.13,3.72],[0,1.71,8.3,1.86,2.06],[0,-1.4,10.19,1,1]],7,true)
      mark(h,0,5,7.23,3)
      for(const s of sides){
        vane(h,[s*4,-3.3,7],[s*10,5.6,13],2.1)
        vane(b,[s*6,7,3],[s*18,16,-7],3.3)
      }
      break
    case 12: // Double tiered phoenix fan framing the head.
      for(const s of sides)for(let i=0;i<3;i++)vane(h,[s*2,1,-1],[s*(9+3*i),15-i*4,-12+i*3],2)
      mark(h,0,3.45,3.65,2.12)
      for(const s of sides){
        banner(b,s,2*s,2,-5,22)
        vane(b,[s*2,3,-1],[s*7,16,-14],2.65)
      }
      break
    case 13: // Crowned cobra with jewelled hood edges.
      for(const s of sides)for(let i=0;i<3;i++)vane(b,[s*9,16+4*i,-3],[s*(22-i*3),19+6*i,-6],2.49)
      mark(h,0,5.17,3.1,2.43)
      break
    case 14: // Pressure-vessel caps with boiling vents.
      for(const s of sides){
        const x=s*6
        b.loft(metal,'y',[[x,12,1,4,4],[x,16,1,4.2,4.2,shade],[x,18,1,3.7,3.7,metal],[x,19,1,4,4]],8,true)
        b.ball(light,x,19.1,1,3,.62,3,8)
        vane(b,[s*8,3,1],[s*20,13,-4],3)
        vane(b,[s*5,7,-4],[s*15,21,-8],2.84)
      }
      mark(b,0,5,10,3.7)
      break
    case 15: // Interleaved gilded scales and a crested brow.
      for(const s of sides)for(let i=0;i<4;i++){
        const z=8-i*4
        vane(b,[s*3,9,z],[s*(10+i*.96),14-i*.75,z-7.5],3.15)
      }
      for(const s of sides)vane(h,[s*4,2,-1],[s*9,8,-4],2.11)
      mark(h,0,5.7,3.81,2.57)
      break
    case 16: // Brass cooling fans and a rear flywheel.
      disk(b,0,0,-10.73,9.6)
      for(const s of sides)for(let i=0;i<3;i++)vane(b,[s*7,i*2,-3],[s*(14+i*2),17-i*4,-6],2.47)
      break
    case 17: // Scalloped mantle with silk pennants.
      for(const s of sides){
        banner(b,s,s*5,4,-1,22)
        vane(h,[s*5,3,-1],[s*14,12,-6],2.66)
      }
      mark(h,0,6,3.37,2.62)
      break
    case 18: // Bark cuirass and a stag-shaped diadem.
      for(const s of sides){
        vane(h,[s*3,4,1],[s*6.37,14,1],2.4)
        for(let i=0;i<3;i++)b.tube(metal,[0,4+i*2,6],[s*(7+i),7+i*2.54,3],.95,1.34,6,true)
      }
      mark(b,0,7.44,7.61,3.62)
      break
    case 19: // A second tier of swept porcelain wings.
      for(const s of sides)for(let i=0;i<3;i++)vane(b,[s*5,6-i,-1],[s*(12+4*i),18-i*3,-5],2.4)
      mark(b,0,6.8,7.61,2.51)
      break
    case 20: // Rotating clockwork dial on the rear axle.
      disk(h,0,0,-6.27,12)
      for(const s of sides){
        vane(b,[s*5,1,1],[s*23,8,2],2.62)
        vane(b,[s*16,5.2,2],[s*25,2,2],2.16)
      }
      for(const s of sides)for(const t of sides){
        h.tube(metal,[s*7,t*7,-7],[s*9,t*9,.1],1.25,1.3,6,true)
        mark(h,s*10,t*10,3.44,2.64)
      }
      break
    case 21: // A trident-shaped crown with prismatic inlays.
      for(const i of [-1,0,1])vane(h,[i*4,7,-1],[i*10,21-4*Math.abs(i),-4],2.72)
      for(const s of sides)banner(b,s,s*6,9,-4,15)
      mark(h,0,8,4.62,2.14)
      break
  }
  r.ornament=m=>{for(const update of anim)update(m)}
}
