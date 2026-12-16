import type {Gear} from '../gear'
import {COAT_RAMPS, GEAR_RAMPS, SCARF_RAMPS} from '../characterArt'
import type {Bone, V} from './rig'

const sides=[-1,1]
const edge='*gold',steel='*steel'
const metal=GEAR_RAMPS.map(c=>'*'+c)

/** Fittings live in the space of the joint they dress. Rank is represented
 * by inlaid studs and tier changes both materials and the silhouette. */
export function wardrobe(job:number,gear?:Gear){
  const scarf=SCARF_RAMPS[job],coat=COAT_RAMPS[job]
  const jewel=['+teal','+sky','+leaf'][job]
  const item=(slot:number)=>gear?.items[gear.equipped[slot]]
  const tier=(slot:number)=>item(slot)?.tier??-1
  // Polishing an item warms the gold, cools the steel and deepens enamel.
  const finishes=Array.from({length:8},(_,slot)=>{
    const it=item(slot)
    if(!it)return edge
    if(!it.rank)return metal[it.tier]
    const tint=['ffe38b','b8fbff','88e6ff','fff395'][it.tier]
    return '*'+GEAR_RAMPS[it.tier].split(' ').map(color=>{
      const blend=(i:number)=>Math.round(parseInt(color.slice(i,i+2),16)*(1-it.rank*.07)
        +parseInt(tint.slice(i,i+2),16)*it.rank*.07).toString(16).padStart(2,'0')
      return blend(0)+blend(2)+blend(4)
    }).join(' ')
  })
  const trim=(slot:number)=>finishes[slot]
  function studs(b:Bone,slot:number,x:number,y:number,z:number,dx:number,dy=0,dz=0){
    for(let i=0;i<(item(slot)?.rank??0);i++){
      b.gem('shine',x+dx*i,y+dy*i,z+dz*i,.5,.5,.5)
    }
  }

  function helm(h:Bone){
    const t=tier(1),m=trim(1)
    if(t<0)return
    if(job===1){
      // A soft hat with a tilted, flaring brim and a folded tip.
      h.loft(coat,'y',[[0,9,0,10.8,9.3,m],[0,9.65,0,11.3,9.6,scarf],[0,10.1,0,7.3,7],
        [0,11,0,7,6.6,m],[0,12.5,-.4,6.5,6.2],[0,13,-.6,6.3,6],[1.2,17,-2,4,3.8],
        [4,19+t*.4,-3,2.1,2],[6,19.5+t*.5,-4,0,0]],14)
      h.gem(m,6,18+t*.5,-4,1.2,1.8,1.2)
    }else if(job===0){
      h.loft(steel,'y',[[0,8.8,-.4,7.1,6.4,m],[0,10,-.4,7.4,6.8],
        [0,12,-.4,6.8,6.5],[0,14,-.6,5.4,5],[0,15,-.6,2.3,2]],14)
      h.loft(scarf,'z',[[0,14,2,1.4,1.4],[0,15.8,0,1.6,2.3],
        [0,16.3,-4,1.3,2.5],[0,14.7,-8,1.1,1.7],[0,10,-12-t,0,0]],8)
      for(const s of sides){
        h.loft(m,'y',[[6.1*s,3,.8,.5,1.8],[6.5*s,5.3,.5,1.2,3.6],
          [6.8*s,9.8,0,1.2,3.4],[5.3*s,11.5,0,.8,2]],6,true)
        if(t>0)h.loft(m,'y',[[6.8*s,8.5,1,.6,1],[7.6*s,11,0,1.6,2],
          [s*(9+t*.55),13+t,-2,0,0]],5,true)
      }
    }else{
      h.loft(coat,'y',[[0,2,-3.3,6,4],[0,7,-2.7,7.94,5.99],[0,10,-1.5,7.63,7.3],
        [0,13,-1,6,5.5],[0,15,-2.5,3.3,3],[0,16.2,-4,0,0]],14)
      for(const s of sides){
        h.loft(m,'y',[[6*s,2,2,.75,.9],[6.75*s,6,2.6,.75,1],
          [5.4*s,9,4.7,1.3,1.2],[0,11.5,6,1.6,.6]],8)
      }
      h.tube(scarf,[8,13,.83],[9,17+t,-2],.6,.29,7)
      h.loft(scarf,'y',[[5,8,4,.7,.5],[6.5,12,2,1.5,.9],[8,14,0,1.3,.5],[9,17+t,-2,0,0]],6)
    }
    const y=job===1?11.8:10.4
    h.gem(m,0,y,6.65,1.8,2,.8)
    h.gem(jewel,0,y,7.2,1,1.35,.56)
    studs(h,1,-1.7,y-.9,6.9,1.7)
  }

  // Coat panels and pauldron rims remain visible beneath the harness.
  function harness(chest:Bone){
    const t=tier(2),m=trim(2)
    chest.loft(coat,'y',[[0,-2.8,0,5.4,3.6,m],[0,-2.1,0,5.3,3.5],[0,2.7,0,4.3,3],
      [0,8,0,5.5,3.7],[0,11,0,5.35,3.25],[0,12,0,3.2,2.6]],12)
    if(t>=0){
      chest.loft(coat,'y',[[0,3.5,0,4.5,3.2,m],[0,4.4,0,4.6,3.4],[0,6.8,0,5.35,3.8,m],
        [0,7.5,0,5.7,4.1],[0,9.2,0,5.8,4.05],[0,11,0,5.4,3.6]],12,true)
      for(const s of sides){
        chest.tube(m,[0,5.4,3.84],[4*s,9.7,3.05],.36,.9,6)
        if(t>1)chest.gem(m,s*1.6,6,3.85,.56,1.9,.45)
      }
      studs(chest,2,-1.5,7.3,4,1.5)
    }else{
      chest.tube('leather',[-3.4,2,2.4],[0,5.9,3.65],.7,.77,6)
      chest.tube('leather',[0,5.9,3.65],[4.9,10.8,1.7],.77,.8,6)
    }
    if(job===1){
      // A split tabard with a line of silver binding at the hem.
      for(const s of sides){
        chest.loft(coat,'y',[[s*3.1,-8.6,-5,0,0],[s*3.4,-5.7,-3.6,2.93,2.25,m],
          [s*3.45,-4.9,-3.3,2.97,2.53],[s*3.2,-1,-2,2.4,2.56],[s*2.4,3,-.4,1.87,2.07]],8)
        chest.gem(m,s*5.12,-4,-1.57,.58,1.5,.57)
      }
    }
    if(tier(6)<0){
      chest.loft('leather','y',[[0,4.4,-3.5,2.78,1.04],[0,6.83,-3.7,3.2,1.45,'ink'],
        [0,7.41,-3.76,3.24,1.53],[0,10.26,-3.46,2.93,1.47]],8)
      chest.gem(edge,0,7,-5.21,.82,1,.43)
    }
    for(const s of sides){
      chest.tube(edge,[s*1.86,5.12,3.41],[s*1.87,4.99,3.87],.29,.34,6)
      chest.tube(edge,[s*1.88,6.54,3.64],[s*1.93,6.35,4.1],.3,.36,6)
    }
    const clasp=trim(7),a=tier(7)
    chest.loft(scarf,'y',[[0,10.5,1.85,3.4,3],[0,12.5,.45,6.5,4.8,clasp],
      [0,13.2,.35,6.5,4.8],[0,14.2,0,5.6,4.5],[0,15,0,4.3,3.7]],12)
    if(a>=0){
      for(const s of sides)chest.tube(clasp,[0,8.5,4.3],[s*3.1,11.9,4.2],.27,.53,5)
      chest.gem(clasp,0,8.3,4.4,1.5+a*.21,2.1,.76)
      chest.gem(jewel,0,8.3,5,1.04,1.3,.53)
      studs(chest,7,-1,9.8,5,1)
      chest.gem(clasp,0,12.9,-4.6,1.7,1.4,.86)
    }
  }

  function arms(arm:Bone,forearm:Bone,s:number){
    const plating=tier(2),shoulder=trim(2)
    const guard=tier(3),cuff=trim(3)
    const w=job===0?2.9:2.55
    arm.loft(coat,'y',[[0,-3.3,0,w-.5,2.45,shoulder],[0,-2.55,0,w,2.85],
      [0,-.8,0,w,2.84,shoulder],[0,.05,0,w-.22,2.6],[0,1.5,0,1.3,1.84]],8,true)
    if(job===2)for(let f=0;f<3;f++){
      arm.loft(scarf,'y',[[s,1.22,-.16,1.47,1.68],[s*2.07,.2-f*.67,-.5,1.42,2.11],
        [s*(4.17-f*.29),1.68-f*2.17,-1,0,0]],6)
    }
    if(plating>0){
      arm.gem(shoulder,w*s*.92,-1.1,0,.92,1.8,1.5)
      arm.gem(jewel,w*s*1.18,-1,0,.38,.96,.83)
    }
    forearm.loft(guard<0?'leather':cuff,'y',[[0,-5,0,1.65,1.8,'leather'],[0,-4.35,0,1.8,1.95],
      [0,-1.9,0,2,2.14,'ink'],[0,-1.3,0,2.14,2.2,cuff],[0,-.76,0,2.17,2.24]],8)
    if(guard>=0){
      forearm.gem(cuff,1.86*s,-2.9,0,.7,2.6,1.7)
      forearm.gem(jewel,2.37*s,-2.9,0,.44,1,.86)
      studs(forearm,3,0,-1.6,2.1,0,-1.2,-.08)
    }
  }

  function legs(shin:Bone,foot:Bone,s:number){
    const knee=tier(4),greave=trim(4),shoe=tier(5),sole=trim(5)
    shin.loft('leather','y',[[0,-8,0,1.65,1.83],[0,-6,0,1.83,1.91],
      [0,-5.4,0,1.91,2.04,sole],[0,-4.8,0,1.93,2.1],
      [0,-2.8,0,2.15,2.24,sole],[0,-2.1,0,2.25,2.35]],8)
    if(knee>=0){
      shin.loft(greave,'y',[[0,-1.7,.3,2.1,2.2],[0,-.4,.3,2.38,2.44],[0,1,.3,2.15,2.1]],8,true)
      shin.gem(greave,0,-.3,2.47,2,2.1,.98)
      shin.gem(jewel,0,-.3,3.25,.84,1.2,.49)
      // A retaining strap drops below long coats, marking the knee
      // armour even from directly behind the keeper.
      shin.tube(greave,[s*1.15,-.71,-1.66],[s*1.58,-5.7,-1.45],.47,.56,6)
      shin.tube(greave,[0,-6.13,0],[0,-5.26,0],2.24,2.33,10)
      shin.gem(greave,0,-5.61,-2.14,1.26,.94,.51)
      studs(shin,4,-1.15,.85,2.84,1.15)
    }
    foot.loft('leather','y',[[0,-2.2,1,1.99,3.31,'ink'],[0,-1.5,1,2.1,3.39,sole],
      [0,-1,1,2.1,3.34],[0,0,.72,1.91,2.86],[0,.61,0,1.71,1.91]],10)
    if(shoe>=0){
      foot.loft(sole,'z',[[0,-.58,2,1.96,1.04],[0,-.86,3.2,1.8,.93],[0,-1,4.4,.91,.69]],8,true)
      shin.gem(sole,1.92*s,-4,0,.85,1.43,1.33)
      studs(shin,5,0,-3,2.23,0,-1.24,-.1)
    }
  }
  return {arms,harness,legs,helm,weapon,mantle,tier}

  function mantle(cape:Bone){
    const t=tier(6),m=trim(6)
    if(t<0)return
    // Pleated trailing edge, with the back and shoulder tabs edged in braid.
    cape.loft(scarf,'y',[[0,-18-t*.8,-4,.64,.82,m],[0,-17-t*.8,-3.7,1.85,1],
      [0,-15,-3,6.6,1.2,m],[0,-14,-2.62,7.36,1.27],
      [0,-9,-1.7,7.8,1.24],[0,-3,-.6,7.3,1.6,m],[0,-2,-.4,7.5,1.7],[0,1,0,5.8,1.35]],12)
    for(const s of sides){
      cape.tube(m,[s*6,0,0],[s*7.36,-14,-2.62],.51,.85,6)
      cape.tube(m,[s*7.36,-14,-2.62],[0,-18-t*.8,-4],.88,.5,6)
      cape.gem(m,s*7,-1,2,1.21,2,1.52)
      cape.gem(m,s*2.7,-12,-3.67,1.62,3.8,.74)
    }
    studs(cape,6,-6.8,-1.5,3.28,0,.92)
  }

  function weapon(spine:Bone){
    const t=tier(0),m=trim(0)
    if(t<0)return
    const base=spine.joint(0,6,-(tier(6)<0?5.5:7.45))
    base.rz=job===2?.41:.76
    base.rx=.22
    if(job===2)base.ry=.4
    if(job===0){
      base.loft(m,'y',[[0,-16,0,0,0],[0,-13,0,1.36,.78,steel],[0,7,0,1.88,1.13],
        [0,8,0,1.88,1.14,'leather'],[0,15,0,.84,.83]],6,true)
      base.tube(m,[0,-14,0],[0,6,-1],.28,.45,5)
      for(const s of sides){
        base.tube(m,[0,8,0],[s*(4+t*.6),9,0],1.21,.68,6,true)
        base.gem(m,s*(4+t*.6),9,0,1.1,1.84,.93)
      }
      for(let i=0;i<4;i++)base.tube(m,[0,9+i*1.45,0],[0,9.51+i*1.45,0],1.25,1.15,6)
      base.gem(m,0,16,0,1.83,2.24,1.85)
      base.gem(jewel,0,16,1.26,.9,1.14,1.1)
      studs(base,0,0,9.5,1.25,0,1.45)
    }else if(job===1){
      base.tube('leather',[0,-16,0],[0,11,0],.85,1.02)
      for(const y of [-16,-12,6,8,10])base.tube(m,[0,y,0],[0,y+1.1,0],1.29,1.5,6)
      for(const s of sides)base.loft(m,'y',[[0,10,0,1,1],[s*3.6,13,0,1.12,1.3],
        [s*4,15,0,1.14,1.54],[s*3,18+t*.7,0,0,0]],6,true)
      base.gem(jewel,0,14.57,0,2.09,4+t*.73,2)
      studs(base,0,-3.6,12.6,1.23,0,1.15)
    }else{
      base.dx=-3.63; base.dz=-1
      base.tube('leather',[0,-10,0],[0,6,0],2.65,3.13)
      base.tube(m,[0,5,0],[0,6.25,0],3.39)
      for(let i=-1;i<=1;i++){
        const a:V=[i*2.7,16-i*i*3,i*.5]
        base.tube(edge,[i,5.5,0],a,.44,.28,5)
        base.gem(scarf,...a,1.35,3.6,1)
      }
      for(const s of sides){
        base.loft(m,'y',[[-6,0,0,1.1,1.15],[-7,s*7,0,1.3,1.21],
          [-6,s*11,0,1,.95],[-1,s*16,0,.61,.6],[-1.88,s*18,0,0,0]],7,true)
        base.gem(jewel,-7,s*7,1,.83,2.16,.83)
      }
      base.tube('ivory',[-1,-16,0],[-1,16,0],.29,.29,5)
      studs(base,0,-6.7,10,1.08,.88,1)
    }
  }
}
