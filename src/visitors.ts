import {limits} from './bounds.ts'
import {loadCharacter,type Character} from './progression.ts'
import type {Gear} from './gear'
import type {Game} from './game'
import {species} from './combat.ts'

export const capacity=10,lease=45000
export interface Walker {x:number,y:number,angle:number,distance:number,moving:boolean}
interface RemoteWalker extends Walker {vx:number,vy:number}
export interface Visitor extends RemoteWalker {
  avatar:string
  sid:string,character:Character,gear:Gear,level:number,pet:RemoteWalker,id:number,evo:boolean,
  tx:number,ty:number,ta:number,px:number,py:number,pa:number,waveUntil:number,status:number
}
// Headings accumulate continuously when turning. Send the shortest equivalent
// rotation so a long walk never exceeds the pose bounds of older clients.
const wrap=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle))
export function packet(g:Game,wave:number){
  const {name,job,style,hair,skin}=g.save.character
  const {gear}=g.save,lead=g.party[0],home=g.trial?.home??g.hero
  // Only public avatar cosmetics and world coordinates leave this device.
  const outfit=gear.equipped.map(index=>{
    const item=gear.items[index]
    return item?item.tier+1:0
  }).join('')
  const status=!lead?3:g.trial||g.fight?1:g.flight?2:0
  return {
    avatar:JSON.stringify([name,job,style,hair,skin,outfit,g.level,lead?.id??0,(lead?.level??0)>=4]),
    pose:[home.x,home.y,wrap(home.angle)*100,g.pet.x,g.pet.y,wrap(g.pet.angle)*100,status].map(Math.round).join(','),
    wave
  }
}
function walker(x:number,y:number,angle:number):RemoteWalker{return {x,y,angle,distance:0,moving:false,vx:0,vy:0}}
export function receive(old:Visitor|undefined,data:{avatar:string,pose:string,sid:string,wave:number},now:number){
  try{
    const coords=data.pose.split(',').map(Number)
    if(coords.length!==7||coords.some(v=>!Number.isFinite(v)))return
    const [tx,ty,a,px,py,b,status]=coords,ta=wrap(a/100),pa=wrap(b/100)
    if(!Number.isInteger(status)||status<0||status>2)return
    if([tx,px].some(x=>x< -limits[0]||x>limits[2])||[ty,py].some(y=>y< -limits[1]||y>limits[3]))return
    const pose={tx,ty,ta,px,py,pa,status,waveUntil:Math.min(data.wave+2700,now+2700)}
    const current=old?.sid===data.sid?old:undefined
    if(current?.avatar===data.avatar)return Object.assign(current,pose)
    const [name,job,style,hair,skin,outfit,level,id,evo]=JSON.parse(data.avatar)
    if(typeof outfit!=='string'||!/^[0-4]{8}$/.test(outfit)||!Number.isInteger(id)||!species[id]||
      !Number.isInteger(level)||level<1||level>9999||typeof name!=='string')return
    const character=loadCharacter({name,job,style,hair,skin})
    const gear:Gear={items:[],equipped:[]}
    for(const c of outfit){
      const slot=gear.equipped.length
      gear.equipped.push(+c?gear.items.push({slot,tier:+c-1,rank:0})-1:-1)
    }
    const base=current??{...walker(tx,ty,ta),pet:walker(px,py,pa)}
    return Object.assign(base,pose,{avatar:data.avatar,sid:data.sid,character,gear,level,id,evo:evo===true})
  }catch{return}
}

// Exact critically damped step between network samples. Carry velocity
// across packets instead of restarting a sprint on each position update.
function advance(a:RemoteWalker,x:number,y:number,heading:number,dt:number,decay:number){
  const dx=a.x-x,dy=a.y-y,d2=dx*dx+dy*dy
  if(d2>=120*120||d2<.09){
    a.x=x;a.y=y;a.vx=a.vy=0;a.moving=false
  }else{
    const u=a.vx+13*dx,v=a.vy+13*dy
    const sx=(dx+u*dt)*decay-dx,sy=(dy+v*dt)*decay-dy
    a.x+=sx;a.y+=sy
    a.vx=(a.vx-13*u*dt)*decay;a.vy=(a.vy-13*v*dt)*decay
    const distance=Math.hypot(sx,sy)
    a.distance+=distance;a.moving=distance>dt*4
  }
  a.angle+=wrap(heading-a.angle)*(d2>=120*120?1:1-decay*decay)
}
export function walkVisitors(visitors:Map<number,Visitor>,dt:number){
  if(!visitors.size)return
  const decay=Math.exp(-dt*13)
  for(const a of visitors.values()){
    advance(a,a.tx,a.ty,a.ta,dt,decay)
    advance(a.pet,a.px,a.py,a.pa,dt,decay)
  }
}
