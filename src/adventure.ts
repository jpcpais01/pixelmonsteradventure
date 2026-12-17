import {awardXP,makeMon,species,type Mon} from './combat.ts'
import {awardGear,maxRank,owned,type Wallet} from './gear.ts'

export const arenaLevel=5
export const capacity=(level:number)=>level>=30?5:level>=12?4:3
export const ringCenter={x:-1572,y:348}
export const townGate={x:-498,y:-103,name:'Arena',panel:'arena',icon:'sword',color:'#ff8a84'}
export const keepers=[
  {x:-218,y:6,name:'Mira',zone:'Willowbrook',title:'Bell runners',scene:0,level:2,team:[3,1],
    story:'“Our couriers need practice keeping a formation. Can you beat my two fastest runners?”',coins:90,slot:1,tier:1},
  {x:544,y:30,name:'Oren',zone:'Bloomfen',title:'A thorny problem',scene:4,level:8,team:[1,5,0],
    story:'“The orchard is overgrown. Show me how you’d get past a wall of roots and stone.”',coins:140,slot:4,tier:2},
  {x:1100,y:825,name:'Sela',zone:'Sunspire',title:'Storm watch',scene:16,level:16,team:[7,6,8,2],
    story:'“We lost three boats last winter. I need a crew that can take a bolt of lightning and keep rowing.”',coins:230,slot:6,tier:2},
  {x:-1450,y:15,name:'Finn',zone:'Copperwood',title:'The fifth seat',scene:7,level:30,team:[9,10,5,4,8],
    story:'“Five creatures and one whistle. If your pack can outlast mine, you’ve earned my seal.”',coins:400,slot:7,tier:3}
].map((k,id)=>({...k,panel:'rival'+id,character:{name:k.name,job:([2,0,1,2] as const)[id],hair:[3,1,5,2][id],style:id,skin:id}}))
export const guilds=[
  {name:'Orchard Guard',friend:'Mira',bonus:'an extra berry potion',scene:4},
  {name:'Brass Owls',friend:'Oren',bonus:'30 extra coins',scene:7},
  {name:'Tidecallers',friend:'Sela',bonus:'60 extra team XP',scene:16}
]
export const crops=[
  {name:'Redberry',wins:2,icon:'potion',yield:'2 potions'},
  {name:'Sungrain',wins:3,icon:'coin',yield:'75 coins'},
  {name:'Moonpear',wins:4,icon:'moon',yield:'180 team XP'}
]
export type Adventure={
  patrols:{accepted:number,completed:number}[],
  seen:number, clears:number, rides:number[], guild:number, harvests:number,
  plots:{crop:number,left:number}[], arenaWins:number, sigils:number, day:number, best:number
}
const integer=(n:unknown,max=Number.MAX_SAFE_INTEGER,fallback=0)=>
  typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=max?n:fallback
export function loadAdventure(data?:Partial<Adventure>|null,party:Mon[]=[]):Adventure{
  const harvests=integer(data?.harvests)
  return {
    patrols:keepers.map((_,i)=>({
      accepted:integer(data?.patrols?.[i]?.accepted,undefined,-1),
      completed:integer(data?.patrols?.[i]?.completed,undefined,-1)
    })),
    seen:party.reduce((bits,m)=>bits|1<<m.id,integer(data?.seen,(1<<species.length)-1)),
    clears:integer(data?.clears,15),rides:species.map((_,i)=>integer(data?.rides?.[i])),
    guild:integer(data?.guild,guilds.length-1,-1),harvests,
    plots:[0,1,2].map(i=>{
      const plot=data?.plots?.[i],crop=integer(plot?.crop,crops.length-1,-1)
      return {crop,left:crop<0?0:integer(plot?.left,crops[crop].wins,crops[crop].wins)}
    }),
    arenaWins:integer(data?.arenaWins),sigils:integer(data?.sigils),day:integer(data?.day,undefined,-1),best:integer(data?.best,15000)
  }
}
export const guildRank=(a:Adventure)=>Math.min(3,1+Math.floor(a.harvests/3))
export function tend(a:Adventure,index:number,crop:number,wallet:Wallet,team:Mon[]){
  const p=a.plots[index]
  if(!p||index>=guildRank(a)||a.guild<0)return
  if(p.crop<0){
    if(!crops[crop]||wallet.coins<10)return
    wallet.coins-=10
    p.crop=crop;p.left=crops[crop].wins
    return crops[crop].name+' planted'
  }
  if(p.left||crop!==-1)return
  const gain=crops[p.crop].yield+' + '+guilds[a.guild].bonus
  wallet.potions+=Number(a.guild===0)+(p.crop===0?2:0)
  wallet.coins+=(a.guild===1?30:0)+(p.crop===1?75:0)
  const xp=(a.guild===2?60:0)+(p.crop===2?180:0)
  if(xp)for(const m of team)awardXP(m,xp)
  a.harvests++;p.crop=-1
  return gain
}
// Count completed trips, never wall time spent in a menu or on an abandoned ride.
export function rideXP(a:Adventure,m:Mon,seconds:number){
  const before=a.rides[m.id],after=before+Math.round(seconds*1000)
  a.rides[m.id]=after
  const ticks=(interval:number)=>Math.floor(after/interval)-Math.floor(before/interval)
  const xp=40*ticks(60000)+600*ticks(1800000)
  if(xp)awardXP(m,xp)
  return xp
}
export function magicOffers(day:number){
  return [0,1,2].map(i=>({slot:(day*3+i*5)%8,tier:i===2?3:2,cost:i===2?6:3}))
}
export function buyMagic(a:Adventure,w:Wallet,job:number,day:number,i:number){
  const offer=magicOffers(day)[i]
  if(!offer||a.sigils<offer.cost)return
  const {slot,tier}=offer
  if(w.gear.items[owned(w.gear,slot,tier)]?.rank===maxRank)return
  a.sigils-=offer.cost
  return awardGear(w.gear,job,slot,tier)
}
export const petCost=(id:number)=>[260,260,260,360,360,360,520,520,520,420,520,650,750,710,680,600,860,810,470,510,590,640][id]
export function buyPet(a:Adventure,w:Wallet,party:Mon[],id:number){
  if(!petCost(id)||!(a.seen&1<<id)||w.coins<petCost(id)||party.some(m=>m.id===id))return false
  w.coins-=petCost(id)
  party.push(makeMon(id))
  return true
}

