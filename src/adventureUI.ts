import {patrolGroup,arenaLevel,keepers,guilds,guildRank,crops,tend,magicOffers,buyMagic,petCost,buyPet,
  dailyBoss,bossNames,prizeFor,rivals,rankFor} from './adventure'
import {marketDay,itemName,maxRank,owned} from './gear'
import {species,evolved,type Mon} from './combat'
import {planTrial} from './trials'
import type {Game} from './game'
import './adventure.css'

const tabs=[
  ['arena','Arena','sword'],['event','Daily boss','moon'],['errands','Side quests','scroll'],
  ['guild','Guild farm','leaf'],['magic','Magic Market','bolt'],['pets','Creature Market','paw']
]
const pic=(name:string)=>`<i data-pic="${name}"></i>`
const button=(action:string,label:string,disabled=false,style='')=>
  `<button data-do="${action}" class="${style}" ${disabled?'disabled':''}>${label}</button>`
const face=(m:Mon)=>pic('face'+(m.id+(evolved(m)?species.length:0)))
const cast=(members:Mon[])=>`<div class="ringTeam">${members.map(m=>`<span>${face(m)}<small>Lv. ${m.level}</small></span>`).join('')}</div>`
const hero=(scene:number,label:string,caption:string,content='')=>
  `<div class="scenic journeyArt" data-land="${scene}">${content}<div><small>${label}</small><strong>${caption}</strong></div></div>`
const line=(art:string,title:string,info:string,action='')=>`<div class="journeyRow">${art}<div><strong>${title}</strong><span>${info}</span></div>${action}</div>`
const two=(a:string,b:string)=>`<div class="journeySplit"><div>${a}</div><div>${b}</div></div>`
const gold=(action:string,label:string,disabled=false)=>button(action,label,disabled,'primary')
const team=button('party','Battle team')
const challenge='Full HP · Link disabled'

