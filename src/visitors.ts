import {limits} from './bounds.ts'
import {loadCharacter,type Character} from './progression.ts'
import type {Gear} from './gear'
import type {Game} from './game'
import {species} from './combat.ts'

export const capacity=10,lease=45000
export interface Walker {x:number,y:number,angle:number,distance:number,moving:boolean}
export interface Visitor extends Walker {
  sid:string,character:Character,gear:Gear,level:number,pet:Walker,id:number,evo:boolean,
  tx:number,ty:number,ta:number,px:number,py:number,pa:number,waveUntil:number,status:number
}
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
    pose:[home.x,home.y,home.angle*100,g.pet.x,g.pet.y,g.pet.angle*100,status].map(Math.round).join(','),
    wave
  }
}
function walker(x:number,y:number,angle:number):Walker{return {x,y,angle,distance:0,moving:false}}
export function receive(old:Visitor|undefined,data:{avatar:string,pose:string,sid:string,wave:number},now:number){
  try{
    const [name,job,style,hair,skin,outfit,level,id,evo]=JSON.parse(data.avatar)
    const coords=data.pose.split(',').map(Number)
    if(coords.length!==7||coords.some(v=>!Number.isFinite(v)||Math.abs(v)>2600)||
      typeof outfit!=='string'||!/^[0-4]{8}$/.test(outfit)||!Number.isInteger(id)||!species[id]||
      !Number.isInteger(level)||level<1||level>9999||typeof name!=='string')return
    const [tx,ty,a,px,py,b,status]=coords,ta=a/100,pa=b/100
    if(status===3)return // Reserved while the keeper chooses a companion.
    if([tx,px].some(x=>x< -limits[0]||x>limits[2])||[ty,py].some(y=>y< -limits[1]||y>limits[3]))return
    const character=loadCharacter({name,job,style,hair,skin})
    const gear:Gear={items:[],equipped:[]}
    for(const c of outfit){
      const slot=gear.equipped.length
      gear.equipped.push(+c?gear.items.push({slot,tier:+c-1,rank:0})-1:-1)
    }
    const base=old&&old.sid===data.sid?old:{...walker(tx,ty,ta),pet:walker(px,py,pa)}
    return Object.assign(base,{sid:data.sid,character,gear,level,id,evo:evo===true,
      tx,ty,ta,px,py,pa,status,waveUntil:Math.min(data.wave+2700,now+2700)})
  }catch{return}
}

function advance(a:Walker,x:number,y:number,heading:number,k:number){
  const dx=x-a.x,dy=y-a.y,dist=Math.hypot(dx,dy)
  a.moving=dist>1&&dist<120
  if(a.moving){
    a.x+=dx*k;a.y+=dy*k;a.distance+=dist*k
  }else{a.x=x;a.y=y}
  a.angle=heading
}
export function walkVisitors(visitors:Map<number,Visitor>,dt:number){
  if(!visitors.size)return
  const k=1-Math.exp(-dt*9)
  for(const a of visitors.values()){
    advance(a,a.tx,a.ty,a.ta,k)
    advance(a.pet,a.px,a.py,a.pa,k)
  }
}