export const dailyBoss=(day:number)=>[0,4,5,3,1,2,6][day%7]
export const bossNames=['Ashfall','Rosebriar','Maelstrom','Cloudbreak','Nightbell','Obsidian','Voltspire']
// A fixed field of local rivals makes scores comparable across retries and
// allows immediate settlement. Improving rank pays only the difference.
const first=['Ida','Tess','Niko','Ivy','Lin','Echo','Rowan','Gus','May','Ash','Cole','Ola']
const last=['Reed','Bell','Lake','Vale','Pike','Moss','Hill','Finch','Brook','Pine']
export function rivals(day:number){
  return Array.from({length:120},(_,i)=>{
    const seed=Math.imul(day+i*31,0x45d9f3b)>>>0
    const id=(i*37+day)%120
    return {name:first[id%12]+' '+last[Math.floor(id/12)],score:Math.round(13950-114*i+seed%100)}
  })
}
export function eventScore(fraction:number,seconds:number,survivors:number){
  const win=fraction>=1
  return Math.round(10000*Math.max(0,Math.min(1,fraction)))+
    (win?Math.max(0,4000-Math.round(seconds*95))+Math.round(1000*survivors):0)
}
export function prizeFor(rank:number){
  if(rank===1)return {coins:1200,sigils:15}
  if(rank===2)return {coins:800,sigils:10}
  if(rank===3)return {coins:550,sigils:7}
  if(rank<50)return {coins:200-3*(rank-4),sigils:rank<=15?4:3}
  return rank<=100?{coins:50,sigils:2}:{coins:25,sigils:1}
}
export const rankFor=(day:number,score:number)=>1+rivals(day).filter(r=>r.score>=score).length
export function settle(a:Adventure,day:number,score:number){
  const rank=rankFor(day,score)
  const old=a.day===day?a.best:0
  if(score<=old||day<a.day)return {rank,coins:0,sigils:0}
  const prior=old?prizeFor(rankFor(day,old)):{coins:0,sigils:0}
  const next=prizeFor(rank)
  a.day=day;a.best=score
  a.sigils+=next.sigils-prior.sigils
  return {rank,coins:next.coins-prior.coins,sigils:next.sigils-prior.sigils}
}

// A keeper's patrol stays in their part of the world. The same group can
// satisfy a patrol and a story objective in one battle.
const routes=[[2,5,6,73],[9,11,13,41],[28,31,32,33],[47,50,53,75]]
export const patrolGroup=(id:number,day:number)=>routes[id][day%routes[id].length]
export function earnPatrol(a:Adventure,group:number,day:number){
  const id=a.patrols.findIndex((p,i)=>p.accepted===day&&p.completed<day&&patrolGroup(i,day)===group)
  if(id<0)return
  a.patrols[id].completed=day
  a.sigils++
  return keepers[id].name+'’s patrol complete · +1 sigil'
}