function arena(g:Game){
  const n=g.lineup.filter(i=>g.party[i].hp).length
  const t=planTrial(g,'arena'),wins=g.save.adventure.arenaWins
  const gate=g.level<arenaLevel?'Opens at keeper Lv. '+arenaLevel:n<3?'Select three healthy companions to enter.':''
  const upgrade=g.teamSize===3?'4v4 at keeper Lv. 12':g.teamSize===4?'5v5 at keeper Lv. 30':'All slots unlocked'
  return two(hero(7,'Copperwood  ·  '+wins+' wins','The Brass Ring')+
    `<p>${upgrade} · ${g.teamSize} slots</p>${team}`,
    t?`<h3>Round ${wins+1} · ${n}v${n}</h3>${cast(t.foes.map(f=>f.mon))}
      <p>${challenge}<br>Win 1 sigil, ${n*10} coins and training XP.</p>${gold('adv:fight','Enter arena')}`:
      `<h3>${gate}</h3><p>Bring your keeper and a team of three to five companions to face an equally sized pack. Win sigils for rare equipment.</p>${button('errands','Find a side quest')}`)
}
function event(g:Game,day:number){
  const a=g.save.adventure,id=dailyBoss(day),score=day===a.day?a.best:0
  const locked=g.level<arenaLevel
  const rank=rankFor(day,score),board=rivals(day)
  if(score)board.splice(rank-1,0,{name:'You',score})
  const art=`<canvas width="240" height="168" data-actor="${id}" data-evo></canvas>`
  return two(hero([9,4,2,0,11,7,16][id],'Daily boss · 00:00 UTC',bossNames[id],art)+
    `<p>Win a crowned ${species[id].name} or crown yours for +5% attack.</p>`+
    (locked?button('party','Opens at keeper Lv. '+arenaLevel,true):gold('adv:event:'+day,'Challenge boss')),
    `<h3>${score?'Best · #'+rank+' · '+score+' pts':'No score yet'}</h3>
    <p>Score for damage, speed and survivors. Improve your rank to earn the difference.</p>
    <div class="standings">${board.slice(0,3).map((r,i)=>`<span>#${i+1} &nbsp; ${r.name}<b>${r.score}</b></span>`).join('')}</div>
    <p>120 computer rivals · Offline</p>${button('ladder','Standings & prizes')}`)
}
function ladder(g:Game,day:number){
  const a=g.save.adventure,score=day===a.day?a.best:0,board=rivals(day)
  if(score)board.splice(rankFor(day,score)-1,0,{name:'You',score})
  return two(hero(11,'Daily standings','Prize tiers')+
    `<p>First place earns 1,200 coins and 15 sigils. Places 4–49 earn progressively fewer coins. The last two tiers cover 50–100 and 101+.</p>${button('event','Back to boss')}`,
    `<div class="standings board" tabindex="0"><small>Rank · Computer rivals &nbsp; / &nbsp; Points &nbsp; / &nbsp; Coins + sigils</small>`+
    board.map(({score,name},i)=>{
      const p=prizeFor(i+1)
      return `<span class="${name==='You'?'mine':''}"><b>#${i+1}</b> ${name}<em>${score}</em> ${p.coins} + ${p.sigils}✦</span>`
    }).join('')+'</div>')
}
function farm(g:Game){
  const a=g.save.adventure,house=guilds[a.guild]
  if(!house)return two(hero(4,'Guild farm','Choose a guild')+'<p>Join a local guild. Your guildmate helps with every harvest. Change guilds between plantings.</p>',
    guilds.map((k,i)=>line(pic(crops[i].icon),k.name,k.friend+' brings '+k.bonus,button('adv:join:'+i,'Join'))).join(''))
  const rank=guildRank(a)
  return two(hero(house.scene,'Rank '+rank+' · '+a.harvests+' harvests',house.name)+
    `<p>Each victory grows every plot. ${house.friend} adds ${house.bonus} per harvest. ${rank<3?'Next plot at '+(rank*3)+' harvests.':''}</p>
    ${button('adv:leave','Change guild',a.plots.some(p=>p.crop>=0))}`,
    `<h3>Guild farm · ${g.save.coins} coins</h3>`+a.plots.slice(0,rank).map((p,i)=>{
      const c=crops[p.crop]
      if(c)return line(pic(c.icon),c.name,c.yield+' · '+(p.left?p.left+' more wins':'Ready'),button('adv:reap:'+i,'Harvest',!!p.left))
      return `<p>Plot ${i+1} · 10 coins per planting</p><div class="seeds">${crops.map((c,j)=>
        button('adv:sow:'+i+':'+j,pic(c.icon)+c.name+'<small>'+c.wins+' wins</small><small>'+c.yield+'</small>',g.save.coins<10)).join('')}</div>`
    }).join(''))
}
function shop(g:Game,day:number){
  const a=g.save.adventure,w=g.save
  if(g.pane==='magic')return two(hero(11,'Refreshes at 00:00 UTC','Magic Market')+
    `<p>${a.sigils} sigils · Earn sigils in the arena and daily boss event. Buying an owned item increases its rank.</p>${button('arena','Arena')}`,
    magicOffers(day).map(({tier,slot,cost},i)=>{
      const item=w.gear.items[owned(w.gear,slot,tier)],full=item?.rank===maxRank
      return line(pic('magic'+slot+'-'+tier),itemName(w.character.job,slot,tier),(tier===3?'Epic':'Rare')+(item?' · Rank '+item.rank:''),
        button('adv:gear:'+day+':'+i,full?'Max':(item?'Rank up ':'Buy ')+cost+'✦',full||a.sigils<cost))
    }).join(''))
  return two(hero(2,w.coins+' coins','Creature Market')+
    `<p>Adopt discovered creatures at Lv. 1, or win a free bond trial in the album.</p>${button('journal','Creature album')}${button('retinue','Pets & mounts')}`,
    '<div class="petOffers">'+species.map((m,i)=>{
      const have=w.party.some(q=>q.id===i),seen=!!(a.seen&1<<i)
      return line(pic('face'+i),m.name,m.type,button('adv:adopt:'+i,have?'Owned':!seen?'Unseen':pic('coin')+petCost(i),have||!seen||w.coins<petCost(i)))
    }).join('')+'</div>')
}
export function journeyPanel(g:Game){
  const pane=g.pane,day=marketDay(),a=g.save.adventure
  const npc=keepers.findIndex(k=>k.panel===pane)
  const current=npc>=0?'errands':pane==='ladder'?'event':pane
  if(!tabs.some(t=>t[0]===current))return
  const nav=tabs.map(([key,title,icon])=>button(key,pic(icon)+title,false,current===key?'chosen':'')).join('')
  let content=''
  if(npc>=0){
    const k=keepers[npc],done=!!(a.clears&1<<npc)
    if(done){
      const group=patrolGroup(npc,day),patrol=a.patrols[npc],complete=patrol.completed>=day
      const pack=g.wild.filter(w=>w.group===group).map(w=>w.mon)
      content=two(hero(k.scene,k.zone+' · '+k.name,'Daily patrol')+
        `<p>“You beat my team. Can you take the next watch on the road to ${k.zone}?”</p>`,
        `<h3>${complete?'Patrol complete':'Clear the wild pack'}</h3>${cast(pack)}
        <p>One sigil · Resets at 00:00 UTC</p>`+
        (complete?button('errands','More quests'):gold('adv:patrol:'+npc,patrol.accepted===day?'Track patrol':'Accept & travel')))
    }else content=two(hero(k.scene,k.zone+' · '+k.name,k.title)+`<p>${k.story}</p>`,
      `<h3>${k.name}’s team</h3><div class="ringTeam">${k.team.map(i=>pic('face'+i)).join('')}</div>
      <p>${k.coins} coins · ${itemName(g.save.character.job,k.slot,k.tier)}</p>`+
      gold('adv:duel:'+npc,g.level<k.level?'Keeper Lv. '+k.level:'Challenge '+k.name,g.level<k.level))
  }else if(pane==='errands'){
    content='<div class="errands">'+keepers.map((k,i)=>line(pic('npc'+i),a.clears&1<<i?'Daily patrol':k.title,k.name+' · '+k.zone+' · Lv. '+k.level,
      a.patrols[i].accepted===day?button('adv:patrol:'+i,a.patrols[i].completed===day?'Complete':'Track',a.patrols[i].completed===day):button('adv:visit:'+i,'Visit'))).join('')+'</div>'
  }else if(pane==='guild')content=farm(g)
  else if(pane==='arena')content=arena(g)
  else if(pane==='event')content=event(g,day)
  else if(pane==='ladder')content=ladder(g,day)
  else content=shop(g,day)
  return `<section class="panel frame journey" role="dialog" aria-modal="true" aria-label="Adventures">
     <button class="close" aria-label="Close" data-do="close">×</button>
     <h2>Adventures</h2><nav>${nav}</nav>${content}</section>`
}
export function journeyAction(g:Game,action:string){
  if(g.starter||g.fight||g.flight)return
  const [,verb,x,y]=action.split(':'),i=Number(x),j=Number(y)
  const w=g.save,a=w.adventure
  let message:string|undefined
  switch(verb){
    case 'visit':return g.travel(keepers[i],keepers[i].name)
    case 'patrol':{
      const day=marketDay(),p=a.patrols[i]
      if(!p||!(a.clears&1<<i)||p.completed>=day||(p.accepted!==day&&g.pane!==keepers[i].panel))return
      const group=patrolGroup(i,day),pack=g.wild.filter(w=>w.group===group)
      if(!pack.length)return
      p.accepted=day
      for(const w of pack)w.away=0
      g.persist()
      return g.travel(pack[0],keepers[i].name+'’s patrol')
    }
    case 'fight':return g.startTrial('arena')
    case 'duel':return g.startTrial('duel',i)
    case 'event':if(i===marketDay())return g.startTrial('event');break
    case 'bond':return g.startTrial('bond',i)
    case 'join':if(a.guild===-1&&guilds[i])a.guild=i;break
    case 'leave':if(a.plots.every(p=>p.crop<0))a.guild=-1;break
    case 'sow':case 'reap':
      message=tend(a,i,verb==='sow'?j:-1,w,g.lineup.map(index=>g.party[index]))
      break
    case 'gear':if(i===marketDay())message=buyMagic(a,w,w.character.job,i,j);break
    case 'adopt':
      if(buyPet(a,w,g.party,i))message=species[i].name+' joined your reserve'
      break
  }
  g.sound.play(message?'xp':'tap')
  g.persist();g.render()
  if(message)g.notify(message)
}
